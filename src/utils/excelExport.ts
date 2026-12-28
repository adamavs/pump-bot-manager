import ExcelJS from 'exceljs';
import { AccountSettings, STRATEGIES, Trade } from '../types/trading';
import {
  computeDashboardStats,
  formatTradeTimestamp,
  getStrategyById,
  round2,
} from './trading';

const AVS_NUM_FMT = '#,##0.00 "AVS"';
const PCT_NUM_FMT = '0.00%';
const INT_NUM_FMT = '#,##0';

const COLORS = {
  HEADER_DARK: 'FF141820',
  SUBHEADER_DARK: 'FF1F2532',
  ORANGE_ACCENT: 'FFF97316',
  ORANGE_SOFT: 'FFFFEDD5',
  WHITE: 'FFFFFFFF',
  TEXT_DARK: 'FF111827',
  TEXT_MUTED: 'FF4B5563',
  ROW_ALT: 'FFF8FAFC',
  BORDER_LIGHT: 'FFD1D5DB',
  PROFIT_BG: 'FFDCFCE7',
  PROFIT_TEXT: 'FF166534',
  LOSS_BG: 'FFFEE2E2',
  LOSS_TEXT: 'FF991B1B',
  TOTAL_BG: 'FFF1F5F9',
} as const;

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } },
  left: { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } },
  bottom: { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } },
  right: { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } },
};

const SHEET_NAMES = {
  SUMMARY: 'ملخص الحساب',
  STRATEGIES: 'أداء الاستراتيجيات',
  TRADES: 'سجل الصفقات',
} as const;

function styleBanner(
  sheet: ExcelJS.Worksheet,
  lastColLetter: string,
  title: string,
  subtitle: string
): void {
  sheet.mergeCells(`A1:${lastColLetter}1`);
  const titleCell = sheet.getCell('A1');
  titleCell.value = title;
  titleCell.font = {
    name: 'Cairo',
    size: 15,
    bold: true,
    color: { argb: COLORS.WHITE },
  };
  titleCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: COLORS.HEADER_DARK },
  };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  titleCell.border = {
    bottom: { style: 'thick', color: { argb: COLORS.ORANGE_ACCENT } },
  };
  sheet.getRow(1).height = 36;

  sheet.mergeCells(`A2:${lastColLetter}2`);
  const subCell = sheet.getCell('A2');
  subCell.value = subtitle;
  subCell.font = {
    name: 'Cairo',
    size: 10,
    bold: false,
    color: { argb: COLORS.ORANGE_SOFT },
  };
  subCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: COLORS.SUBHEADER_DARK },
  };
  subCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(2).height = 24;

  sheet.getRow(3).height = 10;
}

function styleTableHeaderRow(row: ExcelJS.Row, colCount: number): void {
  row.height = 28;
  for (let c = 1; c <= colCount; c += 1) {
    const cell = row.getCell(c);
    cell.font = {
      name: 'Cairo',
      size: 11,
      bold: true,
      color: { argb: COLORS.WHITE },
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: COLORS.HEADER_DARK },
    };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: COLORS.HEADER_DARK } },
      left: { style: 'thin', color: { argb: 'FF2D3446' } },
      right: { style: 'thin', color: { argb: 'FF2D3446' } },
      bottom: { style: 'medium', color: { argb: COLORS.ORANGE_ACCENT } },
    };
  }
}

/**
 * Builds a clean 3-sheet RTL Excel workbook using ExcelJS:
 * 1. ملخص الحساب (Executive Summary with single "إجمالي رسوم إنشاء البوتات (AVS)" row)
 * 2. أداء الاستراتيجيات (10 strategies linked via COUNTIF/COUNTIFS/SUMIF)
 * 3. سجل الصفقات (7 columns, Freeze Panes, AutoFilter, color-coded rows)
 */
