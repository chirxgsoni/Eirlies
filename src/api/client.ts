import type {
  AntiNukeConfig,
  AutoModConfig,
  AutoModEvalResult,
  CommandCategory,
  GuildRecord,
  J2CActionSpec,
  PaymentProfile,
  VoiceMasterConfig,
} from '../shared/types';
import type { SyncedEmojiRecord } from '../shared/emojiCatalog';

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

export interface HealthInfo {
  status: string;
  runtime: string;
  port: number;
  guildsCount: number;
  envConfigured: {
    discordToken: boolean;
    discordPublicKey: boolean;
    ownerId: boolean;
  };
}

export interface SignedTestResponse {
  verified: boolean;
  tamperedRejected: boolean;
  timestamp: string;
  publicKeyPreview: string;
  responsePayload: { type: number; data?: { content: string } };
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getHealth: () => request<HealthInfo>('/api/health'),
  getBotStatus: () => request<LiveBotStatus>('/api/bot/status'),
  syncBotEmojis: () => request<LiveBotStatus>('/api/bot/sync-emojis', { method: 'POST' }),
  getCatalog: () =>
    request<{ categories: CommandCategory[]; j2cActions: J2CActionSpec[] }>('/api/catalog'),
  getGuilds: () => request<GuildRecord[]>('/api/guilds'),

  updateBranding: (
    guildId: string,
    payload: { prefix: string; nickname: string; description: string; accentColor: string }
  ) =>
    request<GuildRecord>(`/api/guilds/${guildId}/branding`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateAntiNuke: (guildId: string, payload: Partial<AntiNukeConfig>) =>
    request<GuildRecord>(`/api/guilds/${guildId}/antinuke`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateAutoMod: (guildId: string, payload: Partial<AutoModConfig>) =>
    request<GuildRecord>(`/api/guilds/${guildId}/automod`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  testAutoMod: (guildId: string, content: string, recentMessageCount: number) =>
    request<AutoModEvalResult>(`/api/guilds/${guildId}/automod/test`, {
      method: 'POST',
      body: JSON.stringify({ content, recentMessageCount }),
    }),

  createTicketPanel: (
    guildId: string,
    payload: {
      panelName: string;
      categoryId: string;
      supportRoleId: string;
      transcriptChannelId: string;
      welcomeTitle: string;
      welcomeDescription: string;
    }
  ) =>
    request<GuildRecord>(`/api/guilds/${guildId}/tickets`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteTicketPanel: (guildId: string, panelId: string) =>
    request<GuildRecord>(`/api/guilds/${guildId}/tickets/${panelId}`, {
      method: 'DELETE',
    }),

  updatePayments: (guildId: string, payload: PaymentProfile) =>
    request<GuildRecord>(`/api/guilds/${guildId}/payments`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  createResponder: (
    guildId: string,
    payload: { trigger: string; response: string; matchMode: 'exact' | 'contains' }
  ) =>
    request<GuildRecord>(`/api/guilds/${guildId}/responders`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteResponder: (guildId: string, responderId: string) =>
    request<GuildRecord>(`/api/guilds/${guildId}/responders/${responderId}`, {
      method: 'DELETE',
    }),

  updateVoiceMaster: (guildId: string, payload: Partial<VoiceMasterConfig>) =>
    request<GuildRecord>(`/api/guilds/${guildId}/voicemaster`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  simulateInteraction: (type: 1 | 2, commandName?: string) =>
    request<SignedTestResponse>('/api/interactions/simulate', {
      method: 'POST',
      body: JSON.stringify({ type, commandName }),
    }),
};
