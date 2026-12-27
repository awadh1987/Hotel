import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default(''),
  role: text('role').notNull().default('hotelier'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const tenants = pgTable(
  'tenants',
  {
    id: serial('id').primaryKey(),
    tenantKey: text('tenant_key').notNull().unique(),
    slug: text('slug').notNull().unique(),
    ownerId: text('owner_id').notNull(),
    dbSchemaName: text('db_schema_name').notNull().unique(),
    isolationTier: text('isolation_tier').notNull().default('isolated_partition'),
    isolatedLanding: boolean('isolated_landing').notNull().default(true),
    customDomain: text('custom_domain').notNull().default(''),
    customDomainVerified: boolean('custom_domain_verified').notNull().default(false),
    defaultLang: text('default_lang').notNull().default('ar'),

    // Bilingual brand identity
    name: text('name').notNull(),
    nameAr: text('name_ar').notNull().default(''),
    tagline: text('tagline').notNull().default(''),
    taglineAr: text('tagline_ar').notNull().default(''),
    location: text('location').notNull(),
    locationAr: text('location_ar').notNull().default(''),
    region: text('region').notNull().default(''),
    regionAr: text('region_ar').notNull().default(''),
    story: text('story').notNull().default(''),
    storyAr: text('story_ar').notNull().default(''),
    founded: text('founded').notNull().default(''),

    // Operations & Commercial Policies
    receiptPrefix: text('receipt_prefix').notNull().default('HB'),
    currency: text('currency').notNull().default('SAR'),
    timezone: text('timezone').notNull().default('Asia/Riyadh'),
    contactEmail: text('contact_email').notNull().default(''),
    contactPhone: text('contact_phone').notNull().default(''),
    whatsappNumber: text('whatsapp_number').notNull().default(''),
    checkInTime: text('check_in_time').notNull().default('15:00'),
    checkOutTime: text('check_out_time').notNull().default('12:00'),

    // Commercial pricing, taxes & payment terms
    weekendSurchargePct: integer('weekend_surcharge_pct').notNull().default(12),
    peakSurchargePct: integer('peak_surcharge_pct').notNull().default(18),
    vatPct: integer('vat_pct').notNull().default(15),
    serviceFeePct: integer('service_fee_pct').notNull().default(5),
    depositPct: integer('deposit_pct').notNull().default(25),
    freeCancellationHours: integer('free_cancellation_hours').notNull().default(72),

    // Temporary Booking Hold & Auto-Cancel Controls
    tempHoldEnabled: boolean('temp_hold_enabled').notNull().default(true),
    defaultHoldHours: integer('default_hold_hours').notNull().default(24),
    maxHoldExtensions: integer('max_hold_extensions').notNull().default(3),
    autoCancelExpiredHolds: boolean('auto_cancel_expired_holds').notNull().default(true),

    // Theme, Landing Page Builder & Staff Access Control
    theme: jsonb('theme').notNull(),
    landingConfig: jsonb('landing_config').notNull().default({}),
    hotelAdminEmails: jsonb('hotel_admin_emails').notNull().default([]),
    heroPhotoId: text('hero_photo_id').notNull().default('cover'),
    rooms: jsonb('rooms').notNull(),
    experiences: jsonb('experiences').notNull(),
    offers: jsonb('offers').notNull(),
    promoCodes: jsonb('promo_codes').notNull(),
    blackoutDates: jsonb('blackout_dates').notNull().default([]),
    faq: jsonb('faq').notNull().default([]),

    published: boolean('published').notNull().default(true),
    isBuiltIn: boolean('is_built_in').notNull().default(false),
    isFlagshipPanorama: boolean('is_flagship_panorama').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('tenants_slug_idx').on(table.slug),
    index('tenants_owner_idx').on(table.ownerId),
    index('tenants_domain_idx').on(table.customDomain),
  ],
);

export const tenantBookings = pgTable(
  'tenant_bookings',
  {
    id: serial('id').primaryKey(),
    tenantId: integer('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    tenantKey: text('tenant_key').notNull(),
    hotelSlug: text('hotel_slug').notNull(),
    confirmationCode: text('confirmation_code').notNull().unique(),
    invoiceNumber: text('invoice_number').notNull(),
    guestUid: text('guest_uid').notNull().default('guest-direct'),

    roomSlug: text('room_slug').notNull(),
    roomName: text('room_name').notNull(),
    checkIn: text('check_in').notNull(), // YYYY-MM-DD
    checkOut: text('check_out').notNull(), // YYYY-MM-DD
    nights: integer('nights').notNull(),
    adults: integer('adults').notNull().default(2),
    children: integer('children').notNull().default(0),

    currency: text('currency').notNull().default('SAR'),
    roomSubtotal: integer('room_subtotal').notNull().default(0),
    extrasSubtotal: integer('extras_subtotal').notNull().default(0),
    discountAmount: integer('discount_amount').notNull().default(0),
    vatPct: integer('vat_pct').notNull().default(15),
    vatAmount: integer('vat_amount').notNull().default(0),
    serviceFeePct: integer('service_fee_pct').notNull().default(0),
    serviceFeeAmount: integer('service_fee_amount').notNull().default(0),
    totalAmount: integer('total_amount').notNull(),
    depositDue: integer('deposit_due').notNull().default(0),
    balanceAtProperty: integer('balance_at_property').notNull().default(0),

    promoCode: text('promo_code').notNull().default(''),
    extras: jsonb('extras').notNull().default([]),
    guestName: text('guest_name').notNull(),
    guestEmail: text('guest_email').notNull(),
    guestPhone: text('guest_phone').notNull().default(''),
    notes: text('notes').notNull().default(''),
    adminNotes: text('admin_notes').notNull().default(''),

    // Booking Type, Hold Timers & Payment Status
    bookingType: text('booking_type').notNull().default('confirmed'), // 'confirmed' | 'temp_hold'
    status: text('status').notNull().default('confirmed'), // 'pending_hold' | 'confirmed' | 'checked_in' | 'completed' | 'cancelled' | 'expired'
    paymentStatus: text('payment_status').notNull().default('unpaid'), // 'unpaid' | 'deposit_paid' | 'paid' | 'refunded'
    holdHours: integer('hold_hours').notNull().default(0),
    holdExpiresAt: timestamp('hold_expires_at'),
    holdExtendedCount: integer('hold_extended_count').notNull().default(0),
    holdExtendedHoursTotal: integer('hold_extended_hours_total').notNull().default(0),
    lang: text('lang').notNull().default('ar'),

    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('bookings_tenant_room_dates_idx').on(
      table.tenantId,
      table.roomSlug,
      table.checkIn,
      table.checkOut,
    ),
    index('bookings_tenant_status_idx').on(table.tenantId, table.status),
    index('bookings_tenant_expiry_idx').on(table.tenantId, table.holdExpiresAt),
    index('bookings_confirmation_idx').on(table.confirmationCode),
  ],
);

export const tenantAuditLogs = pgTable(
  'tenant_audit_logs',
  {
    id: serial('id').primaryKey(),
    tenantId: integer('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    tenantKey: text('tenant_key').notNull(),
    action: text('action').notNull(),
    actorUid: text('actor_uid').notNull().default('system'),
    summary: text('summary').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('audit_tenant_idx').on(table.tenantId, table.createdAt)],
);

export const tenantAccountingSettings = pgTable(
  'tenant_accounting_settings',
  {
    id: serial('id').primaryKey(),
    tenantId: integer('tenant_id')
      .notNull()
      .unique()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    tenantKey: text('tenant_key').notNull().unique(),
    fiscalYearStartMonth: integer('fiscal_year_start_month').notNull().default(1),
    activeFiscalYear: integer('active_fiscal_year').notNull().default(2026),
    accountingMethod: text('accounting_method').notNull().default('accrual'), // 'accrual' | 'cash'
    taxRegime: text('tax_regime').notNull().default('vat_standard'), // 'vat_standard' | 'vat_inclusive' | 'tax_exempt'
    taxRegistrationNumber: text('tax_registration_number').notNull().default(''),
    autoPostBookings: boolean('auto_post_bookings').notNull().default(true),
    revenueRecognitionTrigger: text('revenue_recognition_trigger')
      .notNull()
      .default('on_confirmation'), // 'on_confirmation' | 'on_check_in' | 'on_payment'
    expenseApprovalThreshold: integer('expense_approval_threshold').notNull().default(5000),
    requireReceiptRef: boolean('require_receipt_ref').notNull().default(true),
    depreciationMethod: text('depreciation_method').notNull().default('straight_line'),
    lockPeriodBeforeDate: text('lock_period_before_date').notNull().default(''),
    policyNotes: text('policy_notes').notNull().default(''),
    policyNotesAr: text('policy_notes_ar').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('acct_settings_tenant_idx').on(table.tenantId)],
);

export const tenantAccounts = pgTable(
  'tenant_accounts',
  {
    id: serial('id').primaryKey(),
    tenantId: integer('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    tenantKey: text('tenant_key').notNull(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    nameAr: text('name_ar').notNull().default(''),
    category: text('category').notNull(), // 'asset' | 'liability' | 'equity' | 'revenue' | 'expense'
    subType: text('sub_type').notNull().default('general'),
    department: text('department').notNull().default('general'),
    isSystem: boolean('is_system').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('acct_coa_tenant_code_idx').on(table.tenantId, table.code),
    index('acct_coa_tenant_cat_idx').on(table.tenantId, table.category),
  ],
);

export const tenantJournalEntries = pgTable(
  'tenant_journal_entries',
  {
    id: serial('id').primaryKey(),
    tenantId: integer('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    tenantKey: text('tenant_key').notNull(),
    entryNumber: text('entry_number').notNull(),
    entryDate: text('entry_date').notNull(), // YYYY-MM-DD
    fiscalYear: integer('fiscal_year').notNull(),
    sourceType: text('source_type').notNull().default('manual'), // 'manual' | 'booking_auto' | 'expense' | 'income' | 'adjustment' | 'closing'
    sourceId: text('source_id').notNull().default(''),
    reference: text('reference').notNull().default(''),
    description: text('description').notNull(),
    descriptionAr: text('description_ar').notNull().default(''),
    status: text('status').notNull().default('posted'), // 'posted' | 'voided'
    lines: jsonb('lines').notNull().default([]),
    totalDebit: integer('total_debit').notNull().default(0),
    totalCredit: integer('total_credit').notNull().default(0),
    createdByUid: text('created_by_uid').notNull().default('system'),
    createdByEmail: text('created_by_email').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('acct_je_tenant_num_idx').on(table.tenantId, table.entryNumber),
    index('acct_je_tenant_year_idx').on(table.tenantId, table.fiscalYear, table.entryDate),
    index('acct_je_tenant_source_idx').on(table.tenantId, table.sourceType, table.sourceId),
  ],
);

export const tenantTransactions = pgTable(
  'tenant_transactions',
  {
    id: serial('id').primaryKey(),
    tenantId: integer('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    tenantKey: text('tenant_key').notNull(),
    txNumber: text('tx_number').notNull(),
    kind: text('kind').notNull(), // 'income' | 'expense'
    txDate: text('tx_date').notNull(), // YYYY-MM-DD
    dueDate: text('due_date').notNull().default(''),
    fiscalYear: integer('fiscal_year').notNull(),
    accountCode: text('account_code').notNull(),
    paymentAccountCode: text('payment_account_code').notNull().default('1010'),
    department: text('department').notNull().default('general'),
    counterparty: text('counterparty').notNull(),
    description: text('description').notNull(),
    reference: text('reference').notNull().default(''),
    currency: text('currency').notNull().default('SAR'),
    subtotal: integer('subtotal').notNull().default(0),
    vatPct: integer('vat_pct').notNull().default(0),
    vatAmount: integer('vat_amount').notNull().default(0),
    totalAmount: integer('total_amount').notNull().default(0),
    paymentMethod: text('payment_method').notNull().default('bank_transfer'),
    status: text('status').notNull().default('paid'), // 'draft' | 'pending_approval' | 'approved' | 'paid' | 'voided'
    reconciled: boolean('reconciled').notNull().default(false),
    journalEntryId: integer('journal_entry_id'),
    bookingId: integer('booking_id'),
    notes: text('notes').notNull().default(''),
    createdByUid: text('created_by_uid').notNull().default('system'),
    approvedByUid: text('approved_by_uid').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('acct_tx_tenant_num_idx').on(table.tenantId, table.txNumber),
    index('acct_tx_tenant_kind_idx').on(table.tenantId, table.kind, table.fiscalYear),
    index('acct_tx_tenant_status_idx').on(table.tenantId, table.status),
  ],
);

export const tenantAnnualBudgets = pgTable(
  'tenant_annual_budgets',
  {
    id: serial('id').primaryKey(),
    tenantId: integer('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    tenantKey: text('tenant_key').notNull(),
    fiscalYear: integer('fiscal_year').notNull(),
    accountCode: text('account_code').notNull(),
    department: text('department').notNull().default('general'),
    kind: text('kind').notNull().default('expense'), // 'revenue' | 'expense'
    annualTarget: integer('annual_target').notNull().default(0),
    monthlyPlan: jsonb('monthly_plan').notNull().default([]), // 12 monthly numbers [Jan..Dec]
    notes: text('notes').notNull().default(''),
    updatedByUid: text('updated_by_uid').notNull().default('system'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('acct_budget_tenant_year_acct_idx').on(
      table.tenantId,
      table.fiscalYear,
      table.accountCode,
    ),
  ],
);

export const tenantFiscalPeriods = pgTable(
  'tenant_fiscal_periods',
  {
    id: serial('id').primaryKey(),
    tenantId: integer('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    tenantKey: text('tenant_key').notNull(),
    fiscalYear: integer('fiscal_year').notNull(),
    month: integer('month').notNull(), // 1..12
    status: text('status').notNull().default('open'), // 'open' | 'closed'
    closedByUid: text('closed_by_uid').notNull().default(''),
    closedAt: timestamp('closed_at'),
    notes: text('notes').notNull().default(''),
  },
  (table) => [
    uniqueIndex('acct_period_tenant_ym_idx').on(
      table.tenantId,
      table.fiscalYear,
      table.month,
    ),
  ],
);

export const tenantsRelations = relations(tenants, ({ many, one }) => ({
  bookings: many(tenantBookings),
  auditLogs: many(tenantAuditLogs),
  accountingSettings: one(tenantAccountingSettings),
  accounts: many(tenantAccounts),
  journalEntries: many(tenantJournalEntries),
  transactions: many(tenantTransactions),
  annualBudgets: many(tenantAnnualBudgets),
  fiscalPeriods: many(tenantFiscalPeriods),
}));

export const tenantBookingsRelations = relations(tenantBookings, ({ one }) => ({
  tenant: one(tenants, {
    fields: [tenantBookings.tenantId],
    references: [tenants.id],
  }),
}));

export const tenantAuditLogsRelations = relations(tenantAuditLogs, ({ one }) => ({
  tenant: one(tenants, {
    fields: [tenantAuditLogs.tenantId],
    references: [tenants.id],
  }),
}));
