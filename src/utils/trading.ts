import {
  AccountSettings,
  BotFeesState,
  CumulativePoint,
  DashboardStats,
  NumberedTrade,
  STRATEGIES,
  StrategyDefinition,
  StrategyFilter,
  StrategyId,
  StrategyPerformanceRow,
  Trade,
  TradeInputMode,
  TradeType,
  TradeTypeFilter,
} from '../types/trading';

const STRATEGY_MAP: Record<StrategyId, StrategyDefinition> = STRATEGIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<StrategyId, StrategyDefinition>
);

export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getStrategyById(id: StrategyId): StrategyDefinition {
  return STRATEGY_MAP[id] ?? STRATEGIES[0];
}

export function addBotFeeDeduction(state: BotFeesState, amountAvs: number): BotFeesState {
  const clean = round2(amountAvs);
  if (!Number.isFinite(clean) || clean <= 0) return state;
  return {
    totalBotFees: round2(state.totalBotFees + clean),
    undoStack: [...state.undoStack, clean],
  };
}

export function undoLastBotFeeDeduction(state: BotFeesState): BotFeesState {
  if (state.undoStack.length === 0) return state;
  const nextStack = state.undoStack.slice(0, -1);
  const lastAmount = state.undoStack[state.undoStack.length - 1];
  return {
    totalBotFees: round2(Math.max(0, state.totalBotFees - lastAmount)),
    undoStack: nextStack,
  };
}

export function setTotalBotFeesDirectly(nextTotalAvs: number): BotFeesState {
  const clean = round2(Math.max(0, nextTotalAvs));
  return {
    totalBotFees: clean,
    undoStack: [],
  };
}

export interface TradeInputParams {
  type: TradeType;
  inputMode: TradeInputMode;
  rawValue: number;
  fixedEntryAmount: number;
}

export interface ComputedTradeOutcome {
  ok: true;
  amountAvs: number;
  percentage: number;
}

export interface ComputedTradeError {
  ok: false;
  error: string;
}

export type TradeComputeResult = ComputedTradeOutcome | ComputedTradeError;

/**
 * Computes signed AVS amount and signed percentage for a trade.
 * Percentage calculation strictly uses the non-compounding fixedEntryAmount.
 */
export function computeTradeOutcome(params: TradeInputParams): TradeComputeResult {
  const { type, inputMode, rawValue, fixedEntryAmount } = params;

  if (!Number.isFinite(rawValue) || rawValue <= 0) {
    return {
      ok: false,
      error:
        inputMode === 'percent'
          ? 'يرجى إدخال نسبة مئوية صحيحة أكبر من صفر.'
          : 'يرجى إدخال قيمة صحيحة بعملة AVS أكبر من صفر.',
    };
  }

  const sign = type === 'profit' ? 1 : -1;

  if (inputMode === 'percent') {
    if (!Number.isFinite(fixedEntryAmount) || fixedEntryAmount <= 0) {
      return {
        ok: false,
        error: 'يرجى تحديد مبلغ الدخول الثابت (AVS) في إعدادات الحساب أولاً للحساب بالنسبة المئوية.',
      };
    }

    const absAvs = round2((rawValue / 100) * fixedEntryAmount);
    const absPct = round2(rawValue);
    return {
      ok: true,
      amountAvs: round2(sign * absAvs),
      percentage: round2(sign * absPct),
    };
  }

  const absAvs = round2(rawValue);
  const absPct =
    Number.isFinite(fixedEntryAmount) && fixedEntryAmount > 0
      ? round2((absAvs / fixedEntryAmount) * 100)
      : 0;

  return {
    ok: true,
    amountAvs: round2(sign * absAvs),
    percentage: round2(sign * absPct),
  };
}

/**
 * Computes dashboard financial metrics:
 * - currentBalance = initialCapital - totalBotFees + totalTradesPnL
 * - realNetPnL = totalTradesPnL - totalBotFees
 */