export function buildPumpBotWorkbook(
  settings: AccountSettings,
  totalBotFeesRaw: number,
  trades: readonly Trade[],
  exportedAt: Date = new Date()
): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'PUMP BOT';
  workbook.created = exportedAt;
  workbook.modified = exportedAt;

  const exportTimestampText = formatTradeTimestamp(exportedAt.toISOString());
  const stats = computeDashboardStats(settings, totalBotFeesRaw, trades);

  // Range bounds in 'سجل الصفقات' (data begins at row 5)
  // Columns: A=#, B=التاريخ والوقت, C=الاستراتيجية, D=النوع, E=القيمة (AVS), F=النسبة %, G=التراكمي
  const firstTradeRow = 5;
  const lastTradeRow = trades.length > 0 ? firstTradeRow + trades.length - 1 : firstTradeRow;
  const tradesSheetRef = `'${SHEET_NAMES.TRADES}'`;
  const tradesSumExpr = `SUM(${tradesSheetRef}!E${firstTradeRow}:E${lastTradeRow})`;

  // =========================================================================
  // Sheet 1: ملخص الحساب (Executive Account Summary)
  // =========================================================================
  const summarySheet = workbook.addWorksheet(SHEET_NAMES.SUMMARY, {
    views: [{ rightToLeft: true, showGridLines: true }],
  });

  styleBanner(
    summarySheet,
    'C',
    'PUMP BOT — ملخص الحساب وإدارة رأس المال (AVS)',
    `تاريخ ووقت التصدير: ${exportTimestampText}`
  );

  const summaryHeader = summarySheet.getRow(4);
  summaryHeader.values = ['البند', 'القيمة', 'الوصف'];
  styleTableHeaderRow(summaryHeader, 3);

  interface SummaryRowSpec {
    label: string;
    value: ExcelJS.CellValue;
    numFmt: string;
    desc: string;
    highlight?: 'balance' | 'pnl';
  }

  const summaryRows: SummaryRowSpec[] = [
    {
      label: 'رأس المال الأصلي (AVS)',
      value: round2(settings.initialCapital),
      numFmt: AVS_NUM_FMT,
      desc: 'إجمالي رأس المال المبدئي المودع للحساب',
    },
    {
      label: 'إجمالي رسوم إنشاء البوتات (AVS)',
      value: stats.totalBotFees,
      numFmt: AVS_NUM_FMT,
      desc: 'مجموع رسوم إنشاء البوتات المخصومة من الرصيد',
    },
    {
      label: 'مبلغ الدخول الثابت لكل صفقة (AVS)',
      value: round2(settings.fixedEntryAmount),
      numFmt: AVS_NUM_FMT,
      desc: 'مبلغ ثابت غير تراكمي لحساب الصفقات بالنسبة المئوية',
    },
    {
      label: 'الرصيد الحالي (AVS)',
      value: {
        formula: `B5-B6+${tradesSumExpr}`,
        result: stats.currentBalance,
      },
      numFmt: AVS_NUM_FMT,
      desc: 'رأس المال الأصلي − إجمالي رسوم البوتات + مجموع نتائج الصفقات',
      highlight: 'balance',
    },
    {
      label: 'صافي الربح / الخسارة الحقيقي (AVS)',
      value: {
        formula: `${tradesSumExpr}-B6`,
        result: stats.realNetPnL,
      },
      numFmt: AVS_NUM_FMT,
      desc: 'مجموع نتائج الصفقات مطروحاً منه إجمالي رسوم إنشاء البوتات',
      highlight: 'pnl',
    },
    {
      label: 'إجمالي الصفقات',
      value: {
        formula: `COUNTA(${tradesSheetRef}!C${firstTradeRow}:C${lastTradeRow})`,
        result: stats.totalTrades,
      },
      numFmt: INT_NUM_FMT,
      desc: 'العدد الكلي للصفقات المسجلة',
    },
    {
      label: 'الصفقات الرابحة',
      value: {
        formula: `COUNTIF(${tradesSheetRef}!D${firstTradeRow}:D${lastTradeRow},"ربح")`,
        result: stats.winningTrades,
      },
      numFmt: INT_NUM_FMT,
      desc: 'عدد الصفقات المغلقة على ربح',
    },
    {
      label: 'الصفقات الخاسرة',
      value: {
        formula: `COUNTIF(${tradesSheetRef}!D${firstTradeRow}:D${lastTradeRow},"خسارة")`,
        result: stats.losingTrades,
      },
      numFmt: INT_NUM_FMT,
      desc: 'عدد الصفقات المغلقة على خسارة',
    },
    {
      label: 'نسبة النجاح الإجمالية (%)',
      value: {
        formula: 'IF(B10=0,0,B11/B10)',
        result: stats.totalTrades > 0 ? stats.winningTrades / stats.totalTrades : 0,
      },
      numFmt: PCT_NUM_FMT,
      desc: 'نسبة الصفقات الرابحة من إجمالي الصفقات',
    },
  ];

  summaryRows.forEach((spec, idx) => {
    const rowNumber = 5 + idx;
    const row = summarySheet.getRow(rowNumber);
    row.values = [spec.label, spec.value, spec.desc];
    row.height = 25;

    const isAlt = idx % 2 === 1;
    let fillColor: string = isAlt ? COLORS.ROW_ALT : COLORS.WHITE;
    let valueFontColor: string = COLORS.TEXT_DARK;

    if (spec.highlight === 'pnl') {
      if (stats.realNetPnL > 0) {
        fillColor = COLORS.PROFIT_BG;
        valueFontColor = COLORS.PROFIT_TEXT;
      } else if (stats.realNetPnL < 0) {
        fillColor = COLORS.LOSS_BG;
        valueFontColor = COLORS.LOSS_TEXT;
      }
    } else if (spec.highlight === 'balance') {
      fillColor = COLORS.ORANGE_SOFT;
      valueFontColor = COLORS.HEADER_DARK;
    }

    for (let c = 1; c <= 3; c += 1) {
      const cell = row.getCell(c);
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: fillColor },
      };
      cell.border = THIN_BORDER;
      cell.font = {
        name: 'Cairo',
        size: 11,
        bold: c <= 2,
        color: {
          argb: c === 2 ? valueFontColor : c === 3 ? COLORS.TEXT_MUTED : COLORS.TEXT_DARK,
        },
      };
      cell.alignment = {
        horizontal: c === 2 ? 'center' : 'right',
        vertical: 'middle',
      };
    }

    row.getCell(2).numFmt = spec.numFmt;
  });

  summarySheet.columns = [
    { key: 'metric', width: 36 },
    { key: 'value', width: 24 },
    { key: 'desc', width: 52 },
  ];

  // =========================================================================
  // Sheet 2: أداء الاستراتيجيات (Strategy Performance — All 10 Strategies)
  // =========================================================================
  const strategySheet = workbook.addWorksheet(SHEET_NAMES.STRATEGIES, {
    views: [{ rightToLeft: true, showGridLines: true }],
  });

  styleBanner(
    strategySheet,
    'F',
    'PUMP BOT — أداء الاستراتيجيات الـ 10 (AVS)',
    `تحليل تلقائي مرتبط بسجل الصفقات | تاريخ التصدير: ${exportTimestampText}`
  );

  const stratHeader = strategySheet.getRow(4);
  stratHeader.values = [
    'الاستراتيجية',
    'عدد الصفقات',
    'الرابحة',
    'الخاسرة',
    'نسبة النجاح (%)',
    'صافي الربح / الخسارة (AVS)',
  ];
  styleTableHeaderRow(stratHeader, 6);

  const strategyTotals = new Map<
    string,
    { count: number; wins: number; losses: number; net: number }
  >();
  for (const t of trades) {
    const label = getStrategyById(t.strategyId).label;
    const entry = strategyTotals.get(label) ?? { count: 0, wins: 0, losses: 0, net: 0 };
    entry.count += 1;
    if (t.type === 'profit') entry.wins += 1;
    else entry.losses += 1;
    entry.net = round2(entry.net + t.amountAvs);
    strategyTotals.set(label, entry);
  }

  const stratRange = `${tradesSheetRef}!$C$${firstTradeRow}:$C$${lastTradeRow}`;
  const typeRange = `${tradesSheetRef}!$D$${firstTradeRow}:$D$${lastTradeRow}`;
  const amountRange = `${tradesSheetRef}!$E$${firstTradeRow}:$E$${lastTradeRow}`;

  STRATEGIES.forEach((strategy, idx) => {
    const r = 5 + idx;
    const row = strategySheet.getRow(r);
    const cached = strategyTotals.get(strategy.label) ?? {
      count: 0,
      wins: 0,
      losses: 0,
      net: 0,
    };

    row.values = [
      strategy.label,
      {
        formula: `COUNTIF(${stratRange},A${r})`,
        result: cached.count,
      },
      {
        formula: `COUNTIFS(${stratRange},A${r},${typeRange},"ربح")`,
        result: cached.wins,
      },
      {
        formula: `COUNTIFS(${stratRange},A${r},${typeRange},"خسارة")`,
        result: cached.losses,
      },
      {
        formula: `IF(B${r}=0,0,C${r}/B${r})`,
        result: cached.count > 0 ? cached.wins / cached.count : 0,
      },
      {
        formula: `SUMIF(${stratRange},A${r},${amountRange})`,
        result: cached.net,
      },
    ];
    row.height = 24;

    const isAlt = idx % 2 === 1;
    const baseBg = isAlt ? COLORS.ROW_ALT : COLORS.WHITE;

    for (let c = 1; c <= 6; c += 1) {
      const cell = row.getCell(c);
      let cellBg: string = baseBg;
      let fontColor: string = COLORS.TEXT_DARK;

      if (c === 6 && cached.net > 0) {
        cellBg = COLORS.PROFIT_BG;
        fontColor = COLORS.PROFIT_TEXT;
      } else if (c === 6 && cached.net < 0) {
        cellBg = COLORS.LOSS_BG;
        fontColor = COLORS.LOSS_TEXT;
      }

      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: cellBg },
      };
      cell.border = THIN_BORDER;
      cell.font = {
        name: 'Cairo',
        size: 11,
        bold: c === 1 || c === 6,
        color: { argb: fontColor },
      };
      cell.alignment = {
        horizontal: c === 1 ? 'right' : 'center',
        vertical: 'middle',
      };
    }

    row.getCell(2).numFmt = INT_NUM_FMT;
    row.getCell(3).numFmt = INT_NUM_FMT;
    row.getCell(4).numFmt = INT_NUM_FMT;
    row.getCell(5).numFmt = PCT_NUM_FMT;
    row.getCell(6).numFmt = AVS_NUM_FMT;
  });

  // Total row on Strategy Performance sheet (Row 15)
  const stratTotalRow = strategySheet.getRow(15);
  stratTotalRow.values = [
    'الإجمالي',
    { formula: 'SUM(B5:B14)', result: stats.totalTrades },
    { formula: 'SUM(C5:C14)', result: stats.winningTrades },
    { formula: 'SUM(D5:D14)', result: stats.losingTrades },
    {
      formula: 'IF(B15=0,0,C15/B15)',
      result: stats.totalTrades > 0 ? stats.winningTrades / stats.totalTrades : 0,
    },
    { formula: 'SUM(F5:F14)', result: stats.totalTradesPnL },
  ];
  stratTotalRow.height = 28;

  for (let c = 1; c <= 6; c += 1) {
    const cell = stratTotalRow.getCell(c);
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: COLORS.TOTAL_BG },
    };
    cell.font = {
      name: 'Cairo',
      size: 11,
      bold: true,
      color: {
        argb:
          c === 6
            ? stats.totalTradesPnL > 0
              ? COLORS.PROFIT_TEXT
              : stats.totalTradesPnL < 0
                ? COLORS.LOSS_TEXT
                : COLORS.TEXT_DARK
            : COLORS.HEADER_DARK,
      },
    };
    cell.alignment = {
      horizontal: c === 1 ? 'right' : 'center',
      vertical: 'middle',
    };
    cell.border = {
      top: { style: 'medium', color: { argb: COLORS.ORANGE_ACCENT } },
      bottom: { style: 'double', color: { argb: COLORS.HEADER_DARK } },
      left: { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } },
      right: { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } },
    };
  }
  stratTotalRow.getCell(2).numFmt = INT_NUM_FMT;
  stratTotalRow.getCell(3).numFmt = INT_NUM_FMT;
  stratTotalRow.getCell(4).numFmt = INT_NUM_FMT;
  stratTotalRow.getCell(5).numFmt = PCT_NUM_FMT;
  stratTotalRow.getCell(6).numFmt = AVS_NUM_FMT;

  strategySheet.columns = [
    { key: 'strategy', width: 38 },
    { key: 'count', width: 16 },
    { key: 'wins', width: 14 },
    { key: 'losses', width: 14 },
    { key: 'winRate', width: 18 },
    { key: 'netPnL', width: 26 },
  ];

  // =========================================================================
  // Sheet 3: سجل الصفقات (7 Columns — NO Round Column, Freeze Panes, AutoFilter)
  // =========================================================================
  const tradesSheet = workbook.addWorksheet(SHEET_NAMES.TRADES, {
    views: [
      {
        rightToLeft: true,
        state: 'frozen',
        ySplit: 4,
        showGridLines: true,
      },
    ],
  });

  styleBanner(
    tradesSheet,
    'G',
    'PUMP BOT — سجل الصفقات التفصيلي (AVS)',
    `تاريخ ووقت التصدير: ${exportTimestampText} | العملة المعتمدة: AVS`
  );

  const tradesHeader = tradesSheet.getRow(4);
  tradesHeader.values = [
    '#',
    'التاريخ والوقت',
    'الاستراتيجية',
    'النوع',
    'القيمة (AVS)',
    'النسبة %',
    'الرصيد التراكمي للأرباح (AVS)',
  ];
  styleTableHeaderRow(tradesHeader, 7);

  tradesSheet.autoFilter = {
    from: { row: 4, column: 1 },
    to: { row: 4, column: 7 },
  };

  let runningCumulative = 0;

  if (trades.length === 0) {
    const emptyRow = tradesSheet.getRow(5);
    emptyRow.height = 22;
    for (let c = 1; c <= 7; c += 1) {
      emptyRow.getCell(c).border = THIN_BORDER;
    }
  } else {
    trades.forEach((trade, idx) => {
      const r = firstTradeRow + idx;
      runningCumulative = round2(runningCumulative + trade.amountAvs);
      const isProfit = trade.type === 'profit';
      const stratLabel = getStrategyById(trade.strategyId).label;

      const row = tradesSheet.getRow(r);
      row.values = [
        idx + 1,
        formatTradeTimestamp(trade.timestamp),
        stratLabel,
        isProfit ? 'ربح' : 'خسارة',
        round2(trade.amountAvs),
        round2(trade.percentage) / 100,
        {
          formula: idx === 0 ? `E${r}` : `G${r - 1}+E${r}`,
          result: runningCumulative,
        },
      ];
      row.height = 24;

      const rowBg = isProfit ? COLORS.PROFIT_BG : COLORS.LOSS_BG;
      const rowText = isProfit ? COLORS.PROFIT_TEXT : COLORS.LOSS_TEXT;

      for (let c = 1; c <= 7; c += 1) {
        const cell = row.getCell(c);
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: rowBg },
        };
        cell.font = {
          name: 'Cairo',
          size: 11,
          bold: c === 4 || c === 5 || c === 7,
          color: { argb: rowText },
        };
        cell.border = THIN_BORDER;
        cell.alignment = {
          horizontal: c === 3 ? 'right' : 'center',
          vertical: 'middle',
        };
      }

      row.getCell(1).numFmt = INT_NUM_FMT;
      row.getCell(5).numFmt = AVS_NUM_FMT;
      row.getCell(6).numFmt = PCT_NUM_FMT;
      row.getCell(7).numFmt = AVS_NUM_FMT;
    });
  }

  // Total Row at bottom of Trade Log
  const totalRowNumber = lastTradeRow + 1;
  const tradesTotalRow = tradesSheet.getRow(totalRowNumber);
  tradesTotalRow.values = [
    'الإجمالي',
    '',
    'مجموع الصفقات والنتائج',
    {
      formula: `COUNTA(C${firstTradeRow}:C${lastTradeRow})`,
      result: stats.totalTrades,
    },
    {
      formula: `SUM(E${firstTradeRow}:E${lastTradeRow})`,
      result: stats.totalTradesPnL,
    },
    '',
    {
      formula: `SUM(E${firstTradeRow}:E${lastTradeRow})`,
      result: stats.totalTradesPnL,
    },
  ];
  tradesTotalRow.height = 28;

  for (let c = 1; c <= 7; c += 1) {
    const cell = tradesTotalRow.getCell(c);
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: COLORS.TOTAL_BG },
    };
    cell.font = {
      name: 'Cairo',
      size: 11,
      bold: true,
      color: {
        argb:
          c === 5 || c === 7
            ? stats.totalTradesPnL > 0
              ? COLORS.PROFIT_TEXT
              : stats.totalTradesPnL < 0
                ? COLORS.LOSS_TEXT
                : COLORS.TEXT_DARK
            : COLORS.HEADER_DARK,
      },
    };
    cell.alignment = {
      horizontal: c === 3 ? 'right' : 'center',
      vertical: 'middle',
    };
    cell.border = {
      top: { style: 'medium', color: { argb: COLORS.ORANGE_ACCENT } },
      bottom: { style: 'double', color: { argb: COLORS.HEADER_DARK } },
      left: { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } },
      right: { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } },
    };
  }

  tradesTotalRow.getCell(4).numFmt = INT_NUM_FMT;
  tradesTotalRow.getCell(5).numFmt = AVS_NUM_FMT;
  tradesTotalRow.getCell(7).numFmt = AVS_NUM_FMT;

  tradesSheet.columns = [
    { key: 'num', width: 10 },
    { key: 'datetime', width: 22 },
    { key: 'strategy', width: 36 },
    { key: 'type', width: 14 },
    { key: 'amount', width: 22 },
    { key: 'pct', width: 15 },
    { key: 'cumulative', width: 28 },
  ];

  return workbook;
}

export async function exportPumpBotToExcel(
  settings: AccountSettings,
  totalBotFees: number,
  trades: readonly Trade[]
): Promise<void> {
  const now = new Date();
  const workbook = buildPumpBotWorkbook(settings, totalBotFees, trades, now);
  const buffer = await workbook.xlsx.writeBuffer();

  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const dateStamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const fileName = `PUMP-BOT-AVS-Report-${dateStamp}.xlsx`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
