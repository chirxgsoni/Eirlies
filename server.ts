import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  evaluateAutoModMessage,
  isValidLtcAddress,
  isValidUpiId,
  parseHexColor,
} from './src/shared/botLogic';
import { COMMAND_CATEGORIES, createInitialGuilds, J2C_ACTIONS } from './src/shared/seedData';
import type { AuditLogEntry, GuildRecord } from './src/shared/types';
import { initEirliesDiscordBot } from './src/server/discordBot';
import { runSignedInteractionSelfTest, verifyDiscordSignature } from './src/server/discordCrypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';

// In-memory store seeded with Eirlies Bot server configurations
const guildStore = new Map<string, GuildRecord>();
for (const guild of createInitialGuilds()) {
  guildStore.set(guild.id, guild);
}

function nowTimeLabel(): string {
  return new Date().toTimeString().slice(0, 8);
}

function appendAudit(
  guild: GuildRecord,
  module: AuditLogEntry['module'],
  action: string,
  severity: AuditLogEntry['severity'] = 'info'
) {
  guild.auditLog.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowTimeLabel(),
    module,
    action,
    actor: 'Console Operator',
    severity,
  });
  if (guild.auditLog.length > 30) {
    guild.auditLog.length = 30;
  }
}

async function startServer() {
  const app = express();

  // Discord Interactions Webhook Endpoint (requires raw body for Ed25519 verification)
  app.post('/api/interactions', express.raw({ type: '*/*' }), (req, res) => {
    const signature = req.header('X-Signature-Ed25519') ?? '';
    const timestamp = req.header('X-Signature-Timestamp') ?? '';
    const publicKeyHex = process.env.DISCORD_PUBLIC_KEY ?? '';
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(String(req.body ?? ''), 'utf8');

    if (!signature || !timestamp) {
      return res.status(401).json({ error: 'Missing Discord signature headers' });
    }

    if (!verifyDiscordSignature(publicKeyHex, signature, timestamp, rawBody)) {
      return res.status(401).json({ error: 'Invalid request signature' });
    }

    let data: { type?: number; data?: { name?: string } };
    try {
      data = JSON.parse(rawBody.toString('utf8'));
    } catch {
      return res.status(400).json({ error: 'Invalid JSON payload' });
    }

    if (data.type === 1) {
      return res.json({ type: 1 });
    }

    return res.json({
      type: 4,
      data: {
        content: `Interaction received${data.data?.name ? `: /${data.data.name}` : ''}`,
      },
    });
  });

  app.use(express.json({ limit: '1mb' }));

  const discordBot = initEirliesDiscordBot(guildStore);

  app.get('/api/bot/status', (_req, res) => {
    res.json(discordBot.getStatus());
  });

  app.post('/api/bot/sync-emojis', async (_req, res) => {
    try {
      await discordBot.syncApplicationEmojis();
      res.json(discordBot.getStatus());
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to synchronize Discord Application Emojis',
      });
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      runtime: `Node.js ${process.version}`,
      port: PORT,
      guildsCount: guildStore.size,
      envConfigured: {
        discordToken: Boolean(process.env.DISCORD_TOKEN),
        discordPublicKey: Boolean(
          process.env.DISCORD_PUBLIC_KEY &&
            process.env.DISCORD_PUBLIC_KEY !== 'your_discord_application_public_key_here'
        ),
        ownerId: Boolean(process.env.OWNER_ID),
      },
    });
  });

  app.get('/api/catalog', (_req, res) => {
    res.json({
      categories: COMMAND_CATEGORIES,
      j2cActions: J2C_ACTIONS,
    });
  });

  app.get('/api/guilds', (_req, res) => {
    res.json(Array.from(guildStore.values()));
  });

  app.patch('/api/guilds/:id/branding', (req, res) => {
    const guild = guildStore.get(req.params.id);
    if (!guild) return res.status(404).json({ error: 'Guild not found' });

    const { prefix, nickname, description, accentColor } = req.body ?? {};
    if (typeof prefix === 'string') {
      const cleanPrefix = prefix.trim();
      if (!cleanPrefix || cleanPrefix.length > 5) {
        return res.status(400).json({ error: 'Prefix must be 1 to 5 characters' });
      }
      guild.prefix = cleanPrefix;
    }
    if (typeof nickname === 'string') {
      guild.branding.nickname = nickname.trim().slice(0, 32) || 'Eirlies';
    }
    if (typeof description === 'string') {
      guild.branding.description = description.trim().slice(0, 300);
    }
    if (typeof accentColor === 'string') {
      guild.branding.accentColor = parseHexColor(accentColor);
    }

    appendAudit(
      guild,
      'Branding',
      `Updated server prefix to "${guild.prefix}" and nickname to "${guild.branding.nickname}"`
    );
    return res.json(guild);
  });

  app.patch('/api/guilds/:id/antinuke', (req, res) => {
    const guild = guildStore.get(req.params.id);
    if (!guild) return res.status(404).json({ error: 'Guild not found' });

    const body = req.body ?? {};
    const an = guild.antinuke;

    if (typeof body.enabled === 'boolean') an.enabled = body.enabled;
    if (typeof body.logChannelId === 'string') an.logChannelId = body.logChannelId.trim();
    if (body.punishment === 'ban' || body.punishment === 'kick' || body.punishment === 'strip') {
      an.punishment = body.punishment;
    }
    if (typeof body.antiRaidEnabled === 'boolean') an.antiRaidEnabled = body.antiRaidEnabled;
    if (typeof body.antiRaidThreshold === 'number' && body.antiRaidThreshold >= 2 && body.antiRaidThreshold <= 100) {
      an.antiRaidThreshold = Math.round(body.antiRaidThreshold);
    }
    if (typeof body.strictMode === 'boolean') an.strictMode = body.strictMode;
    if (typeof body.antiRaidAgeLimit === 'number' && body.antiRaidAgeLimit >= 0 && body.antiRaidAgeLimit <= 365) {
      an.antiRaidAgeLimit = Math.round(body.antiRaidAgeLimit);
    }
    if (typeof body.antiRaidLockdown === 'boolean') an.antiRaidLockdown = body.antiRaidLockdown;
    if (typeof body.antiRaidVerification === 'boolean') an.antiRaidVerification = body.antiRaidVerification;
    if (body.antiRaidAction === 'kick' || body.antiRaidAction === 'ban' || body.antiRaidAction === 'timeout') {
      an.antiRaidAction = body.antiRaidAction;
    }
    if (typeof body.antiRaidAvatarCheck === 'boolean') an.antiRaidAvatarCheck = body.antiRaidAvatarCheck;
    if (typeof body.antiRaidDeleteInvites === 'boolean') an.antiRaidDeleteInvites = body.antiRaidDeleteInvites;
    if (Array.isArray(body.owners)) {
      an.owners = body.owners.map((v: unknown) => String(v).trim()).filter(Boolean);
    }
    if (Array.isArray(body.whitelistUsers)) {
      an.whitelistUsers = body.whitelistUsers.map((v: unknown) => String(v).trim()).filter(Boolean);
    }
    if (Array.isArray(body.whitelistRoles)) {
      an.whitelistRoles = body.whitelistRoles.map((v: unknown) => String(v).trim()).filter(Boolean);
    }
    if (typeof body.panicActive === 'boolean') {
      an.panicActive = body.panicActive;
    }

    appendAudit(
      guild,
      'Anti-Nuke',
      an.panicActive
        ? 'Activated Panic Lockdown across server channels and invites'
        : `Saved Anti-Nuke settings (${an.enabled ? 'Enabled' : 'Disabled'}, punishment: ${an.punishment})`,
      an.panicActive ? 'alert' : 'info'
    );
    return res.json(guild);
  });

  app.patch('/api/guilds/:id/automod', (req, res) => {
    const guild = guildStore.get(req.params.id);
    if (!guild) return res.status(404).json({ error: 'Guild not found' });

    const body = req.body ?? {};
    const am = guild.automod;

    if (typeof body.antispam === 'boolean') am.antispam = body.antispam;
    if (typeof body.antilink === 'boolean') am.antilink = body.antilink;
    if (typeof body.antiword === 'boolean') am.antiword = body.antiword;
    if (typeof body.spamMaxMessages === 'number' && body.spamMaxMessages >= 2 && body.spamMaxMessages <= 50) {
      am.spamMaxMessages = Math.round(body.spamMaxMessages);
    }
    if (typeof body.spamInterval === 'number' && body.spamInterval >= 1 && body.spamInterval <= 60) {
      am.spamInterval = Math.round(body.spamInterval);
    }
    if (Array.isArray(body.badwords)) {
      am.badwords = Array.from(
        new Set(body.badwords.map((w: unknown) => String(w).trim().toLowerCase()).filter(Boolean))
      );
    }
    if (body.punishments && typeof body.punishments === 'object') {
      const valid = new Set(['delete', 'warn', 'mute', 'kick']);
      for (const mod of ['antispam', 'antilink', 'antiword'] as const) {
        if (valid.has(body.punishments[mod])) {
          am.punishments[mod] = body.punishments[mod];
        }
      }
    }
    if (typeof body.muteDurationSeconds === 'number' && body.muteDurationSeconds >= 30) {
      am.muteDurationSeconds = Math.round(body.muteDurationSeconds);
    }

    appendAudit(
      guild,
      'AutoMod',
      `Updated AutoMod filters (Spam: ${am.antispam ? 'On' : 'Off'}, Link: ${am.antilink ? 'On' : 'Off'}, Word: ${am.antiword ? 'On' : 'Off'})`
    );
    return res.json(guild);
  });

  app.post('/api/guilds/:id/automod/test', (req, res) => {
    const guild = guildStore.get(req.params.id);
    if (!guild) return res.status(404).json({ error: 'Guild not found' });

    const content = typeof req.body?.content === 'string' ? req.body.content : '';
    const recentMessageCount =
      typeof req.body?.recentMessageCount === 'number' ? req.body.recentMessageCount : 1;

    if (!content.trim()) {
      return res.status(400).json({ error: 'Enter a sample message to inspect' });
    }

    const result = evaluateAutoModMessage(content, guild.automod, recentMessageCount);
    return res.json(result);
  });

  app.post('/api/guilds/:id/tickets', (req, res) => {
    const guild = guildStore.get(req.params.id);
    if (!guild) return res.status(404).json({ error: 'Guild not found' });

    const { panelName, categoryId, supportRoleId, transcriptChannelId, welcomeTitle, welcomeDescription } =
      req.body ?? {};
    if (typeof panelName !== 'string' || !panelName.trim()) {
      return res.status(400).json({ error: 'Panel name is required' });
    }

    guild.ticketPanels.push({
      id: `panel-${Date.now()}`,
      panelName: panelName.trim(),
      categoryId: String(categoryId || '1509644658232262710').trim(),
      supportRoles: supportRoleId ? [String(supportRoleId).trim()] : [],
      transcriptChannelId: String(transcriptChannelId || '1509644658232262799').trim(),
      destinationChannelId: '1509644658232262712',
      welcomeTitle: String(welcomeTitle || 'Support Ticket Opened').trim(),
      welcomeDescription: String(
        welcomeDescription || 'Welcome {user.mention} to {guild.name}. Our staff team will assist you shortly.'
      ).trim(),
      options: [
        { id: `opt-${Date.now()}-1`, label: 'General Support', description: 'Open a new private support thread.' },
      ],
      openTicketsCount: 0,
    });

    appendAudit(guild, 'Tickets', `Created ticket panel "${panelName.trim()}"`);
    return res.status(201).json(guild);
  });

  app.delete('/api/guilds/:id/tickets/:panelId', (req, res) => {
    const guild = guildStore.get(req.params.id);
    if (!guild) return res.status(404).json({ error: 'Guild not found' });

    const before = guild.ticketPanels.length;
    guild.ticketPanels = guild.ticketPanels.filter((p) => p.id !== req.params.panelId);
    if (guild.ticketPanels.length === before) {
      return res.status(404).json({ error: 'Ticket panel not found' });
    }
    appendAudit(guild, 'Tickets', `Removed ticket panel ${req.params.panelId}`);
    return res.json(guild);
  });

  app.patch('/api/guilds/:id/payments', (req, res) => {
    const guild = guildStore.get(req.params.id);
    if (!guild) return res.status(404).json({ error: 'Guild not found' });

    const { upiId, upiPayeeName, ltcAddress, ltcLabel } = req.body ?? {};
    const cleanUpi = typeof upiId === 'string' ? upiId.trim() : guild.payments.upiId;
    const cleanLtc = typeof ltcAddress === 'string' ? ltcAddress.trim() : guild.payments.ltcAddress;

    if (cleanUpi && !isValidUpiId(cleanUpi)) {
      return res.status(400).json({ error: 'Invalid UPI ID format (expected name@bank)' });
    }
    if (cleanLtc && !isValidLtcAddress(cleanLtc)) {
      return res.status(400).json({ error: 'Invalid Litecoin address (must start with L, M, or ltc1)' });
    }

    guild.payments = {
      upiId: cleanUpi,
      upiPayeeName: typeof upiPayeeName === 'string' ? upiPayeeName.trim() : guild.payments.upiPayeeName,
      ltcAddress: cleanLtc,
      ltcLabel: typeof ltcLabel === 'string' ? ltcLabel.trim() : guild.payments.ltcLabel,
    };

    appendAudit(guild, 'Payments', 'Updated guild UPI and Litecoin payment profiles');
    return res.json(guild);
  });

  app.post('/api/guilds/:id/responders', (req, res) => {
    const guild = guildStore.get(req.params.id);
    if (!guild) return res.status(404).json({ error: 'Guild not found' });

    const { trigger, response, matchMode } = req.body ?? {};
    if (typeof trigger !== 'string' || !trigger.trim() || typeof response !== 'string' || !response.trim()) {
      return res.status(400).json({ error: 'Trigger and response text are required' });
    }

    guild.responders.push({
      id: `ar-${Date.now()}`,
      trigger: trigger.trim().toLowerCase(),
      response: response.trim(),
      matchMode: matchMode === 'exact' ? 'exact' : 'contains',
      enabled: true,
    });
    return res.status(201).json(guild);
  });

  app.delete('/api/guilds/:id/responders/:responderId', (req, res) => {
    const guild = guildStore.get(req.params.id);
    if (!guild) return res.status(404).json({ error: 'Guild not found' });

    guild.responders = guild.responders.filter((r) => r.id !== req.params.responderId);
    return res.json(guild);
  });

  app.patch('/api/guilds/:id/voicemaster', (req, res) => {
    const guild = guildStore.get(req.params.id);
    if (!guild) return res.status(404).json({ error: 'Guild not found' });

    const body = req.body ?? {};
    const vm = guild.voiceMaster;
    if (typeof body.enabled === 'boolean') vm.enabled = body.enabled;
    if (typeof body.categoryName === 'string' && body.categoryName.trim()) {
      vm.categoryName = body.categoryName.trim();
    }
    if (typeof body.joinChannelName === 'string' && body.joinChannelName.trim()) {
      vm.joinChannelName = body.joinChannelName.trim();
    }
    if (typeof body.defaultChannelName === 'string' && body.defaultChannelName.trim()) {
      vm.defaultChannelName = body.defaultChannelName.trim();
    }
    if (typeof body.defaultUserLimit === 'number' && body.defaultUserLimit >= 0 && body.defaultUserLimit <= 99) {
      vm.defaultUserLimit = Math.round(body.defaultUserLimit);
    }
    if (typeof body.defaultBitrateKbps === 'number' && body.defaultBitrateKbps >= 8 && body.defaultBitrateKbps <= 384) {
      vm.defaultBitrateKbps = Math.round(body.defaultBitrateKbps);
    }
    if (typeof body.lockedByDefault === 'boolean') vm.lockedByDefault = body.lockedByDefault;
    if (typeof body.hiddenByDefault === 'boolean') vm.hiddenByDefault = body.hiddenByDefault;
    if (typeof body.waitingRoomEnabled === 'boolean') vm.waitingRoomEnabled = body.waitingRoomEnabled;

    appendAudit(guild, 'Voice Master', `Updated Join-to-Create configuration (${vm.enabled ? 'Active' : 'Disabled'})`);
    return res.json(guild);
  });

  app.post('/api/interactions/simulate', (req, res) => {
    const interactionType = req.body?.type === 2 ? 2 : 1;
    const commandName = typeof req.body?.commandName === 'string' ? req.body.commandName : 'antinuke';
    const result = runSignedInteractionSelfTest(interactionType, commandName);
    return res.json(result);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`[Eirlies] Server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Eirlies] Failed to start server:', err);
  process.exit(1);
});
