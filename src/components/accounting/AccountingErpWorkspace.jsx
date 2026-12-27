import React, { useCallback, useEffect, useMemo, useState } from "react";
import { usePlatform } from "../../PlatformContext";
import { useI18n } from "../../i18n";
import { formatMoney } from "../../hotelEngine";
import {
  computeBalanceSheet,
  computeBudgetVsActual,
  computeHospitalityAnalytics,
  computeProfitAndLoss,
  computeTrialBalance,
  computeVatSummary,
} from "../../accountingEngine";
import { OccupancyRevenueAnalytics } from "./OccupancyRevenueAnalytics";
import { TransactionsManager } from "./TransactionsManager";
import { AnnualBudgetsTab } from "./AnnualBudgetsTab";
import { GeneralLedgerTab } from "./GeneralLedgerTab";
import { FinancialReportsTab } from "./FinancialReportsTab";
import { AccountingPoliciesTab } from "./AccountingPoliciesTab";

export function AccountingErpWorkspace({ hotel }) {
  const {
    loadAccounting,
    saveAccountingSettings,
    addLedgerAccount,
    recordTransaction,
    updateTransaction,
    postManualJournal,
    voidJournal,
    saveAnnualBudgets,
    toggleFiscalPeriod,
    syncHotelBookingsToLedger,
    localBookings,
  } = usePlatform();
  const { lang, t, tField } = useI18n();

  const [fiscalYear, setFiscalYear] = useState(2026);
  const [subTab, setSubTab] = useState("overview");
  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [banner, setBanner] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const refresh = useCallback(
    async (year = fiscalYear) => {
      if (!hotel?.slug) return;
      setLoading(true);
      setErrorMsg("");
      try {
        const data = await loadAccounting(hotel, year);
        setBundle(data);
      } catch (err) {
        setErrorMsg(err?.message || "Unable to load accounting ledger.");
      } finally {
        setLoading(false);
      }
    },
    [hotel, fiscalYear, loadAccounting],
  );

  useEffect(() => {
    void refresh(fiscalYear);
  }, [hotel?.slug, fiscalYear, refresh]);

  const currency = hotel?.currency || "SAR";
  const money = useCallback(
    (v) => formatMoney(Math.round(Number(v) || 0), currency, lang),
    [currency, lang],
  );

  const computed = useMemo(() => {
    if (!bundle) return null;
    const accounts = bundle.accounts || [];
    const entries = bundle.journalEntries || [];
    const transactions = bundle.transactions || [];
    const budgets = bundle.budgets || [];
    const pnl = computeProfitAndLoss(accounts, entries, fiscalYear);
    const balanceSheet = computeBalanceSheet(accounts, entries, fiscalYear);
    const trialBalance = computeTrialBalance(accounts, entries, fiscalYear);
    const vat = computeVatSummary(entries, transactions, fiscalYear);
    const budgetReport = computeBudgetVsActual(
      budgets,
      entries,
      accounts,
      fiscalYear,
    );
    const pendingExpenses = transactions.filter(
      (tx) => tx.kind === "expense" && tx.status === "pending_approval",
    );
    const cashBalance = balanceSheet.cashAndBank || 0;
    const tenantBookings = (localBookings || []).filter(
      (b) => b.hotelSlug === hotel?.slug,
    );
    const analytics = computeHospitalityAnalytics({
      hotel,
      entries,
      pnl,
      budgetReport,
      bookings: tenantBookings,
      fiscalYear,
    });
    return {
      pnl,
      balanceSheet,
      trialBalance,
      vat,
      budgetReport,
      pendingExpenses,
      cashBalance,
      analytics,
    };
  }, [bundle, fiscalYear, hotel, localBookings]);

  async function handleSyncBookings() {
    setSyncing(true);
    setBanner("");
    setErrorMsg("");
    try {
      const res = await syncHotelBookingsToLedger(hotel, fiscalYear);
      setBanner(t("erpSyncedCount", { count: res?.syncedCount ?? 0 }));
      await refresh(fiscalYear);
    } catch (err) {
      setErrorMsg(err?.message || "Sync failed.");
    } finally {
      setSyncing(false);
    }
  }

  async function handleQuickApprove(tx) {
    setErrorMsg("");
    try {
      await updateTransaction(hotel, tx.id, { status: "approved" }, fiscalYear);
      await refresh(fiscalYear);
    } catch (err) {
      setErrorMsg(err?.message || "Unable to approve expense.");
    }
  }

  const subTabs = [
    ["overview", t("erpTabOverview")],
    ["incomes", t("erpTabIncomes")],
    ["expenses", t("erpTabExpenses")],
    ["budgets", t("erpTabBudgets")],
    ["ledger", t("erpTabLedger")],
    ["reports", t("erpTabReports")],
    ["policies", t("erpTabPolicies")],
  ];

  return (
    <div className="hb-erp-workspace" data-testid="accounting-erp-workspace">
      <div className="hb-erp-header">
        <div>
          <span className="label">
            {t("erpInternalEnvBadge")} · {tField(hotel, "name")} ·{" "}
            {bundle?.storage === "cloud"
              ? t("erpCloudSynced")
              : t("erpPreviewMode")}
          </span>
          <h2 className="hb-erp-title">{t("erpTitle")}</h2>
          <p className="hb-erp-sub">{t("erpSubtitle")}</p>
        </div>

        <div className="hb-erp-header-actions">
          <label className="hb-erp-year-select">
            <span className="label">{t("erpFiscalYear")}</span>
            <select
              value={fiscalYear}
              onChange={(e) => setFiscalYear(Number(e.target.value))}
            >
              {[2025, 2026, 2027].map((yr) => (
                <option key={yr} value={yr}>
                  FY {yr}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="label action solid"
            disabled={syncing || loading}
            onClick={handleSyncBookings}
            data-testid="erp-sync-bookings-btn"
          >
            {syncing ? t("erpSyncing") : t("erpSyncBookings")}
          </button>
        </div>
      </div>

      {banner && (
        <div className="hb-erp-banner ok" role="status">
          {banner}
        </div>
      )}
      {errorMsg && (
        <div className="hb-erp-banner err" role="alert">
          {errorMsg}
        </div>
      )}

      <div className="hb-erp-subtabs" role="tablist" aria-label={t("erpTitle")}>
        {subTabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={subTab === id}
            data-erp-tab={id}
            onClick={() => {
              setSubTab(id);
              setErrorMsg("");
              setBanner("");
            }}
          >
            {label}
            {id === "expenses" && computed?.pendingExpenses?.length > 0 && (
              <span className="hb-erp-badge-count">
                {computed.pendingExpenses.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading || !bundle || !computed ? (
        <div className="hb-empty">{t("loadingHotels")}</div>
      ) : (
        <>
          {/* 1. EXECUTIVE OVERVIEW */}
          {subTab === "overview" && (
            <div className="hb-erp-overview" data-testid="erp-overview-panel">
              <div className="hb-kpi-grid hb-erp-kpi-grid">
                <div>
                  <span className="label">{t("erpKpiRevenue")}</span>
                  <strong>{money(computed.pnl.totalRevenue)}</strong>
                  <small>
                    {t("erpBudgetProgress")}:{" "}
                    {computed.budgetReport.totalRevenueBudget > 0
                      ? Math.round(
                          (computed.pnl.totalRevenue /
                            computed.budgetReport.totalRevenueBudget) *
                            100,
                        )
                      : 0}
                    %
                  </small>
                </div>
                <div>
                  <span className="label">{t("erpKpiExpenses")}</span>
                  <strong>{money(computed.pnl.totalExpenses)}</strong>
                  <small>
                    {t("erpAnnualTarget")}:{" "}
                    {money(computed.budgetReport.totalExpenseBudget)}
                  </small>
                </div>
                <div>
                  <span className="label">{t("erpKpiGop")}</span>
                  <strong>{money(computed.pnl.grossOperatingProfit)}</strong>
                  <small>
                    {lang === "ar" ? "هامش التشغيل" : "GOP Margin"}:{" "}
                    {computed.pnl.totalRevenue > 0
                      ? (
                          (computed.pnl.grossOperatingProfit /
                            computed.pnl.totalRevenue) *
                          100
                        ).toFixed(1)
                      : 0}
                    %
                  </small>
                </div>
                <div>
                  <span className="label">{t("erpKpiNetProfit")}</span>
                  <strong
                    className={
                      computed.pnl.netOperatingIncome >= 0 ? "is-positive" : "is-negative"
                    }
                  >
                    {money(computed.pnl.netOperatingIncome)}
                  </strong>
                  <small>
                    {lang === "ar" ? "صافي الهامش" : "Net Margin"}:{" "}
                    {computed.pnl.netMarginPct}%
                  </small>
                </div>
                <div>
                  <span className="label">{t("erpKpiCash")}</span>
                  <strong>{money(computed.cashBalance)}</strong>
                  <small>
                    {lang === "ar" ? "الرصيد البنكي + العهدة" : "Bank & Float"}
                  </small>
                </div>
                <div>
                  <span className="label">{t("erpKpiVatNet")}</span>
                  <strong>{money(computed.vat.netVatPayable)}</strong>
                  <small>
                    {t("erpKpiPendingApprovals")}:{" "}
                    {computed.pendingExpenses.length}
                  </small>
                </div>
              </div>

              {/* Interactive Recharts Occupancy & Revenue Visual Analytics */}
              <OccupancyRevenueAnalytics
                hotel={hotel}
                analytics={computed.analytics}
                fiscalYear={fiscalYear}
              />

              {/* Pending Expense Approvals & Quick USALI Snapshot */}
              <div className="hb-erp-split-grid">
                <section className="hb-share-box">
                  <div className="hb-section-bar">
                    <span className="label">{t("erpKpiPendingApprovals")}</span>
                    <button
                      type="button"
                      className="text"
                      onClick={() => setSubTab("expenses")}
                    >
                      {t("erpTabExpenses")} →
                    </button>
                  </div>
                  {computed.pendingExpenses.length === 0 ? (
                    <p className="hb-erp-muted">
                      {lang === "ar"
                        ? "لا توجد فواتير مصروفات معلقة بانتظار الاعتماد."
                        : "All vendor bills and expenses are approved or settled."}
                    </p>
                  ) : (
                    <div className="hb-erp-queue">
                      {computed.pendingExpenses.slice(0, 5).map((tx) => (
                        <div key={tx.id} className="hb-erp-queue-row">
                          <div>
                            <strong>{tx.counterparty}</strong>
                            <small>
                              {tx.txNumber} · {tx.txDate} · {tx.description}
                            </small>
                          </div>
                          <div className="hb-erp-queue-right">
                            <strong>{money(tx.totalAmount)}</strong>
                            <button
                              type="button"
                              className="label action solid"
                              onClick={() => handleQuickApprove(tx)}
                            >
                              {t("erpApproveBtn")}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="hb-share-box">
                  <div className="hb-section-bar">
                    <span className="label">{t("erpReportPnl")}</span>
                    <button
                      type="button"
                      className="text"
                      onClick={() => setSubTab("reports")}
                    >
                      {t("erpTabReports")} →
                    </button>
                  </div>
                  <div className="hb-erp-mini-pnl">
                    <div>
                      <span>
                        {lang === "ar"
                          ? "إيرادات الغرف والتشغيل"
                          : "Operating Revenues"}
                      </span>
                      <strong>{money(computed.pnl.totalRevenue)}</strong>
                    </div>
                    <div>
                      <span>
                        {lang === "ar"
                          ? "التكاليف التشغيلية المباشرة"
                          : "Direct Departmental Costs"}
                      </span>
                      <strong>− {money(computed.pnl.totalDirectCosts)}</strong>
                    </div>
                    <div className="highlight">
                      <span>{t("erpKpiGop")}</span>
                      <strong>{money(computed.pnl.grossOperatingProfit)}</strong>
                    </div>
                    <div>
                      <span>
                        {lang === "ar"
                          ? "المصروفات العمومية والرواتب"
                          : "Undistributed OpEx & Payroll"}
                      </span>
                      <strong>− {money(computed.pnl.totalOperatingExpenses)}</strong>
                    </div>
                    <div className="total">
                      <span>{t("erpKpiNetProfit")}</span>
                      <strong>{money(computed.pnl.netOperatingIncome)}</strong>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* 2. INCOMES & RECEIVABLES */}
          {subTab === "incomes" && (
            <TransactionsManager
              kind="income"
              hotel={hotel}
              fiscalYear={fiscalYear}
              settings={bundle.settings}
              accounts={bundle.accounts}
              transactions={bundle.transactions}
              onCreate={async (payload) => {
                await recordTransaction(hotel, payload, fiscalYear);
                await refresh(fiscalYear);
              }}
              onUpdate={async (txId, patch) => {
                await updateTransaction(hotel, txId, patch, fiscalYear);
                await refresh(fiscalYear);
              }}
            />
          )}

          {/* 3. EXPENSES & PAYABLES */}
          {subTab === "expenses" && (
            <TransactionsManager
              kind="expense"
              hotel={hotel}
              fiscalYear={fiscalYear}
              settings={bundle.settings}
              accounts={bundle.accounts}
              transactions={bundle.transactions}
              onCreate={async (payload) => {
                await recordTransaction(hotel, payload, fiscalYear);
                await refresh(fiscalYear);
              }}
              onUpdate={async (txId, patch) => {
                await updateTransaction(hotel, txId, patch, fiscalYear);
                await refresh(fiscalYear);
              }}
            />
          )}

          {/* 4. ANNUAL BUDGETS */}
          {subTab === "budgets" && (
            <AnnualBudgetsTab
              hotel={hotel}
              fiscalYear={fiscalYear}
              accounts={bundle.accounts}
              budgetReport={computed.budgetReport}
              onSaveBudgets={async (items) => {
                await saveAnnualBudgets(hotel, fiscalYear, items);
                await refresh(fiscalYear);
              }}
            />
          )}

          {/* 5. COA & GENERAL LEDGER */}
          {subTab === "ledger" && (
            <GeneralLedgerTab
              hotel={hotel}
              fiscalYear={fiscalYear}
              accounts={bundle.accounts}
              journalEntries={bundle.journalEntries}
              onAddAccount={async (acc) => {
                await addLedgerAccount(hotel, acc, fiscalYear);
                await refresh(fiscalYear);
              }}
              onPostJournal={async (entry) => {
                await postManualJournal(hotel, entry, fiscalYear);
                await refresh(fiscalYear);
              }}
              onVoidJournal={async (id) => {
                await voidJournal(hotel, id, fiscalYear);
                await refresh(fiscalYear);
              }}
            />
          )}

          {/* 6. FINANCIAL REPORTS & VAT */}
          {subTab === "reports" && (
            <FinancialReportsTab
              hotel={hotel}
              fiscalYear={fiscalYear}
              settings={bundle.settings}
              pnl={computed.pnl}
              balanceSheet={computed.balanceSheet}
              trialBalance={computed.trialBalance}
              vat={computed.vat}
            />
          )}

          {/* 7. POLICIES & PERIOD CLOSING */}
          {subTab === "policies" && (
            <AccountingPoliciesTab
              hotel={hotel}
              fiscalYear={fiscalYear}
              settings={bundle.settings}
              periods={bundle.periods}
              onSaveSettings={async (patch) => {
                await saveAccountingSettings(hotel, patch, fiscalYear);
                await refresh(fiscalYear);
              }}
              onTogglePeriod={async (month, status) => {
                await toggleFiscalPeriod(hotel, fiscalYear, month, status);
                await refresh(fiscalYear);
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
