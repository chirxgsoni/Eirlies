import { useEffect, useState } from 'react';
import { ShieldAlert, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { api } from '../api/client';
import type { AntiNukeConfig, GuildRecord, PunishmentType, RaidActionType } from '../shared/types';

interface SecuritySectionProps {
  guild: GuildRecord;
  onGuildUpdated: (updated: GuildRecord, message: string) => void;
  onError: (message: string) => void;
}

function ToggleSwitch({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-white cursor-pointer">
          {label}
        </label>
        <p className="mt-0.5 text-xs text-[#9CA3AF]">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
          checked
            ? 'bg-[#5865F2] border-[#5865F2]'
            : 'bg-[#0E1116] border-[#374151]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export function SecuritySection({ guild, onGuildUpdated, onError }: SecuritySectionProps) {
  const [draft, setDraft] = useState<AntiNukeConfig>(guild.antinuke);
  const [newWhitelistUser, setNewWhitelistUser] = useState('');
  const [newOwnerId, setNewOwnerId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(guild.antinuke);
  }, [guild.id, guild.antinuke]);

  async function saveConfig(nextDraft: AntiNukeConfig, message: string) {
    setSaving(true);
    try {
      const updated = await api.updateAntiNuke(guild.id, nextDraft);
      onGuildUpdated(updated, message);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update security settings.');
    } finally {
      setSaving(false);
    }
  }

  function handleAddWhitelistUser(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newWhitelistUser.trim();
    if (!/^\d{17,20}$/.test(cleaned)) {
      onError('Enter a valid Discord Snowflake ID (17-20 digits).');
      return;
    }
    if (draft.whitelistUsers.includes(cleaned)) {
      onError('User ID is already whitelisted.');
      return;
    }
    const next = { ...draft, whitelistUsers: [...draft.whitelistUsers, cleaned] };
    setDraft(next);
    setNewWhitelistUser('');
    void saveConfig(next, `Whitelisted user ${cleaned} for Anti-Nuke.`);
  }

  function handleRemoveWhitelistUser(userId: string) {
    const next = {
      ...draft,
      whitelistUsers: draft.whitelistUsers.filter((id) => id !== userId),
    };
    setDraft(next);
    void saveConfig(next, `Removed user ${userId} from Anti-Nuke whitelist.`);
  }

  function handleAddOwner(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newOwnerId.trim();
    if (!/^\d{17,20}$/.test(cleaned)) {
      onError('Enter a valid Discord Snowflake ID (17-20 digits).');
      return;
    }
    if (draft.owners.includes(cleaned)) {
      onError('User ID is already an Extra Owner.');
      return;
    }
    const next = { ...draft, owners: [...draft.owners, cleaned] };
    setDraft(next);
    setNewOwnerId('');
    void saveConfig(next, `Added Extra Owner ${cleaned}.`);
  }

  function handleRemoveOwner(ownerId: string) {
    const next = { ...draft, owners: draft.owners.filter((id) => id !== ownerId) };
    setDraft(next);
    void saveConfig(next, `Removed Extra Owner ${ownerId}.`);
  }

  return (
    <div className="space-y-8">
      {/* Emergency Lockdown Strip */}
      <section className="border border-[#262C38] rounded-lg bg-[#151921] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          {draft.panicActive ? (
            <ShieldAlert className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <ShieldCheck className="w-5 h-5 text-[#22C55E] shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div>
            <h2 className="text-base font-semibold text-white">
              {draft.panicActive ? 'Panic Lockdown Engaged' : 'Real-Time Server Guard Ready'}
            </h2>
            <p className="mt-0.5 text-sm text-[#9CA3AF]">
              {draft.panicActive
                ? 'Server invites are paused and destructive admin actions are blocked until recovery.'
                : 'Monitors channel deletes, role edits, webhook updates, mass bans, and invite raids.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => {
            const next = { ...draft, panicActive: !draft.panicActive };
            setDraft(next);
            void saveConfig(
              next,
              next.panicActive ? 'Panic Lockdown activated.' : 'Server recovered from Panic Lockdown.'
            );
          }}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            draft.panicActive
              ? 'bg-[#22C55E] hover:bg-[#16A34A] text-[#052E16]'
              : 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
          }`}
        >
          {draft.panicActive ? 'Recover Server' : 'Activate Panic Mode'}
        </button>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        {/* Anti-Nuke & Anti-Raid Policy */}
        <section className="xl:col-span-7 border border-[#262C38] rounded-lg bg-[#151921] p-6">
          <div className="pb-4 border-b border-[#262C38]">
            <h3 className="text-base font-semibold text-white">Anti-Nuke & Anti-Raid Policy</h3>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              Controls automated enforcement and join-flood mitigation thresholds.
            </p>
          </div>

          <div className="divide-y divide-[#262C38]/70">
            <ToggleSwitch
              id="an-enabled"
              label="Enable Anti-Nuke Protection"
              description="Intercept unauthorized channel, role, webhook, and guild configuration changes."
              checked={draft.enabled}
              onChange={(enabled) => setDraft({ ...draft, enabled })}
            />
            <ToggleSwitch
              id="an-strict"
              label="Strict Mode"
              description="Enforce zero-tolerance immediate punishment on the first suspicious audit event."
              checked={draft.strictMode}
              onChange={(strictMode) => setDraft({ ...draft, strictMode })}
            />
            <ToggleSwitch
              id="an-antiraid"
              label="Anti-Raid Join Monitor"
              description="Trigger automated mitigation when joins exceed the burst threshold."
              checked={draft.antiRaidEnabled}
              onChange={(antiRaidEnabled) => setDraft({ ...draft, antiRaidEnabled })}
            />
            <ToggleSwitch
              id="an-avatar"
              label="Default Avatar Check"
              description="Flag freshly created accounts joining without a custom Discord avatar."
              checked={draft.antiRaidAvatarCheck}
              onChange={(antiRaidAvatarCheck) => setDraft({ ...draft, antiRaidAvatarCheck })}
            />
            <ToggleSwitch
              id="an-invites"
              label="Delete Active Invites During Raid"
              description="Automatically revoke server invite codes when a join raid is detected."
              checked={draft.antiRaidDeleteInvites}
              onChange={(antiRaidDeleteInvites) => setDraft({ ...draft, antiRaidDeleteInvites })}
            />
          </div>

          <div className="mt-5 pt-5 border-t border-[#262C38] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="an-punishment" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Nuke Punishment
              </label>
              <select
                id="an-punishment"
                value={draft.punishment}
                onChange={(e) => setDraft({ ...draft, punishment: e.target.value as PunishmentType })}
                className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white"
              >
                <option value="ban">Ban Perpetrator</option>
                <option value="kick">Kick Perpetrator</option>
                <option value="strip">Strip Dangerous Roles</option>
              </select>
            </div>
            <div>
              <label htmlFor="an-raid-action" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Anti-Raid Action
              </label>
              <select
                id="an-raid-action"
                value={draft.antiRaidAction}
                onChange={(e) => setDraft({ ...draft, antiRaidAction: e.target.value as RaidActionType })}
                className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white"
              >
                <option value="kick">Kick Raiders</option>
                <option value="ban">Ban Raiders</option>
                <option value="timeout">Timeout Raiders</option>
              </select>
            </div>
            <div>
              <label htmlFor="an-threshold" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Raid Join Threshold (users / 10s)
              </label>
              <input
                id="an-threshold"
                type="number"
                min={2}
                max={100}
                value={draft.antiRaidThreshold}
                onChange={(e) =>
                  setDraft({ ...draft, antiRaidThreshold: Number(e.target.value) || 10 })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#0E1116] border border-[#262C38] rounded-md text-white"
              />
            </div>
            <div>
              <label htmlFor="an-age" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Minimum Account Age (days)
              </label>
              <input
                id="an-age"
                type="number"
                min={0}
                max={365}
                value={draft.antiRaidAgeLimit}
                onChange={(e) =>
                  setDraft({ ...draft, antiRaidAgeLimit: Number(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#0E1116] border border-[#262C38] rounded-md text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="an-log-channel" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Security Log Channel ID
              </label>
              <input
                id="an-log-channel"
                type="text"
                value={draft.logChannelId}
                onChange={(e) => setDraft({ ...draft, logChannelId: e.target.value })}
                placeholder="1518209778893979760"
                className="w-full px-3 py-2 text-sm font-mono bg-[#0E1116] border border-[#262C38] rounded-md text-white"
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() => saveConfig(draft, 'Anti-Nuke and Anti-Raid policy saved.')}
              className="px-4 py-2 text-sm font-medium text-white bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Security Policy'}
            </button>
          </div>
        </section>

        {/* Whitelist & Extra Owners */}
        <section className="xl:col-span-5 border border-[#262C38] rounded-lg bg-[#151921] p-6 space-y-6">
          <div>
            <h3 className="text-base font-semibold text-white">Whitelisted Users</h3>
            <p className="mt-1 text-xs text-[#9CA3AF]">
              Exempt trusted administrators or bots from Anti-Nuke triggers.
            </p>
            <form onSubmit={handleAddWhitelistUser} className="mt-3 flex gap-2">
              <input
                type="text"
                aria-label="Whitelist User ID"
                value={newWhitelistUser}
                onChange={(e) => setNewWhitelistUser(e.target.value)}
                placeholder="Discord User ID (18 digits)"
                className="flex-1 min-w-0 px-3 py-2 text-sm font-mono bg-[#0E1116] border border-[#262C38] rounded-md text-white placeholder-[#6B7280]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-[#1F2532] hover:bg-[#2A3142] text-white border border-[#323A4A] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                Add
              </button>
            </form>

            <ul className="mt-3 divide-y divide-[#262C38]/70 border-t border-[#262C38]">
              {draft.whitelistUsers.length === 0 ? (
                <li className="py-3 text-xs text-[#9CA3AF]">No whitelisted users configured.</li>
              ) : (
                draft.whitelistUsers.map((uid) => (
                  <li key={uid} className="py-2.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#E5E7EB]">{uid}</span>
                    <button
                      type="button"
                      aria-label={`Remove whitelisted user ${uid}`}
                      onClick={() => handleRemoveWhitelistUser(uid)}
                      className="p-1.5 text-[#9CA3AF] hover:text-[#EF4444] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className="pt-5 border-t border-[#262C38]">
            <h3 className="text-base font-semibold text-white">Extra Owners</h3>
            <p className="mt-1 text-xs text-[#9CA3AF]">
              Delegated owners authorized to modify Anti-Nuke configuration and whitelists.
            </p>
            <form onSubmit={handleAddOwner} className="mt-3 flex gap-2">
              <input
                type="text"
                aria-label="Extra Owner User ID"
                value={newOwnerId}
                onChange={(e) => setNewOwnerId(e.target.value)}
                placeholder="Discord Owner ID (18 digits)"
                className="flex-1 min-w-0 px-3 py-2 text-sm font-mono bg-[#0E1116] border border-[#262C38] rounded-md text-white placeholder-[#6B7280]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-[#1F2532] hover:bg-[#2A3142] text-white border border-[#323A4A] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                Add
              </button>
            </form>

            <ul className="mt-3 divide-y divide-[#262C38]/70 border-t border-[#262C38]">
              {draft.owners.length === 0 ? (
                <li className="py-3 text-xs text-[#9CA3AF]">Only the primary server owner has control.</li>
              ) : (
                draft.owners.map((oid) => (
                  <li key={oid} className="py-2.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#E5E7EB]">{oid}</span>
                    <button
                      type="button"
                      aria-label={`Remove extra owner ${oid}`}
                      onClick={() => handleRemoveOwner(oid)}
                      className="p-1.5 text-[#9CA3AF] hover:text-[#EF4444] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
