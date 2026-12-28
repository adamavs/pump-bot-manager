import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPumpBotWorkbook } from './excelExport';
import { AccountSettings, Trade } from '../types/trading';

const sampleSettings: AccountSettings = {
  initialCapital: 1000,
  fixedEntryAmount: 50,
  isConfigured: true,
};

const sampleTrades: Trade[] = [
  {
    id: '1',
    timestamp: '2026-12-27T10:00:00.000Z',
    strategyId: 'sniper',
    type: 'profit',
    amountAvs: 120,
    percentage: 240,
    inputMode: 'percent',
  },
  {
    id: '2',
    timestamp: '2026-12-27T11:30:00.000Z',
    strategyId: 'scalping',
    type: 'loss',
    amountAvs: -15,
    percentage: -30,
    inputMode: 'amount',
  },
];

test('ExcelJS workbook has 3 clean RTL sheets with single Bot Fees row, real net PnL formula, and 7-column Trade Log', async () => {
  const wb = buildPumpBotWorkbook(
    sampleSettings,
    100,
    sampleTrades,
    new Date('2026-12-27T12:00:00.000Z')
  );

  assert.equal(wb.worksheets.length, 3);
  const [summary, strategies, trades] = wb.worksheets;

  assert.equal(summary.name, 'ملخص الحساب');
  assert.equal(strategies.name, 'أداء الاستراتيجيات');
  assert.equal(trades.name, 'سجل الصفقات');

  for (const sheet of wb.worksheets) {
    assert.equal(sheet.views[0]?.rightToLeft, true);
  }

  // Sheet 1: Exact Bot Fees row and Real Net PnL (trades - bot fees)
  assert.equal(summary.getCell('A6').value, 'إجمالي رسوم إنشاء البوتات (AVS)');
  assert.equal(summary.getCell('B6').value, 100);

  const balCell = summary.getCell('B8').value as { formula?: string; result?: number };
  assert.equal(balCell.formula, "B5-B6+SUM('سجل الصفقات'!E5:E6)");
  assert.equal(balCell.result, 1005); // 1000 - 100 + 105

  const realPnlCell = summary.getCell('B9').value as { formula?: string; result?: number };
  assert.equal(realPnlCell.formula, "SUM('سجل الصفقات'!E5:E6)-B6");
  assert.equal(realPnlCell.result, 5); // 105 - 100

  const winRateCell = summary.getCell('B13').value as { formula?: string; result?: number };
  assert.equal(summary.getCell('A13').value, 'نسبة النجاح الإجمالية (%)');
  assert.equal(winRateCell.formula, 'IF(B10=0,0,B11/B10)');
  assert.equal(winRateCell.result, 0.5);

  // Sheet 3: Strictly 7 columns (NO Round column)
  assert.equal(trades.getCell('A4').value, '#');
  assert.equal(trades.getCell('B4').value, 'التاريخ والوقت');
  assert.equal(trades.getCell('C4').value, 'الاستراتيجية');
  assert.equal(trades.getCell('D4').value, 'النوع');
  assert.equal(trades.getCell('E4').value, 'القيمة (AVS)');
  assert.equal(trades.getCell('F4').value, 'النسبة %');
  assert.equal(trades.getCell('G4').value, 'الرصيد التراكمي للأرباح (AVS)');
  assert.equal(trades.getCell('H4').value, null);
  assert.equal(trades.views[0]?.state, 'frozen');
  assert.equal(trades.views[0]?.ySplit, 4);
  assert.ok(trades.autoFilter);

  const cumRow2 = trades.getCell('G6').value as { formula?: string; result?: number };
  assert.equal(cumRow2.formula, 'G5+E6');
  assert.equal(cumRow2.result, 105);

  // Strict currency, no-rounds, and no-recovery audit
  for (const sheet of wb.worksheets) {
    sheet.eachRow((row) => {
      row.eachCell((cell) => {
        const text = typeof cell.value === 'string' ? cell.value : '';
        const fmt = cell.numFmt ?? '';
        assert.equal(text.includes('$'), false);
        assert.equal(text.toUpperCase().includes('USDT'), false);
        assert.equal(text.includes('الجولة'), false);
        assert.equal(text.includes('استرداد'), false);
        assert.equal(fmt.includes('$'), false);
      });
    });
  }

  const buffer = await wb.xlsx.writeBuffer();
  assert.ok(buffer.byteLength > 2000);
});

test('ExcelJS workbook handles empty 0-trade and 0-botFee state cleanly', async () => {
  const wb = buildPumpBotWorkbook(sampleSettings, 0, [], new Date('2026-12-27T12:00:00.000Z'));
  const summary = wb.getWorksheet('ملخص الحساب')!;
  const realPnlCell = summary.getCell('B9').value as { formula?: string; result?: number };
  assert.equal(realPnlCell.formula, "SUM('سجل الصفقات'!E5:E5)-B6");
  assert.equal(realPnlCell.result ?? 0, 0);

  const buffer = await wb.xlsx.writeBuffer();
  assert.ok(buffer.byteLength > 2000);
});
