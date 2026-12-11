import { useEffect, useState } from 'react';
import { Play, Plus, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import type {
  AutoModConfig,
  AutoModEvalResult,
  AutoModModule,
  AutoModPunishment,
  GuildRecord,
} from '../shared/types';

interface AutoModSectionProps {
  guild: GuildRecord;
  onGuildUpdated: (updated: GuildRecord, message: string) => void;
  onError: (message: string) => void;
}

const SAMPLE_PRESETS = [
  {
    label: 'Obfuscated Nitro Scam',
    text: 'Claim fr33 n\u200bitr0 at discord.gg/fake-drop',
    burst: 6,
  },
  {
    label: 'Homoglyph Bypass',
    text: 'Check out this $c@ml1nk for free rewards',
    burst: 2,
  },
  {
    label: 'Clean Message',
    text: 'Anyone ready for ranked scrims at 8 PM?',
    burst: 1,
  },
];

export function AutoModSection({ guild, onGuildUpdated, onError }: AutoModSectionProps) {
  const [draft, setDraft] = useState<AutoModConfig>(guild.automod);
  const [newWord, setNewWord] = useState('');
  const [saving, setSaving] = useState(false);

  const [testInput, setTestInput] = useState('Claim fr33 n\u200bitr0 at discord.gg/fake-drop');
  const [testBurstCount, setTestBurstCount] = useState(2);
  const [testing, setTesting] = useState(false);
  const [evalResult, setEvalResult] = useState<AutoModEvalResult | null>(null);

  useEffect(() => {
    setDraft(guild.automod);
    setEvalResult(null);
  }, [guild.id, guild.automod]);

  async function saveAutoMod(next: AutoModConfig, message: string) {
    setSaving(true);
    try {
      const updated = await api.updateAutoMod(guild.id, next);
      onGuildUpdated(updated, message);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update AutoMod settings.');
    } finally {
      setSaving(false);
    }
  }

  function handleAddWord(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newWord.trim().toLowerCase();
    if (!cleaned) {
      onError('Enter a word or phrase to block.');
      return;
    }
    if (draft.badwords.includes(cleaned)) {
      onError(`"${cleaned}" is already in the blocked list.`);
      return;
    }
    const next = { ...draft, badwords: [...draft.badwords, cleaned] };
    setDraft(next);
    setNewWord('');
    void saveAutoMod(next, `Added "${cleaned}" to AutoMod blocked words.`);
  }

  function handleRemoveWord(word: string) {
    const next = { ...draft, badwords: draft.badwords.filter((w) => w !== word) };
    setDraft(next);
    void saveAutoMod(next, `Removed "${word}" from blocked words.`);
  }

  async function handleRunTest(e: React.FormEvent) {
    e.preventDefault();
    if (!testInput.trim()) {
      onError('Enter a sample message to test.');
      return;
    }
    setTesting(true);
    try {
      const result = await api.testAutoMod(guild.id, testInput, testBurstCount);
      setEvalResult(result);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'AutoMod inspection failed.');
    } finally {
      setTesting(false);
    }
  }

  const modules: Array<{
    key: AutoModModule;
    title: string;
    desc: string;
    enabled: boolean;
  }> = [
    {
      key: 'antispam',
      title: 'Anti-Spam Burst Limiter',
      desc: 'Tracks sliding-window message frequency per member.',
      enabled: draft.antispam,
    },
    {
      key: 'antilink',
      title: 'Anti-Link & Invite Blocker',
      desc: 'Catches URLs, discord.gg invites, shorteners, IP addresses, and spaced domains.',
      enabled: draft.antilink,
    },
    {
      key: 'antiword',
      title: 'Anti-Word Homoglyph Filter',
      desc: 'Normalizes Cyrillic, Greek, leetspeak, and zero-width characters before matching.',
      enabled: draft.antiword,
    },
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
      {/* Left: Filter Rules & Blocked Terms */}
      <section className="xl:col-span-7 border border-[#262C38] rounded-lg bg-[#151921] p-6 space-y-6">
        <div className="pb-4 border-b border-[#262C38]">
          <h2 className="text-base font-semibold text-white">AutoMod Filter Modules</h2>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Configure active filters, spam thresholds, and per-module enforcement actions.
          </p>
        </div>

        <div className="divide-y divide-[#262C38]/70">
          {modules.map((mod) => (
            <div
              key={mod.key}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={mod.enabled}
                    aria-label={`Toggle ${mod.title}`}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        [mod.key]: !mod.enabled,
                      })
                    }
                    className={`relative inline-flex h-5 w-10 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                      mod.enabled
                        ? 'bg-[#5865F2] border-[#5865F2]'
                        : 'bg-[#0E1116] border-[#374151]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                        mod.enabled ? 'translate-x-5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <span className="text-sm font-medium text-white">{mod.title}</span>
                </div>
                <p className="mt-1 text-xs text-[#9CA3AF] pl-13">{mod.desc}</p>
              </div>

              <div className="shrink-0 pl-13 sm:pl-0">
                <label className="sr-only" htmlFor={`punish-${mod.key}`}>
                  Punishment for {mod.title}
                </label>
                <select
                  id={`punish-${mod.key}`}
                  value={draft.punishments[mod.key]}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      punishments: {
                        ...draft.punishments,
                        [mod.key]: e.target.value as AutoModPunishment,
                      },
                    })
                  }
                  className="px-3 py-1.5 text-xs bg-[#0E1116] border border-[#262C38] rounded-md text-[#E5E7EB]"
                >
                  <option value="delete">Delete Message</option>
                  <option value="warn">Delete & Warn</option>
                  <option value="mute">Delete & Mute</option>
                  <option value="kick">Kick Member</option>
                </select>
              </div>
            </div>
          ))}
        </div>

        {/* Spam Threshold Inputs */}
        <div className="pt-4 border-t border-[#262C38] grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="am-max-msg" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Max Messages
            </label>
            <input
              id="am-max-msg"
              type="number"
              min={2}
              max={50}
              value={draft.spamMaxMessages}
              onChange={(e) =>
                setDraft({ ...draft, spamMaxMessages: Number(e.target.value) || 5 })
              }
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#0E1116] border border-[#262C38] rounded-md text-white"
            />
          </div>
          <div>
            <label htmlFor="am-interval" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Interval (seconds)
            </label>
            <input
              id="am-interval"
              type="number"
              min={1}
              max={60}
              value={draft.spamInterval}
              onChange={(e) =>
                setDraft({ ...draft, spamInterval: Number(e.target.value) || 5 })
              }
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#0E1116] border border-[#262C38] rounded-md text-white"
            />
          </div>
          <div>
            <label htmlFor="am-mute-dur" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Mute Duration (sec)
            </label>
            <input
              id="am-mute-dur"
              type="number"
              min={30}
              max={86400}
              value={draft.muteDurationSeconds}
              onChange={(e) =>
                setDraft({ ...draft, muteDurationSeconds: Number(e.target.value) || 600 })
              }
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#0E1116] border border-[#262C38] rounded-md text-white"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={() => saveAutoMod(draft, 'AutoMod filter policy saved.')}
            className="px-4 py-2 text-sm font-medium text-white bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save AutoMod Policy'}
          </button>
        </div>

        {/* Blocked Words */}
        <div className="pt-5 border-t border-[#262C38]">
          <h3 className="text-sm font-semibold text-white">Blocked Words & Phrases</h3>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            Matched after Unicode NFKD folding and homoglyph substitution.
          </p>

          <form onSubmit={handleAddWord} className="mt-3 flex gap-2">
            <input
              type="text"
              aria-label="Add blocked word"
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              placeholder="Add blocked word or phrase"
              className="flex-1 min-w-0 px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white placeholder-[#6B7280]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-[#1F2532] hover:bg-[#2A3142] text-white border border-[#323A4A] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Word
            </button>
          </form>

          {draft.badwords.length === 0 ? (
            <p className="mt-4 text-xs text-[#9CA3AF]">No blocked words configured for this server.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[#262C38]/70 border-t border-[#262C38]">
              {draft.badwords.map((word) => (
                <li key={word} className="py-2 flex items-center justify-between gap-2 text-sm">
                  <span className="font-mono text-xs text-[#E5E7EB]">{word}</span>
                  <button
                    type="button"
                    aria-label={`Remove blocked word ${word}`}
                    onClick={() => handleRemoveWord(word)}
                    className="p-1.5 text-[#9CA3AF] hover:text-[#EF4444] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Right: Live Homoglyph & Message Filter Tester */}
      <section className="xl:col-span-5 border border-[#262C38] rounded-lg bg-[#151921] p-6 flex flex-col justify-between">
        <div>
          <div className="pb-4 border-b border-[#262C38]">
            <h2 className="text-base font-semibold text-white">Live Homoglyph & Filter Inspector</h2>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              Test how the ported AutoMod normalizer inspects obfuscated messages against saved rules.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {SAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setTestInput(preset.text);
                  setTestBurstCount(preset.burst);
                }}
                className="px-2.5 py-1.5 text-xs font-medium bg-[#1F2532] hover:bg-[#2A3142] text-[#E5E7EB] border border-[#323A4A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleRunTest} className="mt-4 space-y-4">
            <div>
              <label htmlFor="am-test-msg" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Sample Discord Message
              </label>
              <textarea
                id="am-test-msg"
                rows={3}
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                placeholder="Type a message with leetspeak, Cyrillic characters, or invite links..."
                className="w-full px-3 py-2 text-sm font-mono bg-[#0E1116] border border-[#262C38] rounded-md text-white"
              />
            </div>

            <div className="flex items-end justify-between gap-4">
              <div className="w-40">
                <label htmlFor="am-test-burst" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                  Simulated Burst Count
                </label>
                <input
                  id="am-test-burst"
                  type="number"
                  min={1}
                  max={25}
                  value={testBurstCount}
                  onChange={(e) => setTestBurstCount(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#0E1116] border border-[#262C38] rounded-md text-white"
                />
              </div>
              <button
                type="submit"
                disabled={testing}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                {testing ? 'Inspecting...' : 'Test Message'}
              </button>
            </div>
          </form>

          {/* Inspection Output */}
          <div className="mt-6 pt-5 border-t border-[#262C38]">
            {!evalResult ? (
              <p className="text-xs text-[#9CA3AF]">
                Run a test to inspect normalized ASCII text and matched AutoMod rules.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#9CA3AF]">Evaluation Verdict</span>
                  <span
                    className={`text-xs font-semibold ${
                      evalResult.flagged ? 'text-[#EF4444]' : 'text-[#22C55E]'
                    }`}
                  >
                    {evalResult.flagged
                      ? `Flagged (${evalResult.triggers.length} rule${evalResult.triggers.length > 1 ? 's' : ''})`
                      : 'Passed — Clean Message'}
                  </span>
                </div>

                <div>
                  <p className="text-xs text-[#9CA3AF] mb-1">Normalized Text</p>
                  <div className="p-3 rounded-md bg-[#0E1116] border border-[#262C38] font-mono text-xs text-[#E5E7EB] break-all">
                    {evalResult.normalizedText}
                  </div>
                </div>

                {evalResult.triggers.length > 0 && (
                  <ul className="divide-y divide-[#262C38]/70 border-t border-[#262C38]">
                    {evalResult.triggers.map((trigger) => (
                      <li key={trigger.module} className="py-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#F59E0B]">{trigger.label}</span>
                          <span className="font-mono text-[#E5E7EB] uppercase">
                            Action: {trigger.punishment}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#D1D5DB]">{trigger.detail}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
