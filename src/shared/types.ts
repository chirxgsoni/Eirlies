export type PunishmentType = 'ban' | 'kick' | 'strip';
export type RaidActionType = 'kick' | 'ban' | 'timeout';
export type AutoModModule = 'antispam' | 'antilink' | 'antiword';
export type AutoModPunishment = 'delete' | 'warn' | 'mute' | 'kick';
export type UnicodeFontStyle =
  | 'bold'
  | 'italic'
  | 'bolditalic'
  | 'mono'
  | 'script'
  | 'fraktur'
  | 'double';

export interface AntiNukeConfig {
  enabled: boolean;
  logChannelId: string;
  punishment: PunishmentType;
  antiRaidEnabled: boolean;
  antiRaidThreshold: number;
  strictMode: boolean;
  antiRaidAgeLimit: number;
  antiRaidLockdown: boolean;
  antiRaidVerification: boolean;
  antiRaidAction: RaidActionType;
  antiRaidAvatarCheck: boolean;
  antiRaidDeleteInvites: boolean;
  owners: string[];
  whitelistUsers: string[];
  whitelistRoles: string[];
  panicActive: boolean;
}

export interface AutoModConfig {
  antispam: boolean;
  antilink: boolean;
  antiword: boolean;
  spamMaxMessages: number;
  spamInterval: number;
  badwords: string[];
  punishments: Record<AutoModModule, AutoModPunishment>;
  muteDurationSeconds: number;
}

export interface TicketPanelOption {
  id: string;
  label: string;
  description: string;
}

export interface TicketPanel {
  id: string;
  panelName: string;
  categoryId: string;
  supportRoles: string[];
  transcriptChannelId: string;
  destinationChannelId: string;
  welcomeTitle: string;
  welcomeDescription: string;
  options: TicketPanelOption[];
  openTicketsCount: number;
}

export interface PaymentProfile {
  upiId: string;
  upiPayeeName: string;
  ltcAddress: string;
  ltcLabel: string;
}

export interface AutoResponder {
  id: string;
  trigger: string;
  response: string;
  matchMode: 'exact' | 'contains';
  enabled: boolean;
}

export interface VoiceMasterConfig {
  enabled: boolean;
  categoryName: string;
  joinChannelName: string;
  defaultChannelName: string;
  defaultUserLimit: number;
  defaultBitrateKbps: number;
  lockedByDefault: boolean;
  hiddenByDefault: boolean;
  waitingRoomEnabled: boolean;
}

export interface GuildBranding {
  nickname: string;
  description: string;
  accentColor: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  module: 'Anti-Nuke' | 'AutoMod' | 'Tickets' | 'Voice Master' | 'Branding' | 'Payments';
  action: string;
  actor: string;
  severity: 'info' | 'warning' | 'alert';
}

export interface GuildRecord {
  id: string;
  name: string;
  memberCount: number;
  prefix: string;
  branding: GuildBranding;
  antinuke: AntiNukeConfig;
  automod: AutoModConfig;
  ticketPanels: TicketPanel[];
  payments: PaymentProfile;
  responders: AutoResponder[];
  voiceMaster: VoiceMasterConfig;
  auditLog: AuditLogEntry[];
}

export interface EmbedDraft {
  authorName: string;
  title: string;
  description: string;
  color: string;
  footerText: string;
  timestamp: boolean;
  fields: Array<{
    id: string;
    name: string;
    value: string;
    inline: boolean;
  }>;
}

export interface FormatContext {
  userName: string;
  userId: string;
  guildName: string;
  guildId: string;
  memberCount: number;
}

export interface AutoModEvalTrigger {
  module: AutoModModule;
  label: string;
  detail: string;
  punishment: AutoModPunishment;
}

export interface AutoModEvalResult {
  flagged: boolean;
  originalText: string;
  normalizedText: string;
  triggers: AutoModEvalTrigger[];
}

export interface CommandEntry {
  name: string;
  usage: string;
  description: string;
  permission: string;
}

export interface CommandCategory {
  id: string;
  title: string;
  icon: string;
  summary: string;
  commands: CommandEntry[];
}

export interface J2CActionSpec {
  id: string;
  label: string;
  icon: string;
  description: string;
  command: string;
}
