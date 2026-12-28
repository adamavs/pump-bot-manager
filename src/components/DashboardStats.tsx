import { CURRENCY_CODE, DashboardStats as StatsData } from '../types/trading';
import { formatAvsNumber, formatPercent } from '../utils/trading';

interface DashboardStatsProps {
  stats: StatsData;
}

export function DashboardStats({ stats }: DashboardStatsProps) {
  const pnlColorClass =
    stats.realNetPnL > 0
      ? 'text-[#34D399]'
      : stats.realNetPnL < 0
        ? 'text-[#F87171]'
        : 'text-[#F4F6F9]';

  return (
    <section id="dashboard" aria-label="لوحة الإحصائيات الرئيسية" className="scroll-mt-20">
      {/* 4-Column KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: الرصيد الحالي */}
        <article className="rounded-xl border border-[#222733] bg-[#13161D] p-5">
          <p className="text-xs font-semibold text-[#9CA3AF]">الرصيد الحالي</p>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span
              dir="ltr"
              data-testid="current-balance"
              className="font-mono text-2xl font-bold tracking-tight tabular-nums text-[#F4F6F9] sm:text-[26px]"
            >
              {formatAvsNumber(stats.currentBalance)}
            </span>
            <span className="font-mono text-xs font-bold text-[#F97316]">{CURRENCY_CODE}</span>
          </div>
          <p className="mt-2 text-xs text-[#6B7280]">
            رأس المال − رسوم البوتات + الصفقات
          </p>
        </article>

        {/* Card 2: صافي الربح / الخسارة الحقيقي */}
        <article className="rounded-xl border border-[#222733] bg-[#13161D] p-5">
          <p className="text-xs font-semibold text-[#9CA3AF]">صافي الربح / الخسارة الحقيقي</p>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span
              dir="ltr"
              data-testid="net-pnl"
              className={`font-mono text-2xl font-bold tracking-tight tabular-nums sm:text-[26px] ${pnlColorClass}`}
            >
              {formatAvsNumber(stats.realNetPnL, { signed: true })}
            </span>
            <span className="font-mono text-xs font-bold text-[#9CA3AF]">{CURRENCY_CODE}</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-[#9CA3AF]">
            <span>نسبة العائد:</span>
            <span
              dir="ltr"
              className={`inline-block font-mono font-semibold tabular-nums ${pnlColorClass}`}
            >
              {formatPercent(stats.roiPercent, { signed: true })}
            </span>
          </div>
        </article>

        {/* Card 3: عدد الصفقات ونسبة النجاح */}
        <article className="rounded-xl border border-[#222733] bg-[#13161D] p-5">
          <p className="text-xs font-semibold text-[#9CA3AF]">الصفقات ونسبة النجاح</p>
          <div className="mt-2.5 flex items-baseline gap-2.5">
            <span
              dir="ltr"
              data-testid="win-rate"
              className="font-mono text-2xl font-bold tracking-tight tabular-nums text-[#F4F6F9] sm:text-[26px]"
            >
              {formatPercent(stats.winRate)}
            </span>
            <span className="text-xs font-medium text-[#9CA3AF]">
              ({stats.totalTrades} صفقة)
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-[#9CA3AF]">
            <span className="text-[#34D399] tabular-nums">{stats.winningTrades} رابحة</span>
            <span aria-hidden="true" className="text-[#374151]">
              ·
            </span>
            <span className="text-[#F87171] tabular-nums">{stats.losingTrades} خاسرة</span>
          </div>
        </article>

        {/* Card 4: مبلغ الدخول الثابت */}
        <article className="rounded-xl border border-[#222733] bg-[#13161D] p-5">
          <p className="text-xs font-semibold text-[#9CA3AF]">مبلغ الدخول الثابت</p>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span
              dir="ltr"
              data-testid="fixed-entry"
              className="font-mono text-2xl font-bold tracking-tight tabular-nums text-[#F4F6F9] sm:text-[26px]"
            >
              {formatAvsNumber(stats.fixedEntryAmount)}
            </span>
            <span className="font-mono text-xs font-bold text-[#F97316]">{CURRENCY_CODE}</span>
          </div>
          <p className="mt-2 text-xs text-[#6B7280]">مبلغ ثابت لكل صفقة — غير تراكمي</p>
        </article>
      </div>
    </section>
  );
}
