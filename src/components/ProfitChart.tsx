import { useMemo, useState } from 'react';
import { CURRENCY_CODE, CumulativePoint } from '../types/trading';
import { formatAvsNumber } from '../utils/trading';

interface ProfitChartProps {
  points: CumulativePoint[];
}

const CHART_WIDTH = 720;
const CHART_HEIGHT = 270;
const PAD = { top: 24, right: 24, bottom: 34, left: 68 };

export function ProfitChart({ points }: ProfitChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const hasTrades = points.length > 1;

  const chartData = useMemo(() => {
    const plotW = CHART_WIDTH - PAD.left - PAD.right;
    const plotH = CHART_HEIGHT - PAD.top - PAD.bottom;

    const allY = points.map((p) => p.cumulativeAvs);
    allY.push(0);

    let minY = Math.min(...allY);
    let maxY = Math.max(...allY);
    const span = maxY - minY;
    const padding = span === 0 ? Math.max(10, Math.abs(maxY) * 0.25) : span * 0.16;
    minY -= padding;
    maxY += padding;

    const scaleX = (i: number) => {
      if (points.length <= 1) return PAD.left;
      return PAD.left + (i / (points.length - 1)) * plotW;
    };

    const scaleY = (v: number) => {
      if (maxY === minY) return PAD.top + plotH / 2;
      return PAD.top + ((maxY - v) / (maxY - minY)) * plotH;
    };

    const coords = points.map((p, i) => ({
      ...p,
      x: scaleX(i),
      y: scaleY(p.cumulativeAvs),
    }));

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');

    const zeroY = scaleY(0);
    const baselineY = Math.min(PAD.top + plotH, Math.max(PAD.top, zeroY));
    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
        : '';

    const tickCount = 4;
    const yTicks = Array.from({ length: tickCount + 1 }, (_, i) => {
      const value = minY + ((maxY - minY) * i) / tickCount;
      return { value, y: scaleY(value) };
    });

    return {
      coords,
      linePath,
      areaPath,
      zeroY,
      yTicks,
    };
  }, [points]);

  const activePoint =
    hoveredIdx !== null && chartData.coords[hoveredIdx]
      ? chartData.coords[hoveredIdx]
      : hasTrades
        ? chartData.coords[chartData.coords.length - 1]
        : null;

  const lastCum = points[points.length - 1]?.cumulativeAvs ?? 0;
  const strokeColor =
    lastCum > 0 ? '#10B981' : lastCum < 0 ? '#EF4444' : '#F97316';

  return (
    <section
      id="performance"
      aria-labelledby="chart-heading"
      className="scroll-mt-20 rounded-xl border border-[#222733] bg-[#13161D] p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="chart-heading" className="text-base font-bold text-[#F4F6F9]">
            منحنى نمو الأرباح التراكمية ({CURRENCY_CODE})
          </h2>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            تطور صافي أرباح الصفقات التراكمي
          </p>
        </div>

        {/* Active / Hovered Point Readout */}
        {activePoint && hasTrades && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-[#222733] bg-[#0B0D11] px-3 py-1.5 text-xs">
            <span className="font-semibold text-[#9CA3AF]">
              {activePoint.tradeNumber === 0 ? 'البداية' : `صفقة #${activePoint.tradeNumber}`}
            </span>
            {activePoint.tradeNumber > 0 && (
              <>
                <span aria-hidden="true" className="text-[#374151]">
                  ·
                </span>
                <span
                  dir="ltr"
                  className={`font-mono font-semibold tabular-nums ${
                    activePoint.deltaAvs >= 0 ? 'text-[#34D399]' : 'text-[#F87171]'
                  }`}
                >
                  {formatAvsNumber(activePoint.deltaAvs, { signed: true })} {CURRENCY_CODE}
                </span>
              </>
            )}
            <span aria-hidden="true" className="text-[#374151]">
              ·
            </span>
            <span className="text-[#9CA3AF]">
              التراكمي:{' '}
              <strong
                dir="ltr"
                className={`font-mono font-bold tabular-nums ${
                  activePoint.cumulativeAvs >= 0 ? 'text-[#F4F6F9]' : 'text-[#F87171]'
                }`}
              >
                {formatAvsNumber(activePoint.cumulativeAvs, { signed: true })} {CURRENCY_CODE}
              </strong>
            </span>
          </div>
        )}
      </div>

      {!hasTrades ? (
        <div
          data-testid="chart-empty-state"
          className="flex h-[240px] flex-col items-center justify-center rounded-lg border border-dashed border-[#2A3040] bg-[#0B0D11]/60 px-6 text-center"
        >
          <p className="text-sm font-semibold text-[#D1D5DB]">
            لا توجد صفقات مسجلة لعرض المنحنى بعد
          </p>
          <p className="mt-1 max-w-sm text-xs text-[#6B7280]">
            سجّل أول صفقة من النموذج الجانبي ليظهر منحنى النمو التراكمي للأرباح بعملة {CURRENCY_CODE}.
          </p>
        </div>
      ) : (
        <div dir="ltr" className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            role="img"
            aria-label="رسم بياني لنمو الأرباح التراكمية بعملة AVS"
            className="h-auto w-full select-none"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="pumpBotAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
                <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid Lines & Y Labels */}
            {chartData.yTicks.map((tick, idx) => (
              <g key={idx}>
                <line
                  x1={PAD.left}
                  x2={CHART_WIDTH - PAD.right}
                  y1={tick.y}
                  y2={tick.y}
                  stroke="#1F2430"
                  strokeWidth="1"
                />
                <text
                  x={PAD.left - 10}
                  y={tick.y + 4}
                  textAnchor="end"
                  fill="#6B7280"
                  fontSize="11"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {formatAvsNumber(tick.value)}
                </text>
              </g>
            ))}

            {/* Zero Baseline */}
            <line
              x1={PAD.left}
              x2={CHART_WIDTH - PAD.right}
              y1={chartData.zeroY}
              y2={chartData.zeroY}
              stroke="#374151"
              strokeWidth="1.2"
            />

            {/* Area Fill */}
            {chartData.areaPath && (
              <path d={chartData.areaPath} fill="url(#pumpBotAreaGrad)" />
            )}

            {/* Main Cumulative Line */}
            <path
              d={chartData.linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Interactive Data Points */}
            {chartData.coords.map((pt, idx) => {
              const isActive =
                hoveredIdx === idx || (hoveredIdx === null && idx === chartData.coords.length - 1);
              return (
                <g key={pt.index}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={14}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onClick={() => setHoveredIdx(idx)}
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isActive ? 5 : 3.2}
                    fill={
                      pt.tradeNumber === 0
                        ? '#9CA3AF'
                        : pt.deltaAvs >= 0
                          ? '#10B981'
                          : '#EF4444'
                    }
                    stroke="#0B0D11"
                    strokeWidth="2"
                  />
                </g>
              );
            })}

            {/* X-Axis Labels (Trade Numbers) */}
            {chartData.coords.map((pt, idx) => {
              const total = chartData.coords.length;
              const step = total > 12 ? Math.ceil(total / 8) : 1;
              if (idx !== 0 && idx !== total - 1 && idx % step !== 0) return null;
              return (
                <text
                  key={`x-${pt.index}`}
                  x={pt.x}
                  y={CHART_HEIGHT - 10}
                  textAnchor="middle"
                  fill="#6B7280"
                  fontSize="11"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {pt.tradeNumber === 0 ? '0' : `#${pt.tradeNumber}`}
                </text>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}
