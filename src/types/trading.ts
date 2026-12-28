export type StrategyId =
  | 'mean-reversion'
  | 'arbitrage'
  | 'sniper'
  | 'grid-trading'
  | 'scalping'
  | 'trend-following'
  | 'range-breakout'
  | 'pairs-trading'
  | 'market-making'
  | 'buy-the-pullback';

export interface StrategyDefinition {
  id: StrategyId;
  en: string;
  ar: string;
  label: string;
}

export const STRATEGIES: readonly StrategyDefinition[] = [
  {
    id: 'mean-reversion',
    en: 'Mean Reversion',
    ar: 'الارتداد للمتوسط',
    label: 'Mean Reversion (الارتداد للمتوسط)',
  },
  {
    id: 'arbitrage',
    en: 'Arbitrage',
    ar: 'الأربيتراج',
    label: 'Arbitrage (الأربيتراج)',
  },
  {
    id: 'sniper',
    en: 'Sniper',
    ar: 'القناص',
    label: 'Sniper (القناص)',
  },
  {
    id: 'grid-trading',
    en: 'Grid Trading',
    ar: 'التداول الشبكي',
    label: 'Grid Trading (التداول الشبكي)',
  },
  {
    id: 'scalping',
    en: 'Scalping',
    ar: 'السكالبينج',
    label: 'Scalping (السكالبينج)',
  },
  {
    id: 'trend-following',
    en: 'Trend Following',
    ar: 'متابعة الاتجاه',
    label: 'Trend Following (متابعة الاتجاه)',
  },
  {
    id: 'range-breakout',
    en: 'Range Breakout',
    ar: 'اختراق النطاق',
    label: 'Range Breakout (اختراق النطاق)',
  },
  {
    id: 'pairs-trading',
    en: 'Pairs Trading',
    ar: 'تداول الأزواج',
    label: 'Pairs Trading (تداول الأزواج)',
  },
  {
    id: 'market-making',
    en: 'Market Making',
    ar: 'صناعة السوق',
    label: 'Market Making (صناعة السوق)',
  },
  {
    id: 'buy-the-pullback',
    en: 'Buy the Pullback',
    ar: 'الشراء عند التصحيح',
    label: 'Buy the Pullback (الشراء عند التصحيح)',
  },
] as const;

export const CURRENCY_CODE = 'AVS' as const;

export type TradeType = 'profit' | 'loss';
export type TradeInputMode = 'amount' | 'percent';

/** Global account settings — strictly initial capital & non-compounding fixed entry */
export interface AccountSettings {
  initialCapital: number;
  fixedEntryAmount: number;
  isConfigured: boolean;
}

export interface BotFeesState {
  /** Total deducted bot creation fees in AVS */
  totalBotFees: number;
  /** Lightweight stack of recent deductions to enable one-click Undo */
  undoStack: number[];
}

export interface Trade {
  id: string;
  timestamp: string;
  strategyId: StrategyId;
  type: TradeType;
  /** Signed PnL in AVS: positive for profit, negative for loss */
  amountAvs: number;
  /** Signed percentage relative to fixed entry amount: e.g. 12.5 or -4.2 */
  percentage: number;
  inputMode: TradeInputMode;
}

export interface NumberedTrade extends Trade {
  tradeNumber: number;
}

export interface DashboardStats {
  /** Current balance = initialCapital - totalBotFees + totalTradesPnL */
  currentBalance: number;
  /** Sum of all trade results (before bot fees) */
  totalTradesPnL: number;
  /** Real net profit/loss = totalTradesPnL - totalBotFees */
  realNetPnL: number;
  /** ROI % based on realNetPnL / initialCapital */
  roiPercent: number;
  totalBotFees: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  fixedEntryAmount: number;
}

export interface StrategyPerformanceRow {
  strategy: StrategyDefinition;
  tradesCount: number;
  wins: number;
  losses: number;
  winRate: number;
  netPnL: number;
}

export interface CumulativePoint {
  index: number;
  tradeNumber: number;
  cumulativeAvs: number;
  deltaAvs: number;
  strategyLabel: string;
  timestamp: string;
}

export type TradeTypeFilter = 'all' | 'profit' | 'loss';
export type StrategyFilter = 'all' | StrategyId;
