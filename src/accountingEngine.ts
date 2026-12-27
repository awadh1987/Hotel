import { escapeCsvCell } from './hotelEngine.ts';

export type AccountCategory = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
export type AccountingMethod = 'accrual' | 'cash';
export type TaxRegime = 'vat_standard' | 'vat_inclusive' | 'tax_exempt';
export type RevenueTrigger = 'on_confirmation' | 'on_check_in' | 'on_payment';
export type TransactionKind = 'income' | 'expense';
export type TransactionStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'paid'
  | 'voided';
export type PaymentMethod = 'bank_transfer' | 'card' | 'cash' | 'pos' | 'check';

export interface AccountingSettings {
  fiscalYearStartMonth: number;
  activeFiscalYear: number;
  accountingMethod: AccountingMethod;
  taxRegime: TaxRegime;
  taxRegistrationNumber: string;
  autoPostBookings: boolean;
  revenueRecognitionTrigger: RevenueTrigger;
  expenseApprovalThreshold: number;
  requireReceiptRef: boolean;
  depreciationMethod: 'straight_line' | 'declining_balance';
  lockPeriodBeforeDate: string;
  policyNotes: string;
  policyNotesAr: string;
}

export interface ChartAccount {
  id?: number;
  code: string;
  name: string;
  nameAr: string;
  category: AccountCategory;
  subType: string;
  department: string;
  isSystem?: boolean;
  isActive?: boolean;
}

export interface JournalLine {
  accountCode: string;
  accountName?: string;
  debit: number;
  credit: number;
  department?: string;
  memo?: string;
}

export interface JournalEntryRecord {
  id?: number;
  entryNumber: string;
  entryDate: string; // YYYY-MM-DD
  fiscalYear: number;
  sourceType: 'manual' | 'booking_auto' | 'expense' | 'income' | 'adjustment' | 'closing';
  sourceId?: string;
  reference?: string;
  description: string;
  descriptionAr?: string;
  status: 'posted' | 'voided';
  lines: JournalLine[];
  totalDebit: number;
  totalCredit: number;
  createdByEmail?: string;
  createdAt?: string;
}

export interface FinancialTransaction {
  id?: number;
  txNumber: string;
  kind: TransactionKind;
  txDate: string;
  dueDate?: string;
  fiscalYear: number;
  accountCode: string;
  paymentAccountCode: string;
  department: string;
  counterparty: string;
  description: string;
  reference?: string;
  currency: string;
  subtotal: number;
  vatPct: number;
  vatAmount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  status: TransactionStatus;
  reconciled: boolean;
  journalEntryId?: number | null;
  bookingId?: number | null;
  notes?: string;
  createdAt?: string;
}

export interface AnnualBudgetRecord {
  id?: number;
  fiscalYear: number;
  accountCode: string;
  department: string;
  kind: 'revenue' | 'expense';
  annualTarget: number;
  monthlyPlan: number[]; // length 12 [Jan..Dec]
  notes?: string;
}

export interface FiscalPeriodRecord {
  id?: number;
  fiscalYear: number;
  month: number; // 1..12
  status: 'open' | 'closed';
  closedByUid?: string;
  closedAt?: string | null;
  notes?: string;
}

export const HOSPITALITY_DEPARTMENTS = [
  { id: 'rooms', en: 'Rooms Division', ar: 'إدارة الغرف والأجنحة' },
  { id: 'fb', en: 'Food & Experiences', ar: 'الأغذية والمشروبات والتجارب' },
  { id: 'housekeeping', en: 'Housekeeping & Laundry', ar: 'التدبير الفندقي والمغسلة' },
  { id: 'engineering', en: 'Engineering & Utilities', ar: 'الصيانة والمرافق والطاقة' },
  { id: 'marketing', en: 'Sales & Marketing', ar: 'المبيعات والتسويق' },
  { id: 'hr', en: 'Payroll & Human Resources', ar: 'الموارد البشرية والرواتب' },
  { id: 'admin', en: 'General & Administrative', ar: 'الإدارة العامة والمالية' },
  { id: 'general', en: 'Corporate / General', ar: 'عام / المركز الرئيسي' },
] as const;

export const PAYMENT_METHODS: Array<{ id: PaymentMethod; en: string; ar: string }> = [
  { id: 'bank_transfer', en: 'Bank Transfer', ar: 'تحويل بنكي' },
  { id: 'card', en: 'Credit / Debit Card', ar: 'بطاقة ائتمان / مدى' },
  { id: 'pos', en: 'Front Desk POS', ar: 'نقطة بيع الاستقبال' },
  { id: 'cash', en: 'Petty Cash', ar: 'نقدي / عهدة' },
  { id: 'check', en: 'Corporate Check', ar: 'شيك تجاري' },
];

export const MONTH_LABELS_AR = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export const MONTH_LABELS_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const DEFAULT_ACCOUNTING_SETTINGS: AccountingSettings = {
  fiscalYearStartMonth: 1,
  activeFiscalYear: 2026,
  accountingMethod: 'accrual',
  taxRegime: 'vat_standard',
  taxRegistrationNumber: '',
  autoPostBookings: true,
  revenueRecognitionTrigger: 'on_confirmation',
  expenseApprovalThreshold: 5000,
  requireReceiptRef: true,
  depreciationMethod: 'straight_line',
  lockPeriodBeforeDate: '',
  policyNotes:
    'USALI Hospitality Standard double-entry accounting. All vendor bills exceeding the approval threshold require financial controller sign-off prior to disbursement.',
  policyNotesAr:
    'نظام محاسبي فندقي بالقيد المزدوج وفق معيار USALI الدولي. جميع فواتير الموردين التي تتجاوز حد الاعتماد تتطلب موافقة المدير المالي قبل الصرف.',
};

