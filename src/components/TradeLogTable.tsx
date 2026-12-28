import { ChevronDown, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import {
  CURRENCY_CODE,
  NumberedTrade,
  STRATEGIES,
  StrategyFilter,
  TradeTypeFilter,
} from '../types/trading';
import {
  formatAvsNumber,
  formatPercent,
  formatTradeTimestamp,
  getStrategyById,
} from '../utils/trading';

interface TradeLogTableProps {
  trades: NumberedTrade[];
  totalTradesCount: number;
  typeFilter: TradeTypeFilter;
  strategyFilter: StrategyFilter;
  onTypeFilterChange: (next: TradeTypeFilter) => void;
  onStrategyFilterChange: (next: StrategyFilter) => void;
  onDeleteTrade: (id: string) => void;
}

export function TradeLogTable({
  trades,
  totalTradesCount,
  typeFilter,
  strategyFilter,
  onTypeFilterChange,
  onStrategyFilterChange,
  onDeleteTrade,
}: TradeLogTableProps) {
  const isFiltered = typeFilter !== 'all' || strategyFilter !== 'all';

  return (
    <section
      id="trade-log"
      aria-labelledby="trade-log-heading"
      className="scroll-mt-20 rounded-xl border border-[#222733] bg-[#13161D] p-5 sm:p-6"
    >
      {/* Header & Filters */}
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="trade-log-heading" className="text-base font-bold text-[#F4F6F9]">
            سجل الصفقات
          </h2>
          <p className="mt-0.5 text-xs text-[#9CA3AF]">
            عرض {trades.length} من أصل {totalTradesCount} صفقة مسجلة
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* Type Filter Segmented Control */}
          <div
            role="group"
            aria-label="فلترة حسب النوع"
            className="grid grid-cols-3 gap-1 rounded-lg border border-[#222733] bg-[#0B0D11] p-1"
          >
            {(
              [
                { value: 'all', label: 'الكل' },
                { value: 'profit', label: 'رابحة' },
                { value: 'loss', label: 'خاسرة' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={typeFilter === opt.value}
                onClick={() => onTypeFilterChange(opt.value)}
                className={`min-h-[38px] cursor-pointer whitespace-nowrap rounded-md px-3 text-xs font-bold transition-colors ${
                  typeFilter === opt.value
                    ? 'bg-[#F97316] text-white'
                    : 'text-[#9CA3AF] hover:text-[#F4F6F9]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Strategy Filter Select */}
          <div className="relative min-w-[230px]">
            <label htmlFor="filter-strategy-select" className="sr-only">
              فلترة حسب الاستراتيجية
            </label>
            <select
              id="filter-strategy-select"
              value={strategyFilter}
              onChange={(e) => onStrategyFilterChange(e.target.value as StrategyFilter)}
              className="min-h-[42px] w-full cursor-pointer appearance-none rounded-lg border border-[#2A3040] bg-[#0B0D11] py-2 pl-9 pr-3 text-xs font-semibold text-[#E5E7EB] transition-colors focus:border-[#F97316] focus:outline-none"
            >
              <option value="all" className="bg-[#13161D]">
                جميع الاستراتيجيات (10)
              </option>
              {STRATEGIES.map((strategy) => (
                <option key={strategy.id} value={strategy.id} className="bg-[#13161D]">
                  {strategy.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Table or Empty State */}
      {totalTradesCount === 0 ? (
        <div
          data-testid="trades-empty-state"
          className="rounded-lg border border-dashed border-[#2A3040] bg-[#0B0D11]/60 px-6 py-10 text-center"
        >
          <p className="text-sm font-semibold text-[#D1D5DB]">سجل الصفقات فارغ وجاهز للاستخدام</p>
          <p className="mt-1 text-xs text-[#6B7280]">
            ابدأ بإضافة صفقاتك من نموذج تسجيل الصفقة بالأعلى لتظهر هنا تلقائياً بعملة {CURRENCY_CODE}.
          </p>
        </div>
      ) : trades.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#2A3040] bg-[#0B0D11]/60 px-6 py-10 text-center">
          <p className="text-sm font-semibold text-[#D1D5DB]">لا توجد صفقات تطابق خيارات الفلترة الحالية</p>
          {isFiltered && (
            <button
              type="button"
              onClick={() => {
                onTypeFilterChange('all');
                onStrategyFilterChange('all');
              }}
              className="mt-3 inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-lg border border-[#2A3040] bg-[#1A1E28] px-4 text-xs font-bold text-[#F97316] transition-colors hover:border-[#F97316]"
            >
              إعادة ضبط الفلاتر
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#222733]">
          <table className="w-full min-w-[680px] border-collapse text-right text-sm">
            <thead>
              <tr className="border-b border-[#222733] bg-[#0F1218] text-xs font-bold text-[#9CA3AF]">
                <th scope="col" className="px-3.5 py-3 text-center">
                  #
                </th>
                <th scope="col" className="px-3.5 py-3">
                  التاريخ والوقت
                </th>
                <th scope="col" className="px-3.5 py-3">
                  الاستراتيجية
                </th>
                <th scope="col" className="px-3.5 py-3 text-center">
                  النوع
                </th>
                <th scope="col" className="px-3.5 py-3 text-left">
                  القيمة ({CURRENCY_CODE})
                </th>
                <th scope="col" className="px-3.5 py-3 text-left">
                  النسبة %
                </th>
                <th scope="col" className="px-3.5 py-3 text-center">
                  حذف
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D222D]">
              {trades.map((trade) => {
                const isProfit = trade.type === 'profit';
                const strategy = getStrategyById(trade.strategyId);

                return (
                  <tr
                    key={trade.id}
                    className="transition-colors hover:bg-[#191D27]"
                  >
                    <td className="px-3.5 py-3 text-center font-mono text-xs font-semibold tabular-nums text-[#9CA3AF]">
                      {trade.tradeNumber}
                    </td>
                    <td
                      dir="ltr"
                      className="whitespace-nowrap px-3.5 py-3 text-right font-mono text-xs tabular-nums text-[#D1D5DB]"
                    >
                      {formatTradeTimestamp(trade.timestamp)}
                    </td>
                    <td className="px-3.5 py-3">
                      <span className="font-semibold text-[#F4F6F9]">{strategy.ar}</span>{' '}
                      <span className="font-mono text-xs text-[#6B7280]">({strategy.en})</span>
                    </td>
                    <td className="px-3.5 py-3 text-center">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold ${
                          isProfit ? 'text-[#34D399]' : 'text-[#F87171]'
                        }`}
                      >
                        {isProfit ? (
                          <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{isProfit ? 'ربح' : 'خسارة'}</span>
                      </span>
                    </td>
                    <td
                      dir="ltr"
                      className={`whitespace-nowrap px-3.5 py-3 text-left font-mono text-sm font-bold tabular-nums ${
                        isProfit ? 'text-[#34D399]' : 'text-[#F87171]'
                      }`}
                    >
                      {formatAvsNumber(trade.amountAvs, { signed: true })} {CURRENCY_CODE}
                    </td>
                    <td
                      dir="ltr"
                      className={`whitespace-nowrap px-3.5 py-3 text-left font-mono text-xs font-semibold tabular-nums ${
                        isProfit ? 'text-[#34D399]' : 'text-[#F87171]'
                      }`}
                    >
                      {formatPercent(trade.percentage, { signed: true })}
                    </td>
                    <td className="px-3.5 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => onDeleteTrade(trade.id)}
                        aria-label={`حذف الصفقة رقم ${trade.tradeNumber}`}
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#9CA3AF] transition-colors hover:bg-[#EF4444]/15 hover:text-[#F87171] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EF4444]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
