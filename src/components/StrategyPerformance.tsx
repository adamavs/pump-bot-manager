import { CURRENCY_CODE, StrategyPerformanceRow } from '../types/trading';
import { formatAvsNumber, formatPercent } from '../utils/trading';

interface StrategyPerformanceProps {
  rows: StrategyPerformanceRow[];
}

export function StrategyPerformance({ rows }: StrategyPerformanceProps) {
  return (
    <section
      aria-labelledby="strategy-perf-heading"
      className="rounded-xl border border-[#222733] bg-[#13161D] p-5 sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 id="strategy-perf-heading" className="text-base font-bold text-[#F4F6F9]">
            أداء الاستراتيجيات
          </h2>
          <p className="mt-0.5 text-xs text-[#9CA3AF]">
            ملخص الاستراتيجيات التي تم التداول عليها فقط مرتبةً حسب صافي الأرباح
          </p>
        </div>
        {rows.length > 0 && (
          <span className="text-xs font-medium text-[#9CA3AF] tabular-nums">
            {rows.length} من 10 نشطة
          </span>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#2A3040] bg-[#0B0D11]/60 px-4 py-7 text-center">
          <p className="text-sm font-medium text-[#9CA3AF]">
            ستظهر هنا إحصائيات كل استراتيجية فور تسجيل أول صفقة عليها.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#1F2430]">
          {rows.map((row) => {
            const pnlPositive = row.netPnL > 0;
            const pnlNegative = row.netPnL < 0;
            const pnlColor = pnlPositive
              ? 'text-[#34D399]'
              : pnlNegative
                ? 'text-[#F87171]'
                : 'text-[#D1D5DB]';

            return (
              <div
                key={row.strategy.id}
                className="flex flex-col gap-2 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-bold text-[#F4F6F9]">{row.strategy.ar}</span>
                    <span className="font-mono text-xs text-[#6B7280]">{row.strategy.en}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 text-xs text-[#9CA3AF]">
                    <span className="tabular-nums">{row.tradesCount} صفقة</span>
                    <span aria-hidden="true" className="text-[#374151]">
                      ·
                    </span>
                    <span className="tabular-nums">
                      نسبة النجاح:{' '}
                      <strong dir="ltr" className="inline-block font-mono font-semibold text-[#E5E7EB]">
                        {formatPercent(row.winRate)}
                      </strong>
                    </span>
                    <span aria-hidden="true" className="text-[#374151]">
                      ·
                    </span>
                    <span className="tabular-nums text-[#6B7280]">
                      {row.wins} رابحة / {row.losses} خاسرة
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-1.5">
                  <span
                    dir="ltr"
                    className={`font-mono text-sm font-bold tabular-nums sm:text-base ${pnlColor}`}
                  >
                    {formatAvsNumber(row.netPnL, { signed: true })} {CURRENCY_CODE}
                  </span>

                  {/* Subtle Win Rate Hairline Bar */}
                  <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#1F2430]">
                    <div
                      style={{ width: `${Math.min(100, Math.max(0, row.winRate))}%` }}
                      className={`h-full rounded-full ${
                        row.winRate >= 50 ? 'bg-[#10B981]' : 'bg-[#F97316]'
                      }`}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
