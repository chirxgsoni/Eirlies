import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ActionRowBuilder,
  ActivityType,
  Client,
  EmbedBuilder,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  type Interaction,
  type Message,
} from 'discord.js';
import {
  evaluateAutoModMessage,
  generateLtcUri,
  generateUpiUri,
  isValidLtcAddress,
  isValidUpiId,
} from '../shared/botLogic';
import {
  buildHelpMenuLines,
  EIRLIES_HELP_EMOJIS,
  resolveDiscordEmojiMarkup,
  type SyncedEmojiRecord,
} from '../shared/emojiCatalog';
import { COMMAND_CATEGORIES } from '../shared/seedData';
import type { GuildRecord } from '../shared/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CATEGORY_ICONS_DIR = path.resolve(__dirname, '../../public/icons/categories');

const EIRLIES_PURPLE = 0x7c3aed;

export interface LiveBotStatus {
  state: 'offline' | 'connecting' | 'online' | 'error';
  botTag: string | null;
  botId: string | null;
  avatarUrl: string | null;
  pingMs: number | null;
  guildCount: number;
  connectedGuilds: Array<{ id: string; name: string; memberCount: number }>;
  messageContentIntent: boolean;
  emojisSyncedCount: number;
  emojisTotalCount: number;
  emojis: SyncedEmojiRecord[];
  lastSyncedAt: string | null;
  lastError: string | null;
}

class EirliesDiscordBot {
  private client: Client | null = null;
  private guildStore: Map<string, GuildRecord>;
  private syncedEmojis = new Map<string, SyncedEmojiRecord>();
  private state: LiveBotStatus['state'] = 'offline';
  private messageContentIntent = false;
  private lastSyncedAt: string | null = null;
  private lastError: string | null = null;
  private syncingPromise: Promise<SyncedEmojiRecord[]> | null = null;

  constructor(guildStore: Map<string, GuildRecord>) {
    this.guildStore = guildStore;
    for (const spec of EIRLIES_HELP_EMOJIS) {
      this.syncedEmojis.set(spec.key, {
        key: spec.key,
        label: spec.label,
        discordName: spec.discordName,
        publicUrl: spec.publicUrl,
        discordId: null,
        markup: spec.fallbackUnicode,
        cdnUrl: null,
        status: 'fallback',
      });
    }
  }

  public getStatus(): LiveBotStatus {
    const user = this.client?.user ?? null;
    const connectedGuilds = this.client?.isReady()
      ? Array.from(this.client.guilds.cache.values()).map((g) => ({
          id: g.id,
          name: g.name,
          memberCount: g.memberCount,
        }))
      : [];

    const emojis = EIRLIES_HELP_EMOJIS.map((spec) => this.syncedEmojis.get(spec.key)!);
    const emojisSyncedCount = emojis.filter((e) => e.status === 'synced').length;

    return {
      state: this.state,
      botTag: user ? user.tag : null,
      botId: user ? user.id : null,
      avatarUrl: user ? user.displayAvatarURL({ size: 128 }) : null,
      pingMs: this.client?.isReady() ? Math.round(this.client.ws.ping) : null,
      guildCount: connectedGuilds.length,
      connectedGuilds,
      messageContentIntent: this.messageContentIntent,
      emojisSyncedCount,
      emojisTotalCount: EIRLIES_HELP_EMOJIS.length,
      emojis,
      lastSyncedAt: this.lastSyncedAt,
      lastError: this.lastError,
    };
  }

  public async start(): Promise<void> {
    const token = process.env.DISCORD_TOKEN?.trim();
    if (!token) {
      this.state = 'offline';
      this.lastError = 'DISCORD_TOKEN is not configured in .env';
      return;
    }

    this.state = 'connecting';
    this.lastError = null;

    try {
      await this.connectWithIntents(token, true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('disallowed intents') || msg.includes('4014')) {
        console.warn('[Eirlies Bot] Privileged MessageContent intent disabled in Developer Portal; reconnecting with Slash Commands + Guilds intents.');
        try {
          await this.connectWithIntents(token, false);
          return;
        } catch (retryErr) {
          this.state = 'error';
          this.lastError = retryErr instanceof Error ? retryErr.message : String(retryErr);
          console.error('[Eirlies Bot] Reconnect failed:', this.lastError);
          return;
        }
      }
      this.state = 'error';
      this.lastError = msg;
      console.error('[Eirlies Bot] Connection error:', msg);
    }
  }

