import { useEffect, useState } from 'react';
import {
  FileCode2,
  LayoutDashboard,
  Menu,
  Mic,
  Shield,
  SlidersHorizontal,
  Terminal,
  Wallet,
  X,
} from 'lucide-react';
import { api, type HealthInfo, type LiveBotStatus } from './api/client';
import { AutoModSection } from './components/AutoModSection';
import { CommandsAndWebhookSection } from './components/CommandsAndWebhookSection';
import { EmbedBuilderSection } from './components/EmbedBuilderSection';
import { OverviewSection } from './components/OverviewSection';
import { PaymentsAndRespondersSection } from './components/PaymentsAndRespondersSection';
import { SecuritySection } from './components/SecuritySection';
import { VoiceAndTicketsSection } from './components/VoiceAndTicketsSection';
import type { CommandCategory, GuildRecord, J2CActionSpec } from './shared/types';

type NavSection =
  | 'overview'
  | 'security'
  | 'automod'
  | 'voice-tickets'
  | 'embeds'
  | 'payments'
  | 'commands';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'security', label: 'Anti-Nuke & Raid', icon: Shield },
  { id: 'automod', label: 'AutoMod Engine', icon: SlidersHorizontal },
  { id: 'voice-tickets', label: 'Voice & Tickets', icon: Mic },
  { id: 'embeds', label: 'Embed Builder', icon: FileCode2 },
  { id: 'payments', label: 'Payments & Rules', icon: Wallet },
  { id: 'commands', label: 'Commands & API', icon: Terminal },
];

