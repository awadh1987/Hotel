import { and, desc, eq, notInArray } from 'drizzle-orm';
import { db } from './index.ts';
import {
  tenantAccountingSettings,
  tenantAccounts,
  tenantAnnualBudgets,
  tenantAuditLogs,
  tenantBookings,
  tenantFiscalPeriods,
  tenantJournalEntries,
  tenantTransactions,
  tenants,
} from './schema.ts';
import { canManageTenant } from './tenantRepository.ts';
import {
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
  type AccountingSettings,
  type AnnualBudgetRecord,
  type ChartAccount,
  type FinancialTransaction,
  type FiscalPeriodRecord,
  type JournalEntryRecord,
  type JournalLine,
} from '../accountingEngine.ts';

async function resolveAuthorizedTenant(
  slug: string,
  actorUid: string,
  actorEmail: string,
) {
  const rows = await db
    .select()
    .from(tenants)
    .where(eq(tenants.slug, String(slug || '').trim().toLowerCase()))
    .limit(1);

  const tenant = rows[0];
  if (!tenant) {
    const err = new Error('Hotel tenant not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }
  if (!canManageTenant(tenant, actorUid, actorEmail)) {
    const err = new Error('Forbidden: You do not have accounting access to this tenant.');
    (err as Error & { statusCode?: number }).statusCode = 403;
    throw err;
  }
  return tenant;
}

export async function ensureTenantAccountingInitialized(
  rawTenant: typeof tenants.$inferSelect,
) {
  const existingSettings = await db
    .select()
    .from(tenantAccountingSettings)
    .where(eq(tenantAccountingSettings.tenantId, rawTenant.id))
    .limit(1);

  const existingAccounts = await db
    .select()
    .from(tenantAccounts)
    .where(eq(tenantAccounts.tenantId, rawTenant.id))
    .limit(1);

  if (existingSettings.length > 0 && existingAccounts.length > 0) {
    return;
  }

  const seed = buildSeedAccountingBundle(
    {
      slug: rawTenant.slug,
      name: rawTenant.name,
      currency: rawTenant.currency,
      vatPct: rawTenant.vatPct,
      rooms: (rawTenant.rooms as Array<{ rate?: number }>) || [],
    },
    2026,
  );

  await db.transaction(async (tx) => {
    if (existingSettings.length === 0) {
      await tx
        .insert(tenantAccountingSettings)
        .values({
          tenantId: rawTenant.id,
          tenantKey: rawTenant.tenantKey,
          ...seed.settings,
        })
        .onConflictDoNothing();
    }

    if (existingAccounts.length === 0) {
      await tx
        .insert(tenantAccounts)
        .values(
          seed.accounts.map((a) => ({
            tenantId: rawTenant.id,
            tenantKey: rawTenant.tenantKey,
            code: a.code,
            name: a.name,
            nameAr: a.nameAr,
            category: a.category,
            subType: a.subType,
            department: a.department,
            isSystem: Boolean(a.isSystem),
            isActive: a.isActive !== false,
          })),
        )
        .onConflictDoNothing();

      // Insert seed journal entries & transactions cleanly
      const jeIdMap = new Map<number, number>();
      for (const je of [...seed.journalEntries].reverse()) {
        const [insertedJe] = await tx
          .insert(tenantJournalEntries)
          .values({
            tenantId: rawTenant.id,
            tenantKey: rawTenant.tenantKey,
            entryNumber: je.entryNumber,
            entryDate: je.entryDate,
            fiscalYear: je.fiscalYear,
            sourceType: je.sourceType,
            sourceId: je.sourceId || '',
            reference: je.reference || '',
            description: je.description,
            descriptionAr: je.descriptionAr || je.description,
            status: je.status,
            lines: je.lines,
            totalDebit: je.totalDebit,
            totalCredit: je.totalCredit,
            createdByUid: 'system',
            createdByEmail: je.createdByEmail || 'system@hotelbooking.app',
          })
          .onConflictDoNothing()
          .returning();
        if (insertedJe && je.id) {
          jeIdMap.set(je.id, insertedJe.id);
        }
      }

      for (const item of [...seed.transactions].reverse()) {
        await tx
          .insert(tenantTransactions)
          .values({
            tenantId: rawTenant.id,
            tenantKey: rawTenant.tenantKey,
            txNumber: item.txNumber,
            kind: item.kind,
            txDate: item.txDate,
            dueDate: item.dueDate || '',
            fiscalYear: item.fiscalYear,
            accountCode: item.accountCode,
            paymentAccountCode: item.paymentAccountCode,
            department: item.department,
            counterparty: item.counterparty,
            description: item.description,
            reference: item.reference || '',
            currency: item.currency,
            subtotal: item.subtotal,
            vatPct: item.vatPct,
            vatAmount: item.vatAmount,
            totalAmount: item.totalAmount,
            paymentMethod: item.paymentMethod,
            status: item.status,
            reconciled: item.reconciled,
            journalEntryId: item.journalEntryId ? jeIdMap.get(item.journalEntryId) || null : null,
            notes: item.notes || '',
            createdByUid: 'system',
          })
          .onConflictDoNothing();
      }

      for (const b of seed.budgets) {
        await tx
          .insert(tenantAnnualBudgets)
          .values({
            tenantId: rawTenant.id,
            tenantKey: rawTenant.tenantKey,
            fiscalYear: b.fiscalYear,
            accountCode: b.accountCode,
            department: b.department,
            kind: b.kind,
            annualTarget: b.annualTarget,
            monthlyPlan: b.monthlyPlan,
            notes: b.notes || '',
            updatedByUid: 'system',
          })
          .onConflictDoNothing();
      }

      for (const p of seed.periods) {
        await tx
          .insert(tenantFiscalPeriods)
          .values({
            tenantId: rawTenant.id,
            tenantKey: rawTenant.tenantKey,
            fiscalYear: p.fiscalYear,
            month: p.month,
            status: p.status,
            closedByUid: p.closedByUid || '',
            closedAt: p.closedAt ? new Date(p.closedAt) : null,
            notes: p.notes || '',
          })
          .onConflictDoNothing();
      }
    }
  });
}

function nextSequenceNumber(prefix: string, year: number, existingCount: number): string {
  const rand = Math.random().toString(36).slice(2, 4).toUpperCase();
  return `${prefix}-${year}-${String(existingCount + 1).padStart(4, '0')}-${rand}`;
}

export async function getTenantAccountingBundle(
  slug: string,
  fiscalYearInput: number | undefined,
  actorUid: string,
  actorEmail: string,
) {
  const tenant = await resolveAuthorizedTenant(slug, actorUid, actorEmail);
  await ensureTenantAccountingInitialized(tenant);

  const [settingsRow] = await db
    .select()
    .from(tenantAccountingSettings)
    .where(eq(tenantAccountingSettings.tenantId, tenant.id))
    .limit(1);

  const settings = sanitizeAccountingSettings(settingsRow as Partial<AccountingSettings>);
  const fiscalYear =
    fiscalYearInput && fiscalYearInput >= 2020 && fiscalYearInput <= 2035
      ? fiscalYearInput
      : settings.activeFiscalYear;

  const [accountRows, journalRows, txRows, budgetRows, periodRows, bookingRows] =
    await Promise.all([
      db
        .select()
        .from(tenantAccounts)
        .where(
          and(
            eq(tenantAccounts.tenantId, tenant.id),
            eq(tenantAccounts.tenantKey, tenant.tenantKey),
          ),
        ),
      db
        .select()
        .from(tenantJournalEntries)
        .where(
          and(
            eq(tenantJournalEntries.tenantId, tenant.id),
            eq(tenantJournalEntries.tenantKey, tenant.tenantKey),
          ),
        )
        .orderBy(desc(tenantJournalEntries.entryDate), desc(tenantJournalEntries.id)),
      db
        .select()
        .from(tenantTransactions)
        .where(
          and(
            eq(tenantTransactions.tenantId, tenant.id),
            eq(tenantTransactions.tenantKey, tenant.tenantKey),
          ),
        )
        .orderBy(desc(tenantTransactions.txDate), desc(tenantTransactions.id)),
      db
        .select()
        .from(tenantAnnualBudgets)
        .where(
          and(
            eq(tenantAnnualBudgets.tenantId, tenant.id),
            eq(tenantAnnualBudgets.tenantKey, tenant.tenantKey),
            eq(tenantAnnualBudgets.fiscalYear, fiscalYear),
          ),
        ),
      db
        .select()
        .from(tenantFiscalPeriods)
        .where(
          and(
            eq(tenantFiscalPeriods.tenantId, tenant.id),
            eq(tenantFiscalPeriods.tenantKey, tenant.tenantKey),
            eq(tenantFiscalPeriods.fiscalYear, fiscalYear),
          ),
        ),
      db
        .select()
        .from(tenantBookings)
        .where(
          and(
            eq(tenantBookings.tenantId, tenant.id),
            eq(tenantBookings.tenantKey, tenant.tenantKey),
            notInArray(tenantBookings.status, ['cancelled', 'expired']),
          ),
        ),
    ]);

  const accounts: ChartAccount[] = accountRows
    .map((a) => ({
      id: a.id,
      code: a.code,
      name: a.name,
      nameAr: a.nameAr,
      category: a.category as ChartAccount['category'],
      subType: a.subType,
      department: a.department,
      isSystem: a.isSystem,
      isActive: a.isActive,
    }))
    .sort((a, b) => a.code.localeCompare(b.code));

  const journalEntries: JournalEntryRecord[] = journalRows.map((j) => ({
    id: j.id,
    entryNumber: j.entryNumber,
    entryDate: j.entryDate,
    fiscalYear: j.fiscalYear,
    sourceType: j.sourceType as JournalEntryRecord['sourceType'],
    sourceId: j.sourceId,
    reference: j.reference,
    description: j.description,
    descriptionAr: j.descriptionAr,
    status: j.status as JournalEntryRecord['status'],
    lines: (j.lines as JournalLine[]) || [],
    totalDebit: j.totalDebit,
    totalCredit: j.totalCredit,
    createdByEmail: j.createdByEmail,
    createdAt: j.createdAt.toISOString(),
  }));

  const transactions: FinancialTransaction[] = txRows.map((tx) => ({
    id: tx.id,
    txNumber: tx.txNumber,
    kind: tx.kind as FinancialTransaction['kind'],
    txDate: tx.txDate,
    dueDate: tx.dueDate,
    fiscalYear: tx.fiscalYear,
    accountCode: tx.accountCode,
    paymentAccountCode: tx.paymentAccountCode,
    department: tx.department,
    counterparty: tx.counterparty,
    description: tx.description,
    reference: tx.reference,
    currency: tx.currency,
    subtotal: tx.subtotal,
    vatPct: tx.vatPct,
    vatAmount: tx.vatAmount,
    totalAmount: tx.totalAmount,
    paymentMethod: tx.paymentMethod as FinancialTransaction['paymentMethod'],
    status: tx.status as FinancialTransaction['status'],
    reconciled: tx.reconciled,
    journalEntryId: tx.journalEntryId,
    bookingId: tx.bookingId,
    notes: tx.notes,
    createdAt: tx.createdAt.toISOString(),
  }));

  const budgets: AnnualBudgetRecord[] = budgetRows.map((b) => ({
    id: b.id,
    fiscalYear: b.fiscalYear,
    accountCode: b.accountCode,
    department: b.department,
    kind: b.kind as 'revenue' | 'expense',
    annualTarget: b.annualTarget,
    monthlyPlan: Array.isArray(b.monthlyPlan) ? (b.monthlyPlan as number[]) : [],
    notes: b.notes,
  }));

  const existingPeriodMap = new Map(periodRows.map((p) => [p.month, p]));
  const periods: FiscalPeriodRecord[] = Array.from({ length: 12 }, (_, idx) => {
    const m = idx + 1;
    const found = existingPeriodMap.get(m);
    return found
      ? {
          id: found.id,
          fiscalYear,
          month: m,
          status: found.status as 'open' | 'closed',
          closedByUid: found.closedByUid,
          closedAt: found.closedAt ? found.closedAt.toISOString() : null,
          notes: found.notes,
        }
      : { fiscalYear, month: m, status: 'open', notes: '' };
  });

  const postedBookingIds = new Set(
    journalEntries
      .filter((j) => j.sourceType === 'booking_auto' && j.status === 'posted')
      .map((j) => String(j.sourceId || '')),
  );
  const unsyncedBookingsCount = bookingRows.filter(
    (b) => !postedBookingIds.has(String(b.id)),
  ).length;

  const trialBalance = computeTrialBalance(accounts, journalEntries, fiscalYear);
  const pnl = computeProfitAndLoss(accounts, journalEntries, fiscalYear);
  const balanceSheet = computeBalanceSheet(accounts, journalEntries, fiscalYear);
  const vat = computeVatSummary(journalEntries, transactions, fiscalYear);
  const budgetReport = computeBudgetVsActual(
    budgets,
    journalEntries,
    accounts,
    fiscalYear,
  );

  return {
    tenantKey: tenant.tenantKey,
    dbSchemaName: tenant.dbSchemaName,
    currency: tenant.currency,
    fiscalYear,
    settings,
    accounts,
    transactions,
    journalEntries,
    budgets,
    periods,
    unsyncedBookingsCount,
    reports: {
      trialBalance,
      pnl,
      balanceSheet,
      vat,
      budgetReport,
    },
  };
}

export async function updateTenantAccountingSettings(
  slug: string,
  payload: Partial<AccountingSettings>,
  actorUid: string,
  actorEmail: string,
) {
  const tenant = await resolveAuthorizedTenant(slug, actorUid, actorEmail);
  await ensureTenantAccountingInitialized(tenant);
  const clean = sanitizeAccountingSettings(payload);

  const [updated] = await db
    .update(tenantAccountingSettings)
    .set({ ...clean, updatedAt: new Date() })
    .where(eq(tenantAccountingSettings.tenantId, tenant.id))
    .returning();

  await db.insert(tenantAuditLogs).values({
    tenantId: tenant.id,
    tenantKey: tenant.tenantKey,
    action: 'ACCOUNTING_SETTINGS_UPDATED',
    actorUid,
    summary: `Updated accounting policies (method=${clean.accountingMethod}, FY=${clean.activeFiscalYear}, threshold=${clean.expenseApprovalThreshold})`,
  });

  return sanitizeAccountingSettings(updated as Partial<AccountingSettings>);
}

export async function createTenantAccount(
  slug: string,
  payload: Partial<ChartAccount>,
  actorUid: string,
  actorEmail: string,
) {
  const tenant = await resolveAuthorizedTenant(slug, actorUid, actorEmail);
  await ensureTenantAccountingInitialized(tenant);

  const code = String(payload.code || '')
    .trim()
    .replace(/[^A-Za-z0-9-]/g, '')
    .slice(0, 12);
  const name = String(payload.name || '').trim().slice(0, 100);
  const nameAr = String(payload.nameAr || name).trim().slice(0, 100);
  const category = ['asset', 'liability', 'equity', 'revenue', 'expense'].includes(
    String(payload.category),
  )
    ? String(payload.category)
    : 'expense';

  if (!code || !name) {
    const err = new Error('Account code and name are required.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const [created] = await db
    .insert(tenantAccounts)
    .values({
      tenantId: tenant.id,
      tenantKey: tenant.tenantKey,
      code,
      name,
      nameAr,
      category,
      subType: String(payload.subType || 'general').slice(0, 40),
      department: String(payload.department || 'general').slice(0, 40),
      isSystem: false,
      isActive: true,
    })
    .returning();

  await db.insert(tenantAuditLogs).values({
    tenantId: tenant.id,
    tenantKey: tenant.tenantKey,
    action: 'ACCOUNT_CREATED',
    actorUid,
    summary: `Added Chart of Accounts code ${code} (${name})`,
  });

  return created;
}

export async function createTenantTransaction(
  slug: string,
  payload: {
    kind: 'income' | 'expense';
    txDate: string;
    dueDate?: string;
    accountCode: string;
    paymentAccountCode?: string;
    department?: string;
    counterparty: string;
    description: string;
    reference?: string;
    subtotal: number;
    vatPct?: number;
    paymentMethod?: string;
    status?: string;
    notes?: string;
  },
  actorUid: string,
  actorEmail: string,
) {
  const tenant = await resolveAuthorizedTenant(slug, actorUid, actorEmail);
  await ensureTenantAccountingInitialized(tenant);

  const kind = payload.kind === 'income' ? 'income' : 'expense';
  const txDate = String(payload.txDate || '').trim();
  const counterparty = String(payload.counterparty || '').trim().slice(0, 120);
  const description = String(payload.description || '').trim().slice(0, 240);
  const reference = String(payload.reference || '').trim().slice(0, 60);
  const subtotal = Math.max(0, Math.round(Number(payload.subtotal) || 0));
  const vatPct = Math.max(0, Math.min(30, Math.round(Number(payload.vatPct ?? 0))));
  const vatAmount = Math.round((subtotal * vatPct) / 100);
  const totalAmount = subtotal + vatAmount;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(txDate) || !counterparty || !description || subtotal <= 0) {
    const err = new Error('Date, counterparty, description, and positive subtotal are required.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const fiscalYear = Number(txDate.slice(0, 4));
  const [settingsRow] = await db
    .select()
    .from(tenantAccountingSettings)
    .where(eq(tenantAccountingSettings.tenantId, tenant.id))
    .limit(1);
  const settings = sanitizeAccountingSettings(settingsRow as Partial<AccountingSettings>);
  const periods = await db
    .select()
    .from(tenantFiscalPeriods)
    .where(
      and(
        eq(tenantFiscalPeriods.tenantId, tenant.id),
        eq(tenantFiscalPeriods.fiscalYear, fiscalYear),
      ),
    );

  const lock = isDateInLockedPeriod(
    txDate,
    settings,
    periods.map((p) => ({
      fiscalYear: p.fiscalYear,
      month: p.month,
      status: p.status as 'open' | 'closed',
    })),
  );
  if (lock.locked) {
    const err = new Error(lock.reason);
    (err as Error & { statusCode?: number }).statusCode = 409;
    throw err;
  }

  // Apply expense approval threshold policy
  let status =
    payload.status === 'draft' ||
    payload.status === 'pending_approval' ||
    payload.status === 'approved' ||
    payload.status === 'paid'
      ? payload.status
      : kind === 'expense' &&
          settings.expenseApprovalThreshold > 0 &&
          totalAmount > settings.expenseApprovalThreshold
        ? 'pending_approval'
        : 'paid';

  if (
    kind === 'expense' &&
    status === 'paid' &&
    settings.expenseApprovalThreshold > 0 &&
    totalAmount > settings.expenseApprovalThreshold &&
    payload.status !== 'approved'
  ) {
    // Allow direct approval by controller, otherwise default to pending_approval if unspecified
  }

  const accountCode = String(payload.accountCode || (kind === 'income' ? '4000' : '6500')).trim();
  const paymentAccountCode = String(
    payload.paymentAccountCode || (status === 'paid' ? '1010' : kind === 'expense' ? '2000' : '1100'),
  ).trim();
  const department = String(payload.department || 'general').trim().slice(0, 40);
  const paymentMethod = String(payload.paymentMethod || 'bank_transfer').trim().slice(0, 32);

  const existingCount = (
    await db
      .select({ id: tenantTransactions.id })
      .from(tenantTransactions)
      .where(eq(tenantTransactions.tenantId, tenant.id))
  ).length;
  const txNumber = nextSequenceNumber(kind === 'income' ? 'INC' : 'EXP', fiscalYear, existingCount);

  return await db.transaction(async (tx) => {
    let journalEntryId: number | null = null;
    if (status === 'paid' || status === 'approved') {
      const lines = buildTransactionJournalLines({
        kind,
        accountCode,
        paymentAccountCode,
        department,
        subtotal,
        vatAmount,
        totalAmount,
        description: `${counterparty} — ${description}`,
      });
      const jeCount = (
        await tx
          .select({ id: tenantJournalEntries.id })
          .from(tenantJournalEntries)
          .where(eq(tenantJournalEntries.tenantId, tenant.id))
      ).length;
      const [je] = await tx
        .insert(tenantJournalEntries)
        .values({
          tenantId: tenant.id,
          tenantKey: tenant.tenantKey,
          entryNumber: nextSequenceNumber('JE', fiscalYear, jeCount),
          entryDate: txDate,
          fiscalYear,
          sourceType: kind,
          sourceId: txNumber,
          reference: reference || txNumber,
          description: `${counterparty} — ${description}`,
          descriptionAr: `${counterparty} — ${description}`,
          status: 'posted',
          lines,
          totalDebit: totalAmount,
          totalCredit: totalAmount,
          createdByUid: actorUid,
          createdByEmail: actorEmail,
        })
        .returning();
      journalEntryId = je.id;
    }

    const [created] = await tx
      .insert(tenantTransactions)
      .values({
        tenantId: tenant.id,
        tenantKey: tenant.tenantKey,
        txNumber,
        kind,
        txDate,
        dueDate: String(payload.dueDate || txDate).slice(0, 12),
        fiscalYear,
        accountCode,
        paymentAccountCode,
        department,
        counterparty,
        description,
        reference,
        currency: tenant.currency,
        subtotal,
        vatPct,
        vatAmount,
        totalAmount,
        paymentMethod,
        status,
        reconciled: false,
        journalEntryId,
        notes: String(payload.notes || '').trim().slice(0, 400),
        createdByUid: actorUid,
        approvedByUid: status === 'approved' || status === 'paid' ? actorUid : '',
      })
      .returning();

    await tx.insert(tenantAuditLogs).values({
      tenantId: tenant.id,
      tenantKey: tenant.tenantKey,
      action: kind === 'income' ? 'INCOME_RECORDED' : 'EXPENSE_RECORDED',
      actorUid,
      summary: `${txNumber} (${counterparty}) ${totalAmount} ${tenant.currency} [${status}]`,
    });

    return created;
  });
}

export async function updateTenantTransaction(
  slug: string,
  txId: number,
  patch: { status?: string; reconciled?: boolean; notes?: string },
  actorUid: string,
  actorEmail: string,
) {
  const tenant = await resolveAuthorizedTenant(slug, actorUid, actorEmail);
  const rows = await db
    .select()
    .from(tenantTransactions)
    .where(
      and(
        eq(tenantTransactions.id, txId),
        eq(tenantTransactions.tenantId, tenant.id),
        eq(tenantTransactions.tenantKey, tenant.tenantKey),
      ),
    )
    .limit(1);
  const current = rows[0];
  if (!current) {
    const err = new Error('Transaction not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }

  return await db.transaction(async (tx) => {
    const nextStatus =
      patch.status &&
      ['draft', 'pending_approval', 'approved', 'paid', 'voided'].includes(patch.status)
        ? patch.status
        : current.status;
    let journalEntryId = current.journalEntryId;

    // Auto-post balanced GL journal when transitioning into approved/paid
    if ((nextStatus === 'approved' || nextStatus === 'paid') && !journalEntryId) {
      const lines = buildTransactionJournalLines({
        kind: current.kind as 'income' | 'expense',
        accountCode: current.accountCode,
        paymentAccountCode: nextStatus === 'paid' ? '1010' : current.paymentAccountCode,
        department: current.department,
        subtotal: current.subtotal,
        vatAmount: current.vatAmount,
        totalAmount: current.totalAmount,
        description: `${current.counterparty} — ${current.description}`,
      });
      const jeCount = (
        await tx
          .select({ id: tenantJournalEntries.id })
          .from(tenantJournalEntries)
          .where(eq(tenantJournalEntries.tenantId, tenant.id))
      ).length;
      const [je] = await tx
        .insert(tenantJournalEntries)
        .values({
          tenantId: tenant.id,
          tenantKey: tenant.tenantKey,
          entryNumber: nextSequenceNumber('JE', current.fiscalYear, jeCount),
          entryDate: current.txDate,
          fiscalYear: current.fiscalYear,
          sourceType: current.kind,
          sourceId: current.txNumber,
          reference: current.reference || current.txNumber,
          description: `${current.counterparty} — ${current.description}`,
          descriptionAr: `${current.counterparty} — ${current.description}`,
          status: 'posted',
          lines,
          totalDebit: current.totalAmount,
          totalCredit: current.totalAmount,
          createdByUid: actorUid,
          createdByEmail: actorEmail,
        })
        .returning();
      journalEntryId = je.id;
    }

    // Void linked journal if transaction is voided
    if (nextStatus === 'voided' && journalEntryId) {
      await tx
        .update(tenantJournalEntries)
        .set({ status: 'voided' })
        .where(
          and(
            eq(tenantJournalEntries.id, journalEntryId),
            eq(tenantJournalEntries.tenantId, tenant.id),
          ),
        );
    }

    const [updated] = await tx
      .update(tenantTransactions)
      .set({
        status: nextStatus,
        reconciled:
          patch.reconciled !== undefined ? Boolean(patch.reconciled) : current.reconciled,
        notes:
          patch.notes !== undefined
            ? String(patch.notes).trim().slice(0, 400)
            : current.notes,
        journalEntryId,
        approvedByUid:
          nextStatus === 'approved' || nextStatus === 'paid'
            ? actorUid
            : current.approvedByUid,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(tenantTransactions.id, txId),
          eq(tenantTransactions.tenantId, tenant.id),
        ),
      )
      .returning();

    await tx.insert(tenantAuditLogs).values({
      tenantId: tenant.id,
      tenantKey: tenant.tenantKey,
      action: 'TRANSACTION_UPDATED',
      actorUid,
      summary: `${current.txNumber} status=${nextStatus} reconciled=${updated.reconciled}`,
    });

    return updated;
  });
}

export async function createTenantManualJournal(
  slug: string,
  payload: {
    entryDate: string;
    reference?: string;
    description: string;
    descriptionAr?: string;
    lines: JournalLine[];
  },
  actorUid: string,
  actorEmail: string,
) {
  const tenant = await resolveAuthorizedTenant(slug, actorUid, actorEmail);
  await ensureTenantAccountingInitialized(tenant);

  const entryDate = String(payload.entryDate || '').trim();
  const description = String(payload.description || '').trim().slice(0, 240);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entryDate) || !description) {
    const err = new Error('Valid entry date (YYYY-MM-DD) and description are required.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const fiscalYear = Number(entryDate.slice(0, 4));
  const [settingsRow] = await db
    .select()
    .from(tenantAccountingSettings)
    .where(eq(tenantAccountingSettings.tenantId, tenant.id))
    .limit(1);
  const settings = sanitizeAccountingSettings(settingsRow as Partial<AccountingSettings>);
  const periods = await db
    .select()
    .from(tenantFiscalPeriods)
    .where(
      and(
        eq(tenantFiscalPeriods.tenantId, tenant.id),
        eq(tenantFiscalPeriods.fiscalYear, fiscalYear),
      ),
    );
  const lock = isDateInLockedPeriod(
    entryDate,
    settings,
    periods.map((p) => ({
      fiscalYear: p.fiscalYear,
      month: p.month,
      status: p.status as 'open' | 'closed',
    })),
  );
  if (lock.locked) {
    const err = new Error(lock.reason);
    (err as Error & { statusCode?: number }).statusCode = 409;
    throw err;
  }

  const coaRows = await db
    .select({ code: tenantAccounts.code })
    .from(tenantAccounts)
    .where(eq(tenantAccounts.tenantId, tenant.id));
  const validCodes = new Set(coaRows.map((c) => c.code));

  const check = validateJournalLines(payload.lines || [], validCodes);
  if (!check.valid) {
    const err = new Error(check.errors.join(' '));
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const jeCount = (
    await db
      .select({ id: tenantJournalEntries.id })
      .from(tenantJournalEntries)
      .where(eq(tenantJournalEntries.tenantId, tenant.id))
  ).length;
  const entryNumber = nextSequenceNumber('JE', fiscalYear, jeCount);

  const [created] = await db
    .insert(tenantJournalEntries)
    .values({
      tenantId: tenant.id,
      tenantKey: tenant.tenantKey,
      entryNumber,
      entryDate,
      fiscalYear,
      sourceType: 'manual',
      sourceId: '',
      reference: String(payload.reference || '').trim().slice(0, 60),
      description,
      descriptionAr: String(payload.descriptionAr || description).trim().slice(0, 240),
      status: 'posted',
      lines: check.lines,
      totalDebit: check.totalDebit,
      totalCredit: check.totalCredit,
      createdByUid: actorUid,
      createdByEmail: actorEmail,
    })
    .returning();

  await db.insert(tenantAuditLogs).values({
    tenantId: tenant.id,
    tenantKey: tenant.tenantKey,
    action: 'JOURNAL_POSTED',
    actorUid,
    summary: `Posted manual journal ${entryNumber} (${check.totalDebit} ${tenant.currency})`,
  });

  return created;
}

export async function voidTenantJournalEntry(
  slug: string,
  jeId: number,
  actorUid: string,
  actorEmail: string,
) {
  const tenant = await resolveAuthorizedTenant(slug, actorUid, actorEmail);
  const rows = await db
    .select()
    .from(tenantJournalEntries)
    .where(
      and(
        eq(tenantJournalEntries.id, jeId),
        eq(tenantJournalEntries.tenantId, tenant.id),
      ),
    )
    .limit(1);
  const je = rows[0];
  if (!je) {
    const err = new Error('Journal entry not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }

  const [updated] = await db
    .update(tenantJournalEntries)
    .set({ status: 'voided' })
    .where(
      and(
        eq(tenantJournalEntries.id, jeId),
        eq(tenantJournalEntries.tenantId, tenant.id),
      ),
    )
    .returning();

  await db.insert(tenantAuditLogs).values({
    tenantId: tenant.id,
    tenantKey: tenant.tenantKey,
    action: 'JOURNAL_VOIDED',
    actorUid,
    summary: `Voided journal entry ${je.entryNumber}`,
  });

  return updated;
}

export async function upsertTenantAnnualBudgets(
  slug: string,
  fiscalYear: number,
  items: Array<{
    accountCode: string;
    department?: string;
    kind: 'revenue' | 'expense';
    annualTarget: number;
    monthlyPlan?: number[];
    notes?: string;
  }>,
  actorUid: string,
  actorEmail: string,
) {
  const tenant = await resolveAuthorizedTenant(slug, actorUid, actorEmail);
  await ensureTenantAccountingInitialized(tenant);

  const year = Math.max(2020, Math.min(2035, Math.round(Number(fiscalYear) || 2026)));
  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error('Budget items array is required.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  await db.transaction(async (tx) => {
    for (const item of items.slice(0, 60)) {
      const code = String(item.accountCode || '').trim().slice(0, 12);
      if (!code) continue;
      const monthly =
        Array.isArray(item.monthlyPlan) && item.monthlyPlan.length === 12
          ? item.monthlyPlan.map((n) => Math.max(0, Math.round(Number(n) || 0)))
          : distributeAnnualBudget(item.annualTarget || 0, 'even');
      const annualTarget = monthly.reduce((s, n) => s + n, 0);

      await tx
        .insert(tenantAnnualBudgets)
        .values({
          tenantId: tenant.id,
          tenantKey: tenant.tenantKey,
          fiscalYear: year,
          accountCode: code,
          department: String(item.department || 'general').slice(0, 40),
          kind: item.kind === 'revenue' ? 'revenue' : 'expense',
          annualTarget,
          monthlyPlan: monthly,
          notes: String(item.notes || '').slice(0, 240),
          updatedByUid: actorUid,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [
            tenantAnnualBudgets.tenantId,
            tenantAnnualBudgets.fiscalYear,
            tenantAnnualBudgets.accountCode,
          ],
          set: {
            annualTarget,
            monthlyPlan: monthly,
            department: String(item.department || 'general').slice(0, 40),
            notes: String(item.notes || '').slice(0, 240),
            updatedByUid: actorUid,
            updatedAt: new Date(),
          },
        });
    }

    await tx.insert(tenantAuditLogs).values({
      tenantId: tenant.id,
      tenantKey: tenant.tenantKey,
      action: 'ANNUAL_BUDGET_UPDATED',
      actorUid,
      summary: `Updated FY${year} annual budget (${items.length} accounts)`,
    });
  });

  return { ok: true, fiscalYear: year, count: items.length };
}

export async function toggleTenantFiscalPeriod(
  slug: string,
  fiscalYear: number,
  month: number,
  status: 'open' | 'closed',
  notes: string,
  actorUid: string,
  actorEmail: string,
) {
  const tenant = await resolveAuthorizedTenant(slug, actorUid, actorEmail);
  await ensureTenantAccountingInitialized(tenant);

  const y = Math.max(2020, Math.min(2035, Math.round(Number(fiscalYear) || 2026)));
  const m = Math.max(1, Math.min(12, Math.round(Number(month) || 1)));
  const nextStatus = status === 'closed' ? 'closed' : 'open';

  const [saved] = await db
    .insert(tenantFiscalPeriods)
    .values({
      tenantId: tenant.id,
      tenantKey: tenant.tenantKey,
      fiscalYear: y,
      month: m,
      status: nextStatus,
      closedByUid: nextStatus === 'closed' ? actorUid : '',
      closedAt: nextStatus === 'closed' ? new Date() : null,
      notes: String(notes || '').slice(0, 200),
    })
    .onConflictDoUpdate({
      target: [
        tenantFiscalPeriods.tenantId,
        tenantFiscalPeriods.fiscalYear,
        tenantFiscalPeriods.month,
      ],
      set: {
        status: nextStatus,
        closedByUid: nextStatus === 'closed' ? actorUid : '',
        closedAt: nextStatus === 'closed' ? new Date() : null,
        notes: String(notes || '').slice(0, 200),
      },
    })
    .returning();

  await db.insert(tenantAuditLogs).values({
    tenantId: tenant.id,
    tenantKey: tenant.tenantKey,
    action: nextStatus === 'closed' ? 'PERIOD_CLOSED' : 'PERIOD_REOPENED',
    actorUid,
    summary: `Fiscal period ${y}-${String(m).padStart(2, '0')} marked ${nextStatus}`,
  });

  return saved;
}

export async function syncBookingsToLedger(
  slug: string,
  actorUid: string,
  actorEmail: string,
) {
  const tenant = await resolveAuthorizedTenant(slug, actorUid, actorEmail);
  await ensureTenantAccountingInitialized(tenant);

  const [bookings, existingAuto] = await Promise.all([
    db
      .select()
      .from(tenantBookings)
      .where(
        and(
          eq(tenantBookings.tenantId, tenant.id),
          eq(tenantBookings.tenantKey, tenant.tenantKey),
          notInArray(tenantBookings.status, ['cancelled', 'expired']),
        ),
      ),
    db
      .select({ sourceId: tenantJournalEntries.sourceId })
      .from(tenantJournalEntries)
      .where(
        and(
          eq(tenantJournalEntries.tenantId, tenant.id),
          eq(tenantJournalEntries.sourceType, 'booking_auto'),
          eq(tenantJournalEntries.status, 'posted'),
        ),
      ),
  ]);

  const postedIds = new Set(existingAuto.map((r) => r.sourceId));
  const toPost = bookings.filter((b) => !postedIds.has(String(b.id)));
  if (toPost.length === 0) {
    return { syncedCount: 0 };
  }

  let syncedCount = 0;
  await db.transaction(async (tx) => {
    const existingJeCount = (
      await tx
        .select({ id: tenantJournalEntries.id })
        .from(tenantJournalEntries)
        .where(eq(tenantJournalEntries.tenantId, tenant.id))
    ).length;

    for (let i = 0; i < toPost.length; i++) {
      const b = toPost[i];
      const lines = buildBookingJournalLines({
        confirmationCode: b.confirmationCode,
        roomName: b.roomName,
        roomSubtotal: b.roomSubtotal,
        extrasSubtotal: b.extrasSubtotal,
        discountAmount: b.discountAmount,
        serviceFeeAmount: b.serviceFeeAmount,
        vatAmount: b.vatAmount,
        totalAmount: b.totalAmount,
        paymentStatus: b.paymentStatus,
      });
      const check = validateJournalLines(lines);
      if (!check.valid) continue;

      const entryDate = /^\d{4}-\d{2}-\d{2}$/.test(b.checkIn)
        ? b.checkIn
        : new Date().toISOString().slice(0, 10);
      const fiscalYear = Number(entryDate.slice(0, 4));
      const entryNumber = nextSequenceNumber('JE', fiscalYear, existingJeCount + i);

      const [je] = await tx
        .insert(tenantJournalEntries)
        .values({
          tenantId: tenant.id,
          tenantKey: tenant.tenantKey,
          entryNumber,
          entryDate,
          fiscalYear,
          sourceType: 'booking_auto',
          sourceId: String(b.id),
          reference: b.confirmationCode,
          description: `Direct reservation ${b.confirmationCode} — ${b.guestName} (${b.roomName})`,
          descriptionAr: `حجز مباشر ${b.confirmationCode} — ${b.guestName} (${b.roomName})`,
          status: 'posted',
          lines: check.lines,
          totalDebit: check.totalDebit,
          totalCredit: check.totalCredit,
          createdByUid: actorUid,
          createdByEmail: actorEmail,
        })
        .returning();

      await tx
        .insert(tenantTransactions)
        .values({
          tenantId: tenant.id,
          tenantKey: tenant.tenantKey,
          txNumber: `INC-BK-${b.confirmationCode}`,
          kind: 'income',
          txDate: entryDate,
          dueDate: b.checkOut,
          fiscalYear,
          accountCode: '4000',
          paymentAccountCode: b.paymentStatus === 'paid' ? '1010' : '1100',
          department: 'rooms',
          counterparty: b.guestName,
          description: `Stay ${b.checkIn} → ${b.checkOut} · ${b.roomName}`,
          reference: b.invoiceNumber,
          currency: b.currency,
          subtotal: Math.max(0, b.totalAmount - b.vatAmount),
          vatPct: b.vatPct,
          vatAmount: b.vatAmount,
          totalAmount: b.totalAmount,
          paymentMethod: 'card',
          status: b.paymentStatus === 'paid' ? 'paid' : 'approved',
          reconciled: b.paymentStatus === 'paid',
          journalEntryId: je.id,
          bookingId: b.id,
          notes: `Synced from booking ${b.confirmationCode}`,
          createdByUid: actorUid,
          approvedByUid: actorUid,
        })
        .onConflictDoNothing();

      syncedCount++;
    }

    if (syncedCount > 0) {
      await tx.insert(tenantAuditLogs).values({
        tenantId: tenant.id,
        tenantKey: tenant.tenantKey,
        action: 'BOOKINGS_SYNCED_TO_LEDGER',
        actorUid,
        summary: `Auto-posted ${syncedCount} hotel booking(s) to General Ledger`,
      });
    }
  });

  return { syncedCount };
}
