import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_HOSPITALITY_COA,
  buildAccountingCsv,
  buildBookingJournalLines,
  buildSeedAccountingBundle,
  buildTransactionJournalLines,
  computeBalanceSheet,
  computeBudgetVsActual,
  computeProfitAndLoss,
  computeTrialBalance,
  computeVatSummary,
  distributeAnnualBudget,
  isDateInLockedPeriod,
  sanitizeAccountingSettings,
  validateJournalLines,
} from './accountingEngine';

test('validateJournalLines enforces strict double-entry balance and rejects malformed lines', () => {
  const codes = new Set(DEFAULT_HOSPITALITY_COA.map((a) => a.code));

  const balanced = validateJournalLines(
    [
      { accountCode: '1010', debit: 1150, credit: 0 },
      { accountCode: '4000', debit: 0, credit: 1000 },
      { accountCode: '2200', debit: 0, credit: 150 },
    ],
    codes,
  );
  assert.equal(balanced.valid, true);
  assert.equal(balanced.totalDebit, 1150);
  assert.equal(balanced.totalCredit, 1150);

  const unbalanced = validateJournalLines(
    [
      { accountCode: '1010', debit: 1000, credit: 0 },
      { accountCode: '4000', debit: 0, credit: 900 },
    ],
    codes,
  );
  assert.equal(unbalanced.valid, false);
  assert.ok(unbalanced.errors.some((e) => e.includes('out of balance')));

  const unknownAcct = validateJournalLines(
    [
      { accountCode: '9999', debit: 500, credit: 0 },
      { accountCode: '1010', debit: 0, credit: 500 },
    ],
    codes,
  );
  assert.equal(unknownAcct.valid, false);
});

test('buildBookingJournalLines converts hotel reservation into balanced double-entry lines', () => {
  const lines = buildBookingJournalLines({
    confirmationCode: 'DA-9910',
    roomName: 'Ashar Suite',
    roomSubtotal: 4000,
    extrasSubtotal: 500,
    discountAmount: 0,
    serviceFeeAmount: 225,
    vatAmount: 709,
    totalAmount: 5434,
    paymentStatus: 'paid',
  });
  const check = validateJournalLines(lines);
  assert.equal(check.valid, true);
  assert.equal(check.totalDebit, 5434);
  assert.equal(check.totalCredit, 5434);
  assert.equal(lines[0].accountCode, '1010'); // Paid goes directly to Bank
  assert.ok(lines.some((l) => l.accountCode === '2200' && l.credit === 709));
});

test('buildTransactionJournalLines splits Input and Output VAT accurately', () => {
  const expLines = buildTransactionJournalLines({
    kind: 'expense',
    accountCode: '5000',
    paymentAccountCode: '1010',
    department: 'housekeeping',
    subtotal: 2000,
    vatAmount: 300,
    totalAmount: 2300,
    description: 'Linen supply',
  });
  const expCheck = validateJournalLines(expLines);
  assert.equal(expCheck.valid, true);
  assert.ok(expLines.some((l) => l.accountCode === '2210' && l.debit === 300));

  const incLines = buildTransactionJournalLines({
    kind: 'income',
    accountCode: '4300',
    paymentAccountCode: '1010',
    department: 'general',
    subtotal: 10000,
    vatAmount: 1500,
    totalAmount: 11500,
    description: 'Corporate retreat buyout',
  });
  const incCheck = validateJournalLines(incLines);
  assert.equal(incCheck.valid, true);
  assert.ok(incLines.some((l) => l.accountCode === '2200' && l.credit === 1500));
});

