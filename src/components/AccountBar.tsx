import { FormEvent, useState } from 'react';
import { Check, RotateCcw, Settings2 } from 'lucide-react';
import { AccountSettings, CURRENCY_CODE } from '../types/trading';
import { formatAvsNumber, round2 } from '../utils/trading';

interface AccountBarProps {
  settings: AccountSettings;
  totalBotFees: number;
  onSaveSettings: (next: AccountSettings) => void;
  onOpenSettingsModal: () => void;
  onOpenResetModal: () => void;
}

export function AccountBar({
  settings,
  totalBotFees,
  onSaveSettings,
  onOpenSettingsModal,
  onOpenResetModal,
}: AccountBarProps) {
  const [initialCapitalInput, setInitialCapitalInput] = useState(
    settings.initialCapital > 0 ? String(settings.initialCapital) : ''
  );
  const [fixedEntryInput, setFixedEntryInput] = useState(
    settings.fixedEntryAmount > 0 ? String(settings.fixedEntryAmount) : ''
  );
  const [error, setError] = useState<string | null>(null);

  const handleQuickSetup = (e: FormEvent) => {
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

    setError(null);
    onSaveSettings({
      initialCapital: round2(initialCapital),
      fixedEntryAmount: round2(fixedEntryAmount),
      isConfigured: true,
    });
  };

  if (!settings.isConfigured) {
    return (
      <section
        aria-labelledby="quick-setup-heading"
        className="rounded-xl border border-[#2A3040] bg-[#13161D] p-5 sm:p-6"
      >
        <div className="mb-4">
          <h1
            id="quick-setup-heading"
            className="text-lg font-bold text-[#F4F6F9] sm:text-xl"
          >
            إعداد حساب PUMP BOT
          </h1>
          <p className="mt-0.5 text-sm text-[#9CA3AF]">
            أدخل رأس المال الأصلي ومبلغ الدخول الثابت بعملة {CURRENCY_CODE} للبدء فوراً.
          </p>
        </div>

        <form onSubmit={handleQuickSetup} className="grid grid-cols-1 gap-4 md:grid-cols-3 md:items-end">
          <div>
            <label
              htmlFor="setup-initial-capital"
              className="mb-1.5 block text-xs font-semibold text-[#D1D5DB]"
            >
              رأس المال الأصلي ({CURRENCY_CODE})
            </label>
            <div className="relative">
              <input
                id="setup-initial-capital"
                type="number"
                step="any"
                min="0"
                inputMode="decimal"
                dir="ltr"
                placeholder="1000"
                value={initialCapitalInput}
                onChange={(e) => setInitialCapitalInput(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[#2A3040] bg-[#0B0D11] py-2.5 pl-3.5 pr-12 font-mono text-sm tabular-nums text-[#F4F6F9] placeholder-[#4B5563] transition-colors focus:border-[#F97316] focus:outline-none"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-[#9CA3AF]">
                {CURRENCY_CODE}
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="setup-fixed-entry"
              className="mb-1.5 block text-xs font-semibold text-[#D1D5DB]"
            >
              مبلغ الدخول الثابت ({CURRENCY_CODE})
            </label>
            <div className="relative">
              <input
                id="setup-fixed-entry"
                type="number"
                step="any"
                min="0"
                inputMode="decimal"
                dir="ltr"
                placeholder="50"
                value={fixedEntryInput}
                onChange={(e) => setFixedEntryInput(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[#2A3040] bg-[#0B0D11] py-2.5 pl-3.5 pr-12 font-mono text-sm tabular-nums text-[#F4F6F9] placeholder-[#4B5563] transition-colors focus:border-[#F97316] focus:outline-none"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-[#9CA3AF]">
                {CURRENCY_CODE}
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#F97316] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#EA580C] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>حفظ والبدء</span>
          </button>
        </form>

        {error && (
          <p role="alert" className="mt-3 text-xs font-medium text-[#F87171]">
            {error}
          </p>
        )}
      </section>
    );
  }

  return (
    <section
      aria-label="ملخص إعدادات الحساب"
      className="flex flex-col gap-3 rounded-xl border border-[#222733] bg-[#13161D] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#9CA3AF]">
        <h1 className="text-base font-bold text-[#F4F6F9]">لوحة إدارة رأس المال</h1>
        <span aria-hidden="true" className="hidden text-[#374151] sm:inline">
          ·
        </span>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
          <span>
            رأس المال الأصلي:{' '}
            <strong dir="ltr" className="inline-block font-mono font-semibold tabular-nums text-[#F4F6F9]">
              {formatAvsNumber(settings.initialCapital)} {CURRENCY_CODE}
            </strong>
          </span>
          <span aria-hidden="true" className="text-[#374151]">
            ·
          </span>
          <span>
            إجمالي رسوم البوتات:{' '}
            <strong dir="ltr" className="inline-block font-mono font-semibold tabular-nums text-[#F4F6F9]">
              {formatAvsNumber(totalBotFees)} {CURRENCY_CODE}
            </strong>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenSettingsModal}
          className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2A3040] bg-[#1A1E28] px-3.5 py-2 text-xs font-semibold text-[#E5E7EB] transition-colors hover:border-[#F97316]/60 hover:text-white sm:flex-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
        >
          <Settings2 className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
          <span>تعديل الإعدادات</span>
        </button>

        <button
          type="button"
          onClick={onOpenResetModal}
          className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#3B2026] bg-[#1D1418] px-3.5 py-2 text-xs font-semibold text-[#F87171] transition-colors hover:border-[#EF4444] hover:bg-[#2A171C] sm:flex-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EF4444]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>تصفير البيانات</span>
        </button>
      </div>
    </section>
  );
}
