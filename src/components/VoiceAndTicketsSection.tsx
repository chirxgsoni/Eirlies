import { useEffect, useState } from 'react';
import { Mic, Plus, Ticket, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import type { GuildRecord, J2CActionSpec, VoiceMasterConfig } from '../shared/types';

interface VoiceAndTicketsSectionProps {
  guild: GuildRecord;
  j2cActions: J2CActionSpec[];
  onGuildUpdated: (updated: GuildRecord, message: string) => void;
  onError: (message: string) => void;
}

export function VoiceAndTicketsSection({
  guild,
  j2cActions,
  onGuildUpdated,
  onError,
}: VoiceAndTicketsSectionProps) {
  const [subTab, setSubTab] = useState<'voice' | 'tickets'>('voice');
  const [vmDraft, setVmDraft] = useState<VoiceMasterConfig>(guild.voiceMaster);
  const [selectedAction, setSelectedAction] = useState<J2CActionSpec | null>(
    j2cActions[0] ?? null
  );
  const [brokenIcons, setBrokenIcons] = useState<Record<string, boolean>>({});
  const [savingVm, setSavingVm] = useState(false);

  const [panelName, setPanelName] = useState('');
  const [categoryId, setCategoryId] = useState('1509644658232262710');
  const [supportRoleId, setSupportRoleId] = useState('1509644658232262901');
  const [transcriptChannelId, setTranscriptChannelId] = useState('1509644658232262799');
  const [welcomeTitle, setWelcomeTitle] = useState('Support Ticket Opened');
  const [welcomeDescription, setWelcomeDescription] = useState(
    'Welcome {user.mention} to {guild.name}. Describe your issue and staff will assist shortly.'
  );
  const [creatingPanel, setCreatingPanel] = useState(false);

  useEffect(() => {
    setVmDraft(guild.voiceMaster);
  }, [guild.id, guild.voiceMaster]);

  useEffect(() => {
    if (!selectedAction && j2cActions.length > 0) {
      setSelectedAction(j2cActions[0]);
    }
  }, [j2cActions, selectedAction]);

  async function handleSaveVoiceMaster(e: React.FormEvent) {
    e.preventDefault();
    setSavingVm(true);
    try {
      const updated = await api.updateVoiceMaster(guild.id, vmDraft);
      onGuildUpdated(updated, 'Voice Master (Join-to-Create) settings saved.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save Voice Master settings.');
    } finally {
      setSavingVm(false);
    }
  }

  async function handleCreatePanel(e: React.FormEvent) {
    e.preventDefault();
    if (!panelName.trim()) {
      onError('Ticket panel name is required.');
      return;
    }
    setCreatingPanel(true);
    try {
      const updated = await api.createTicketPanel(guild.id, {
        panelName: panelName.trim(),
        categoryId: categoryId.trim(),
        supportRoleId: supportRoleId.trim(),
        transcriptChannelId: transcriptChannelId.trim(),
        welcomeTitle: welcomeTitle.trim(),
        welcomeDescription: welcomeDescription.trim(),
      });
      setPanelName('');
      onGuildUpdated(updated, `Created ticket panel "${panelName.trim()}".`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to create ticket panel.');
    } finally {
      setCreatingPanel(false);
    }
  }

  async function handleDeletePanel(panelId: string, name: string) {
    try {
      const updated = await api.deleteTicketPanel(guild.id, panelId);
      onGuildUpdated(updated, `Deleted ticket panel "${name}".`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to delete ticket panel.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Segmented Sub-Navigation */}
      <div
        role="tablist"
        aria-label="Voice Master and Tickets"
        className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#151921] border border-[#262C38]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'voice'}
          onClick={() => setSubTab('voice')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === 'voice'
              ? 'bg-[#5865F2] text-white'
              : 'text-[#9CA3AF] hover:text-white'
          }`}
        >
          <Mic className="w-3.5 h-3.5" aria-hidden="true" />
          Voice Master (Join-to-Create)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'tickets'}
          onClick={() => setSubTab('tickets')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === 'tickets'
              ? 'bg-[#5865F2] text-white'
              : 'text-[#9CA3AF] hover:text-white'
          }`}
        >
          <Ticket className="w-3.5 h-3.5" aria-hidden="true" />
          Ticket Panels ({guild.ticketPanels.length})
        </button>
      </div>

      {subTab === 'voice' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
          {/* J2C Settings Form */}
          <section className="xl:col-span-5 border border-[#262C38] rounded-lg bg-[#151921] p-6">
            <div className="pb-4 border-b border-[#262C38] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">Join-to-Create Hub</h2>
                <p className="mt-1 text-xs text-[#9CA3AF]">
                  Automatically spawn personal voice channels when members enter the hub.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={vmDraft.enabled}
                aria-label="Enable Voice Master"
                onClick={() => setVmDraft({ ...vmDraft, enabled: !vmDraft.enabled })}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                  vmDraft.enabled
                    ? 'bg-[#5865F2] border-[#5865F2]'
                    : 'bg-[#0E1116] border-[#374151]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                    vmDraft.enabled ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <form onSubmit={handleSaveVoiceMaster} className="mt-5 space-y-4">
              <div>
                <label htmlFor="vm-category" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                  Voice Category Name
                </label>
                <input
                  id="vm-category"
                  type="text"
                  value={vmDraft.categoryName}
                  onChange={(e) => setVmDraft({ ...vmDraft, categoryName: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white"
                />
              </div>

              <div>
                <label htmlFor="vm-hub" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                  Hub Channel Name
                </label>
                <input
                  id="vm-hub"
                  type="text"
                  value={vmDraft.joinChannelName}
                  onChange={(e) => setVmDraft({ ...vmDraft, joinChannelName: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white"
                />
              </div>

              <div>
                <label htmlFor="vm-template" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                  Default Room Name Template
                </label>
                <input
                  id="vm-template"
                  type="text"
                  value={vmDraft.defaultChannelName}
                  onChange={(e) => setVmDraft({ ...vmDraft, defaultChannelName: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#0E1116] border border-[#262C38] rounded-md text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="vm-limit" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                    Default Seat Limit
                  </label>
                  <input
                    id="vm-limit"
                    type="number"
                    min={0}
                    max={99}
                    value={vmDraft.defaultUserLimit}
                    onChange={(e) =>
                      setVmDraft({ ...vmDraft, defaultUserLimit: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#0E1116] border border-[#262C38] rounded-md text-white"
                  />
                </div>
                <div>
                  <label htmlFor="vm-bitrate" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                    Bitrate (kbps)
                  </label>
                  <select
                    id="vm-bitrate"
                    value={vmDraft.defaultBitrateKbps}
                    onChange={(e) =>
                      setVmDraft({ ...vmDraft, defaultBitrateKbps: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-[#0E1116] border border-[#262C38] rounded-md text-white"
                  >
                    <option value={64}>64 kbps</option>
                    <option value={96}>96 kbps</option>
                    <option value={128}>128 kbps</option>
                    <option value={256}>256 kbps</option>
                    <option value={384}>384 kbps</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 space-y-2.5 text-sm">
                <label className="flex items-center gap-2.5 text-[#E5E7EB] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vmDraft.lockedByDefault}
                    onChange={(e) => setVmDraft({ ...vmDraft, lockedByDefault: e.target.checked })}
                    className="rounded border-[#374151] bg-[#0E1116] accent-[#5865F2]"
                  />
                  Lock newly created voice rooms by default
                </label>
                <label className="flex items-center gap-2.5 text-[#E5E7EB] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vmDraft.waitingRoomEnabled}
                    onChange={(e) =>
                      setVmDraft({ ...vmDraft, waitingRoomEnabled: e.target.checked })
                    }
                    className="rounded border-[#374151] bg-[#0E1116] accent-[#5865F2]"
                  />
                  Enable waiting room approval queue
                </label>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingVm}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {savingVm ? 'Saving...' : 'Save Voice Master'}
                </button>
              </div>
            </form>
          </section>

          {/* Interactive J2C 16-Control Panel */}
          <section className="xl:col-span-7 border border-[#262C38] rounded-lg bg-[#151921] p-6">
            <div className="pb-4 border-b border-[#262C38]">
              <h2 className="text-base font-semibold text-white">Voice Master Control Panel</h2>
              <p className="mt-1 text-sm text-[#9CA3AF]">
                Interactive button set deployed by <span className="font-mono text-[#E5E7EB]">{guild.prefix}setup j2c</span>. Select any control to inspect its behavior.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {j2cActions.map((action) => {
                const isSelected = selectedAction?.id === action.id;
                return (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => setSelectedAction(action)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#202636] border-[#5865F2] text-white'
                        : 'bg-[#0E1116] border-[#262C38] text-[#D1D5DB] hover:border-[#3B4457]'
                    }`}
                  >
                    {!brokenIcons[action.id] ? (
                      <img
                        src={action.icon}
                        alt={action.label}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenIcons((prev) => ({ ...prev, [action.id]: true }))
                        }
                        className="w-5 h-5 object-contain shrink-0"
                      />
                    ) : (
                      <Mic className="w-4 h-4 text-[#9CA3AF] shrink-0" aria-hidden="true" />
                    )}
                    <span className="text-xs font-medium truncate">{action.label}</span>
                  </button>
                );
              })}
            </div>

            {selectedAction && (
              <div className="mt-6 pt-5 border-t border-[#262C38] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-white">{selectedAction.label}</p>
                  <p className="mt-1 text-xs text-[#9CA3AF]">{selectedAction.description}</p>
                </div>
                <span className="font-mono text-xs text-[#E5E7EB] bg-[#0E1116] border border-[#262C38] px-3 py-1.5 rounded-md whitespace-nowrap shrink-0">
                  {guild.prefix}
                  {selectedAction.command}
                </span>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
          {/* Existing Ticket Panels */}
          <section className="xl:col-span-7 border border-[#262C38] rounded-lg bg-[#151921] p-6">
            <div className="pb-4 border-b border-[#262C38]">
              <h2 className="text-base font-semibold text-white">Active Ticket Panels</h2>
              <p className="mt-1 text-sm text-[#9CA3AF]">
                Configured support desks with category routing and automated transcript archiving.
              </p>
            </div>

            {guild.ticketPanels.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm text-[#9CA3AF]">
                  No ticket panels configured for {guild.name}. Use the form on the right to deploy your first panel.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#262C38]">
                {guild.ticketPanels.map((panel) => (
                  <div key={panel.id} className="py-5 space-y-2.5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-sm font-semibold text-white">{panel.panelName}</h3>
                        <p className="mt-1 text-xs text-[#9CA3AF] font-mono">
                          Category {panel.categoryId} · Transcripts {panel.transcriptChannelId} ·{' '}
                          {panel.openTicketsCount} open
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Delete ticket panel ${panel.panelName}`}
                        onClick={() => handleDeletePanel(panel.id, panel.panelName)}
                        className="p-1.5 text-[#9CA3AF] hover:text-[#EF4444] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#D1D5DB]">{panel.welcomeDescription}</p>
                    <p className="text-xs text-[#9CA3AF]">
                      Options: {panel.options.map((o) => o.label).join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Create Ticket Panel Form */}
          <section className="xl:col-span-5 border border-[#262C38] rounded-lg bg-[#151921] p-6">
            <div className="pb-4 border-b border-[#262C38]">
              <h2 className="text-base font-semibold text-white">Create Ticket Panel</h2>
              <p className="mt-1 text-xs text-[#9CA3AF]">
                Deploy a new panel stored in the guild ticket schema.
              </p>
            </div>

            <form onSubmit={handleCreatePanel} className="mt-5 space-y-4">
              <div>
                <label htmlFor="tp-name" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                  Panel Name
                </label>
                <input
                  id="tp-name"
                  type="text"
                  value={panelName}
                  onChange={(e) => setPanelName(e.target.value)}
                  placeholder="Billing & Verification Desk"
                  className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white placeholder-[#6B7280]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tp-cat" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                    Category ID
                  </label>
                  <input
                    id="tp-cat"
                    type="text"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#0E1116] border border-[#262C38] rounded-md text-white"
                  />
                </div>
                <div>
                  <label htmlFor="tp-role" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                    Support Role ID
                  </label>
                  <input
                    id="tp-role"
                    type="text"
                    value={supportRoleId}
                    onChange={(e) => setSupportRoleId(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#0E1116] border border-[#262C38] rounded-md text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="tp-transcript" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                  Transcript Log Channel ID
                </label>
                <input
                  id="tp-transcript"
                  type="text"
                  value={transcriptChannelId}
                  onChange={(e) => setTranscriptChannelId(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#0E1116] border border-[#262C38] rounded-md text-white"
                />
              </div>

              <div>
                <label htmlFor="tp-welcome-title" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                  Welcome Embed Title
                </label>
                <input
                  id="tp-welcome-title"
                  type="text"
                  value={welcomeTitle}
                  onChange={(e) => setWelcomeTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white"
                />
              </div>

              <div>
                <label htmlFor="tp-welcome-desc" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                  Welcome Message Template
                </label>
                <textarea
                  id="tp-welcome-desc"
                  rows={3}
                  value={welcomeDescription}
                  onChange={(e) => setWelcomeDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={creatingPanel}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  {creatingPanel ? 'Creating...' : 'Create Panel'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
