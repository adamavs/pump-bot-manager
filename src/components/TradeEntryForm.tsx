import { FormEvent, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Pencil,
  Plus,
  TrendingDown,
  TrendingUp,
  Undo2,
  X,
} from 'lucide-react';
import {
  BotFeesState,
  CURRENCY_CODE,
  STRATEGIES,
  StrategyId,
  TradeInputMode,
  TradeType,
} from '../types/trading';
import {
  computeTradeOutcome,
  formatAvsNumber,
  formatPercent,
  round2,
} from '../utils/trading';

interface TradeEntryFormProps {
  selectedStrategy: StrategyId;
  onSelectStrategy: (strategyId: StrategyId) => void;
  fixedEntryAmount: number;
  onAddTrade: (payload: {
    strategyId: StrategyId;
    type: TradeType;
    amountAvs: number;
    percentage: number;
    inputMode: TradeInputMode;
  }) => void;
  onOpenSettingsModal: () => void;
  botFees: BotFeesState;
  onDeductBotFee: (amountAvs: number) => void;
  onUndoBotFee: () => void;
  onEditTotalBotFees: (nextTotalAvs: number) => void;
}

export function TradeEntryForm({
  selectedStrategy,
  onSelectStrategy,
  fixedEntryAmount,
  onAddTrade,
  onOpenSettingsModal,
  botFees,
  onDeductBotFee,
  onUndoBotFee,
  onEditTotalBotFees,
}: TradeEntryFormProps) {
  const [tradeType, setTradeType] = useState<TradeType>('profit');
  const [inputMode, setInputMode] = useState<TradeInputMode>('amount');
  const [rawInput, setRawInput] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  // Single-line Bot Creation Fee deduction state
  const [botFeeInput, setBotFeeInput] = useState<string>('');
  const [botFeeError, setBotFeeError] = useState<string | null>(null);

  // Inline mini-editor for total bot fees
  const [isEditingTotal, setIsEditingTotal] = useState(false);
  const [editTotalInput, setEditTotalInput] = useState<string>('');

  const parsedValue = useMemo(() => {
    if (rawInput.trim() === '') return null;
    const n = Number(rawInput);
    return Number.isFinite(n) ? n : null;
  }, [rawInput]);

  const livePreview = useMemo(() => {
    if (parsedValue === null || parsedValue <= 0) return null;
    const result = computeTradeOutcome({
      type: tradeType,
      inputMode,
      rawValue: parsedValue,
      fixedEntryAmount,
    });
    return result.ok ? result : null;
  }, [parsedValue, tradeType, inputMode, fixedEntryAmount]);

  const handleSubmitTrade = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(rawInput);
    const result = computeTradeOutcome({
      type: tradeType,
      inputMode,
      rawValue: numeric,
      fixedEntryAmount,
    });

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setError(null);
    onAddTrade({
      strategyId: selectedStrategy,
      type: tradeType,
      amountAvs: result.amountAvs,
      percentage: result.percentage,
      inputMode,
    });
    setRawInput('');
  };

  const handleSubmitBotFee = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(botFeeInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setBotFeeError('أدخل قيمة أكبر من صفر.');
      return;
    }
    setBotFeeError(null);
    onDeductBotFee(round2(parsed));
    setBotFeeInput('');
  };

  const handleStartEditTotal = () => {
    setEditTotalInput(String(botFees.totalBotFees));
    setBotFeeError(null);
    setIsEditingTotal(true);
  };

  const handleSaveEditTotal = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(editTotalInput);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setBotFeeError('أدخل إجمالي صحيحاً (صفر أو أكبر).');
      return;
    }
    setBotFeeError(null);
    onEditTotalBotFees(round2(parsed));
    setIsEditingTotal(false);
  };

  return (
    <section
      id="trade-form"
      aria-labelledby="trade-form-heading"
      className="scroll-mt-20 rounded-xl border border-[#222733] bg-[#13161D] p-5 sm:p-6"
    >
      <div className="mb-5">
        <h2 id="trade-form-heading" className="text-base font-bold text-[#F4F6F9]">
          تسجيل صفقة سريعة
        </h2>
        <p className="mt-0.5 text-xs text-[#9CA3AF]">
          تُسجّل الصفقة فوراً بالتاريخ والوقت الحالي مع حفظ آخر استراتيجية اخترتها.
        </p>
      </div>

      {/* Trade Entry Form */}
      <form onSubmit={handleSubmitTrade} className="space-y-4">
        {/* Strategy Selector (All 10 Strategies) */}
        <div>
          <label
            htmlFor="trade-strategy-select"
            className="mb-1.5 block text-xs font-semibold text-[#D1D5DB]"
          >
            الاستراتيجية
          </label>
          <div className="relative">
            <select
              id="trade-strategy-select"
              value={selectedStrategy}
              onChange={(e) => onSelectStrategy(e.target.value as StrategyId)}
              className="min-h-[46px] w-full cursor-pointer appearance-none rounded-lg border border-[#2A3040] bg-[#0B0D11] py-2.5 pl-10 pr-3.5 text-sm font-medium text-[#F4F6F9] transition-colors focus:border-[#F97316] focus:outline-none"
            >
              {STRATEGIES.map((strategy) => (
                <option key={strategy.id} value={strategy.id} className="bg-[#13161D] text-[#F4F6F9]">
                  {strategy.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Profit / Loss Toggle */}
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#D1D5DB]">نتيجة الصفقة</span>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              aria-pressed={tradeType === 'profit'}
              onClick={() => {
                setTradeType('profit');
                setError(null);
              }}
              className={`inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border text-sm font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981] ${
                tradeType === 'profit'
                  ? 'border-[#10B981] bg-[#10B981]/15 text-[#34D399]'
                  : 'border-[#252A36] bg-[#0B0D11] text-[#9CA3AF] hover:border-[#374151] hover:text-[#E5E7EB]'
              }`}
            >
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
              <span>ربح</span>
            </button>

            <button
              type="button"
              aria-pressed={tradeType === 'loss'}
              onClick={() => {
                setTradeType('loss');
                setError(null);
              }}
              className={`inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border text-sm font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EF4444] ${
                tradeType === 'loss'
                  ? 'border-[#EF4444] bg-[#EF4444]/15 text-[#F87171]'
                  : 'border-[#252A36] bg-[#0B0D11] text-[#9CA3AF] hover:border-[#374151] hover:text-[#E5E7EB]'
              }`}
            >
              <TrendingDown className="h-4 w-4" aria-hidden="true" />
              <span>خسارة</span>
            </button>
          </div>
        </div>

        {/* Input Mode Toggle: Amount (AVS) vs Percentage (%) */}
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#D1D5DB]">طريقة الإدخال</span>
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#222733] bg-[#0B0D11] p-1">
            <button
              type="button"
              aria-pressed={inputMode === 'amount'}
              onClick={() => {
                setInputMode('amount');
                setError(null);
              }}
              className={`min-h-[40px] cursor-pointer whitespace-nowrap rounded-md px-3 text-xs font-bold transition-colors ${
                inputMode === 'amount'
                  ? 'bg-[#1F2430] text-[#F4F6F9]'
                  : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
              }`}
            >
              المبلغ ({CURRENCY_CODE})
            </button>

            <button
              type="button"
              aria-pressed={inputMode === 'percent'}
              onClick={() => {
                setInputMode('percent');
                setError(null);
              }}
              className={`min-h-[40px] cursor-pointer whitespace-nowrap rounded-md px-3 text-xs font-bold transition-colors ${
                inputMode === 'percent'
                  ? 'bg-[#1F2430] text-[#F4F6F9]'
                  : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
              }`}
            >
              النسبة (%)
            </button>
          </div>
        </div>

        {/* Value Input */}
        <div>
          <label
            htmlFor="trade-value-input"
            className="mb-1.5 block text-xs font-semibold text-[#D1D5DB]"
          >
            {inputMode === 'amount'
              ? `قيمة ${tradeType === 'profit' ? 'الربح' : 'الخسارة'} (${CURRENCY_CODE})`
              : `نسبة ${tradeType === 'profit' ? 'الربح' : 'الخسارة'} (%) من مبلغ الدخول الثابت`}
          </label>
          <div className="relative">
            <input
              id="trade-value-input"
              type="number"
              step="any"
              min="0"
              inputMode="decimal"
              dir="ltr"
              placeholder={inputMode === 'amount' ? '0.00' : '0.0'}
              value={rawInput}
              onChange={(e) => {
                setRawInput(e.target.value);
                if (error) setError(null);
              }}
              className="min-h-[50px] w-full rounded-lg border border-[#2A3040] bg-[#0B0D11] py-3 pl-4 pr-14 font-mono text-lg font-semibold tabular-nums text-[#F4F6F9] placeholder-[#4B5563] transition-colors focus:border-[#F97316] focus:outline-none"
            />
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-[#F97316]">
              {inputMode === 'amount' ? CURRENCY_CODE : '%'}
            </span>
          </div>

          {/* Live Calculation Preview */}
          {livePreview && (
            <div
              data-testid="trade-live-preview"
              className="mt-2 flex items-center justify-between rounded-lg bg-[#0B0D11] px-3 py-2 text-xs text-[#9CA3AF]"
            >
              {inputMode === 'percent' ? (
                <>
                  <span>القيمة المحسوبة (دخول ثابت):</span>
                  <strong
                    dir="ltr"
                    className={`font-mono font-bold tabular-nums ${
                      tradeType === 'profit' ? 'text-[#34D399]' : 'text-[#F87171]'
                    }`}
                  >
                    {formatAvsNumber(livePreview.amountAvs, { signed: true })} {CURRENCY_CODE}
                  </strong>
                </>
              ) : (
                <>
                  <span>النسبة من مبلغ الدخول الثابت:</span>
                  <strong
                    dir="ltr"
                    className={`font-mono font-bold tabular-nums ${
                      tradeType === 'profit' ? 'text-[#34D399]' : 'text-[#F87171]'
                    }`}
                  >
                    {fixedEntryAmount > 0
                      ? formatPercent(livePreview.percentage, { signed: true })
                      : '—'}
                  </strong>
                </>
              )}
            </div>
          )}

          {/* Missing fixedEntryAmount hint when in percent mode */}
          {inputMode === 'percent' && fixedEntryAmount <= 0 && !error && (
            <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[#F59E0B]">
              <span>مبلغ الدخول الثابت غير محدد بعد.</span>
              <button
                type="button"
                onClick={onOpenSettingsModal}
                className="cursor-pointer font-bold underline underline-offset-2 hover:text-[#FBBF24]"
              >
                ضبط الإعدادات
              </button>
            </div>
          )}
        </div>

        {/* Inline Error */}
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs font-medium text-[#F87171]"
          >
            <p>{error}</p>
            {inputMode === 'percent' && fixedEntryAmount <= 0 && (
              <button
                type="button"
                onClick={onOpenSettingsModal}
                className="mt-1.5 cursor-pointer font-bold text-white underline underline-offset-2"
              >
                فتح إعدادات الحساب الآن
              </button>
            )}
          </div>
        )}

        {/* Submit CTA */}
        <button
          type="submit"
          className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#F97316] px-5 py-3 text-sm font-bold text-white transition-all hover:bg-[#EA580C] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>إضافة الصفقة</span>
        </button>
      </form>

      {/* Single-Line Compact Bot Creation Fee Deduction Control */}
      <div className="mt-5 border-t border-[#222733] pt-4">
        <form onSubmit={handleSubmitBotFee}>
          <label
            htmlFor="bot-fee-deduct-input"
            className="mb-1.5 block text-xs font-semibold text-[#9CA3AF]"
          >
            تكلفة إنشاء بوت ({CURRENCY_CODE})
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                id="bot-fee-deduct-input"
                type="number"
                step="any"
                min="0"
                inputMode="decimal"
                dir="ltr"
                placeholder="0.00"
                value={botFeeInput}
                onChange={(e) => {
                  setBotFeeInput(e.target.value);
                  if (botFeeError) setBotFeeError(null);
                }}
                className="min-h-[40px] w-full rounded-lg border border-[#2A3040] bg-[#0B0D11] py-2 pl-3 pr-11 font-mono text-sm tabular-nums text-[#F4F6F9] placeholder-[#4B5563] transition-colors focus:border-[#F97316] focus:outline-none"
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[11px] font-semibold text-[#9CA3AF]">
                {CURRENCY_CODE}
              </span>
            </div>

            <button
              type="submit"
              data-testid="deduct-bot-fee-btn"
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg border border-[#F97316]/55 bg-[#F97316]/15 px-4 text-xs font-bold text-[#FDBA74] transition-colors hover:bg-[#F97316] hover:text-white active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
            >
              خصم
            </button>
          </div>
        </form>

        {/* Quiet Total Deducted Line + Tiny Undo & Inline Edit Controls */}
        {!isEditingTotal ? (
          <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-[#9CA3AF]">
            <span>
              إجمالي الرسوم المخصومة:{' '}
              <strong
                dir="ltr"
                data-testid="total-bot-fees"
                className="inline-block font-mono font-semibold tabular-nums text-[#E5E7EB]"
              >
                {formatAvsNumber(botFees.totalBotFees)} {CURRENCY_CODE}
              </strong>
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onUndoBotFee}
                disabled={botFees.undoStack.length === 0}
                data-testid="undo-bot-fee-btn"
                aria-label="تراجع عن آخر خصم"
                title="تراجع عن آخر خصم"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#9CA3AF] transition-colors hover:bg-[#1E2330] hover:text-[#F4F6F9] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[#9CA3AF]"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleStartEditTotal}
                data-testid="edit-bot-fee-btn"
                aria-label="تعديل إجمالي رسوم البوتات"
                title="تعديل إجمالي الرسوم"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#9CA3AF] transition-colors hover:bg-[#1E2330] hover:text-[#F97316]"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSaveEditTotal}
            className="mt-2.5 flex items-center gap-1.5 text-xs text-[#9CA3AF]"
          >
            <label htmlFor="bot-fee-edit-input" className="shrink-0 text-[11px]">
              تعديل الإجمالي:
            </label>
            <input
              id="bot-fee-edit-input"
              type="number"
              step="any"
              min="0"
              inputMode="decimal"
              dir="ltr"
              autoFocus
              value={editTotalInput}
              onChange={(e) => {
                setEditTotalInput(e.target.value);
                if (botFeeError) setBotFeeError(null);
              }}
              className="h-8 min-w-0 flex-1 rounded-md border border-[#F97316]/60 bg-[#0B0D11] px-2.5 font-mono text-xs tabular-nums text-[#F4F6F9] focus:border-[#F97316] focus:outline-none"
            />
            <button
              type="submit"
              data-testid="save-bot-fee-edit-btn"
              aria-label="حفظ إجمالي الرسوم"
              title="حفظ"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md bg-[#10B981]/20 text-[#34D399] transition-colors hover:bg-[#10B981] hover:text-white"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEditingTotal(false);
                setBotFeeError(null);
              }}
              aria-label="إلغاء التعديل"
              title="إلغاء"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md bg-[#1E2330] text-[#9CA3AF] transition-colors hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        )}

        {botFeeError && (
          <p role="alert" className="mt-1.5 text-[11px] font-medium text-[#F87171]">
            {botFeeError}
          </p>
        )}
      </div>
    </section>
  );
}
