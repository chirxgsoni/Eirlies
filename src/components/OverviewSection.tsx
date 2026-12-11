import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { GuildRecord } from '../shared/types';

interface OverviewSectionProps {
  guild: GuildRecord;
  allGuilds: GuildRecord[];
  onSelectGuild: (id: string) => void;
  onGuildUpdated: (updated: GuildRecord, message: string) => void;
  onError: (message: string) => void;
}

export function OverviewSection({
  guild,
  allGuilds,
  onSelectGuild,
  onGuildUpdated,
  onError,
}: OverviewSectionProps) {
  const [prefix, setPrefix] = useState(guild.prefix);
  const [nickname, setNickname] = useState(guild.branding.nickname);
  const [description, setDescription] = useState(guild.branding.description);
  const [accentColor, setAccentColor] = useState(guild.branding.accentColor);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPrefix(guild.prefix);
    setNickname(guild.branding.nickname);
    setDescription(guild.branding.description);
    setAccentColor(guild.branding.accentColor);
  }, [guild.id, guild.prefix, guild.branding.nickname, guild.branding.description, guild.branding.accentColor]);

  const activeAutoModCount = [
    guild.automod.antispam,
    guild.automod.antilink,
    guild.automod.antiword,
  ].filter(Boolean).length;

  async function handleSaveBranding(e: React.FormEvent) {
    e.preventDefault();
    if (!prefix.trim()) {
      onError('Command prefix cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      const updated = await api.updateBranding(guild.id, {
        prefix: prefix.trim(),
        nickname: nickname.trim(),
        description: description.trim(),
        accentColor,
      });
      onGuildUpdated(updated, 'Server prefix and bot branding saved.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save branding.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Key Metrics Strip */}
      <section aria-label="Server Summary">
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#262C38] rounded-lg bg-[#151921] divide-y lg:divide-y-0 lg:divide-x divide-[#262C38]">
          <div className="p-5">
            <p className="text-xs text-[#9CA3AF]">Members Protected</p>
            <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-white">
              {guild.memberCount.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#9CA3AF]">Prefix: <span className="font-mono text-[#E5E7EB]">{guild.prefix}</span></p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#9CA3AF]">Anti-Nuke Guard</p>
            <p
              className={`mt-1.5 text-2xl font-semibold ${
                guild.antinuke.panicActive
                  ? 'text-[#EF4444]'
                  : guild.antinuke.enabled
                    ? 'text-[#22C55E]'
                    : 'text-[#F59E0B]'
              }`}
            >
              {guild.antinuke.panicActive ? 'Lockdown' : guild.antinuke.enabled ? 'Active' : 'Disabled'}
            </p>
            <p className="mt-1 text-xs text-[#9CA3AF]">
              Action: <span className="text-[#E5E7EB] capitalize">{guild.antinuke.punishment}</span>
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#9CA3AF]">AutoMod Filters</p>
            <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-white">
              {activeAutoModCount} / 3
            </p>
            <p className="mt-1 text-xs text-[#9CA3AF] font-mono tabular-nums">
              {guild.automod.badwords.length} blocked terms
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#9CA3AF]">Automation & Tickets</p>
            <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-white">
              {guild.ticketPanels.length + guild.responders.length}
            </p>
            <p className="mt-1 text-xs text-[#9CA3AF] truncate">
              {guild.ticketPanels.length} {guild.ticketPanels.length === 1 ? 'panel' : 'panels'} ·{' '}
              {guild.responders.length} {guild.responders.length === 1 ? 'rule' : 'rules'} · Voice{' '}
              <span className="text-[#E5E7EB]">{guild.voiceMaster.enabled ? 'On' : 'Off'}</span>
            </p>
          </div>
        </div>
      </section>

      {/* Main Split: Branding Editor & Managed Server Fleet */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        <section className="xl:col-span-6 border border-[#262C38] rounded-lg bg-[#151921] p-6">
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#262C38]">
            <div>
              <h2 className="text-base font-semibold text-white">Bot Identity & Prefix</h2>
              <p className="mt-1 text-sm text-[#9CA3AF]">
                Configure per-server command prefix and custom bot profile branding.
              </p>
            </div>
            <span className="text-xs font-mono text-[#9CA3AF] shrink-0">ID {guild.id}</span>
          </div>

          <form onSubmit={handleSaveBranding} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="guild-prefix" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                  Command Prefix
                </label>
                <input
                  id="guild-prefix"
                  type="text"
                  maxLength={5}
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#0E1116] border border-[#262C38] rounded-md text-white placeholder-[#6B7280]"
                  placeholder="!"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="guild-nickname" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                  Server Bot Nickname
                </label>
                <input
                  id="guild-nickname"
                  type="text"
                  maxLength={32}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white placeholder-[#6B7280]"
                  placeholder="Eirlies"
                />
              </div>
            </div>

            <div>
              <label htmlFor="guild-accent" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Embed Accent Color
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="guild-accent-picker"
                  aria-label="Pick embed accent color"
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="h-9 w-11 rounded border border-[#262C38] bg-[#0E1116] cursor-pointer p-0.5"
                />
                <input
                  id="guild-accent"
                  type="text"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-36 px-3 py-2 text-sm font-mono bg-[#0E1116] border border-[#262C38] rounded-md text-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="guild-bio" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Server Profile Bio
              </label>
              <textarea
                id="guild-bio"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white placeholder-[#6B7280]"
              />
            </div>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Identity'}
              </button>
            </div>
          </form>
        </section>

        {/* Managed Guilds Table */}
        <section className="xl:col-span-6 border border-[#262C38] rounded-lg bg-[#151921] p-6">
          <div className="pb-5 border-b border-[#262C38]">
            <h2 className="text-base font-semibold text-white">Configured Discord Servers</h2>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              Imported server profiles from Eirlies configuration records.
            </p>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#262C38] text-xs font-medium text-[#9CA3AF]">
                  <th className="py-2.5 pr-4">Server</th>
                  <th className="py-2.5 px-3">Prefix</th>
                  <th className="py-2.5 px-3">Anti-Nuke</th>
                  <th className="py-2.5 pl-3 text-right">Members</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#262C38]/70 text-sm">
                {allGuilds.map((item) => {
                  const isCurrent = item.id === guild.id;
                  return (
                    <tr
                      key={item.id}
                      className={isCurrent ? 'bg-[#1D2230]' : 'hover:bg-[#1B202A]/60 transition-colors'}
                    >
                      <td className="py-3 pr-4">
                        <button
                          type="button"
                          onClick={() => onSelectGuild(item.id)}
                          className="text-left group cursor-pointer"
                        >
                          <div className="font-medium text-white group-hover:text-[#818CF8] transition-colors">
                            {item.name}
                          </div>
                          <div className="text-xs text-[#9CA3AF]">
                            {item.branding.nickname} · <span className="font-mono">{item.id}</span>
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-[#E5E7EB]">{item.prefix}</td>
                      <td className="py-3 px-3 text-xs whitespace-nowrap">
                        <span
                          className={
                            item.antinuke.enabled ? 'text-[#22C55E] font-medium' : 'text-[#9CA3AF]'
                          }
                        >
                          {item.antinuke.enabled ? `Enabled (${item.antinuke.punishment})` : 'Disabled'}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right font-mono tabular-nums text-[#E5E7EB]">
                        {item.memberCount.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Audit Log Stream */}
      <section className="border border-[#262C38] rounded-lg bg-[#151921] p-6">
        <div className="pb-4 border-b border-[#262C38] flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">Recent Audit Activity</h2>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              Chronological record of security interventions and configuration changes for {guild.name}.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#9CA3AF] shrink-0">
            {guild.auditLog.length} events
          </span>
        </div>

        {guild.auditLog.length === 0 ? (
          <p className="py-8 text-sm text-[#9CA3AF] text-center">
            No audit events recorded yet for this server. Modify any security or module setting to log activity.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#262C38] text-xs font-medium text-[#9CA3AF]">
                  <th className="py-2.5 pr-4 w-24">Time</th>
                  <th className="py-2.5 px-3 w-32">Module</th>
                  <th className="py-2.5 px-3 w-24">Severity</th>
                  <th className="py-2.5 px-3">Event Detail</th>
                  <th className="py-2.5 pl-3 text-right w-36">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#262C38]/70 text-sm">
                {guild.auditLog.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#1B202A]/50">
                    <td className="py-2.5 pr-4 font-mono tabular-nums text-xs text-[#9CA3AF]">
                      {entry.timestamp}
                    </td>
                    <td className="py-2.5 px-3 text-xs font-medium text-[#E5E7EB]">{entry.module}</td>
                    <td className="py-2.5 px-3 text-xs font-medium">
                      <span
                        className={
                          entry.severity === 'alert'
                            ? 'text-[#EF4444]'
                            : entry.severity === 'warning'
                              ? 'text-[#F59E0B]'
                              : 'text-[#22C55E]'
                        }
                      >
                        {entry.severity === 'alert'
                          ? 'Alert'
                          : entry.severity === 'warning'
                            ? 'Warning'
                            : 'Info'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[#E5E7EB]">{entry.action}</td>
                    <td className="py-2.5 pl-3 text-right text-xs text-[#9CA3AF]">{entry.actor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
