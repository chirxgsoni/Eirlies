export interface EmojiSpec {
  key: string;
  categoryId: string;
  label: string;
  discordName: string;
  iconFile: string;
  publicUrl: string;
  fallbackUnicode: string;
}

export interface SyncedEmojiRecord {
  key: string;
  label: string;
  discordName: string;
  publicUrl: string;
  discordId: string | null;
  markup: string;
  cdnUrl: string | null;
  status: 'synced' | 'fallback';
}

export const EIRLIES_HELP_EMOJIS: EmojiSpec[] = [
  { key: 'security', categoryId: 'security', label: 'Security', discordName: 'eirlies_security', iconFile: 'security.png', publicUrl: '/icons/categories/security.png', fallbackUnicode: '🛡️' },
  { key: 'permit_commands', categoryId: 'permit-commands', label: 'Permit Commands', discordName: 'eirlies_permit_commands', iconFile: 'permit-commands.png', publicUrl: '/icons/categories/permit-commands.png', fallbackUnicode: '🔑' },
  { key: 'automod', categoryId: 'automod', label: 'Automod', discordName: 'eirlies_automod', iconFile: 'automod.png', publicUrl: '/icons/categories/automod.png', fallbackUnicode: '🤖' },
  { key: 'moderation', categoryId: 'moderation', label: 'Moderation', discordName: 'eirlies_moderation', iconFile: 'moderation.png', publicUrl: '/icons/categories/moderation.png', fallbackUnicode: '🔨' },
  { key: 'general', categoryId: 'general', label: 'General', discordName: 'eirlies_general', iconFile: 'general.png', publicUrl: '/icons/categories/general.png', fallbackUnicode: '📋' },
  { key: 'embed_system', categoryId: 'embed-system', label: 'Embed System', discordName: 'eirlies_embed_system', iconFile: 'embed-system.png', publicUrl: '/icons/categories/embed-system.png', fallbackUnicode: '📝' },
  { key: 'utility', categoryId: 'utility', label: 'Utility', discordName: 'eirlies_utility', iconFile: 'utility.png', publicUrl: '/icons/categories/utility.png', fallbackUnicode: '🛠️' },
  { key: 'automations', categoryId: 'automations', label: 'Automations', discordName: 'eirlies_automations', iconFile: 'automations.png', publicUrl: '/icons/categories/automations.png', fallbackUnicode: '⚡' },
  { key: 'greetings', categoryId: 'greetings', label: 'Greetings', discordName: 'eirlies_greetings', iconFile: 'greetings.png', publicUrl: '/icons/categories/greetings.png', fallbackUnicode: '👋' },
  { key: 'custom_roles', categoryId: 'custom-roles', label: 'CustomRole', discordName: 'eirlies_custom_roles', iconFile: 'custom-roles.png', publicUrl: '/icons/categories/custom-roles.png', fallbackUnicode: '🎭' },
  { key: 'voice_commands', categoryId: 'voice-commands', label: 'Voice Commands', discordName: 'eirlies_voice_commands', iconFile: 'voice-commands.png', publicUrl: '/icons/categories/voice-commands.png', fallbackUnicode: '🔊' },
  { key: 'tickets', categoryId: 'tickets', label: 'Tickets', discordName: 'eirlies_tickets', iconFile: 'tickets.png', publicUrl: '/icons/categories/tickets.png', fallbackUnicode: '🎫' },
  { key: 'logging', categoryId: 'logging', label: 'Logging', discordName: 'eirlies_logging', iconFile: 'logging.png', publicUrl: '/icons/categories/logging.png', fallbackUnicode: '📜' },
  { key: 'voice_master', categoryId: 'voice-master', label: 'Voice Master', discordName: 'eirlies_voice_master', iconFile: 'voice-master.png', publicUrl: '/icons/categories/voice-master.png', fallbackUnicode: '🎙️' },
  { key: 'bot_settings', categoryId: 'bot-settings', label: 'Bot Settings', discordName: 'eirlies_bot_settings', iconFile: 'bot-settings.png', publicUrl: '/icons/categories/bot-settings.png', fallbackUnicode: '⚙️' },
  { key: 'payments', categoryId: 'payments', label: 'Payments', discordName: 'eirlies_payments', iconFile: 'payments.png', publicUrl: '/icons/categories/payments.png', fallbackUnicode: '💳' },
  { key: 'giveaway', categoryId: 'giveaway', label: 'Giveaway', discordName: 'eirlies_giveaway', iconFile: 'giveaway.png', publicUrl: '/icons/categories/giveaway.png', fallbackUnicode: '🎉' },
  { key: 'tracking', categoryId: 'tracking', label: 'Tracking', discordName: 'eirlies_tracking', iconFile: 'tracking.png', publicUrl: '/icons/categories/tracking.png', fallbackUnicode: '📊' },
  { key: 'social', categoryId: 'social', label: 'Social', discordName: 'eirlies_social', iconFile: 'social.png', publicUrl: '/icons/categories/social.png', fallbackUnicode: '💬' },
  { key: 'owner', categoryId: 'owner', label: 'Owner', discordName: 'eirlies_owner', iconFile: 'owner.png', publicUrl: '/icons/categories/owner.png', fallbackUnicode: '👑' },
];

const VALID_CUSTOM_EMOJI_RE = /^<a?:[a-zA-Z0-9_]{2,32}:\d{17,20}>$/;

/**
 * Ensures Discord embeds ALWAYS receive a valid Snowflake emoji (<:name:id>)
 * or a safe Unicode fallback—never raw unrendered shortcodes like :ani_security:.
 */
export function resolveDiscordEmojiMarkup(
  key: string,
  syncedMap: ReadonlyMap<string, SyncedEmojiRecord>
): string {
  const synced = syncedMap.get(key);
  if (synced && VALID_CUSTOM_EMOJI_RE.test(synced.markup)) {
    return synced.markup;
  }
  const spec = EIRLIES_HELP_EMOJIS.find((e) => e.key === key);
  return spec?.fallbackUnicode ?? '•';
}

export function buildHelpMenuLines(syncedMap: ReadonlyMap<string, SyncedEmojiRecord>): string[] {
  return EIRLIES_HELP_EMOJIS.map((spec) => {
    const emoji = resolveDiscordEmojiMarkup(spec.key, syncedMap);
    return `${emoji} » **${spec.label}**`;
  });
}