  private async connectWithIntents(token: string, withMessageContent: boolean): Promise<void> {
    if (this.client) {
      try {
        await this.client.destroy();
      } catch {
        // ignore cleanup failure
      }
      this.client = null;
    }

    const intents = [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages];
    if (withMessageContent) {
      intents.push(GatewayIntentBits.MessageContent);
    }

    const client = new Client({ intents });
    this.client = client;
    this.messageContentIntent = withMessageContent;

    const readyPromise = new Promise<void>((resolve, reject) => {
      client.once('clientReady', async () => {
        this.state = 'online';
        this.lastError = null;
        console.log(`[Eirlies Bot] Connected to Discord as ${client.user?.tag} (${client.guilds.cache.size} servers)`);

        try {
          client.user?.setPresence({
            status: 'dnd',
            activities: [{ name: '!help · Eirlies Security', type: ActivityType.Watching }],
          });
        } catch {
          // non-fatal
        }

        // Sync live connected Discord guilds into store so they appear in the console
        for (const dg of client.guilds.cache.values()) {
          if (!this.guildStore.has(dg.id)) {
            this.guildStore.set(dg.id, {
              id: dg.id,
              name: dg.name,
              memberCount: dg.memberCount,
              prefix: '!',
              branding: {
                nickname: 'Eirlies',
                description: 'Elite Security · Anti-Nuke, AutoMod, Voice Master, Tickets & Payments.',
                accentColor: '#5865F2',
              },
              antinuke: {
                enabled: true,
                logChannelId: '',
                punishment: 'ban',
                antiRaidEnabled: true,
                antiRaidThreshold: 10,
                strictMode: false,
                antiRaidAgeLimit: 3,
                antiRaidLockdown: false,
                antiRaidVerification: false,
                antiRaidAction: 'kick',
                antiRaidAvatarCheck: false,
                antiRaidDeleteInvites: false,
                owners: [dg.ownerId],
                whitelistUsers: [],
                whitelistRoles: [],
                panicActive: false,
              },
              automod: {
                antispam: true,
                antilink: true,
                antiword: true,
                spamMaxMessages: 5,
                spamInterval: 5,
                badwords: ['free nitro', 'steamgift', 'scamlink'],
                punishments: { antispam: 'mute', antilink: 'delete', antiword: 'warn' },
                muteDurationSeconds: 600,
              },
              ticketPanels: [],
              payments: { upiId: '', upiPayeeName: dg.name, ltcAddress: '', ltcLabel: '' },
              responders: [],
              voiceMaster: {
                enabled: true,
                categoryName: 'Voice Master',
                joinChannelName: 'Join to Create',
                defaultChannelName: "{user}'s Room",
                defaultUserLimit: 0,
                defaultBitrateKbps: 96,
                lockedByDefault: false,
                hiddenByDefault: false,
                waitingRoomEnabled: false,
              },
              auditLog: [
                {
                  id: `log-sync-${dg.id}`,
                  timestamp: new Date().toTimeString().slice(0, 8),
                  module: 'Branding',
                  action: `Connected live to Discord guild "${dg.name}"`,
                  actor: 'Eirlies Gateway',
                  severity: 'info',
                },
              ],
            });
          } else {
            const existing = this.guildStore.get(dg.id)!;
            existing.name = dg.name;
            existing.memberCount = dg.memberCount;
          }
        }

        // Synchronize all 20 Eirlies category Application Emojis and register slash commands
        await this.syncApplicationEmojis().catch((e) => {
          console.error('[Eirlies Bot] Emoji sync warning:', e instanceof Error ? e.message : e);
        });
        await this.registerSlashCommands(token, client.user!.id).catch((e) => {
          console.error('[Eirlies Bot] Slash command sync warning:', e instanceof Error ? e.message : e);
        });

        resolve();
      });

      client.on('error', (err) => {
        console.error('[Eirlies Bot] Client error:', err.message);
        this.lastError = err.message;
      });

      client.on('messageCreate', (msg) => {
        void this.handleMessage(msg);
      });

      client.on('interactionCreate', (interaction) => {
        void this.handleInteraction(interaction);
      });

      client.login(token).catch(reject);
    });

    await readyPromise;
  }