export function computeDashboardStats(
  settings: AccountSettings,
  totalBotFeesRaw: number,
  trades: readonly Trade[]
): DashboardStats {
  const totalBotFees = round2(Math.max(0, totalBotFeesRaw));
  const totalTrades = trades.length;
  let winningTrades = 0;
  let losingTrades = 0;
  let totalTradesPnL = 0;

  for (const trade of trades) {
    if (trade.type === 'profit') {
      winningTrades += 1;
    } else {
      losingTrades += 1;
    }
    totalTradesPnL += trade.amountAvs;
  }

  totalTradesPnL = round2(totalTradesPnL);
  const realNetPnL = round2(totalTradesPnL - totalBotFees);
  const currentBalance = round2(settings.initialCapital - totalBotFees + totalTradesPnL);
  const winRate = totalTrades > 0 ? round2((winningTrades / totalTrades) * 100) : 0;
  const roiPercent =
    settings.initialCapital > 0 ? round2((realNetPnL / settings.initialCapital) * 100) : 0;

  return {
    currentBalance,
    totalTradesPnL,
    realNetPnL,
    roiPercent,
    totalBotFees,
    totalTrades,
    winningTrades,
    losingTrades,
    winRate,
    fixedEntryAmount: round2(settings.fixedEntryAmount),
  };
}

export function computeCumulativeSeries(trades: readonly Trade[]): CumulativePoint[] {
  const points: CumulativePoint[] = [
    {
      index: 0,
      tradeNumber: 0,
      cumulativeAvs: 0,
      deltaAvs: 0,
      strategyLabel: 'نقطة البداية',
      timestamp: '',
    },
  ];

  let running = 0;
  trades.forEach((trade, idx) => {
    running = round2(running + trade.amountAvs);
    points.push({
      index: idx + 1,
      tradeNumber: idx + 1,
      cumulativeAvs: running,
      deltaAvs: trade.amountAvs,
      strategyLabel: getStrategyById(trade.strategyId).label,
      timestamp: trade.timestamp,
    });
  });

  return points;
}

/**
 * Aggregates performance strictly for strategies that have at least 1 recorded trade,
 * ordered by net PnL descending.
 */
export function computeStrategyPerformance(
  trades: readonly Trade[]
): StrategyPerformanceRow[] {
  const buckets = new Map<
    StrategyId,
    { tradesCount: number; wins: number; losses: number; netPnL: number }
  >();

  for (const trade of trades) {
    const current = buckets.get(trade.strategyId) ?? {
      tradesCount: 0,
      wins: 0,
      losses: 0,
      netPnL: 0,
    };
    current.tradesCount += 1;
    if (trade.type === 'profit') {
      current.wins += 1;
    } else {
      current.losses += 1;
    }
    current.netPnL = round2(current.netPnL + trade.amountAvs);
    buckets.set(trade.strategyId, current);
  }

  const rows: StrategyPerformanceRow[] = [];
  for (const strategy of STRATEGIES) {
    const data = buckets.get(strategy.id);
    if (!data || data.tradesCount === 0) continue;
    rows.push({
      strategy,
      tradesCount: data.tradesCount,
      wins: data.wins,
      losses: data.losses,
      winRate: round2((data.wins / data.tradesCount) * 100),
      netPnL: data.netPnL,
    });
  }

  rows.sort((a, b) => {
    if (b.netPnL !== a.netPnL) return b.netPnL - a.netPnL;
    if (b.winRate !== a.winRate) return b.winRate - a.winRate;
    return b.tradesCount - a.tradesCount;
  });

  return rows;
}

/**
 * Returns filtered trades with preserved chronological 1-based tradeNumber,
 * sorted newest-first for immediate visibility.
 */
export function filterTrades(
  trades: readonly Trade[],
  filters: {
    typeFilter: TradeTypeFilter;
    strategyFilter: StrategyFilter;
  }
): NumberedTrade[] {
  const numbered: NumberedTrade[] = trades.map((trade, index) => ({
    ...trade,
    tradeNumber: index + 1,
  }));

  const filtered = numbered.filter((trade) => {
    if (filters.typeFilter !== 'all' && trade.type !== filters.typeFilter) {
      return false;
    }
    if (filters.strategyFilter !== 'all' && trade.strategyId !== filters.strategyFilter) {
      return false;
    }
    return true;
  });

  return filtered.reverse();
}

export function formatAvsNumber(value: number, options?: { signed?: boolean }): string {
  const absFormatted = Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  if (options?.signed) {
    if (value > 0) return `+${absFormatted}`;
    if (value < 0) return `-${absFormatted}`;
    return absFormatted;
  }

  return value < 0 ? `-${absFormatted}` : absFormatted;
}

export function formatPercent(value: number, options?: { signed?: boolean }): string {
  const absFormatted = Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  if (options?.signed) {
    if (value > 0) return `+${absFormatted}%`;
    if (value < 0) return `-${absFormatted}%`;
    return `${absFormatted}%`;
  }

  return value < 0 ? `-${absFormatted}%` : `${absFormatted}%`;
}

export function formatTradeTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  return `${year}/${month}/${day} ${hours}:${minutes}`;
}
