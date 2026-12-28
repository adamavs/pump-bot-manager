import { AccountSettings, BotFeesState, STRATEGIES, StrategyId, Trade } from '../types/trading';
import { round2 } from './trading';

const STORAGE_KEYS = {
  SETTINGS: 'pump_bot_avs_settings_v1',
  BOT_FEES: 'pump_bot_avs_bot_fees_v1',
  TRADES: 'pump_bot_avs_trades_v1',
  LAST_STRATEGY: 'pump_bot_avs_last_strategy_v1',
  // Legacy keys cleaned on reset / migrated on load if present
  LEGACY_ROUNDS: 'pump_bot_avs_rounds_v1',
  LEGACY_SCOPE: 'pump_bot_avs_round_scope_v1',
} as const;

export const DEFAULT_SETTINGS: AccountSettings = {
  initialCapital: 0,
  fixedEntryAmount: 0,
  isConfigured: false,
};

export const DEFAULT_BOT_FEES: BotFeesState = {
  totalBotFees: 0,
  undoStack: [],
};

const VALID_STRATEGY_IDS = new Set<string>(STRATEGIES.map((s) => s.id));

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export interface LoadedAppState {
  settings: AccountSettings;
  botFees: BotFeesState;
  trades: Trade[];
  lastStrategy: StrategyId;
}

export function loadInitialState(): LoadedAppState {
  if (!isBrowser()) {
    return {
      settings: { ...DEFAULT_SETTINGS },
      botFees: { ...DEFAULT_BOT_FEES },
      trades: [],
      lastStrategy: STRATEGIES[0].id,
    };
  }

  let settings: AccountSettings = { ...DEFAULT_SETTINGS };
  let legacySettingsBotCost = 0;

  try {
    const rawSettings = window.localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings) as Partial<AccountSettings & { botCost?: number }>;
      settings = {
        initialCapital:
          typeof parsed.initialCapital === 'number' &&
          Number.isFinite(parsed.initialCapital) &&
          parsed.initialCapital >= 0
            ? parsed.initialCapital
            : 0,
        fixedEntryAmount:
          typeof parsed.fixedEntryAmount === 'number' &&
          Number.isFinite(parsed.fixedEntryAmount) &&
          parsed.fixedEntryAmount >= 0
            ? parsed.fixedEntryAmount
            : 0,
        isConfigured: Boolean(parsed.isConfigured),
      };
      if (typeof parsed.botCost === 'number' && Number.isFinite(parsed.botCost) && parsed.botCost > 0) {
        legacySettingsBotCost = parsed.botCost;
      }
    }
  } catch {
    settings = { ...DEFAULT_SETTINGS };
  }

  let botFees: BotFeesState = { ...DEFAULT_BOT_FEES };
  try {
    const rawFees = window.localStorage.getItem(STORAGE_KEYS.BOT_FEES);
    if (rawFees) {
      const parsed = JSON.parse(rawFees) as Partial<BotFeesState>;
      const total =
        typeof parsed.totalBotFees === 'number' &&
        Number.isFinite(parsed.totalBotFees) &&
        parsed.totalBotFees >= 0
          ? round2(parsed.totalBotFees)
          : 0;
      const undoStack = Array.isArray(parsed.undoStack)
        ? parsed.undoStack.filter(
            (n): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0
          )
        : [];
      botFees = { totalBotFees: total, undoStack };
    } else {
      // Smooth migration from legacy rounds or legacy botCost if user had prior data
      let migratedTotal = legacySettingsBotCost;
      const rawLegacyRounds = window.localStorage.getItem(STORAGE_KEYS.LEGACY_ROUNDS);
      if (rawLegacyRounds) {
        const parsedRounds = JSON.parse(rawLegacyRounds);
        if (Array.isArray(parsedRounds)) {
          const sum = parsedRounds.reduce(
            (acc, r) =>
              acc + (typeof r?.botFee === 'number' && Number.isFinite(r.botFee) && r.botFee > 0 ? r.botFee : 0),
            0
          );
          if (sum > 0) migratedTotal = round2(sum);
        }
      }
      if (migratedTotal > 0) {
        botFees = { totalBotFees: round2(migratedTotal), undoStack: [] };
        saveBotFees(botFees);
      }
    }
  } catch {
    botFees = { ...DEFAULT_BOT_FEES };
  }

  let trades: Trade[] = [];
  try {
    const rawTrades = window.localStorage.getItem(STORAGE_KEYS.TRADES);
    if (rawTrades) {
      const parsed = JSON.parse(rawTrades);
      if (Array.isArray(parsed)) {
        trades = parsed
          .filter(
            (item): item is Trade =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              typeof item.timestamp === 'string' &&
              typeof item.strategyId === 'string' &&
              VALID_STRATEGY_IDS.has(item.strategyId) &&
              (item.type === 'profit' || item.type === 'loss') &&
              typeof item.amountAvs === 'number' &&
              Number.isFinite(item.amountAvs) &&
              typeof item.percentage === 'number' &&
              Number.isFinite(item.percentage)
          )
          .map((item) => ({
            id: item.id,
            timestamp: item.timestamp,
            strategyId: item.strategyId,
            type: item.type,
            amountAvs: item.amountAvs,
            percentage: item.percentage,
            inputMode: item.inputMode === 'percent' ? 'percent' : 'amount',
          }));
      }
    }
  } catch {
    trades = [];
  }

  let lastStrategy: StrategyId = STRATEGIES[0].id;
  try {
    const rawStrategy = window.localStorage.getItem(STORAGE_KEYS.LAST_STRATEGY);
    if (rawStrategy && VALID_STRATEGY_IDS.has(rawStrategy)) {
      lastStrategy = rawStrategy as StrategyId;
    }
  } catch {
    lastStrategy = STRATEGIES[0].id;
  }

  return {
    settings,
    botFees,
    trades,
    lastStrategy,
  };
}

export function saveSettings(settings: AccountSettings): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function saveBotFees(botFees: BotFeesState): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.BOT_FEES, JSON.stringify(botFees));
  } catch {
    // Ignore storage errors
  }
}

export function saveTrades(trades: readonly Trade[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.TRADES, JSON.stringify(trades));
  } catch {
    // Ignore storage errors
  }
}

export function saveLastStrategy(strategyId: StrategyId): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.LAST_STRATEGY, strategyId);
  } catch {
    // Ignore storage errors
  }
}

export function clearAllAppData(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEYS.SETTINGS);
    window.localStorage.removeItem(STORAGE_KEYS.BOT_FEES);
    window.localStorage.removeItem(STORAGE_KEYS.TRADES);
    window.localStorage.removeItem(STORAGE_KEYS.LAST_STRATEGY);
    window.localStorage.removeItem(STORAGE_KEYS.LEGACY_ROUNDS);
    window.localStorage.removeItem(STORAGE_KEYS.LEGACY_SCOPE);
  } catch {
    // Ignore storage errors
  }
}
