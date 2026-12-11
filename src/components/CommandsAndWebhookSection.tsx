import { useState } from 'react';
import { RefreshCw, Search, ShieldCheck, Terminal } from 'lucide-react';
import { api, type HealthInfo, type LiveBotStatus, type SignedTestResponse } from '../api/client';
import type { CommandCategory } from '../shared/types';

interface CommandsAndWebhookSectionProps {
  categories: CommandCategory[];
  prefix: string;
  health: HealthInfo | null;
  botStatus: LiveBotStatus | null;
  onBotStatusUpdated: (next: LiveBotStatus, message: string) => void;
  onError: (message: string) => void;
}

export function CommandsAndWebhookSection({
  categories,
  prefix,
  health,
  botStatus,
  onBotStatusUpdated,
  onError,
}: CommandsAndWebhookSectionProps) {
  const [query, setQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [brokenIcons, setBrokenIcons] = useState<Record<string, boolean>>({});
  const [slashName, setSlashName] = useState('antinuke');
  const [runningTest, setRunningTest] = useState(false);
  const [syncingEmojis, setSyncingEmojis] = useState(false);
  const [testResult, setTestResult] = useState<SignedTestResponse | null>(null);

  async function handleResyncEmojis() {
    setSyncingEmojis(true);
    try {
      const updated = await api.syncBotEmojis();
      onBotStatusUpdated(
        updated,
        `Synced ${updated.emojisSyncedCount}/${updated.emojisTotalCount} Eirlies Discord Application Emojis.`
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to sync Discord Application Emojis.');
    } finally {
      setSyncingEmojis(false);
    }
  }

  const normalizedQuery = query.trim().toLowerCase();
  const visibleCategories = categories
    .filter((cat) => selectedCategoryId === 'all' || cat.id === selectedCategoryId)
    .map((cat) => ({
      ...cat,
      commands: cat.commands.filter(
        (cmd) =>
          !normalizedQuery ||
          cmd.name.toLowerCase().includes(normalizedQuery) ||
          cmd.description.toLowerCase().includes(normalizedQuery) ||
          cat.title.toLowerCase().includes(normalizedQuery)
      ),
    }))
    .filter((cat) => cat.commands.length > 0);

  async function runInteractionTest(type: 1 | 2) {
    setRunningTest(true);
    try {
      const res = await api.simulateInteraction(type, slashName);
      setTestResult(res);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to run Ed25519 verification test.');
    } finally {
      setRunningTest(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Live Discord Bot & Application Emoji Sync */}
      <section className="border border-[#262C38] rounded-lg bg-[#151921] p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#262C38]">
          <div>
            <h2 className="text-base font-semibold text-white">Live Eirlies Discord Bot & Emoji Sync</h2>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              Automatically uploads and binds all 20 category icons as Discord Application Emojis (<span className="font-mono text-[#E5E7EB]">&lt;:eirlies_*:id&gt;</span>) so help embeds render cleanly.
            </p>
          </div>
          <button
            type="button"
            disabled={syncingEmojis || botStatus?.state !== 'online'}
            onClick={handleResyncEmojis}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${syncingEmojis ? 'animate-spin' : ''}`} aria-hidden="true" />
            {syncingEmojis ? 'Syncing Emojis...' : 'Resync Discord Emojis'}
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 rounded-md bg-[#0E1116] border border-[#262C38]">
            <p className="text-[#9CA3AF]">Gateway Connection</p>
            <p
              className={`mt-1 text-sm font-semibold ${
                botStatus?.state === 'online'
                  ? 'text-[#22C55E]'
                  : botStatus?.state === 'error'
                    ? 'text-[#EF4444]'
                    : 'text-[#F59E0B]'
              }`}
            >
              {botStatus?.state === 'online'
                ? `Online · ${botStatus.botTag ?? 'Eirlies'}`
                : botStatus?.state === 'connecting'
                  ? 'Connecting...'
                  : botStatus?.state === 'error'
                    ? 'Connection Error'
                    : 'Offline'}
            </p>
          </div>
          <div className="p-3.5 rounded-md bg-[#0E1116] border border-[#262C38]">
            <p className="text-[#9CA3AF]">Live Servers & Ping</p>
            <p className="mt-1 text-sm font-semibold font-mono tabular-nums text-white">
              {botStatus?.guildCount ?? 0} servers · {botStatus?.pingMs ?? '--'}ms
            </p>
          </div>
          <div className="p-3.5 rounded-md bg-[#0E1116] border border-[#262C38]">
            <p className="text-[#9CA3AF]">Application Emojis</p>
            <p className="mt-1 text-sm font-semibold font-mono tabular-nums text-white">
              {botStatus?.emojisSyncedCount ?? 0} / {botStatus?.emojisTotalCount ?? 20} synced
            </p>
          </div>
          <div className="p-3.5 rounded-md bg-[#0E1116] border border-[#262C38]">
            <p className="text-[#9CA3AF]">Prefix Commands Intent</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {botStatus?.messageContentIntent ? 'Enabled (!help & /help)' : 'Slash Only (/help)'}
            </p>
          </div>
        </div>

        {botStatus?.lastError && (
          <p className="text-xs text-[#FCA5A5] bg-[#2A1417] border border-[#7F1D1D] rounded-md px-3.5 py-2.5">
            {botStatus.lastError}
          </p>
        )}

        {botStatus && botStatus.emojis.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2">
            {botStatus.emojis.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-md bg-[#0E1116] border border-[#262C38]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={item.cdnUrl ?? item.publicUrl}
                    alt={item.label}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 object-contain shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white truncate">{item.label}</p>
                    <p className="text-[11px] font-mono text-[#9CA3AF] truncate">{item.markup}</p>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-medium shrink-0 ${
                    item.status === 'synced' ? 'text-[#22C55E]' : 'text-[#F59E0B]'
                  }`}
                >
                  {item.status === 'synced' ? 'Synced' : 'Fallback'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Discord Interactions Webhook Verification Panel */}
      <section className="border border-[#262C38] rounded-lg bg-[#151921] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#262C38]">
          <div>
            <h2 className="text-base font-semibold text-white">Discord HTTP Interactions Endpoint</h2>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              Native Node.js Ed25519 signature verification mounted at{' '}
              <span className="font-mono text-[#E5E7EB]">POST /api/interactions</span> on port 3000.
            </p>
          </div>
          <div className="text-xs text-[#9CA3AF] flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              Runtime: <strong className="font-mono text-[#E5E7EB]">{health?.runtime ?? 'Node.js'}</strong>
            </span>
            <span>·</span>
            <span>
              DISCORD_PUBLIC_KEY:{' '}
              <strong
                className={
                  health?.envConfigured.discordPublicKey ? 'text-[#22C55E]' : 'text-[#F59E0B]'
                }
              >
                {health?.envConfigured.discordPublicKey ? 'Configured' : 'Set in .env'}
              </strong>
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
          <div className="sm:w-56">
            <label htmlFor="slash-cmd-name" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Slash Command Name
            </label>
            <input
              id="slash-cmd-name"
              type="text"
              value={slashName}
              onChange={(e) => setSlashName(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-[#0E1116] border border-[#262C38] rounded-md text-white"
            />
          </div>
          <button
            type="button"
            disabled={runningTest}
            onClick={() => runInteractionTest(1)}
            className="px-4 py-2 text-sm font-medium text-white bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Verify Ed25519 PING
          </button>
          <button
            type="button"
            disabled={runningTest}
            onClick={() => runInteractionTest(2)}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1F2532] hover:bg-[#2A3142] border border-[#323A4A] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Simulate Slash Command
          </button>
        </div>

        {testResult && (
          <div className="mt-5 p-4 rounded-md bg-[#0E1116] border border-[#262C38] grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <p className="text-[#9CA3AF]">Valid Signature Check</p>
              <p className="mt-1 font-semibold text-[#22C55E] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                {testResult.verified ? 'Passed (Ed25519 Valid)' : 'Failed'}
              </p>
              <p className="mt-1 font-mono text-[#9CA3AF]">Key {testResult.publicKeyPreview}</p>
            </div>
            <div>
              <p className="text-[#9CA3AF]">Tampered Body Rejection</p>
              <p className="mt-1 font-semibold text-[#22C55E]">
                {testResult.tamperedRejected ? 'Passed (401 Rejected)' : 'Failed'}
              </p>
              <p className="mt-1 font-mono text-[#9CA3AF]">Timestamp {testResult.timestamp}</p>
            </div>
            <div>
              <p className="text-[#9CA3AF]">JSON Response</p>
              <pre className="mt-1 font-mono text-[#E5E7EB] whitespace-pre-wrap break-all">
                {JSON.stringify(testResult.responsePayload)}
              </pre>
            </div>
          </div>
        )}
      </section>

      {/* Command Reference */}
      <section className="border border-[#262C38] rounded-lg bg-[#151921] p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#262C38]">
          <div>
            <h2 className="text-base font-semibold text-white">Bot Command Catalog</h2>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              Complete reference across migrated Eirlies Bot modules using active prefix{' '}
              <span className="font-mono text-[#E5E7EB]">{prefix}</span>.
            </p>
          </div>
          <div className="relative w-full md:w-72">
            <Search
              className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search bot commands"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search commands or modules..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white placeholder-[#6B7280]"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategoryId('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategoryId === 'all'
                ? 'bg-[#5865F2] text-white'
                : 'bg-[#0E1116] text-[#9CA3AF] hover:text-white border border-[#262C38]'
            }`}
          >
            All Modules ({categories.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategoryId(cat.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategoryId === cat.id
                  ? 'bg-[#5865F2] text-white'
                  : 'bg-[#0E1116] text-[#9CA3AF] hover:text-white border border-[#262C38]'
              }`}
            >
              {cat.title}
            </button>
          ))}
        </div>

        {visibleCategories.length === 0 ? (
          <p className="py-8 text-sm text-[#9CA3AF] text-center">
            No commands match "{query}". Clear the search filter to browse all modules.
          </p>
        ) : (
          <div className="divide-y divide-[#262C38]">
            {visibleCategories.map((cat) => (
              <div key={cat.id} className="py-5 first:pt-1 last:pb-0">
                <div className="flex items-center gap-3 mb-3">
                  {!brokenIcons[cat.id] ? (
                    <img
                      src={cat.icon}
                      alt={cat.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenIcons((prev) => ({ ...prev, [cat.id]: true }))
                      }
                      className="w-6 h-6 object-contain shrink-0"
                    />
                  ) : (
                    <Terminal className="w-5 h-5 text-[#9CA3AF] shrink-0" aria-hidden="true" />
                  )}
                  <div>
                    <h3 className="text-sm font-semibold text-white">{cat.title}</h3>
                    <p className="text-xs text-[#9CA3AF]">{cat.summary}</p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#262C38]/70 text-xs text-[#9CA3AF]">
                        <th className="py-2 pr-4 w-56">Usage</th>
                        <th className="py-2 px-3">Description</th>
                        <th className="py-2 pl-3 text-right w-36">Permission</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#262C38]/50 text-xs">
                      {cat.commands.map((cmd) => (
                        <tr key={cmd.name}>
                          <td className="py-2.5 pr-4 font-mono text-[#E5E7EB] whitespace-nowrap">
                            {cmd.usage.replace(/^!/, prefix)}
                          </td>
                          <td className="py-2.5 px-3 text-[#D1D5DB]">{cmd.description}</td>
                          <td className="py-2.5 pl-3 text-right text-[#9CA3AF] whitespace-nowrap">
                            {cmd.permission}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