export default function App() {
  const [guilds, setGuilds] = useState<GuildRecord[]>([]);
  const [selectedGuildId, setSelectedGuildId] = useState<string>('');
  const [categories, setCategories] = useState<CommandCategory[]>([]);
  const [j2cActions, setJ2cActions] = useState<J2CActionSpec[]>([]);
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [botStatus, setBotStatus] = useState<LiveBotStatus | null>(null);
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  function showNotice(kind: 'success' | 'error', text: string) {
    setNotice({ kind, text });
  }

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        const [guildList, catalog, healthRes, liveBotRes] = await Promise.all([
          api.getGuilds(),
          api.getCatalog(),
          api.getHealth(),
          api.getBotStatus().catch(() => null),
        ]);
        if (!active) return;
        setGuilds(guildList);
        if (guildList.length > 0) {
          setSelectedGuildId(guildList[0].id);
        }
        setCategories(catalog.categories);
        setJ2cActions(catalog.j2cActions);
        setHealth(healthRes);
        setBotStatus(liveBotRes);
      } catch (err) {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to reach bot API.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (botStatus?.state !== 'connecting') return;
    let active = true;
    const timer = setInterval(async () => {
      try {
        const next = await api.getBotStatus();
        if (!active) return;
        setBotStatus(next);
        if (next.state === 'online') {
          const updatedGuilds = await api.getGuilds();
          if (active) setGuilds(updatedGuilds);
        }
      } catch {
        // ignore transient poll error
      }
    }, 2500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [botStatus?.state]);

  const currentGuild = guilds.find((g) => g.id === selectedGuildId) ?? guilds[0] ?? null;

  function handleGuildUpdated(updated: GuildRecord, message: string) {
    setGuilds((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
    showNotice('success', message);
  }

  const activeNavMeta = NAV_ITEMS.find((item) => item.id === activeNav) ?? NAV_ITEMS[0];

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 h-16 flex items-center justify-between border-b border-[#262C38]">
        <span className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          Eirlies
        </span>
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-2 text-[#9CA3AF] hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Guild Selector */}
      <div className="p-4 border-b border-[#262C38]">
        <label htmlFor="guild-switcher" className="block text-xs text-[#9CA3AF] mb-1.5">
          Active Discord Server
        </label>
        <select
          id="guild-switcher"
          value={currentGuild?.id ?? ''}
          onChange={(e) => setSelectedGuildId(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white"
        >
          {guilds.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Primary" className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                setActiveNav(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-[#5865F2] text-white'
                  : 'text-[#9CA3AF] hover:text-white hover:bg-[#1B202A]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#262C38] text-xs text-[#9CA3AF]">
        <p className="text-[#E5E7EB] font-medium">Discord Bot Console</p>
        <p className="mt-0.5 font-mono">Port 3000 · /api/interactions</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0E1116] text-[#F3F4F6] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[#12161D] border-r border-[#262C38] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] bg-[#12161D] border-r border-[#262C38] h-full shadow-2xl">
            {sidebarContent}
          </div>
          <button
            type="button"
            aria-label="Dismiss navigation backdrop"
            onClick={() => setMobileMenuOpen(false)}
            className="flex-1 bg-black/60"
          />
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb Left — Primary Action Right */}
        <header className="h-16 px-4 sm:px-8 border-b border-[#262C38] bg-[#12161D]/90 backdrop-blur-sm sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#9CA3AF] hover:text-white cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#9CA3AF] truncate hidden sm:inline">
                {currentGuild?.name ?? 'Servers'}
              </span>
              <span className="text-[#4B5563] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-white truncate">{activeNavMeta.label}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveNav(activeNav === 'commands' ? 'automod' : 'commands')}
            className="px-4 py-2 text-xs font-medium text-white bg-[#5865F2] hover:bg-[#4752C4] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activeNav === 'commands' ? 'Test AutoMod' : 'Webhook Tester'}
          </button>
        </header>

        {/* Feedback Banner */}
        {notice && (
          <div
            role="status"
            aria-live="polite"
            className={`px-4 sm:px-8 py-2.5 text-xs font-medium border-b ${
              notice.kind === 'error'
                ? 'bg-[#2A1417] border-[#7F1D1D] text-[#FCA5A5]'
                : 'bg-[#112419] border-[#166534] text-[#86EFAC]'
            }`}
          >
            {notice.text}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {loading ? (
            <div className="space-y-6" aria-busy="true">
              <div className="h-24 rounded-lg bg-[#151921] border border-[#262C38] animate-pulse" />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="h-72 rounded-lg bg-[#151921] border border-[#262C38] animate-pulse" />
                <div className="h-72 rounded-lg bg-[#151921] border border-[#262C38] animate-pulse" />
              </div>
            </div>
          ) : loadError || !currentGuild ? (
            <div className="border border-[#7F1D1D] bg-[#2A1417] rounded-lg p-6">
              <h2 className="text-base font-semibold text-white">Failed to load server data</h2>
              <p className="mt-1 text-sm text-[#FCA5A5]">
                {loadError ?? 'No server records were returned by the backend API.'}
              </p>
            </div>
          ) : (
            <>
              {activeNav === 'overview' && (
                <OverviewSection
                  guild={currentGuild}
                  allGuilds={guilds}
                  onSelectGuild={(id) => setSelectedGuildId(id)}
                  onGuildUpdated={handleGuildUpdated}
                  onError={(msg) => showNotice('error', msg)}
                />
              )}
              {activeNav === 'security' && (
                <SecuritySection
                  guild={currentGuild}
                  onGuildUpdated={handleGuildUpdated}
                  onError={(msg) => showNotice('error', msg)}
                />
              )}
              {activeNav === 'automod' && (
                <AutoModSection
                  guild={currentGuild}
                  onGuildUpdated={handleGuildUpdated}
                  onError={(msg) => showNotice('error', msg)}
                />
              )}
              {activeNav === 'voice-tickets' && (
                <VoiceAndTicketsSection
                  guild={currentGuild}
                  j2cActions={j2cActions}
                  onGuildUpdated={handleGuildUpdated}
                  onError={(msg) => showNotice('error', msg)}
                />
              )}
              {activeNav === 'embeds' && <EmbedBuilderSection guild={currentGuild} />}
              {activeNav === 'payments' && (
                <PaymentsAndRespondersSection
                  guild={currentGuild}
                  onGuildUpdated={handleGuildUpdated}
                  onError={(msg) => showNotice('error', msg)}
                />
              )}
              {activeNav === 'commands' && (
                <CommandsAndWebhookSection
                  categories={categories}
                  prefix={currentGuild.prefix}
                  health={health}
                  botStatus={botStatus}
                  onBotStatusUpdated={(next, msg) => {
                    setBotStatus(next);
                    showNotice('success', msg);
                  }}
                  onError={(msg) => showNotice('error', msg)}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