  public async syncApplicationEmojis(): Promise<SyncedEmojiRecord[]> {
    if (this.syncingPromise) return this.syncingPromise;

    this.syncingPromise = (async () => {
      const client = this.client;
      if (!client || !client.isReady() || !client.application) {
        return EIRLIES_HELP_EMOJIS.map((spec) => this.syncedEmojis.get(spec.key)!);
      }

      await client.application.fetch();
      const existing = await client.application.emojis.fetch();

      for (const spec of EIRLIES_HELP_EMOJIS) {
        let matched = existing.find(
          (e) =>
            e.name?.toLowerCase() === spec.discordName.toLowerCase() ||
            e.name?.toLowerCase() === `ani_${spec.key}`
        );

        if (!matched) {
          const iconPath = path.resolve(CATEGORY_ICONS_DIR, spec.iconFile);
          if (iconPath.startsWith(CATEGORY_ICONS_DIR + path.sep)) {
            try {
              const buffer = await fs.readFile(iconPath);
              matched = await client.application.emojis.create({
                attachment: buffer,
                name: spec.discordName,
              });
              console.log(`[Eirlies Bot] Uploaded App Emoji <:${matched.name}:${matched.id}>`);
            } catch (uploadErr) {
              console.warn(
                `[Eirlies Bot] Could not upload ${spec.discordName}:`,
                uploadErr instanceof Error ? uploadErr.message : uploadErr
              );
            }
          }
        }

        if (matched && matched.id && matched.name) {
          const prefix = matched.animated ? 'a' : '';
          this.syncedEmojis.set(spec.key, {
            key: spec.key,
            label: spec.label,
            discordName: matched.name,
            publicUrl: spec.publicUrl,
            discordId: matched.id,
            markup: `<${prefix}:${matched.name}:${matched.id}>`,
            cdnUrl: matched.imageURL({ size: 64 }),
            status: 'synced',
          });
        } else {
          this.syncedEmojis.set(spec.key, {
            key: spec.key,
            label: spec.label,
            discordName: spec.discordName,
            publicUrl: spec.publicUrl,
            discordId: null,
            markup: spec.fallbackUnicode,
            cdnUrl: null,
            status: 'fallback',
          });
        }
      }

      this.lastSyncedAt = new Date().toISOString();
      const syncedCount = Array.from(this.syncedEmojis.values()).filter(
        (e) => e.status === 'synced'
      ).length;
      console.log(
        `[Eirlies Bot] Emoji sync complete: ${syncedCount}/${EIRLIES_HELP_EMOJIS.length} Discord App Emojis active.`
      );
      return EIRLIES_HELP_EMOJIS.map((spec) => this.syncedEmojis.get(spec.key)!);
    })();

    try {
      return await this.syncingPromise;
    } finally {
      this.syncingPromise = null;
    }
  }

  private async registerSlashCommands(token: string, clientId: string): Promise<void> {
    const commands = [
      new SlashCommandBuilder()
        .setName('help')
        .setDescription('Open the Eirlies interactive module help menu'),
      new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Check Eirlies gateway latency and status'),
      new SlashCommandBuilder()
        .setName('antinuke')
        .setDescription('View active Anti-Nuke & Anti-Raid status for this server'),
      new SlashCommandBuilder()
        .setName('automod')
        .setDescription('View active AutoMod filters for this server'),
      new SlashCommandBuilder()
        .setName('upi')
        .setDescription('Generate a direct UPI INR payment link')
        .addStringOption((opt) => opt.setName('upi_id').setDescription('UPI ID (e.g. name@upi)').setRequired(false))
        .addNumberOption((opt) => opt.setName('amount').setDescription('Amount in INR').setRequired(false)),
      new SlashCommandBuilder()
        .setName('ltc')
        .setDescription('Generate a Litecoin payment URI')
        .addStringOption((opt) => opt.setName('address').setDescription('Litecoin address').setRequired(false))
        .addNumberOption((opt) => opt.setName('amount').setDescription('Amount in LTC').setRequired(false)),
    ].map((cmd) => cmd.toJSON());

    const rest = new REST({ version: '10' }).setToken(token);
    await rest.put(Routes.applicationCommands(clientId), { body: commands });
    console.log(`[Eirlies Bot] Registered ${commands.length} global slash commands.`);
  }

  private getPrefixForGuild(guildId?: string | null): string {
    if (!guildId) return '!';
    return this.guildStore.get(guildId)?.prefix || '!';
  }

