import { useEffect, useState } from 'react';
import { Check, Copy, Plus, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import {
  generateLtcUri,
  generateUpiUri,
  isValidLtcAddress,
  isValidUpiId,
} from '../shared/botLogic';
import type { GuildRecord, PaymentProfile } from '../shared/types';

interface PaymentsAndRespondersSectionProps {
  guild: GuildRecord;
  onGuildUpdated: (updated: GuildRecord, message: string) => void;
  onError: (message: string) => void;
}

export function PaymentsAndRespondersSection({
  guild,
  onGuildUpdated,
  onError,
}: PaymentsAndRespondersSectionProps) {
  const [payments, setPayments] = useState<PaymentProfile>(guild.payments);
  const [upiAmount, setUpiAmount] = useState('250');
  const [ltcAmount, setLtcAmount] = useState('0.25');
  const [savingPayments, setSavingPayments] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'upi' | 'ltc' | null>(null);

  const [trigger, setTrigger] = useState('');
  const [response, setResponse] = useState('');
  const [matchMode, setMatchMode] = useState<'exact' | 'contains'>('contains');
  const [addingResponder, setAddingResponder] = useState(false);

  useEffect(() => {
    setPayments(guild.payments);
  }, [guild.id, guild.payments]);

  const upiValid = isValidUpiId(payments.upiId);
  const ltcValid = isValidLtcAddress(payments.ltcAddress);

  const upiUri = upiValid
    ? generateUpiUri(payments.upiId, Number(upiAmount) || undefined, payments.upiPayeeName)
    : '';
  const ltcUri = ltcValid
    ? generateLtcUri(payments.ltcAddress, Number(ltcAmount) || undefined)
    : '';

  async function handleSavePayments(e: React.FormEvent) {
    e.preventDefault();
    if (payments.upiId.trim() && !isValidUpiId(payments.upiId)) {
      onError('Invalid UPI ID format (expected name@bank).');
      return;
    }
    if (payments.ltcAddress.trim() && !isValidLtcAddress(payments.ltcAddress)) {
      onError('Invalid Litecoin address (must start with L, M, or ltc1).');
      return;
    }
    setSavingPayments(true);
    try {
      const updated = await api.updatePayments(guild.id, payments);
      onGuildUpdated(updated, 'Guild UPI and Litecoin payment profiles saved.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save payment profiles.');
    } finally {
      setSavingPayments(false);
    }
  }

  async function handleAddResponder(e: React.FormEvent) {
    e.preventDefault();
    if (!trigger.trim() || !response.trim()) {
      onError('Both trigger phrase and response text are required.');
      return;
    }
    setAddingResponder(true);
    try {
      const updated = await api.createResponder(guild.id, {
        trigger: trigger.trim(),
        response: response.trim(),
        matchMode,
      });
      setTrigger('');
      setResponse('');
      onGuildUpdated(updated, `Added auto-responder for "${trigger.trim()}".`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to add auto-responder.');
    } finally {
      setAddingResponder(false);
    }
  }

  async function handleDeleteResponder(id: string) {
    try {
      const updated = await api.deleteResponder(guild.id, id);
      onGuildUpdated(updated, 'Removed auto-responder rule.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to remove auto-responder.');
    }
  }

  function copyValue(key: 'upi' | 'ltc', text: string) {
    void navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
      {/* Left: UPI & LTC Payment Profiles */}
      <section className="xl:col-span-7 border border-[#262C38] rounded-lg bg-[#151921] p-6 space-y-6">
        <div className="pb-4 border-b border-[#262C38]">
          <h2 className="text-base font-semibold text-white">UPI (INR) & Litecoin Payment Profiles</h2>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Default server payment credentials used by <span className="font-mono text-[#E5E7EB]">{guild.prefix}upi</span> and{' '}
            <span className="font-mono text-[#E5E7EB]">{guild.prefix}ltc</span>.
          </p>
        </div>

        <form onSubmit={handleSavePayments} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pay-upi" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Default Guild UPI ID
              </label>
              <input
                id="pay-upi"
                type="text"
                value={payments.upiId}
                onChange={(e) => setPayments({ ...payments, upiId: e.target.value })}
                placeholder="merchant@upi"
                className="w-full px-3 py-2 text-sm font-mono bg-[#0E1116] border border-[#262C38] rounded-md text-white placeholder-[#6B7280]"
              />
            </div>
            <div>
              <label htmlFor="pay-payee" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                UPI Payee Name
              </label>
              <input
                id="pay-payee"
                type="text"
                value={payments.upiPayeeName}
                onChange={(e) => setPayments({ ...payments, upiPayeeName: e.target.value })}
                placeholder="Server Storefront"
                className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white placeholder-[#6B7280]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pay-ltc" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Default Litecoin Address
              </label>
              <input
                id="pay-ltc"
                type="text"
                value={payments.ltcAddress}
                onChange={(e) => setPayments({ ...payments, ltcAddress: e.target.value })}
                placeholder="ltc1q..."
                className="w-full px-3 py-2 text-sm font-mono bg-[#0E1116] border border-[#262C38] rounded-md text-white placeholder-[#6B7280]"
              />
            </div>
            <div>
              <label htmlFor="pay-ltc-label" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Wallet Label
              </label>
              <input
                id="pay-ltc-label"
                type="text"
                value={payments.ltcLabel}
                onChange={(e) => setPayments({ ...payments, ltcLabel: e.target.value })}
                placeholder="Treasury Wallet"
                className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white placeholder-[#6B7280]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPayments}
              className="px-4 py-2 text-sm font-medium text-white bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {savingPayments ? 'Saving...' : 'Save Payment Profiles'}
            </button>
          </div>
        </form>

        {/* Live Payment URI Preview */}
        <div className="pt-5 border-t border-[#262C38] space-y-4">
          <h3 className="text-sm font-semibold text-white">Payment Link Preview</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-md bg-[#0E1116] border border-[#262C38] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="upi-amt" className="text-xs font-medium text-[#D1D5DB]">
                  UPI Amount (INR)
                </label>
                <input
                  id="upi-amt"
                  type="number"
                  min={0}
                  step="1"
                  value={upiAmount}
                  onChange={(e) => setUpiAmount(e.target.value)}
                  className="w-24 px-2 py-1 text-xs font-mono tabular-nums bg-[#151921] border border-[#262C38] rounded text-white text-right"
                />
              </div>
              {upiUri ? (
                <>
                  <p className="font-mono text-xs text-[#E5E7EB] break-all">{upiUri}</p>
                  <button
                    type="button"
                    onClick={() => copyValue('upi', upiUri)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#818CF8] hover:text-white cursor-pointer"
                  >
                    {copiedKey === 'upi' ? <Check className="w-3.5 h-3.5 text-[#22C55E]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === 'upi' ? 'Copied UPI URI' : 'Copy UPI URI'}
                  </button>
                </>
              ) : (
                <p className="text-xs text-[#9CA3AF]">Enter a valid UPI ID above to generate a link.</p>
              )}
            </div>

            <div className="p-4 rounded-md bg-[#0E1116] border border-[#262C38] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ltc-amt" className="text-xs font-medium text-[#D1D5DB]">
                  Litecoin Amount (LTC)
                </label>
                <input
                  id="ltc-amt"
                  type="number"
                  min={0}
                  step="0.01"
                  value={ltcAmount}
                  onChange={(e) => setLtcAmount(e.target.value)}
                  className="w-24 px-2 py-1 text-xs font-mono tabular-nums bg-[#151921] border border-[#262C38] rounded text-white text-right"
                />
              </div>
              {ltcUri ? (
                <>
                  <p className="font-mono text-xs text-[#E5E7EB] break-all">{ltcUri}</p>
                  <button
                    type="button"
                    onClick={() => copyValue('ltc', ltcUri)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#818CF8] hover:text-white cursor-pointer"
                  >
                    {copiedKey === 'ltc' ? <Check className="w-3.5 h-3.5 text-[#22C55E]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === 'ltc' ? 'Copied LTC URI' : 'Copy LTC URI'}
                  </button>
                </>
              ) : (
                <p className="text-xs text-[#9CA3AF]">Enter a valid Litecoin address above to generate a URI.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Right: Auto-Responders */}
      <section className="xl:col-span-5 border border-[#262C38] rounded-lg bg-[#151921] p-6 space-y-5">
        <div className="pb-4 border-b border-[#262C38]">
          <h2 className="text-base font-semibold text-white">Auto-Responders</h2>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            Trigger automated replies when members mention specific keywords.
          </p>
        </div>

        <form onSubmit={handleAddResponder} className="space-y-3">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label htmlFor="ar-trigger" className="block text-xs font-medium text-[#D1D5DB] mb-1">
                Trigger Keyword
              </label>
              <input
                id="ar-trigger"
                type="text"
                value={trigger}
                onChange={(e) => setTrigger(e.target.value)}
                placeholder="e.g. support"
                className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white placeholder-[#6B7280]"
              />
            </div>
            <div>
              <label htmlFor="ar-mode" className="block text-xs font-medium text-[#D1D5DB] mb-1">
                Match
              </label>
              <select
                id="ar-mode"
                value={matchMode}
                onChange={(e) => setMatchMode(e.target.value as 'exact' | 'contains')}
                className="w-full px-2.5 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white"
              >
                <option value="contains">Contains</option>
                <option value="exact">Exact</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="ar-response" className="block text-xs font-medium text-[#D1D5DB] mb-1">
              Reply Content
            </label>
            <textarea
              id="ar-response"
              rows={2}
              value={response}
              onChange={(e) => setResponse(e.target.value)}
              placeholder="Automated channel reply..."
              className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-[#262C38] rounded-md text-white placeholder-[#6B7280]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={addingResponder}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1F2532] hover:bg-[#2A3142] border border-[#323A4A] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              {addingResponder ? 'Adding...' : 'Add Rule'}
            </button>
          </div>
        </form>

        <div className="pt-4 border-t border-[#262C38]">
          {guild.responders.length === 0 ? (
            <p className="text-xs text-[#9CA3AF]">No auto-responders configured for this server.</p>
          ) : (
            <ul className="divide-y divide-[#262C38]/70">
              {guild.responders.map((item) => (
                <li key={item.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-mono text-white">
                      {item.trigger} <span className="text-[#9CA3AF]">· {item.matchMode}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#D1D5DB] break-words">{item.response}</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete responder ${item.trigger}`}
                    onClick={() => handleDeleteResponder(item.id)}
                    className="p-1.5 text-[#9CA3AF] hover:text-[#EF4444] shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
