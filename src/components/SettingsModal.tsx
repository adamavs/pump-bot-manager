import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AccountSettings, CURRENCY_CODE } from '../types/trading';
import { round2 } from '../utils/trading';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AccountSettings;
  onClose: () => void;
  onSave: (next: AccountSettings) => void;
}

export function SettingsModal({ isOpen, settings, onClose, onSave }: SettingsModalProps) {
  const [initialCapitalInput, setInitialCapitalInput] = useState('');
  const [fixedEntryInput, setFixedEntryInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setInitialCapitalInput(settings.initialCapital > 0 ? String(settings.initialCapital) : '');
      setFixedEntryInput(settings.fixedEntryAmount > 0 ? String(settings.fixedEntryAmount) : '');
      setError(null);
    }
  }, [isOpen, settings]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const initialCapital = Number(initialCapitalInput);
    const fixedEntryAmount = Number(fixedEntryInput);

    if (!Number.isFinite(initialCapital) || initialCapital <= 0) {
      setError('يرجى إدخال رأس المال الأصلي بقيمة أكبر من صفر.');
      return;
    }
    if (!Number.isFinite(fixedEntryAmount) || fixedEntryAmount <= 0) {
      setError('يرجى إدخال مبلغ الدخول الثابت لكل صفقة بقيمة أكبر من صفر.');
      return;
    }

    onSave({
      initialCapital: round2(initialCapital),
      fixedEntryAmount: round2(fixedEntryAmount),
      isConfigured: true,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#2A3040] bg-[#13161D] p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 id="settings-modal-title" className="text-lg font-bold text-[#F4F6F9]">
            إعدادات الحساب ({CURRENCY_CODE})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الإعدادات"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#9CA3AF] transition-colors hover:bg-[#1F2430] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="modal-initial-capital"
              className="mb-1.5 block text-xs font-semibold text-[#D1D5DB]"
            >
              رأس المال الأصلي ({CURRENCY_CODE})
            </label>
            <div className="relative">
              <input
                id="modal-initial-capital"
                type="number"
                step="any"
                min="0"
                inputMode="decimal"
                dir="ltr"
                value={initialCapitalInput}
                onChange={(e) => setInitialCapitalInput(e.target.value)}
                className="min-h-[46px] w-full rounded-lg border border-[#2A3040] bg-[#0B0D11] py-2.5 pl-3.5 pr-12 font-mono text-sm tabular-nums text-[#F4F6F9] focus:border-[#F97316] focus:outline-none"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-[#9CA3AF]">
                {CURRENCY_CODE}
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-fixed-entry"
              className="mb-1.5 block text-xs font-semibold text-[#D1D5DB]"
            >
              مبلغ الدخول الثابت لكل صفقة ({CURRENCY_CODE})
            </label>
            <div className="relative">
              <input
                id="modal-fixed-entry"
                type="number"
                step="any"
                min="0"
                inputMode="decimal"
                dir="ltr"
                value={fixedEntryInput}
                onChange={(e) => setFixedEntryInput(e.target.value)}
                className="min-h-[46px] w-full rounded-lg border border-[#2A3040] bg-[#0B0D11] py-2.5 pl-3.5 pr-12 font-mono text-sm tabular-nums text-[#F4F6F9] focus:border-[#F97316] focus:outline-none"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-[#9CA3AF]">
                {CURRENCY_CODE}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[#6B7280]">
              مبلغ ثابت غير تراكمي لا يتغير تلقائياً مع تغير الرصيد.
            </p>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#F87171]">
              {error}
            </p>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="min-h-[44px] flex-1 cursor-pointer rounded-lg bg-[#F97316] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#EA580C]"
            >
              حفظ التعديلات
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] cursor-pointer rounded-lg border border-[#2A3040] bg-[#1A1E28] px-4 py-2.5 text-sm font-semibold text-[#D1D5DB] transition-colors hover:text-white"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