  private buildMainHelpPayload(guildId?: string | null) {
    const prefix = this.getPrefixForGuild(guildId);
    const totalCommands = COMMAND_CATEGORIES.reduce((sum, cat) => sum + cat.commands.length, 0);
    const lines = buildHelpMenuLines(this.syncedEmojis);

    const embed = new EmbedBuilder()
      .setColor(EIRLIES_PURPLE)
      .setTitle('Eirlies Help Menu')
      .setDescription(
        [
          `• My prefix for this server is \`${prefix}\``,
          `• Type \`${prefix}help [module]\` or choose a module below`,
          `• Active modules: \`${EIRLIES_HELP_EMOJIS.length}\` · Commands: \`${totalCommands}\``,
          '',
          ...lines,
        ].join('\n')
      )
      .addFields({
        name: 'Pro Tip',
        value: 'Explore **Eirlies** Security, AutoMod, Voice Master & Ticket Panels!',
      })
      .setFooter({ text: 'Eirlies Security Bot' })
      .setTimestamp();

    const botAvatar = this.client?.user?.displayAvatarURL({ size: 128 });
    if (botAvatar) {
      embed.setThumbnail(botAvatar);
    }

    const select = new StringSelectMenuBuilder()
      .setCustomId('eirlies_help_module')
      .setPlaceholder('Select a module to see')
      .addOptions(
        EIRLIES_HELP_EMOJIS.map((spec) => {
          const synced = this.syncedEmojis.get(spec.key);
          const opt = new StringSelectMenuOptionBuilder()
            .setLabel(spec.label)
            .setValue(spec.categoryId)
            .setDescription(`View ${spec.label} commands`);
          if (synced?.discordId) {
            opt.setEmoji(synced.discordId);
          } else {
            opt.setEmoji(spec.fallbackUnicode);
          }
          return opt;
        })
      );

    const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select);
    return { embeds: [embed], components: [row] };
  }

  private buildModuleDetailEmbed(categoryId: string, guildId?: string | null): EmbedBuilder {
    const prefix = this.getPrefixForGuild(guildId);
    const spec = EIRLIES_HELP_EMOJIS.find((e) => e.categoryId === categoryId);
    const category = COMMAND_CATEGORIES.find((c) => c.id === categoryId);
    const emoji = spec ? resolveDiscordEmojiMarkup(spec.key, this.syncedEmojis) : '📋';

    const commandsList = category?.commands ?? [];
    const lines =
      commandsList.length > 0
        ? commandsList.map(
            (cmd) =>
              `\`${cmd.usage.replace(/^!/, prefix)}\`\n${cmd.description} *(${cmd.permission})*`
          )
        : [`Use \`${prefix}help\` to browse all Eirlies modules.`];

    return new EmbedBuilder()
      .setColor(EIRLIES_PURPLE)
      .setTitle(`${emoji}  Eirlies — ${category?.title ?? spec?.label ?? 'Module'}`)
      .setDescription(
        [category?.summary ?? '', '', ...lines].filter(Boolean).join('\n')
      )
      .setFooter({ text: `Eirlies Bot · Prefix: ${prefix}` })
      .setTimestamp();
  }

  private async handleMessage(message: Message): Promise<void> {
    if (message.author.bot) return;

    const guildRecord = message.guildId ? this.guildStore.get(message.guildId) : undefined;
    const prefix = guildRecord?.prefix || '!';

    // Run live AutoMod inspection on non-command messages if configured
    if (guildRecord && !message.content.startsWith(prefix)) {
      const result = evaluateAutoModMessage(message.content, guildRecord.automod, 1);
      if (result.flagged) {
        const triggerSummary = result.triggers.map((t) => `${t.label} (${t.punishment})`).join(', ');
        guildRecord.auditLog.unshift({
          id: `log-am-${Date.now()}`,
          timestamp: new Date().toTimeString().slice(0, 8),
          module: 'AutoMod',
          action: `Flagged message from ${message.author.tag}: ${triggerSummary}`,
          actor: 'Eirlies AutoMod',
          severity: 'warning',
        });
        if (guildRecord.auditLog.length > 30) guildRecord.auditLog.length = 30;
      }
      return;
    }

    const botMention = this.client?.user ? `<@${this.client.user.id}>` : '';
    const botMentionNick = this.client?.user ? `<@!${this.client.user.id}>` : '';
    let usedPrefix = '';
    if (message.content.startsWith(prefix)) usedPrefix = prefix;
    else if (botMention && message.content.startsWith(botMention)) usedPrefix = botMention;
    else if (botMentionNick && message.content.startsWith(botMentionNick)) usedPrefix = botMentionNick;
    else return;

    const args = message.content.slice(usedPrefix.length).trim().split(/\s+/);
    const cmd = args.shift()?.toLowerCase();
    if (!cmd) return;

    try {
      if (cmd === 'help' || cmd === 'h') {
        const query = args.join('-').toLowerCase();
        if (query) {
          const matched = COMMAND_CATEGORIES.find(
            (c) => c.id === query || c.title.toLowerCase().includes(args.join(' ').toLowerCase())
          );
          if (matched) {
            await message.reply({ embeds: [this.buildModuleDetailEmbed(matched.id, message.guildId)] });
            return;
          }
        }
        await message.reply(this.buildMainHelpPayload(message.guildId));
      } else if (cmd === 'ping') {
        const ping = Math.round(this.client?.ws.ping ?? 0);
        await message.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(EIRLIES_PURPLE)
              .setTitle('Eirlies Latency')
              .setDescription(`Gateway Ping: \`${ping}ms\` · Online across \`${this.client?.guilds.cache.size ?? 0}\` servers.`),
          ],
        });
      } else if (cmd === 'antinuke' || cmd === 'an') {
        const an = guildRecord?.antinuke;
        const secEmoji = resolveDiscordEmojiMarkup('security', this.syncedEmojis);
        await message.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(EIRLIES_PURPLE)
              .setTitle(`${secEmoji} Eirlies Anti-Nuke Status`)
              .setDescription(
                an
                  ? `Status: **${an.enabled ? 'Enabled' : 'Disabled'}**\nPunishment: \`${an.punishment}\`\nStrict Mode: **${an.strictMode ? 'On' : 'Off'}**\nAnti-Raid Threshold: \`${an.antiRaidThreshold} joins / 10s\``
                  : 'Anti-Nuke protection is active with default settings.'
              ),
          ],
        });
      } else if (cmd === 'automod') {
        const am = guildRecord?.automod;
        const amEmoji = resolveDiscordEmojiMarkup('automod', this.syncedEmojis);
        await message.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(EIRLIES_PURPLE)
              .setTitle(`${amEmoji} Eirlies AutoMod Status`)
              .setDescription(
                am
                  ? `Anti-Spam: **${am.antispam ? 'On' : 'Off'}**\nAnti-Link: **${am.antilink ? 'On' : 'Off'}**\nAnti-Word: **${am.antiword ? 'On' : 'Off'}** (${am.badwords.length} blocked terms)`
                  : 'AutoMod is ready.'
              ),
          ],
        });
      } else if (cmd === 'upi') {
        const candidateId = args[0] && isValidUpiId(args[0]) ? args[0] : guildRecord?.payments.upiId || '';
        const amountArg = args[0] && isValidUpiId(args[0]) ? Number(args[1]) : Number(args[0]);
        if (!isValidUpiId(candidateId)) {
          await message.reply(`Provide a valid UPI ID (example: \`${prefix}upi merchant@upi 250\`).`);
          return;
        }
        const uri = generateUpiUri(
          candidateId,
          Number.isFinite(amountArg) && amountArg > 0 ? amountArg : undefined,
          guildRecord?.payments.upiPayeeName
        );
        const payEmoji = resolveDiscordEmojiMarkup('payments', this.syncedEmojis);
        await message.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(EIRLIES_PURPLE)
              .setTitle(`${payEmoji} Eirlies UPI Payment`)
              .setDescription(`**UPI ID:** \`${candidateId}\`\n**Payment URI:**\n\`\`\`\n${uri}\n\`\`\``),
          ],
        });
      } else if (cmd === 'ltc') {
        const candidateAddr =
          args[0] && isValidLtcAddress(args[0]) ? args[0] : guildRecord?.payments.ltcAddress || '';
        const amountArg = args[0] && isValidLtcAddress(args[0]) ? Number(args[1]) : Number(args[0]);
        if (!isValidLtcAddress(candidateAddr)) {
          await message.reply(`Provide a valid Litecoin address (example: \`${prefix}ltc ltc1q... 0.25\`).`);
          return;
        }
        const uri = generateLtcUri(
          candidateAddr,
          Number.isFinite(amountArg) && amountArg > 0 ? amountArg : undefined
        );
        const payEmoji = resolveDiscordEmojiMarkup('payments', this.syncedEmojis);
        await message.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(EIRLIES_PURPLE)
              .setTitle(`${payEmoji} Eirlies Litecoin Payment`)
              .setDescription(`**Address:** \`${candidateAddr}\`\n**LTC URI:**\n\`\`\`\n${uri}\n\`\`\``),
          ],
        });
      }
    } catch (err) {
      console.error('[Eirlies Bot] Command error:', err instanceof Error ? err.message : err);
    }
  }

  private async handleInteraction(interaction: Interaction): Promise<void> {
    try {
      if (interaction.isStringSelectMenu() && interaction.customId === 'eirlies_help_module') {
        const selectedCategoryId = interaction.values[0];
        const detailEmbed = this.buildModuleDetailEmbed(selectedCategoryId, interaction.guildId);
        await interaction.update({ embeds: [detailEmbed] });
        return;
      }

      if (!interaction.isChatInputCommand()) return;

      const guildRecord = interaction.guildId ? this.guildStore.get(interaction.guildId) : undefined;

      if (interaction.commandName === 'help') {
        await interaction.reply(this.buildMainHelpPayload(interaction.guildId));
      } else if (interaction.commandName === 'ping') {
        const ping = Math.round(this.client?.ws.ping ?? 0);
        await interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(EIRLIES_PURPLE)
              .setTitle('Eirlies Latency')
              .setDescription(`Gateway Ping: \`${ping}ms\` · Online across \`${this.client?.guilds.cache.size ?? 0}\` servers.`),
          ],
        });
      } else if (interaction.commandName === 'antinuke') {
        const an = guildRecord?.antinuke;
        const secEmoji = resolveDiscordEmojiMarkup('security', this.syncedEmojis);
        await interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(EIRLIES_PURPLE)
              .setTitle(`${secEmoji} Eirlies Anti-Nuke Status`)
              .setDescription(
                an
                  ? `Status: **${an.enabled ? 'Enabled' : 'Disabled'}**\nPunishment: \`${an.punishment}\`\nStrict Mode: **${an.strictMode ? 'On' : 'Off'}**`
                  : 'Anti-Nuke protection is enabled.'
              ),
          ],
        });
      } else if (interaction.commandName === 'automod') {
        const am = guildRecord?.automod;
        const amEmoji = resolveDiscordEmojiMarkup('automod', this.syncedEmojis);
        await interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(EIRLIES_PURPLE)
              .setTitle(`${amEmoji} Eirlies AutoMod Status`)
              .setDescription(
                am
                  ? `Anti-Spam: **${am.antispam ? 'On' : 'Off'}**\nAnti-Link: **${am.antilink ? 'On' : 'Off'}**\nAnti-Word: **${am.antiword ? 'On' : 'Off'}**`
                  : 'AutoMod is active.'
              ),
          ],
        });
      } else if (interaction.commandName === 'upi') {
        const upiId = interaction.options.getString('upi_id') || guildRecord?.payments.upiId || '';
        const amount = interaction.options.getNumber('amount') ?? undefined;
        if (!isValidUpiId(upiId)) {
          await interaction.reply({ content: 'Provide a valid UPI ID (e.g. `merchant@upi`).', ephemeral: true });
          return;
        }
        const uri = generateUpiUri(upiId, amount, guildRecord?.payments.upiPayeeName);
        await interaction.reply({ content: `**UPI Payment Link:**\n\`\`\`\n${uri}\n\`\`\`` });
      } else if (interaction.commandName === 'ltc') {
        const addr = interaction.options.getString('address') || guildRecord?.payments.ltcAddress || '';
        const amount = interaction.options.getNumber('amount') ?? undefined;
        if (!isValidLtcAddress(addr)) {
          await interaction.reply({ content: 'Provide a valid Litecoin address.', ephemeral: true });
          return;
        }
        const uri = generateLtcUri(addr, amount);
        await interaction.reply({ content: `**Litecoin Payment URI:**\n\`\`\`\n${uri}\n\`\`\`` });
      }
    } catch (err) {
      console.error('[Eirlies Bot] Interaction error:', err instanceof Error ? err.message : err);
    }
  }
}

let singletonBot: EirliesDiscordBot | null = null;

export function initEirliesDiscordBot(guildStore: Map<string, GuildRecord>): EirliesDiscordBot {
  if (!singletonBot) {
    singletonBot = new EirliesDiscordBot(guildStore);
    void singletonBot.start();
  }
  return singletonBot;
}