export const DEFAULT_HOSPITALITY_COA: ChartAccount[] = [
  // Assets (1000-1999)
  { code: '1000', name: 'Petty Cash & Front Desk Float', nameAr: 'الصندوق والعهدة النقدية', category: 'asset', subType: 'cash', department: 'admin', isSystem: true, isActive: true },
  { code: '1010', name: 'Operating Bank Account', nameAr: 'الحساب البنكي التشغيلي', category: 'asset', subType: 'cash', department: 'admin', isSystem: true, isActive: true },
  { code: '1100', name: 'Guest Ledger & Receivables (AR)', nameAr: 'ذمم النزلاء والعملاء (مدينون)', category: 'asset', subType: 'receivable', department: 'rooms', isSystem: true, isActive: true },
  { code: '1200', name: 'Prepaid Expenses & Inventory', nameAr: 'مصروفات مدفوعة مقدماً ومخزون', category: 'asset', subType: 'prepaid', department: 'admin', isSystem: true, isActive: true },
  { code: '1500', name: 'Property FF&E & Equipment', nameAr: 'الأثاث والتجهيزات والمعدات الفندقية', category: 'asset', subType: 'fixed_asset', department: 'engineering', isSystem: true, isActive: true },

  // Liabilities (2000-2999)
  { code: '2000', name: 'Accounts Payable (Vendors)', nameAr: 'ذمم الموردين (دائنون)', category: 'liability', subType: 'payable', department: 'admin', isSystem: true, isActive: true },
  { code: '2100', name: 'Guest Advance Deposits', nameAr: 'عربون ودفعات النزلاء المقدمة', category: 'liability', subType: 'unearned', department: 'rooms', isSystem: true, isActive: true },
  { code: '2200', name: 'Output VAT Payable', nameAr: 'ضريبة القيمة المضافة المستحقة (مخرجات)', category: 'liability', subType: 'tax_output', department: 'admin', isSystem: true, isActive: true },
  { code: '2210', name: 'Input VAT Recoverable', nameAr: 'ضريبة القيمة المضافة القابلة للاسترداد (مدخلات)', category: 'asset', subType: 'tax_input', department: 'admin', isSystem: true, isActive: true },

  // Equity (3000-3999)
  { code: '3000', name: 'Owner Capital & Equity', nameAr: 'رأس المال وحقوق الملكية', category: 'equity', subType: 'capital', department: 'general', isSystem: true, isActive: true },
  { code: '3100', name: 'Retained Earnings', nameAr: 'الأرباح المبقاة', category: 'equity', subType: 'retained', department: 'general', isSystem: true, isActive: true },

  // Revenues (4000-4999)
  { code: '4000', name: 'Room Accommodation Revenue', nameAr: 'إيرادات الغرف والأجنحة', category: 'revenue', subType: 'operating_revenue', department: 'rooms', isSystem: true, isActive: true },
  { code: '4100', name: 'F&B, Spa & Local Experiences', nameAr: 'إيرادات المطاعم والتجارب والسبا', category: 'revenue', subType: 'operating_revenue', department: 'fb', isSystem: true, isActive: true },
  { code: '4200', name: 'Service Charge Revenue', nameAr: 'إيرادات رسوم الخدمة', category: 'revenue', subType: 'operating_revenue', department: 'rooms', isSystem: true, isActive: true },
  { code: '4300', name: 'Corporate Events & Ancillary Income', nameAr: 'إيرادات الفعاليات والخدمات الإضافية', category: 'revenue', subType: 'other_revenue', department: 'general', isSystem: true, isActive: true },

  // Direct Departmental Costs (5000-5999)
  { code: '5000', name: 'Housekeeping, Linens & Guest Supplies', nameAr: 'مستلزمات الغرف والتدبير الفندقي والبياضات', category: 'expense', subType: 'direct_cost', department: 'housekeeping', isSystem: true, isActive: true },
  { code: '5100', name: 'F&B & Experience Direct Costs', nameAr: 'تكلفة الأغذية والمشروبات والتجارب', category: 'expense', subType: 'direct_cost', department: 'fb', isSystem: true, isActive: true },
  { code: '5200', name: 'Payment Gateway & Channel Fees', nameAr: 'عمولات بوابات الدفع وقنوات الحجز', category: 'expense', subType: 'direct_cost', department: 'marketing', isSystem: true, isActive: true },

  // Undistributed Operating Expenses (6000-6999)
  { code: '6000', name: 'Staff Payroll & Benefits', nameAr: 'رواتب الموظفين والبدلات والتأمينات', category: 'expense', subType: 'operating_expense', department: 'hr', isSystem: true, isActive: true },
  { code: '6100', name: 'Utilities (Electricity, Water, Fiber)', nameAr: 'المرافق والطاقة (كهرباء، مياه، إنترنت)', category: 'expense', subType: 'operating_expense', department: 'engineering', isSystem: true, isActive: true },
  { code: '6200', name: 'Property Maintenance & Repairs', nameAr: 'صيانة المبنى والحدائق والتشغيل الهندسي', category: 'expense', subType: 'operating_expense', department: 'engineering', isSystem: true, isActive: true },
  { code: '6300', name: 'Marketing, Brand & Digital Campaigns', nameAr: 'التسويق الرقمي والهوية والإعلانات', category: 'expense', subType: 'operating_expense', department: 'marketing', isSystem: true, isActive: true },
  { code: '6400', name: 'Insurance, Licenses & Municipal Fees', nameAr: 'التأمين والتراخيص السياحية والرسوم البلدية', category: 'expense', subType: 'operating_expense', department: 'admin', isSystem: true, isActive: true },
  { code: '6500', name: 'Software, SaaS & General Admin', nameAr: 'الأنظمة التقنية والمصروفات الإدارية', category: 'expense', subType: 'operating_expense', department: 'admin', isSystem: true, isActive: true },
];

export function sanitizeAccountingSettings(
  raw: Partial<AccountingSettings> | null | undefined,
): AccountingSettings {
  const s = raw || {};
  const month = Math.max(1, Math.min(12, Math.round(Number(s.fiscalYearStartMonth) || 1)));
  const year = Math.max(2020, Math.min(2035, Math.round(Number(s.activeFiscalYear) || 2026)));
  const method: AccountingMethod = s.accountingMethod === 'cash' ? 'cash' : 'accrual';
  const taxRegime: TaxRegime =
    s.taxRegime === 'vat_inclusive' || s.taxRegime === 'tax_exempt'
      ? s.taxRegime
      : 'vat_standard';
  const trigger: RevenueTrigger =
    s.revenueRecognitionTrigger === 'on_check_in' ||
    s.revenueRecognitionTrigger === 'on_payment'
      ? s.revenueRecognitionTrigger
      : 'on_confirmation';
  const lockDate =
    typeof s.lockPeriodBeforeDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(s.lockPeriodBeforeDate.trim())
      ? s.lockPeriodBeforeDate.trim()
      : '';

  return {
    fiscalYearStartMonth: month,
    activeFiscalYear: year,
    accountingMethod: method,
    taxRegime,
    taxRegistrationNumber: String(s.taxRegistrationNumber || '').trim().slice(0, 48),
    autoPostBookings: s.autoPostBookings !== false,
    revenueRecognitionTrigger: trigger,
    expenseApprovalThreshold: Math.max(
      0,
      Math.min(10_000_000, Math.round(Number(s.expenseApprovalThreshold ?? 5000))),
    ),
    requireReceiptRef: s.requireReceiptRef !== false,
    depreciationMethod:
      s.depreciationMethod === 'declining_balance' ? 'declining_balance' : 'straight_line',
    lockPeriodBeforeDate: lockDate,
    policyNotes: String(s.policyNotes ?? DEFAULT_ACCOUNTING_SETTINGS.policyNotes)
      .trim()
      .slice(0, 1200),
    policyNotesAr: String(s.policyNotesAr ?? DEFAULT_ACCOUNTING_SETTINGS.policyNotesAr)
      .trim()
      .slice(0, 1200),
  };
}

