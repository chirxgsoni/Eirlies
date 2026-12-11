import { useEffect, useState } from 'react';
import { Check, Copy, Plus, Trash2 } from 'lucide-react';
import { parseHexColor, safeFormat } from '../shared/botLogic';
import type { EmbedDraft, GuildRecord } from '../shared/types';

interface EmbedBuilderSectionProps {
  guild: GuildRecord;
}

const TEMPLATE_TOKENS = [
  '{user.mention}',
  '{guild.name}',
  '{guild.member_count}',
  '{bold:Important}',
  '{mono:Code}',
  '{italic:Note}',
];

export function EmbedBuilderSection({ guild }: EmbedBuilderSectionProps) {
  const [draft, setDraft] = useState<EmbedDraft>({
    authorName: `${guild.branding.nickname} Security`,
    title: '{bold:Welcome to {guild.name}}',
    description:
      'Hello {user.mention}, you are member #{guild.member_count}.\nUse {mono:' +
      guild.prefix +
      'help} to explore security, voice rooms, and support tickets.',
    color: guild.branding.accentColor || '#5865F2',
    footerText: 'Eirlies Embed Engine',
    timestamp: true,
    fields: [
      {
        id: 'f-1',
        name: 'Protection Status',
        value: 'Anti-Nuke & AutoMod homoglyph filtering active.',
        inline: true,
      },
      {
        id: 'f-2',
        name: 'Need Assistance?',
        value: 'Open a support ticket in #help-desk.',
        inline: true,
      },
    ],
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setDraft((prev) => ({
      ...prev,
      authorName: `${guild.branding.nickname} Security`,
      color: guild.branding.accentColor || '#5865F2',
    }));
  }, [guild.id, guild.branding.nickname, guild.branding.accentColor]);

  const previewCtx = {
    userName: 'Aarav',
    userId: '1094122525836972084',
    guildName: guild.name,
    guildId: guild.id,
    memberCount: guild.memberCount,
  };

  const resolvedColor = parseHexColor(draft.color);
  const resolvedAuthor = safeFormat(draft.authorName, previewCtx);
  const resolvedTitle = safeFormat(draft.title, previewCtx);
  const resolvedDesc = safeFormat(draft.description, previewCtx);
  const resolvedFooter = safeFormat(draft.footerText, previewCtx);

  function addField() {
    setDraft((prev) => ({
      ...prev,
      fields: [
        ...prev.fields,
        { id: `f-${Date.now()}`, name: 'New Field', value: 'Field value', inline: false },
      ],
    }));
  }

  function updateField(id: string, patch: Partial<EmbedDraft['fields'][number]>) {
    setDraft((prev) => ({
      ...prev,
      fields: prev.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  }

  function removeField(id: string) {
    setDraft((prev) => ({
      ...prev,
      fields: prev.fields.filter((f) => f.id !== id),
    }));
  }

  function handleCopyJson() {
    const payload = {
      author: resolvedAuthor ? { name: resolvedAuthor } : undefined,
      title: resolvedTitle || undefined,
      description: resolvedDesc || undefined,
      color: Number.parseInt(resolvedColor.slice(1), 16),
      fields: draft.fields.map((f) => ({
        name: safeFormat(f.name, previewCtx),
        value: safeFormat(f.value, previewCtx),
        inline: f.inline,
      })),
      footer: resolvedFooter ? { text: resolvedFooter } : undefined,
      timestamp: draft.timestamp ? new Date().toISOString() : undefined,
    };
    void navigator.clipboard?.writeText(JSON.stringify(payload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
      {/* Editor */}
      <section className="xl:col-span-7 border border-[#262C38] rounded-lg bg-[#151921] p-6 space-y-5">
        <div className="pb-4 border-b border-[#262C38] flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">Discord Embed Builder</h2>
            <p className="mt-1 text-xs text-[#9CA3AF]">
              Supports placeholders and Unicode typography tags ported from utils/formatting.py.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1F2532] hover:bg-[#2A3142] text-white border border-[#323A4A] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#22C55E]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied JSON' : 'Copy JSON'}
          </button>
        </div>

        {/* Quick Insert Tokens */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#9CA3AF]">Insert into description:</span>
          {TEMPLATE_TOKENS.map((token) => (
            <button
              key={token}
              type="button"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  description: `${prev.description}${prev.description.endsWith(' ') || !prev.description ? '' : ' '}${token}`,
                }))
              }
              className="px-2 py-1 text-xs font-mono bg-[#0E1116] hover:bg-[#1F2532] text-[#D1D5DB] border border-[#262C38] rounded transition-colors cursor-pointer"
            >
              {token}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="emb-author" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Author Header
            </label>
            <input
              id="emb-author"
              type="text"
              value={draft.authorName}
              onChange={(e) => setDraft({ ...draft, authorName: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white"
            />
          </div>
          <div>
            <label htmlFor="emb-color" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Accent Hex
            </label>
            <div className="flex items-center gap-2">
              <input
                aria-label="Embed color picker"
                type="color"
                value={resolvedColor}
                onChange={(e) => setDraft({ ...draft, color: e.target.value })}
                className="h-9 w-10 rounded border border-[#262C38] bg-[#0E1116] p-0.5 cursor-pointer"
              />
              <input
                id="emb-color"
                type="text"
                value={draft.color}
                onChange={(e) => setDraft({ ...draft, color: e.target.value })}
                className="flex-1 min-w-0 px-2.5 py-2 text-sm font-mono bg-[#0E1116] border border-[#262C38] rounded-md text-white"
              />
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="emb-title" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
            Title
          </label>
          <input
            id="emb-title"
            type="text"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white"
          />
        </div>

        <div>
          <label htmlFor="emb-desc" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
            Description
          </label>
          <textarea
            id="emb-desc"
            rows={4}
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white"
          />
        </div>

        {/* Dynamic Fields */}
        <div className="pt-3 border-t border-[#262C38] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#D1D5DB]">Embed Fields ({draft.fields.length})</h3>
            <button
              type="button"
              onClick={addField}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#1F2532] hover:bg-[#2A3142] border border-[#323A4A] rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Field
            </button>
          </div>

          {draft.fields.map((field) => (
            <div
              key={field.id}
              className="p-3 rounded-md bg-[#0E1116] border border-[#262C38] space-y-2.5"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  aria-label="Field name"
                  value={field.name}
                  onChange={(e) => updateField(field.id, { name: e.target.value })}
                  placeholder="Field name"
                  className="flex-1 px-2.5 py-1.5 text-xs bg-[#151921] border border-[#262C38] rounded text-white"
                />
                <label className="flex items-center gap-1.5 text-xs text-[#9CA3AF] whitespace-nowrap cursor-pointer">
                  <input
                    type="checkbox"
                    checked={field.inline}
                    onChange={(e) => updateField(field.id, { inline: e.target.checked })}
                    className="accent-[#5865F2]"
                  />
                  Inline
                </label>
                <button
                  type="button"
                  aria-label={`Remove field ${field.name}`}
                  onClick={() => removeField(field.id)}
                  className="p-1 text-[#9CA3AF] hover:text-[#EF4444] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                type="text"
                aria-label="Field value"
                value={field.value}
                onChange={(e) => updateField(field.id, { value: e.target.value })}
                placeholder="Field value"
                className="w-full px-2.5 py-1.5 text-xs bg-[#151921] border border-[#262C38] rounded text-[#E5E7EB]"
              />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#262C38]">
          <div>
            <label htmlFor="emb-footer" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Footer Text
            </label>
            <input
              id="emb-footer"
              type="text"
              value={draft.footerText}
              onChange={(e) => setDraft({ ...draft, footerText: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white"
            />
          </div>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-sm text-[#E5E7EB] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.timestamp}
                onChange={(e) => setDraft({ ...draft, timestamp: e.target.checked })}
                className="accent-[#5865F2]"
              />
              Include UTC Timestamp
            </label>
          </div>
        </div>
      </section>

      {/* Live Discord Preview */}
      <section className="xl:col-span-5 border border-[#262C38] rounded-lg bg-[#151921] p-6">
        <div className="pb-4 border-b border-[#262C38]">
          <h2 className="text-base font-semibold text-white">Live Discord Preview</h2>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            Simulated for member @Aarav in {guild.name}.
          </p>
        </div>

        <div className="mt-5 rounded-lg bg-[#313338] p-4">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-full bg-[#5865F2] flex items-center justify-center text-xs font-semibold text-white shrink-0">
              {guild.branding.nickname.slice(0, 2).toUpperCase()}
            </div>
            <div className="text-sm font-semibold text-white">{guild.branding.nickname}</div>
            <span className="text-[11px] font-mono text-[#949BA4]">APP · Today at 10:15</span>
          </div>

          {/* Authentic Discord Embed Container */}
          <div
            data-testid="discord-embed-preview"
            className="rounded bg-[#2B2D31] p-4 space-y-2.5 border border-[#1E1F22]"
            style={{ boxShadow: `inset 4px 0 0 0 ${resolvedColor}` }}
          >
            {resolvedAuthor && (
              <div className="text-xs font-medium text-[#DBDEE1] pl-2">{resolvedAuthor}</div>
            )}
            {resolvedTitle && (
              <div className="text-base font-semibold text-white pl-2">{resolvedTitle}</div>
            )}
            {resolvedDesc && (
              <p className="text-sm text-[#DBDEE1] whitespace-pre-wrap leading-relaxed pl-2">
                {resolvedDesc}
              </p>
            )}

            {draft.fields.length > 0 && (
              <div className="grid grid-cols-12 gap-3 pt-1 pl-2">
                {draft.fields.map((field) => (
                  <div
                    key={field.id}
                    className={field.inline ? 'col-span-6' : 'col-span-12'}
                  >
                    <div className="text-xs font-semibold text-white">
                      {safeFormat(field.name, previewCtx)}
                    </div>
                    <div className="mt-0.5 text-xs text-[#DBDEE1]">
                      {safeFormat(field.value, previewCtx)}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {(resolvedFooter || draft.timestamp) && (
              <div className="pt-2 text-[11px] text-[#949BA4] pl-2">
                {resolvedFooter}
                {resolvedFooter && draft.timestamp ? ' · ' : ''}
                {draft.timestamp ? 'Today at 10:15' : ''}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