test('Seed ERP bundle yields balanced Trial Balance, accurate USALI P&L, Balance Sheet & VAT Return', () => {
  const bundle = buildSeedAccountingBundle(
    { slug: 'dar-alula', currency: 'SAR', vatPct: 15, rooms: [{ rate: 2450 }] },
    2026,
  );

  const tb = computeTrialBalance(bundle.accounts, bundle.journalEntries, 2026);
  assert.equal(tb.isBalanced, true);
  assert.ok(tb.totalDebit > 0);

  const pnl = computeProfitAndLoss(bundle.accounts, bundle.journalEntries, 2026);
  assert.ok(pnl.totalRevenue > 0);
  assert.ok(pnl.totalExpenses > 0);
  assert.equal(
    pnl.grossOperatingProfit,
    pnl.totalRevenue - pnl.totalDirectCosts,
  );
  assert.equal(pnl.netOperatingIncome, pnl.totalRevenue - pnl.totalExpenses);

  const bs = computeBalanceSheet(bundle.accounts, bundle.journalEntries, 2026);
  assert.equal(bs.isBalanced, true);
  assert.equal(bs.totalAssets, bs.totalLiabilitiesAndEquity);

  const vat = computeVatSummary(bundle.journalEntries, bundle.transactions, 2026);
  assert.ok(vat.outputVat > 0);
  assert.ok(vat.inputVat > 0);
  assert.equal(vat.netVatPayable, vat.outputVat - vat.inputVat);
});

test('Annual budget distribution & variance analysis track over-budget accounts cleanly', () => {
  const seasonal = distributeAnnualBudget(120000, 'seasonal');
  assert.equal(seasonal.length, 12);
  assert.equal(
    seasonal.reduce((a, b) => a + b, 0),
    120000,
  );

  const bundle = buildSeedAccountingBundle(
    { slug: 'solara', currency: 'EUR', vatPct: 13, rooms: [{ rate: 500 }] },
    2026,
  );
  const report = computeBudgetVsActual(
    bundle.budgets,
    bundle.journalEntries,
    bundle.accounts,
    2026,
  );
  assert.ok(report.totalRevenueBudget > 0);
  assert.ok(report.totalExpenseBudget > 0);
  assert.equal(report.monthlyBudgetRevenue.length, 12);
  assert.equal(
    report.plannedNetProfit,
    report.totalRevenueBudget - report.totalExpenseBudget,
  );
});

test('isDateInLockedPeriod enforces cutoff date and closed fiscal periods', () => {
  const settings = sanitizeAccountingSettings({ lockPeriodBeforeDate: '2026-01-31' });
  const periods = [
    { fiscalYear: 2026, month: 2, status: 'closed' as const },
    { fiscalYear: 2026, month: 4, status: 'open' as const },
  ];

  assert.equal(isDateInLockedPeriod('2026-01-15', settings, periods).locked, true);
  assert.equal(isDateInLockedPeriod('2026-02-10', settings, periods).locked, true);
  assert.equal(isDateInLockedPeriod('2026-04-12', settings, periods).locked, false);
});

test('buildAccountingCsv neutralizes formula injection prefixes', () => {
  const csv = buildAccountingCsv(
    ['Counterparty', 'Amount'],
    [['=HYPERLINK("http://evil")', 500]],
  );
  assert.ok(csv.includes("'=HYPERLINK"));
});

test('computeHospitalityAnalytics calculates 12-month occupancy %, ADR, RevPAR, and revenue mix', async () => {
  const { computeHospitalityAnalytics } = await import('./accountingEngine.ts');
  const hotel = {
    slug: 'dar-alula',
    currency: 'SAR',
    vatPct: 15,
    rooms: [
      { rate: 1650, units: 2 },
      { rate: 2100, units: 2 },
      { rate: 2900, units: 2 },
    ],
  };
  const bundle = buildSeedAccountingBundle(hotel, 2026);
  const pnl = computeProfitAndLoss(bundle.accounts, bundle.journalEntries, 2026);
  const budgetReport = computeBudgetVsActual(
    bundle.budgets,
    bundle.journalEntries,
    bundle.accounts,
    2026,
  );
  const analytics = computeHospitalityAnalytics({
    hotel,
    entries: bundle.journalEntries,
    pnl,
    budgetReport,
    fiscalYear: 2026,
  });

  assert.equal(analytics.monthlySeries.length, 12);
  assert.equal(analytics.totalUnits, 6);
  assert.ok(analytics.summary.avgOccupancyPct > 0 && analytics.summary.avgOccupancyPct <= 100);
  assert.ok(analytics.summary.avgAdr > 0);
  assert.ok(analytics.summary.avgRevpar > 0);
  assert.ok(analytics.departmentMix.length >= 2);
  const totalShare = analytics.departmentMix.reduce((s, d) => s + d.sharePct, 0);
  assert.ok(Math.abs(totalShare - 100) <= 0.5);
});