export function isDateInLockedPeriod(
  dateStr: string,
  settings: Pick<AccountingSettings, 'lockPeriodBeforeDate'>,
  periods: FiscalPeriodRecord[] = [],
): { locked: boolean; reason: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { locked: true, reason: 'Invalid accounting date (YYYY-MM-DD required).' };
  }
  if (settings.lockPeriodBeforeDate && dateStr <= settings.lockPeriodBeforeDate) {
    return {
      locked: true,
      reason: `Accounting date ${dateStr} falls on or before locked cutoff ${settings.lockPeriodBeforeDate}.`,
    };
  }
  const year = Number(dateStr.slice(0, 4));
  const month = Number(dateStr.slice(5, 7));
  const match = periods.find(
    (p) => p.fiscalYear === year && p.month === month && p.status === 'closed',
  );
  if (match) {
    return {
      locked: true,
      reason: `Fiscal period ${year}-${String(month).padStart(2, '0')} is closed and locked.`,
    };
  }
  return { locked: false, reason: '' };
}

export function validateJournalLines(
  rawLines: JournalLine[],
  validCodes?: Set<string>,
): { valid: boolean; errors: string[]; totalDebit: number; totalCredit: number; lines: JournalLine[] } {
  const errors: string[] = [];
  if (!Array.isArray(rawLines) || rawLines.length < 2) {
    return {
      valid: false,
      errors: ['A journal entry must contain at least 2 balanced lines.'],
      totalDebit: 0,
      totalCredit: 0,
      lines: [],
    };
  }

  const lines: JournalLine[] = [];
  let totalDebit = 0;
  let totalCredit = 0;

  for (let i = 0; i < rawLines.length; i++) {
    const l = rawLines[i];
    const code = String(l.accountCode || '').trim();
    const debit = Math.max(0, Math.round(Number(l.debit) || 0));
    const credit = Math.max(0, Math.round(Number(l.credit) || 0));

    if (!code) {
      errors.push(`Line ${i + 1}: Account code is required.`);
      continue;
    }
    if (validCodes && !validCodes.has(code)) {
      errors.push(`Line ${i + 1}: Account code ${code} does not exist in Chart of Accounts.`);
    }
    if (debit > 0 && credit > 0) {
      errors.push(`Line ${i + 1}: A single line cannot contain both debit and credit amounts.`);
    }
    if (debit === 0 && credit === 0) {
      errors.push(`Line ${i + 1}: Enter either a debit or credit amount greater than 0.`);
    }

    totalDebit += debit;
    totalCredit += credit;
    lines.push({
      accountCode: code,
      accountName: String(l.accountName || '').trim().slice(0, 120),
      debit,
      credit,
      department: String(l.department || 'general').trim().slice(0, 40),
      memo: String(l.memo || '').trim().slice(0, 160),
    });
  }

  if (totalDebit <= 0 || totalCredit <= 0) {
    errors.push('Journal entry total must be greater than zero.');
  }
  if (totalDebit !== totalCredit) {
    errors.push(
      `Journal entry is out of balance: Debit (${totalDebit}) ≠ Credit (${totalCredit}).`,
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    totalDebit,
    totalCredit,
    lines,
  };
}

export function buildTransactionJournalLines(
  tx: Pick<
    FinancialTransaction,
    | 'kind'
    | 'accountCode'
    | 'paymentAccountCode'
    | 'department'
    | 'subtotal'
    | 'vatAmount'
    | 'totalAmount'
    | 'description'
  >,
): JournalLine[] {
  const subtotal = Math.max(0, Math.round(Number(tx.subtotal) || 0));
  const vatAmount = Math.max(0, Math.round(Number(tx.vatAmount) || 0));
  const totalAmount = Math.max(0, Math.round(Number(tx.totalAmount) || subtotal + vatAmount));
  const adjustedSubtotal = Math.max(0, totalAmount - vatAmount);
  const payAcct = tx.paymentAccountCode || (tx.kind === 'expense' ? '1010' : '1010');

  if (tx.kind === 'expense') {
    const lines: JournalLine[] = [
      {
        accountCode: tx.accountCode || '6500',
        debit: adjustedSubtotal,
        credit: 0,
        department: tx.department || 'admin',
        memo: tx.description,
      },
    ];
    if (vatAmount > 0) {
      lines.push({
        accountCode: '2210',
        debit: vatAmount,
        credit: 0,
        department: 'admin',
        memo: 'Input VAT recoverable',
      });
    }
    lines.push({
      accountCode: payAcct,
      debit: 0,
      credit: totalAmount,
      department: 'admin',
      memo: tx.description,
    });
    return lines;
  }

  // Income journal lines
  const lines: JournalLine[] = [
    {
      accountCode: payAcct,
      debit: totalAmount,
      credit: 0,
      department: tx.department || 'rooms',
      memo: tx.description,
    },
    {
      accountCode: tx.accountCode || '4000',
      debit: 0,
      credit: adjustedSubtotal,
      department: tx.department || 'rooms',
      memo: tx.description,
    },
  ];
  if (vatAmount > 0) {
    lines.push({
      accountCode: '2200',
      debit: 0,
      credit: vatAmount,
      department: 'admin',
      memo: 'Output VAT payable',
    });
  }
  return lines;
}

export function buildBookingJournalLines(booking: {
  confirmationCode: string;
  roomName: string;
  roomSubtotal: number;
  extrasSubtotal?: number;
  discountAmount?: number;
  serviceFeeAmount?: number;
  vatAmount?: number;
  totalAmount: number;
  paymentStatus?: string;
}): JournalLine[] {
  const total = Math.max(0, Math.round(Number(booking.totalAmount) || 0));
  if (total <= 0) return [];

  const vat = Math.max(0, Math.round(Number(booking.vatAmount) || 0));
  const serviceFee = Math.max(0, Math.round(Number(booking.serviceFeeAmount) || 0));
  const extras = Math.max(0, Math.round(Number(booking.extrasSubtotal) || 0));
  const netRoom = Math.max(0, total - vat - serviceFee - extras);
  const debitAccount =
    booking.paymentStatus === 'paid' ? '1010' : '1100';

  const lines: JournalLine[] = [
    {
      accountCode: debitAccount,
      debit: total,
      credit: 0,
      department: 'rooms',
      memo: `Booking ${booking.confirmationCode} — ${booking.roomName}`,
    },
  ];

  if (netRoom > 0) {
    lines.push({
      accountCode: '4000',
      debit: 0,
      credit: netRoom,
      department: 'rooms',
      memo: `Room revenue (${booking.confirmationCode})`,
    });
  }
  if (extras > 0) {
    lines.push({
      accountCode: '4100',
      debit: 0,
      credit: extras,
      department: 'fb',
      memo: `Experiences & extras (${booking.confirmationCode})`,
    });
  }
  if (serviceFee > 0) {
    lines.push({
      accountCode: '4200',
      debit: 0,
      credit: serviceFee,
      department: 'rooms',
      memo: `Service charge (${booking.confirmationCode})`,
    });
  }
  if (vat > 0) {
    lines.push({
      accountCode: '2200',
      debit: 0,
      credit: vat,
      department: 'admin',
      memo: `Output VAT (${booking.confirmationCode})`,
    });
  }

  // Reconcile any rounding delta into 4000
  const sumCr = lines.reduce((s, l) => s + l.credit, 0);
  const diff = total - sumCr;
  if (diff !== 0) {
    const roomLine = lines.find((l) => l.accountCode === '4000');
    if (roomLine) {
      roomLine.credit = Math.max(0, roomLine.credit + diff);
    } else if (diff > 0) {
      lines.push({
        accountCode: '4000',
        debit: 0,
        credit: diff,
        department: 'rooms',
        memo: `Room rounding (${booking.confirmationCode})`,
      });
    }
  }

  return lines;
}

export interface TrialBalanceRow {
  code: string;
  name: string;
  nameAr: string;
  category: AccountCategory;
  subType: string;
  department: string;
  debit: number;
  credit: number;
  netBalance: number; // natural sign: positive for normal balance
}

export function computeTrialBalance(
  accounts: ChartAccount[],
  entries: JournalEntryRecord[],
  fiscalYear?: number,
): {
  rows: TrialBalanceRow[];
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
} {
  const debitMap = new Map<string, number>();
  const creditMap = new Map<string, number>();

  for (const entry of entries) {
    if (entry.status !== 'posted') continue;
    if (fiscalYear && entry.fiscalYear !== fiscalYear) continue;
    for (const line of entry.lines || []) {
      const code = line.accountCode;
      debitMap.set(code, (debitMap.get(code) || 0) + (Number(line.debit) || 0));
      creditMap.set(code, (creditMap.get(code) || 0) + (Number(line.credit) || 0));
    }
  }

  const rows: TrialBalanceRow[] = [];
  let totalDebit = 0;
  let totalCredit = 0;

  for (const acc of accounts) {
    const d = Math.round(debitMap.get(acc.code) || 0);
    const c = Math.round(creditMap.get(acc.code) || 0);
    totalDebit += d;
    totalCredit += c;
    const isDebitNormal = acc.category === 'asset' || acc.category === 'expense';
    const netBalance = isDebitNormal ? d - c : c - d;
    rows.push({
      code: acc.code,
      name: acc.name,
      nameAr: acc.nameAr || acc.name,
      category: acc.category,
      subType: acc.subType,
      department: acc.department,
      debit: d,
      credit: c,
      netBalance,
    });
  }

  return {
    rows: rows.sort((a, b) => a.code.localeCompare(b.code)),
    totalDebit,
    totalCredit,
    isBalanced: totalDebit === totalCredit,
  };
}

export interface ProfitAndLossSummary {
  fiscalYear: number;
  revenueRows: TrialBalanceRow[];
  directCostRows: TrialBalanceRow[];
  operatingExpenseRows: TrialBalanceRow[];
  totalRevenue: number;
  totalDirectCosts: number;
  grossOperatingProfit: number; // GOP
  gopMarginPct: number;
  totalOperatingExpenses: number;
  totalExpenses: number;
  netOperatingIncome: number; // NOI / EBITDA
  netMarginPct: number;
  monthlyRevenue: number[];
  monthlyExpenses: number[];
  monthlyNet: number[];
}

export function computeProfitAndLoss(
  accounts: ChartAccount[],
  entries: JournalEntryRecord[],
  fiscalYear: number,
): ProfitAndLossSummary {
  const tb = computeTrialBalance(accounts, entries, fiscalYear);
  const acctMap = new Map(accounts.map((a) => [a.code, a]));

  const revenueRows = tb.rows.filter((r) => r.category === 'revenue');
  const directCostRows = tb.rows.filter(
    (r) => r.category === 'expense' && r.subType === 'direct_cost',
  );
  const operatingExpenseRows = tb.rows.filter(
    (r) => r.category === 'expense' && r.subType !== 'direct_cost',
  );

  const totalRevenue = revenueRows.reduce((s, r) => s + r.netBalance, 0);
  const totalDirectCosts = directCostRows.reduce((s, r) => s + r.netBalance, 0);
  const grossOperatingProfit = totalRevenue - totalDirectCosts;
  const totalOperatingExpenses = operatingExpenseRows.reduce((s, r) => s + r.netBalance, 0);
  const totalExpenses = totalDirectCosts + totalOperatingExpenses;
  const netOperatingIncome = totalRevenue - totalExpenses;

  const monthlyRevenue = Array(12).fill(0);
  const monthlyExpenses = Array(12).fill(0);

  for (const entry of entries) {
    if (entry.status !== 'posted' || entry.fiscalYear !== fiscalYear) continue;
    const mIdx = Math.max(0, Math.min(11, Number(entry.entryDate.slice(5, 7)) - 1));
    for (const line of entry.lines || []) {
      const acc = acctMap.get(line.accountCode);
      if (!acc) continue;
      if (acc.category === 'revenue') {
        monthlyRevenue[mIdx] += (Number(line.credit) || 0) - (Number(line.debit) || 0);
      } else if (acc.category === 'expense') {
        monthlyExpenses[mIdx] += (Number(line.debit) || 0) - (Number(line.credit) || 0);
      }
    }
  }

  const monthlyNet = monthlyRevenue.map((rev, i) => rev - monthlyExpenses[i]);

  return {
    fiscalYear,
    revenueRows,
    directCostRows,
    operatingExpenseRows,
    totalRevenue,
    totalDirectCosts,
    grossOperatingProfit,
    gopMarginPct:
      totalRevenue > 0 ? Number(((grossOperatingProfit / totalRevenue) * 100).toFixed(1)) : 0,
    totalOperatingExpenses,
    totalExpenses,
    netOperatingIncome,
    netMarginPct:
      totalRevenue > 0 ? Number(((netOperatingIncome / totalRevenue) * 100).toFixed(1)) : 0,
    monthlyRevenue,
    monthlyExpenses,
    monthlyNet,
  };
}

export interface BalanceSheetSummary {
  assets: TrialBalanceRow[];
  liabilities: TrialBalanceRow[];
  equity: TrialBalanceRow[];
  currentNetIncome: number;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  totalLiabilitiesAndEquity: number;
  cashAndBank: number;
  accountsReceivable: number;
  accountsPayable: number;
  isBalanced: boolean;
}

export function computeBalanceSheet(
  accounts: ChartAccount[],
  entries: JournalEntryRecord[],
  fiscalYear?: number,
): BalanceSheetSummary {
  const tb = computeTrialBalance(accounts, entries, fiscalYear);
  const assets = tb.rows.filter((r) => r.category === 'asset');
  const liabilities = tb.rows.filter((r) => r.category === 'liability');
  const equity = tb.rows.filter((r) => r.category === 'equity');
  const rev = tb.rows
    .filter((r) => r.category === 'revenue')
    .reduce((s, r) => s + r.netBalance, 0);
  const exp = tb.rows
    .filter((r) => r.category === 'expense')
    .reduce((s, r) => s + r.netBalance, 0);
  const currentNetIncome = rev - exp;

  const totalAssets = assets.reduce((s, r) => s + r.netBalance, 0);
  const totalLiabilities = liabilities.reduce((s, r) => s + r.netBalance, 0);
  const baseEquity = equity.reduce((s, r) => s + r.netBalance, 0);
  const totalEquity = baseEquity + currentNetIncome;
  const totalLiabilitiesAndEquity = totalLiabilities + totalEquity;

  const cashAndBank = assets
    .filter((a) => a.subType === 'cash')
    .reduce((s, a) => s + a.netBalance, 0);
  const accountsReceivable = assets
    .filter((a) => a.subType === 'receivable')
    .reduce((s, a) => s + a.netBalance, 0);
  const accountsPayable = liabilities
    .filter((l) => l.subType === 'payable')
    .reduce((s, l) => s + l.netBalance, 0);

  return {
    assets,
    liabilities,
    equity,
    currentNetIncome,
    totalAssets,
    totalLiabilities,
    totalEquity,
    totalLiabilitiesAndEquity,
    cashAndBank,
    accountsReceivable,
    accountsPayable,
    isBalanced: totalAssets === totalLiabilitiesAndEquity,
  };
}

export interface VatSummary {
  outputVat: number;
  inputVat: number;
  netVatPayable: number;
  taxableSales: number;
  taxablePurchases: number;
}

export function computeVatSummary(
  entries: JournalEntryRecord[],
  transactions: FinancialTransaction[],
  fiscalYear: number,
): VatSummary {
  let outputVat = 0;
  let inputVat = 0;

  for (const e of entries) {
    if (e.status !== 'posted' || e.fiscalYear !== fiscalYear) continue;
    for (const l of e.lines || []) {
      if (l.accountCode === '2200') {
        outputVat += (Number(l.credit) || 0) - (Number(l.debit) || 0);
      } else if (l.accountCode === '2210') {
        inputVat += (Number(l.debit) || 0) - (Number(l.credit) || 0);
      }
    }
  }

  const activeTx = transactions.filter(
    (tx) => tx.fiscalYear === fiscalYear && tx.status !== 'voided',
  );
  const taxableSales = activeTx
    .filter((tx) => tx.kind === 'income' && tx.vatAmount > 0)
    .reduce((s, tx) => s + tx.subtotal, 0);
  const taxablePurchases = activeTx
    .filter((tx) => tx.kind === 'expense' && tx.vatAmount > 0)
    .reduce((s, tx) => s + tx.subtotal, 0);

  return {
    outputVat: Math.round(outputVat),
    inputVat: Math.round(inputVat),
    netVatPayable: Math.round(outputVat - inputVat),
    taxableSales: Math.round(taxableSales),
    taxablePurchases: Math.round(taxablePurchases),
  };
}

export interface BudgetVarianceRow {
  accountCode: string;
  accountName: string;
  accountNameAr: string;
  department: string;
  kind: 'revenue' | 'expense';
  annualBudget: number;
  monthlyPlan: number[];
  actualYtd: number;
  monthlyActual: number[];
  variance: number; // positive = favorable (rev above budget OR exp below budget)
  utilizationPct: number;
  overBudget: boolean;
}

export function distributeAnnualBudget(
  annualTarget: number,
  mode: 'even' | 'seasonal' = 'even',
): number[] {
  const target = Math.max(0, Math.round(Number(annualTarget) || 0));
  if (target === 0) return Array(12).fill(0);

  // Hospitality seasonality weights (higher Q1, Q4 & peak summer)
  const weights =
    mode === 'seasonal'
      ? [1.1, 1.05, 1.15, 0.95, 0.85, 0.9, 1.05, 1.05, 0.9, 1.0, 1.1, 1.25]
      : Array(12).fill(1);
  const sumW = weights.reduce((a, b) => a + b, 0);
  const plan = weights.map((w) => Math.round((target * w) / sumW));
  const diff = target - plan.reduce((a, b) => a + b, 0);
  plan[11] = Math.max(0, plan[11] + diff);
  return plan;
}

export function computeBudgetVsActual(
  budgets: AnnualBudgetRecord[],
  entries: JournalEntryRecord[],
  accounts: ChartAccount[],
  fiscalYear: number,
): {
  rows: BudgetVarianceRow[];
  totalRevenueBudget: number;
  totalRevenueActual: number;
  totalExpenseBudget: number;
  totalExpenseActual: number;
  plannedNetProfit: number;
  actualNetProfit: number;
  monthlyBudgetRevenue: number[];
  monthlyBudgetExpense: number[];
} {
  const acctMap = new Map(accounts.map((a) => [a.code, a]));
  const actualMonthlyByCode = new Map<string, number[]>();

  for (const e of entries) {
    if (e.status !== 'posted' || e.fiscalYear !== fiscalYear) continue;
    const mIdx = Math.max(0, Math.min(11, Number(e.entryDate.slice(5, 7)) - 1));
    for (const l of e.lines || []) {
      const acc = acctMap.get(l.accountCode);
      if (!acc || (acc.category !== 'revenue' && acc.category !== 'expense')) continue;
      if (!actualMonthlyByCode.has(acc.code)) {
        actualMonthlyByCode.set(acc.code, Array(12).fill(0));
      }
      const arr = actualMonthlyByCode.get(acc.code)!;
      const delta =
        acc.category === 'revenue'
          ? (Number(l.credit) || 0) - (Number(l.debit) || 0)
          : (Number(l.debit) || 0) - (Number(l.credit) || 0);
      arr[mIdx] += delta;
    }
  }

  const budgetByCode = new Map(
    budgets.filter((b) => b.fiscalYear === fiscalYear).map((b) => [b.accountCode, b]),
  );

  const relevantAccounts = accounts.filter(
    (a) => a.category === 'revenue' || a.category === 'expense',
  );

  const rows: BudgetVarianceRow[] = [];
  const monthlyBudgetRevenue = Array(12).fill(0);
  const monthlyBudgetExpense = Array(12).fill(0);

  for (const acc of relevantAccounts) {
    const b = budgetByCode.get(acc.code);
    const kind: 'revenue' | 'expense' = acc.category === 'revenue' ? 'revenue' : 'expense';
    const monthlyPlan =
      Array.isArray(b?.monthlyPlan) && b!.monthlyPlan.length === 12
        ? b!.monthlyPlan.map((n) => Math.max(0, Math.round(Number(n) || 0)))
        : distributeAnnualBudget(b?.annualTarget || 0, 'even');
    const annualBudget = monthlyPlan.reduce((s, n) => s + n, 0);
    const monthlyActual = actualMonthlyByCode.get(acc.code) || Array(12).fill(0);
    const actualYtd = Math.round(monthlyActual.reduce((s, n) => s + n, 0));

    for (let i = 0; i < 12; i++) {
      if (kind === 'revenue') monthlyBudgetRevenue[i] += monthlyPlan[i];
      else monthlyBudgetExpense[i] += monthlyPlan[i];
    }

    const variance =
      kind === 'revenue' ? actualYtd - annualBudget : annualBudget - actualYtd;
    const utilizationPct =
      annualBudget > 0 ? Number(((actualYtd / annualBudget) * 100).toFixed(1)) : 0;
    const overBudget = kind === 'expense' && annualBudget > 0 && actualYtd > annualBudget;

    rows.push({
      accountCode: acc.code,
      accountName: acc.name,
      accountNameAr: acc.nameAr || acc.name,
      department: b?.department || acc.department,
      kind,
      annualBudget,
      monthlyPlan,
      actualYtd,
      monthlyActual,
      variance,
      utilizationPct,
      overBudget,
    });
  }

  const totalRevenueBudget = rows
    .filter((r) => r.kind === 'revenue')
    .reduce((s, r) => s + r.annualBudget, 0);
  const totalRevenueActual = rows
    .filter((r) => r.kind === 'revenue')
    .reduce((s, r) => s + r.actualYtd, 0);
  const totalExpenseBudget = rows
    .filter((r) => r.kind === 'expense')
    .reduce((s, r) => s + r.annualBudget, 0);
  const totalExpenseActual = rows
    .filter((r) => r.kind === 'expense')
    .reduce((s, r) => s + r.actualYtd, 0);

  return {
    rows: rows.sort((a, b) => a.accountCode.localeCompare(b.accountCode)),
    totalRevenueBudget,
    totalRevenueActual,
    totalExpenseBudget,
    totalExpenseActual,
    plannedNetProfit: totalRevenueBudget - totalExpenseBudget,
    actualNetProfit: totalRevenueActual - totalExpenseActual,
    monthlyBudgetRevenue,
    monthlyBudgetExpense,
  };
}

export function buildAccountingCsv(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
): string {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  return '\uFEFF' + lines.join('\n');
}

/**
 * Deterministic Hospitality ERP Starter Bundle per tenant
 * Scales cleanly to the hotel's room rates & currency (SAR / EUR / NOK / JPY / USD).
 */
export function buildSeedAccountingBundle(
  hotel: {
    slug: string;
    name?: string;
    currency?: string;
    vatPct?: number;
    rooms?: Array<{ rate?: number }>;
  },
  fiscalYear = 2026,
): {
  settings: AccountingSettings;
  accounts: ChartAccount[];
  transactions: FinancialTransaction[];
  journalEntries: JournalEntryRecord[];
  budgets: AnnualBudgetRecord[];
  periods: FiscalPeriodRecord[];
} {
  const currency = hotel.currency || 'SAR';
  const vatPct = Math.max(0, Math.min(30, Number(hotel.vatPct ?? 15)));
  const avgRate = Math.max(
    180,
    Math.round(
      (hotel.rooms || []).reduce((s, r) => s + (Number(r.rate) || 500), 0) /
        Math.max(1, (hotel.rooms || []).length),
    ),
  );
  // Scale factor normalized around 1000 SAR average suite rate
  const scale = avgRate / 1000;
  const s = (n: number) => Math.max(10, Math.round(n * scale));

  const settings: AccountingSettings = {
    ...DEFAULT_ACCOUNTING_SETTINGS,
    activeFiscalYear: fiscalYear,
    taxRegistrationNumber:
      currency === 'SAR'
        ? '310482910400003'
        : currency === 'EUR'
          ? 'PT514920183'
          : currency === 'JPY'
            ? 'T4010001189201'
            : 'NO928410294MVA',
    expenseApprovalThreshold: s(5000),
  };

  const accounts = DEFAULT_HOSPITALITY_COA.map((a) => ({ ...a }));
  const transactions: FinancialTransaction[] = [];
  const journalEntries: JournalEntryRecord[] = [];
  let jeSeq = 1;
  let incSeq = 1;
  let expSeq = 1;

  // Opening Equity & Bank Capitalization (Jan 1)
  const openingBank = s(180000);
  const openingFfe = s(120000);
  const openingEquity = openingBank + openingFfe;
  journalEntries.push({
    id: jeSeq,
    entryNumber: `JE-${fiscalYear}-${String(jeSeq).padStart(4, '0')}`,
    entryDate: `${fiscalYear}-01-01`,
    fiscalYear,
    sourceType: 'adjustment',
    sourceId: 'opening-balance',
    reference: 'OPEN-BAL',
    description: 'Opening capital, operating bank balance & property FF&E',
    descriptionAr: 'القيد الافتتاحي لرأس المال والرصيد البنكي والأثاث والتجهيزات',
    status: 'posted',
    lines: [
      { accountCode: '1010', debit: openingBank, credit: 0, department: 'admin', memo: 'Opening bank float' },
      { accountCode: '1500', debit: openingFfe, credit: 0, department: 'engineering', memo: 'Property FF&E' },
      { accountCode: '3000', debit: 0, credit: openingEquity, department: 'general', memo: 'Owner capital' },
    ],
    totalDebit: openingEquity,
    totalCredit: openingEquity,
    createdByEmail: 'system@hotelbooking.app',
  });
  jeSeq++;

  const addSeedTx = (spec: {
    kind: TransactionKind;
    month: number;
    day: number;
    accountCode: string;
    paymentAccountCode: string;
    department: string;
    counterparty: string;
    description: string;
    subtotal: number;
    applyVat: boolean;
    paymentMethod: PaymentMethod;
    status: TransactionStatus;
    reconciled: boolean;
  }) => {
    const mm = String(spec.month).padStart(2, '0');
    const dd = String(spec.day).padStart(2, '0');
    const txDate = `${fiscalYear}-${mm}-${dd}`;
    const subtotal = Math.round(spec.subtotal);
    const appliedVatPct = spec.applyVat ? vatPct : 0;
    const vatAmount = Math.round((subtotal * appliedVatPct) / 100);
    const totalAmount = subtotal + vatAmount;
    const isInc = spec.kind === 'income';
    const txNumber = isInc
      ? `INC-${fiscalYear}-${String(incSeq++).padStart(4, '0')}`
      : `EXP-${fiscalYear}-${String(expSeq++).padStart(4, '0')}`;

    let journalEntryId: number | null = null;
    if (spec.status === 'paid' || spec.status === 'approved') {
      const lines = buildTransactionJournalLines({
        kind: spec.kind,
        accountCode: spec.accountCode,
        paymentAccountCode: spec.paymentAccountCode,
        department: spec.department,
        subtotal,
        vatAmount,
        totalAmount,
        description: spec.description,
      });
      const id = jeSeq++;
      journalEntryId = id;
      journalEntries.push({
        id,
        entryNumber: `JE-${fiscalYear}-${String(id).padStart(4, '0')}`,
        entryDate: txDate,
        fiscalYear,
        sourceType: isInc ? 'income' : 'expense',
        sourceId: txNumber,
        reference: txNumber,
        description: `${spec.counterparty} — ${spec.description}`,
        descriptionAr: `${spec.counterparty} — ${spec.description}`,
        status: 'posted',
        lines,
        totalDebit: totalAmount,
        totalCredit: totalAmount,
        createdByEmail: 'finance@hotelbooking.app',
      });
    }

    transactions.push({
      id: transactions.length + 1,
      txNumber,
      kind: spec.kind,
      txDate,
      dueDate: txDate,
      fiscalYear,
      accountCode: spec.accountCode,
      paymentAccountCode: spec.paymentAccountCode,
      department: spec.department,
      counterparty: spec.counterparty,
      description: spec.description,
      reference: `REF-${mm}${dd}-${transactions.length + 1}`,
      currency,
      subtotal,
      vatPct: appliedVatPct,
      vatAmount,
      totalAmount,
      paymentMethod: spec.paymentMethod,
      status: spec.status,
      reconciled: spec.reconciled,
      journalEntryId,
      notes: '',
    });
  };

  // Monthly hospitality operations across Q1–Q4 (12 months for realistic annual P&L & Budget variance)
  const seasonalMultipliers = [1.08, 1.02, 1.15, 0.96, 0.88, 0.92, 1.06, 1.12, 0.94, 1.04, 1.14, 1.24];
  for (let m = 1; m <= 12; m++) {
    const mult = seasonalMultipliers[m - 1];
    // Monthly Room Revenue Settlement
    addSeedTx({
      kind: 'income',
      month: m,
      day: 14,
      accountCode: '4000',
      paymentAccountCode: '1010',
      department: 'rooms',
      counterparty: 'Direct Bookings Settlement',
      description: `Suite & room stays settlement (${MONTH_LABELS_EN[m - 1]} ${fiscalYear})`,
      subtotal: s(42000 * mult),
      applyVat: true,
      paymentMethod: 'card',
      status: 'paid',
      reconciled: m <= 10,
    });

    // Monthly F&B / Experiences Revenue
    addSeedTx({
      kind: 'income',
      month: m,
      day: 24,
      accountCode: '4100',
      paymentAccountCode: '1010',
      department: 'fb',
      counterparty: 'Dining & Concierge Experiences',
      description: `Private dining, spa & local curated outings (${MONTH_LABELS_EN[m - 1]})`,
      subtotal: s(11500 * mult),
      applyVat: true,
      paymentMethod: 'pos',
      status: 'paid',
      reconciled: m <= 10,
    });

    // Monthly Staff Payroll (No VAT)
    addSeedTx({
      kind: 'expense',
      month: m,
      day: 27,
      accountCode: '6000',
      paymentAccountCode: '1010',
      department: 'hr',
      counterparty: 'Hospitality Team Payroll',
      description: `Monthly salaries & staff allowances (${MONTH_LABELS_EN[m - 1]})`,
      subtotal: s(16500),
      applyVat: false,
      paymentMethod: 'bank_transfer',
      status: 'paid',
      reconciled: m <= 10,
    });

    // Monthly Housekeeping & Supplies
    addSeedTx({
      kind: 'expense',
      month: m,
      day: 11,
      accountCode: '5000',
      paymentAccountCode: '1010',
      department: 'housekeeping',
      counterparty: 'Artisan Linens & Amenities Co.',
      description: `Organic linens, laundry & guest amenities (${MONTH_LABELS_EN[m - 1]})`,
      subtotal: s(5200 * mult),
      applyVat: true,
      paymentMethod: 'bank_transfer',
      status: 'paid',
      reconciled: m <= 10,
    });

    // Quarterly Utilities / Maintenance / Marketing
    if (m % 2 === 0) {
      addSeedTx({
        kind: 'expense',
        month: m,
        day: 18,
        accountCode: '6100',
        paymentAccountCode: '1010',
        department: 'engineering',
        counterparty: 'Regional Energy & Water Grid',
        description: `Bi-monthly electricity, water & solar maintenance`,
        subtotal: s(4800),
        applyVat: true,
        paymentMethod: 'bank_transfer',
        status: 'paid',
        reconciled: m <= 10,
      });
    }
    if (m % 3 === 0) {
      addSeedTx({
        kind: 'expense',
        month: m,
        day: 20,
        accountCode: '6300',
        paymentAccountCode: '1010',
        department: 'marketing',
        counterparty: 'Luxury Editorial & Search Studio',
        description: `Quarterly direct-booking brand campaign`,
        subtotal: s(6400),
        applyVat: true,
        paymentMethod: 'card',
        status: m === 12 ? 'pending_approval' : 'paid',
        reconciled: m <= 9,
      });
    }
  }

  // Pending vendor bill in December for approval workflow showcase
  addSeedTx({
    kind: 'expense',
    month: 12,
    day: 16,
    accountCode: '6200',
    paymentAccountCode: '2000',
    department: 'engineering',
    counterparty: 'Architectural HVAC & Pool Care',
    description: 'Annual preventive HVAC & terrace lighting overhaul',
    subtotal: s(7800),
    applyVat: true,
    paymentMethod: 'bank_transfer',
    status: 'pending_approval',
    reconciled: false,
  });

  // Annual Budgets per key Hospitality Account
  const budgetSpecs: Array<{
    code: string;
    dept: string;
    kind: 'revenue' | 'expense';
    annual: number;
    mode: 'even' | 'seasonal';
  }> = [
    { code: '4000', dept: 'rooms', kind: 'revenue', annual: s(540000), mode: 'seasonal' },
    { code: '4100', dept: 'fb', kind: 'revenue', annual: s(145000), mode: 'seasonal' },
    { code: '4200', dept: 'rooms', kind: 'revenue', annual: s(28000), mode: 'seasonal' },
    { code: '4300', dept: 'general', kind: 'revenue', annual: s(30000), mode: 'even' },
    { code: '5000', dept: 'housekeeping', kind: 'expense', annual: s(68000), mode: 'seasonal' },
    { code: '5100', dept: 'fb', kind: 'expense', annual: s(42000), mode: 'seasonal' },
    { code: '5200', dept: 'marketing', kind: 'expense', annual: s(18000), mode: 'even' },
    { code: '6000', dept: 'hr', kind: 'expense', annual: s(204000), mode: 'even' },
    { code: '6100', dept: 'engineering', kind: 'expense', annual: s(32000), mode: 'even' },
    { code: '6200', dept: 'engineering', kind: 'expense', annual: s(26000), mode: 'even' },
    { code: '6300', dept: 'marketing', kind: 'expense', annual: s(28000), mode: 'seasonal' },
    { code: '6400', dept: 'admin', kind: 'expense', annual: s(22000), mode: 'even' },
    { code: '6500', dept: 'admin', kind: 'expense', annual: s(15000), mode: 'even' },
  ];

  const budgets: AnnualBudgetRecord[] = budgetSpecs.map((b, idx) => ({
    id: idx + 1,
    fiscalYear,
    accountCode: b.code,
    department: b.dept,
    kind: b.kind,
    annualTarget: b.annual,
    monthlyPlan: distributeAnnualBudget(b.annual, b.mode),
    notes: '',
  }));

  // 12 Fiscal Periods (Q1 closed as example of period locking, Q2-Q4 open)
  const periods: FiscalPeriodRecord[] = Array.from({ length: 12 }, (_, idx) => ({
    id: idx + 1,
    fiscalYear,
    month: idx + 1,
    status: idx < 3 ? 'closed' : 'open',
    closedByUid: idx < 3 ? 'controller' : '',
    closedAt: idx < 3 ? `${fiscalYear}-${String(idx + 2).padStart(2, '0')}-05T09:00:00.000Z` : null,
    notes: idx < 3 ? 'Reconciled & locked' : '',
  }));

  return {
    settings,
    accounts,
    transactions: transactions.reverse(),
    journalEntries: journalEntries.reverse(),
    budgets,
    periods,
  };
}

export interface MonthlyHospitalityMetric {
  monthIndex: number;
  monthEn: string;
  monthAr: string;
  availableRoomNights: number;
  occupiedRoomNights: number;
  occupancyPct: number;
  roomRevenue: number;
  totalRevenue: number;
  expenses: number;
  budgetRevenue: number;
  netIncome: number;
  adr: number;
  revpar: number;
}

export interface DepartmentRevenueSlice {
  code: string;
  name: string;
  nameAr: string;
  amount: number;
  sharePct: number;
}

export interface HospitalityAnalyticsReport {
  fiscalYear: number;
  totalUnits: number;
  monthlySeries: MonthlyHospitalityMetric[];
  departmentMix: DepartmentRevenueSlice[];
  summary: {
    avgOccupancyPct: number;
    avgAdr: number;
    avgRevpar: number;
    totalAvailableNights: number;
    totalOccupiedNights: number;
    peakMonthEn: string;
    peakMonthAr: string;
    peakOccupancyPct: number;
    totalRevenue: number;
    budgetAttainmentPct: number;
  };
}

export function computeHospitalityAnalytics(params: {
  hotel: { rooms?: Array<{ rate?: number; units?: number }> } | null | undefined;
  entries: JournalEntryRecord[];
  pnl: ProfitAndLossSummary;
  budgetReport: {
    totalRevenueBudget: number;
    monthlyBudgetRevenue: number[];
  };
  bookings?: Array<{
    checkIn?: string;
    nights?: number;
    status?: string;
  }>;
  fiscalYear: number;
}): HospitalityAnalyticsReport {
  const { hotel, entries, pnl, budgetReport, bookings = [], fiscalYear } = params;
  const rooms = Array.isArray(hotel?.rooms) ? hotel!.rooms! : [];

  const totalUnits = Math.max(
    4,
    rooms.reduce((sum, r) => sum + Math.max(1, Number(r?.units) || 2), 0),
  );
  const avgListRate = Math.max(
    150,
    rooms.length > 0
      ? Math.round(
          rooms.reduce((sum, r) => sum + Math.max(100, Number(r?.rate) || 950), 0) /
            rooms.length,
        )
      : 950,
  );

  const monthlyRoomRev = Array(12).fill(0);
  for (const e of entries || []) {
    if (e.status !== 'posted' || e.fiscalYear !== fiscalYear) continue;
    const mIdx = Math.max(0, Math.min(11, Number(String(e.entryDate || '').slice(5, 7)) - 1));
    for (const line of e.lines || []) {
      if (line.accountCode === '4000') {
        monthlyRoomRev[mIdx] += (Number(line.credit) || 0) - (Number(line.debit) || 0);
      }
    }
  }

  const bookedNightsByMonth = Array(12).fill(0);
  for (const b of bookings || []) {
    if (!b?.checkIn || b.status === 'cancelled' || b.status === 'expired') continue;
    const yr = Number(String(b.checkIn).slice(0, 4));
    if (yr !== fiscalYear) continue;
    const mIdx = Math.max(0, Math.min(11, Number(String(b.checkIn).slice(5, 7)) - 1));
    bookedNightsByMonth[mIdx] += Math.max(1, Number(b.nights) || 1);
  }

  let totalAvailableNights = 0;
  let totalOccupiedNights = 0;
  let totalRoomRevenue = 0;

  const monthlySeries: MonthlyHospitalityMetric[] = Array.from({ length: 12 }, (_, mIdx) => {
    const daysInMonth = new Date(Date.UTC(fiscalYear, mIdx + 1, 0)).getUTCDate();
    const availableRoomNights = daysInMonth * totalUnits;
    const totalRevenue = Math.round(pnl.monthlyRevenue[mIdx] || 0);
    const expenses = Math.round(pnl.monthlyExpenses[mIdx] || 0);
    const budgetRevenue = Math.round(budgetReport.monthlyBudgetRevenue[mIdx] || 0);
    const netIncome = totalRevenue - expenses;
    const roomRevenue =
      monthlyRoomRev[mIdx] > 0
        ? Math.round(monthlyRoomRev[mIdx])
        : Math.round(totalRevenue * 0.72);

    // Derive occupied room nights cleanly from posted room revenue + live reservations
    const glImpliedNights = avgListRate > 0 ? Math.round(roomRevenue / avgListRate) : 0;
    const rawOccupied = Math.max(bookedNightsByMonth[mIdx], glImpliedNights);
    const occupiedRoomNights = Math.max(0, Math.min(availableRoomNights, rawOccupied));

    const occupancyPct =
      availableRoomNights > 0
        ? Number(((occupiedRoomNights / availableRoomNights) * 100).toFixed(1))
        : 0;
    const adr =
      occupiedRoomNights > 0
        ? Math.round(roomRevenue / occupiedRoomNights)
        : avgListRate;
    const revpar =
      availableRoomNights > 0 ? Math.round(roomRevenue / availableRoomNights) : 0;

    totalAvailableNights += availableRoomNights;
    totalOccupiedNights += occupiedRoomNights;
    totalRoomRevenue += roomRevenue;

    return {
      monthIndex: mIdx,
      monthEn: MONTH_LABELS_EN[mIdx],
      monthAr: MONTH_LABELS_AR[mIdx],
      availableRoomNights,
      occupiedRoomNights,
      occupancyPct,
      roomRevenue,
      totalRevenue,
      expenses,
      budgetRevenue,
      netIncome,
      adr,
      revpar,
    };
  });

  const revBase = Math.max(1, pnl.totalRevenue);
  const departmentMix: DepartmentRevenueSlice[] = (pnl.revenueRows || [])
    .filter((r) => r.netBalance > 0)
    .map((r) => ({
      code: r.code,
      name: r.name,
      nameAr: r.nameAr || r.name,
      amount: Math.round(r.netBalance),
      sharePct: Number(((r.netBalance / revBase) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.amount - a.amount);

  const peak = monthlySeries.reduce(
    (best, cur) => (cur.occupancyPct > best.occupancyPct ? cur : best),
    monthlySeries[0],
  );

  const avgOccupancyPct =
    totalAvailableNights > 0
      ? Number(((totalOccupiedNights / totalAvailableNights) * 100).toFixed(1))
      : 0;
  const avgAdr =
    totalOccupiedNights > 0
      ? Math.round(totalRoomRevenue / totalOccupiedNights)
      : avgListRate;
  const avgRevpar =
    totalAvailableNights > 0
      ? Math.round(totalRoomRevenue / totalAvailableNights)
      : 0;
  const budgetAttainmentPct =
    budgetReport.totalRevenueBudget > 0
      ? Number(((pnl.totalRevenue / budgetReport.totalRevenueBudget) * 100).toFixed(1))
      : 0;

  return {
    fiscalYear,
    totalUnits,
    monthlySeries,
    departmentMix,
    summary: {
      avgOccupancyPct,
      avgAdr,
      avgRevpar,
      totalAvailableNights,
      totalOccupiedNights,
      peakMonthEn: peak?.monthEn || 'Dec',
      peakMonthAr: peak?.monthAr || 'ديسمبر',
      peakOccupancyPct: peak?.occupancyPct || 0,
      totalRevenue: Math.round(pnl.totalRevenue),
      budgetAttainmentPct,
    },
  };
}

