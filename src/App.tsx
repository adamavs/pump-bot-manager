import { useMemo, useState } from 'react';
import { AccountBar } from './components/AccountBar';
import { DashboardStats } from './components/DashboardStats';
import { Header } from './components/Header';
import { InstallAppModal } from './components/InstallAppModal';
import { ProfitChart } from './components/ProfitChart';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import { SettingsModal } from './components/SettingsModal';
import { StrategyPerformance } from './components/StrategyPerformance';
import { TradeEntryForm } from './components/TradeEntryForm';
import { TradeLogTable } from './components/TradeLogTable';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  AccountSettings,
  BotFeesState,
  STRATEGIES,
  StrategyFilter,
  StrategyId,
  Trade,
  TradeInputMode,
  TradeType,
  TradeTypeFilter,
} from './types/trading';
import { exportPumpBotToExcel } from './utils/excelExport';
import {
  clearAllAppData,
  DEFAULT_BOT_FEES,
  DEFAULT_SETTINGS,
  loadInitialState,
  saveBotFees,
  saveLastStrategy,
  saveSettings,
  saveTrades,
} from './utils/storage';
import {
  addBotFeeDeduction,
  computeCumulativeSeries,
  computeDashboardStats,
  computeStrategyPerformance,
  filterTrades,
  setTotalBotFeesDirectly,
  undoLastBotFeeDeduction,
} from './utils/trading';

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const initialState = useMemo(() => loadInitialState(), []);

  const [settings, setSettings] = useState<AccountSettings>(initialState.settings);
  const [botFees, setBotFees] = useState<BotFeesState>(initialState.botFees);
  const [trades, setTrades] = useState<Trade[]>(initialState.trades);
  const [selectedStrategy, setSelectedStrategy] = useState<StrategyId>(initialState.lastStrategy);

  const [typeFilter, setTypeFilter] = useState<TradeTypeFilter>('all');
  const [strategyFilter, setStrategyFilter] = useState<StrategyFilter>('all');

  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);

  const { canPromptNatively, isInstalled, isIOS, triggerNativeInstall } = usePWAInstall();

  const stats = useMemo(
    () => computeDashboardStats(settings, botFees.totalBotFees, trades),
    [settings, botFees.totalBotFees, trades]
  );

  const cumulativeSeries = useMemo(() => computeCumulativeSeries(trades), [trades]);
  const strategyPerf = useMemo(() => computeStrategyPerformance(trades), [trades]);
  const filteredTrades = useMemo(
    () => filterTrades(trades, { typeFilter, strategyFilter }),
    [trades, typeFilter, strategyFilter]
  );

  const showTimedNotice = (message: string, ms = 3500) => {
    setStatusNotice(message);
    window.setTimeout(() => setStatusNotice((prev) => (prev === message ? null : prev)), ms);
  };

  const handleSaveSettings = (next: AccountSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleDeductBotFee = (amountAvs: number) => {
    setBotFees((prev) => {
      const next = addBotFeeDeduction(prev, amountAvs);
      saveBotFees(next);
      return next;
    });
  };

  const handleUndoBotFee = () => {
    setBotFees((prev) => {
      const next = undoLastBotFeeDeduction(prev);
      saveBotFees(next);
      return next;
    });
  };

  const handleEditTotalBotFees = (nextTotalAvs: number) => {
    const next = setTotalBotFeesDirectly(nextTotalAvs);
    setBotFees(next);
    saveBotFees(next);
  };

  const handleSelectStrategy = (strategyId: StrategyId) => {
    setSelectedStrategy(strategyId);
    saveLastStrategy(strategyId);
  };

  const handleAddTrade = (payload: {
    strategyId: StrategyId;
    type: TradeType;
    amountAvs: number;
    percentage: number;
    inputMode: TradeInputMode;
  }) => {
    const newTrade: Trade = {
      id: generateId('trade'),
      timestamp: new Date().toISOString(),
      strategyId: payload.strategyId,
      type: payload.type,
      amountAvs: payload.amountAvs,
      percentage: payload.percentage,
      inputMode: payload.inputMode,
    };
    const nextTrades = [...trades, newTrade];
    setTrades(nextTrades);
    saveTrades(nextTrades);
    saveLastStrategy(payload.strategyId);
  };

  const handleDeleteTrade = (id: string) => {
    const nextTrades = trades.filter((t) => t.id !== id);
    setTrades(nextTrades);
    saveTrades(nextTrades);
  };

  const handleConfirmReset = () => {
    clearAllAppData();
    setSettings({ ...DEFAULT_SETTINGS });
    setBotFees({ ...DEFAULT_BOT_FEES });
    setTrades([]);
    setSelectedStrategy(STRATEGIES[0].id);
    setTypeFilter('all');
    setStrategyFilter('all');
  };

  const handleExportExcel = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await exportPumpBotToExcel(settings, botFees.totalBotFees, trades);
      showTimedNotice('تم تصدير ملف Excel (.xlsx) بنجاح.');
    } catch {
      showTimedNotice('تعذر إنشاء ملف Excel، يرجى المحاولة مرة أخرى.', 4000);
    } finally {
      setIsExporting(false);
    }
  };

  const handleInstallClick = async () => {
    if (isIOS) {
      setIsInstallModalOpen(true);
      return;
    }

    if (canPromptNatively) {
      const outcome = await triggerNativeInstall();
      if (outcome === 'accepted') {
        showTimedNotice('تم بدء تثبيت تطبيق PUMP BOT على جهازك.');
      } else if (outcome === 'unavailable') {
        setIsInstallModalOpen(true);
      }
      return;
    }

    setIsInstallModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#0B0D11] text-[#F4F6F9]">
      <Header
        onExportExcel={handleExportExcel}
        isExporting={isExporting}
        showInstallButton={!isInstalled}
        onInstallClick={handleInstallClick}
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 lg:py-8">
        {statusNotice && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border border-[#F97316]/35 bg-[#F97316]/10 px-4 py-2.5 text-sm font-semibold text-[#FDBA74]"
          >
            {statusNotice}
          </div>
        )}

        {/* Account Setup / Compact Account Summary */}
        <AccountBar
          settings={settings}
          totalBotFees={stats.totalBotFees}
          onSaveSettings={handleSaveSettings}
          onOpenSettingsModal={() => setIsSettingsModalOpen(true)}
          onOpenResetModal={() => setIsResetModalOpen(true)}
        />

        {/* KPI Cards + Bot Fee Recovery Indicator */}
        <DashboardStats stats={stats} />

        {/* Main Workspace Split: Fast Trade Entry + Bot Fee Control (5 cols) | Chart & Strategy Performance (7 cols) */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:sticky lg:top-22 lg:col-span-5">
            <TradeEntryForm
              selectedStrategy={selectedStrategy}
              onSelectStrategy={handleSelectStrategy}
              fixedEntryAmount={settings.fixedEntryAmount}
              onAddTrade={handleAddTrade}
              onOpenSettingsModal={() => setIsSettingsModalOpen(true)}
              botFees={botFees}
              onDeductBotFee={handleDeductBotFee}
              onUndoBotFee={handleUndoBotFee}
              onEditTotalBotFees={handleEditTotalBotFees}
            />
          </div>

          <div className="space-y-6 lg:col-span-7">
            <ProfitChart points={cumulativeSeries} />
            <StrategyPerformance rows={strategyPerf} />
          </div>
        </div>

        {/* Full-Width Filterable Trade Log Table (7 Columns) */}
        <TradeLogTable
          trades={filteredTrades}
          totalTradesCount={trades.length}
          typeFilter={typeFilter}
          strategyFilter={strategyFilter}
          onTypeFilterChange={setTypeFilter}
          onStrategyFilterChange={setStrategyFilter}
          onDeleteTrade={handleDeleteTrade}
        />
      </main>

      <footer className="mt-8 border-t border-[#1D222D] py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-[#6B7280] sm:flex-row sm:px-6">
          <span>PUMP BOT — أداة إدارة رأس المال بعملة AVS</span>
          <span>جميع البيانات تُحفظ محلياً داخل متصفحك وتعمل حتى دون إنترنت</span>
        </div>
      </footer>

      <SettingsModal
        isOpen={isSettingsModalOpen}
        settings={settings}
        onClose={() => setIsSettingsModalOpen(false)}
        onSave={handleSaveSettings}
      />

      <ResetConfirmModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onConfirmReset={handleConfirmReset}
      />

      <InstallAppModal
        isOpen={isInstallModalOpen}
        isIOS={isIOS}
        onClose={() => setIsInstallModalOpen(false)}
      />
    </div>
  );
}
