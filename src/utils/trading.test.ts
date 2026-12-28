import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addBotFeeDeduction,
  computeCumulativeSeries,
  computeDashboardStats,
  computeStrategyPerformance,
  computeTradeOutcome,
  filterTrades,
  setTotalBotFeesDirectly,
  undoLastBotFeeDeduction,
} from './trading';
import { AccountSettings, BotFeesState, STRATEGIES, Trade } from '../types/trading';

const baseSettings: AccountSettings = {
  initialCapital: 1000,
  fixedEntryAmount: 50,
  isConfigured: true,
};

test('all 10 approved strategies exist in exact order', () => {
  assert.equal(STRATEGIES.length, 10);
  assert.equal(STRATEGIES[0].en, 'Mean Reversion');
  assert.equal(STRATEGIES[2].en, 'Sniper');
  assert.equal(STRATEGIES[9].en, 'Buy the Pullback');
});

test('bot fee deduction, undo last deduction, and direct edit work accurately', () => {
  let state: BotFeesState = { totalBotFees: 0, undoStack: [] };

  state = addBotFeeDeduction(state, 60);
  assert.equal(state.totalBotFees, 60);
  assert.deepEqual(state.undoStack, [60]);

  state = addBotFeeDeduction(state, 40);
  assert.equal(state.totalBotFees, 100);
  assert.deepEqual(state.undoStack, [60, 40]);

  // Undo last deduction (40)
  state = undoLastBotFeeDeduction(state);
  assert.equal(state.totalBotFees, 60);
  assert.deepEqual(state.undoStack, [60]);

  // Direct total edit
  state = setTotalBotFeesDirectly(75.5);
  assert.equal(state.totalBotFees, 75.5);
  assert.deepEqual(state.undoStack, []);
});

test('non-compounding percentage calculation uses fixedEntryAmount exclusively', () => {
  const profit = computeTradeOutcome({
    type: 'profit',
    inputMode: 'percent',
    rawValue: 20,
    fixedEntryAmount: 50,
  });
  assert.equal(profit.ok, true);
  if (profit.ok) {
    assert.equal(profit.amountAvs, 10);
    assert.equal(profit.percentage, 20);
  }
});

test('currentBalance and realNetPnL deduct totalBotFees accurately', () => {
  const trades: Trade[] = [
    {
      id: 't1',
      timestamp: '2026-12-27T10:00:00.000Z',
      strategyId: 'sniper',
      type: 'profit',
      amountAvs: 60,
      percentage: 120,
      inputMode: 'percent',
    },
  ];

  // Capital 1000, Bot Fees 100, Trades +60 => Balance 960, Real Net PnL = 60 - 100 = -40
  const partial = computeDashboardStats(baseSettings, 100, trades);
  assert.equal(partial.currentBalance, 960);
  assert.equal(partial.totalTradesPnL, 60);
  assert.equal(partial.realNetPnL, -40);
  assert.equal(partial.roiPercent, -4);
  assert.equal(partial.totalBotFees, 100);

  // Add +90 profit => Trades +150, Bot Fees 100 => Balance 1050, Real Net PnL = +50
  const profitable = computeDashboardStats(baseSettings, 100, [
    ...trades,
    {
      id: 't2',
      timestamp: '2026-12-27T11:00:00.000Z',
      strategyId: 'grid-trading',
      type: 'profit',
      amountAvs: 90,
      percentage: 180,
      inputMode: 'amount',
    },
  ]);
  assert.equal(profitable.currentBalance, 1050);
  assert.equal(profitable.totalTradesPnL, 150);
  assert.equal(profitable.realNetPnL, 50);
  assert.equal(profitable.roiPercent, 5);
});

test('strategy performance and trade filtering work without rounds', () => {
  const trades: Trade[] = [
    {
      id: 't1',
      timestamp: '2026-12-27T10:00:00.000Z',
      strategyId: 'scalping',
      type: 'loss',
      amountAvs: -15,
      percentage: -30,
      inputMode: 'amount',
    },
    {
      id: 't2',
      timestamp: '2026-12-27T11:00:00.000Z',
      strategyId: 'sniper',
      type: 'profit',
      amountAvs: 80,
      percentage: 160,
      inputMode: 'amount',
    },
  ];

  const perf = computeStrategyPerformance(trades);
  assert.equal(perf.length, 2);
  assert.equal(perf[0].strategy.id, 'sniper');
  assert.equal(perf[0].netPnL, 80);

  const filtered = filterTrades(trades, {
    typeFilter: 'profit',
    strategyFilter: 'all',
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].tradeNumber, 2);

  const series = computeCumulativeSeries(trades);
  assert.equal(series.length, 3);
  assert.equal(series[2].cumulativeAvs, 65);
});
