import React, { useState } from "react";
import { useI18n } from "../../i18n";
import { formatMoney } from "../../hotelEngine";
import { buildAccountingCsv } from "../../accountingEngine";

export function FinancialReportsTab({
  hotel,
  fiscalYear,
  settings,
  pnl,
  balanceSheet,
  trialBalance,
  vat,
}) {
  const { lang, t, tField } = useI18n();
  const [report, setReport] = useState("pnl"); // pnl | balance | trial | vat
  const currency = hotel?.currency || "SAR";
  const money = (v) => formatMoney(Math.round(Number(v) || 0), currency, lang);

  function exportCurrentReportCsv() {
    let headers = [];
    let rows = [];
    if (report === "pnl") {
      headers = ["Section", "Code", "Account", "Amount"];
      rows = [
        ...pnl.revenueRows.map((r) => ["Revenue", r.code, r.name, r.netBalance]),
        ...pnl.directCostRows.map((r) => ["Direct Cost", r.code, r.name, -r.netBalance]),
        ["Summary", "", "Gross Operating Profit (GOP)", pnl.grossOperatingProfit],
        ...pnl.operatingExpenseRows.map((r) => ["Operating Expense", r.code, r.name, -r.netBalance]),
        ["Summary", "", "Net Profit (NOI)", pnl.netOperatingIncome],
      ];
    } else if (report === "balance") {
      headers = ["Section", "Code", "Account", "Balance"];
      rows = [
        ...balanceSheet.assets.map((r) => ["Asset", r.code, r.name, r.netBalance]),
        ...balanceSheet.liabilities.map((r) => ["Liability", r.code, r.name, r.netBalance]),
        ...balanceSheet.equity.map((r) => ["Equity", r.code, r.name, r.netBalance]),
        ["Equity", "", "Current Year Net Income", balanceSheet.currentNetIncome],
      ];
    } else if (report === "trial") {
      headers = ["Code", "Account", "Category", "Debit", "Credit", "Net Balance"];
      rows = trialBalance.rows.map((r) => [
        r.code,
        r.name,
        r.category,
        r.debit,
        r.credit,
        r.netBalance,
      ]);
    } else {
      headers = ["VAT Metric", "Amount"];
      rows = [
        ["Taxable Sales", vat.taxableSales],
        ["Output VAT (2200)", vat.outputVat],
        ["Taxable Purchases", vat.taxablePurchases],
        ["Input VAT Recoverable (2210)", vat.inputVat],
        ["Net VAT Payable", vat.netVatPayable],
      ];
    }
    const csv = buildAccountingCsv(headers, rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${hotel.slug}-${report}-FY${fiscalYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="hb-erp-section" data-testid="erp-reports-panel">
      <div className="hb-erp-toolbar">
        <div className="hb-filter-tabs" role="tablist">
          <button
            type="button"
            aria-pressed={report === "pnl"}
            onClick={() => setReport("pnl")}
          >
            {t("erpReportPnl")}
          </button>
          <button
            type="button"
            aria-pressed={report === "balance"}
            onClick={() => setReport("balance")}
          >
            {t("erpReportBalance")}
          </button>
          <button
            type="button"
            aria-pressed={report === "trial"}
            onClick={() => setReport("trial")}
          >
            {t("erpReportTrial")}
          </button>
          <button
            type="button"
            aria-pressed={report === "vat"}
            onClick={() => setReport("vat")}
          >
            {t("erpReportVat")}
          </button>
        </div>

        <div className="hb-erp-toolbar-left">
          <button
            type="button"
            className="label action"
            onClick={exportCurrentReportCsv}
          >
            {t("exportCsvBtn")}
          </button>
          <button
            type="button"
            className="label action solid"
            onClick={() => window.print()}
          >
            {t("erpPrintReport")}
          </button>
        </div>
      </div>

      {/* Printable Financial Statement Sheet */}
      <div className="hb-share-box hb-erp-statement">
        <div className="hb-erp-statement-head">
          <div>
            <span className="label">{tField(hotel, "name")}</span>
            <h3>
              {report === "pnl"
                ? t("erpReportPnl")
                : report === "balance"
                  ? t("erpReportBalance")
                  : report === "trial"
                    ? t("erpReportTrial")
                    : t("erpReportVat")}
            </h3>
          </div>
          <div className="hb-erp-statement-meta" dir="ltr">
            <span>FY {fiscalYear}</span>
            <span>Currency: {currency}</span>
            {settings?.taxRegistrationNumber && (
              <span>TRN: {settings.taxRegistrationNumber}</span>
            )}
          </div>
        </div>

        {report === "pnl" && (
          <div className="hb-erp-report-body">
            <h4>{lang === "ar" ? "أولاً: الإيرادات التشغيلية" : "Operating Revenues"}</h4>
            <table className="hb-erp-table">
              <tbody>
                {pnl.revenueRows.map((r) => (
                  <tr key={r.code}>
                    <td dir="ltr">{r.code}</td>
                    <td>{lang === "ar" ? r.nameAr : r.name}</td>
                    <td dir="ltr" className="num">{money(r.netBalance)}</td>
                  </tr>
                ))}
                <tr className="summary-row">
                  <td colSpan={2}>{t("erpKpiRevenue")}</td>
                  <td dir="ltr" className="num">{money(pnl.totalRevenue)}</td>
                </tr>
              </tbody>
            </table>

            <h4>{lang === "ar" ? "ثانياً: التكاليف المباشرة للأقسام" : "Direct Departmental Costs"}</h4>
            <table className="hb-erp-table">
              <tbody>
                {pnl.directCostRows.map((r) => (
                  <tr key={r.code}>
                    <td dir="ltr">{r.code}</td>
                    <td>{lang === "ar" ? r.nameAr : r.name}</td>
                    <td dir="ltr" className="num">− {money(r.netBalance)}</td>
                  </tr>
                ))}
                <tr className="summary-row highlight">
                  <td colSpan={2}>{t("erpKpiGop")}</td>
                  <td dir="ltr" className="num">{money(pnl.grossOperatingProfit)}</td>
                </tr>
              </tbody>
            </table>

            <h4>{lang === "ar" ? "ثالثاً: المصروفات التشغيلية والرواتب" : "Undistributed Operating Expenses"}</h4>
            <table className="hb-erp-table">
              <tbody>
                {pnl.operatingExpenseRows.map((r) => (
                  <tr key={r.code}>
                    <td dir="ltr">{r.code}</td>
                    <td>{lang === "ar" ? r.nameAr : r.name}</td>
                    <td dir="ltr" className="num">− {money(r.netBalance)}</td>
                  </tr>
                ))}
                <tr className="summary-row grand">
                  <td colSpan={2}>
                    {t("erpKpiNetProfit")} ({pnl.netMarginPct}%)
                  </td>
                  <td dir="ltr" className="num">{money(pnl.netOperatingIncome)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {report === "balance" && (
          <div className="hb-erp-report-body">
            <div className="hb-erp-check-row">
              <span
                className={`hb-erp-balance-pill ${
                  balanceSheet.isBalanced ? "ok" : "err"
                }`}
              >
                {balanceSheet.isBalanced
                  ? lang === "ar"
                    ? "الميزانية متوازنة: الأصول = الالتزامات + حقوق الملكية ✓"
                    : "Balanced: Assets = Liabilities + Equity ✓"
                  : lang === "ar"
                    ? "يوجد فرق في توازن الميزانية"
                    : "Balance sheet discrepancy detected"}
              </span>
            </div>

            <div className="hb-erp-split-grid">
              <div>
                <h4>{lang === "ar" ? "الأصول (Assets)" : "Assets"}</h4>
                <table className="hb-erp-table">
                  <tbody>
                    {balanceSheet.assets.map((a) => (
                      <tr key={a.code}>
                        <td dir="ltr">{a.code}</td>
                        <td>{lang === "ar" ? a.nameAr : a.name}</td>
                        <td dir="ltr" className="num">{money(a.netBalance)}</td>
                      </tr>
                    ))}
                    <tr className="summary-row grand">
                      <td colSpan={2}>{lang === "ar" ? "إجمالي الأصول" : "Total Assets"}</td>
                      <td dir="ltr" className="num">{money(balanceSheet.totalAssets)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div>
                <h4>{lang === "ar" ? "الالتزامات وحقوق الملكية" : "Liabilities & Equity"}</h4>
                <table className="hb-erp-table">
                  <tbody>
                    {balanceSheet.liabilities.map((l) => (
                      <tr key={l.code}>
                        <td dir="ltr">{l.code}</td>
                        <td>{lang === "ar" ? l.nameAr : l.name}</td>
                        <td dir="ltr" className="num">{money(l.netBalance)}</td>
                      </tr>
                    ))}
                    {balanceSheet.equity.map((eq) => (
                      <tr key={eq.code}>
                        <td dir="ltr">{eq.code}</td>
                        <td>{lang === "ar" ? eq.nameAr : eq.name}</td>
                        <td dir="ltr" className="num">{money(eq.netBalance)}</td>
                      </tr>
                    ))}
                    <tr>
                      <td dir="ltr">3999</td>
                      <td>
                        {lang === "ar"
                          ? "صافي ربح السنة المالية الحالية"
                          : "Current Fiscal Year Net Profit"}
                      </td>
                      <td dir="ltr" className="num">
                        {money(balanceSheet.currentNetIncome)}
                      </td>
                    </tr>
                    <tr className="summary-row grand">
                      <td colSpan={2}>
                        {lang === "ar"
                          ? "إجمالي الالتزامات وحقوق الملكية"
                          : "Total Liabilities & Equity"}
                      </td>
                      <td dir="ltr" className="num">
                        {money(balanceSheet.totalLiabilitiesAndEquity)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {report === "trial" && (
          <div className="hb-erp-report-body">
            <div className="hb-erp-check-row">
              <span
                className={`hb-erp-balance-pill ${
                  trialBalance.isBalanced ? "ok" : "err"
                }`}
              >
                {trialBalance.isBalanced ? t("erpBalancedBadge") : t("erpUnbalancedBadge")}
              </span>
            </div>
            <table className="hb-erp-table">
              <thead>
                <tr>
                  <th>{t("erpAccountCode")}</th>
                  <th>{t("erpAccount")}</th>
                  <th>{t("erpDebit")}</th>
                  <th>{t("erpCredit")}</th>
                </tr>
              </thead>
              <tbody>
                {trialBalance.rows.map((r) => (
                  <tr key={r.code}>
                    <td dir="ltr">{r.code}</td>
                    <td>{lang === "ar" ? r.nameAr : r.name}</td>
                    <td dir="ltr" className="num">{money(r.debit)}</td>
                    <td dir="ltr" className="num">{money(r.credit)}</td>
                  </tr>
                ))}
                <tr className="summary-row grand">
                  <td colSpan={2}>{lang === "ar" ? "الإجمالي" : "Totals"}</td>
                  <td dir="ltr" className="num">{money(trialBalance.totalDebit)}</td>
                  <td dir="ltr" className="num">{money(trialBalance.totalCredit)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {report === "vat" && (
          <div className="hb-erp-report-body">
            <div className="hb-kpi-grid" style={{ marginBottom: 18 }}>
              <div>
                <span className="label">
                  {lang === "ar" ? "المبيعات الخاضعة للضريبة" : "Taxable Sales"}
                </span>
                <strong>{money(vat.taxableSales)}</strong>
              </div>
              <div>
                <span className="label">
                  {lang === "ar" ? "ضريبة المخرجات (2200)" : "Output VAT (2200)"}
                </span>
                <strong>{money(vat.outputVat)}</strong>
              </div>
              <div>
                <span className="label">
                  {lang === "ar" ? "ضريبة المدخلات المستردة (2210)" : "Input VAT (2210)"}
                </span>
                <strong>− {money(vat.inputVat)}</strong>
              </div>
              <div>
                <span className="label">{t("erpKpiVatNet")}</span>
                <strong className={vat.netVatPayable >= 0 ? "is-negative" : "is-positive"}>
                  {money(vat.netVatPayable)}
                </strong>
              </div>
            </div>
            <p className="hb-erp-muted">
              {lang === "ar"
                ? "تم احتساب الإقرار الضريبي مباشرة من قيود دفتر الأستاذ المرحّلة لحسابي 2200 (ضريبة المخرجات) و 2210 (ضريبة المدخلات القابلة للاسترداد)."
                : "Tax return figures are computed directly from posted General Ledger lines on accounts 2200 (Output VAT Payable) and 2210 (Input VAT Recoverable)."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
