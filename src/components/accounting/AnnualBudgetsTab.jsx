import React, { useEffect, useState } from "react";
import { useI18n } from "../../i18n";
import { formatMoney } from "../../hotelEngine";
import {
  MONTH_LABELS_AR,
  MONTH_LABELS_EN,
  buildAccountingCsv,
  distributeAnnualBudget,
} from "../../accountingEngine";

export function AnnualBudgetsTab({
  hotel,
  fiscalYear,
  budgetReport,
  onSaveBudgets,
}) {
  const { lang, t } = useI18n();
  const currency = hotel?.currency || "SAR";
  const money = (v) => formatMoney(Math.round(Number(v) || 0), currency, lang);
  const monthNames = lang === "ar" ? MONTH_LABELS_AR : MONTH_LABELS_EN;

  const [drafts, setDrafts] = useState([]);
  const [expandedCode, setExpandedCode] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    setDrafts(
      (budgetReport?.rows || []).map((r) => ({
        accountCode: r.accountCode,
        accountName: r.accountName,
        accountNameAr: r.accountNameAr,
        department: r.department,
        kind: r.kind,
        annualTarget: r.annualBudget,
        monthlyPlan: [...r.monthlyPlan],
        actualYtd: r.actualYtd,
        monthlyActual: [...r.monthlyActual],
      })),
    );
  }, [budgetReport]);

  function updateAnnualTarget(code, nextAnnual, mode = "seasonal") {
    const clean = Math.max(0, Math.round(Number(nextAnnual) || 0));
    setDrafts((prev) =>
      prev.map((row) =>
        row.accountCode === code
          ? {
              ...row,
              annualTarget: clean,
              monthlyPlan: distributeAnnualBudget(clean, mode),
            }
          : row,
      ),
    );
    setSavedNotice("");
  }

  function updateMonthCell(code, monthIdx, val) {
    const clean = Math.max(0, Math.round(Number(val) || 0));
    setDrafts((prev) =>
      prev.map((row) => {
        if (row.accountCode !== code) return row;
        const plan = [...row.monthlyPlan];
        plan[monthIdx] = clean;
        return {
          ...row,
          monthlyPlan: plan,
          annualTarget: plan.reduce((s, n) => s + n, 0),
        };
      }),
    );
    setSavedNotice("");
  }

  async function handleSave() {
    setSaving(true);
    setErr("");
    setSavedNotice("");
    try {
      await onSaveBudgets(
        drafts.map((d) => ({
          accountCode: d.accountCode,
          department: d.department,
          kind: d.kind,
          annualTarget: d.annualTarget,
          monthlyPlan: d.monthlyPlan,
        })),
      );
      setSavedNotice(
        lang === "ar"
          ? `تم حفظ الميزانية السنوية للسنة المالية ${fiscalYear}.`
          : `Saved FY ${fiscalYear} annual budgets.`,
      );
    } catch (error) {
      setErr(error?.message || "Unable to save budgets.");
    } finally {
      setSaving(false);
    }
  }

  function handleExportCsv() {
    const headers = [
      "Account Code",
      "Account Name",
      "Kind",
      "Annual Budget",
      "Actual YTD",
      "Variance",
      ...MONTH_LABELS_EN,
    ];
    const rows = drafts.map((d) => {
      const variance =
        d.kind === "revenue"
          ? d.actualYtd - d.annualTarget
          : d.annualTarget - d.actualYtd;
      return [
        d.accountCode,
        lang === "ar" ? d.accountNameAr : d.accountName,
        d.kind,
        d.annualTarget,
        d.actualYtd,
        variance,
        ...d.monthlyPlan,
      ];
    });
    const csv = buildAccountingCsv(headers, rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${hotel.slug}-annual-budget-FY${fiscalYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const totalRevBudget = drafts
    .filter((d) => d.kind === "revenue")
    .reduce((s, d) => s + d.annualTarget, 0);
  const totalExpBudget = drafts
    .filter((d) => d.kind === "expense")
    .reduce((s, d) => s + d.annualTarget, 0);
  const plannedNet = totalRevBudget - totalExpBudget;

  return (
    <div className="hb-erp-section" data-testid="erp-budgets-panel">
      <div className="hb-erp-toolbar">
        <div>
          <span className="label">FY {fiscalYear}</span>
          <h3 style={{ margin: "4px 0 0", fontSize: 20 }}>{t("erpBudgetsTitle")}</h3>
        </div>
        <div className="hb-erp-toolbar-left">
          <button type="button" className="label action" onClick={handleExportCsv}>
            {t("exportCsvBtn")}
          </button>
          <button
            type="button"
            className="label action solid"
            disabled={saving}
            onClick={handleSave}
            data-testid="erp-save-budgets-btn"
          >
            {saving ? t("studioSaving") : t("erpSaveBudgets")}
          </button>
        </div>
      </div>

      {savedNotice && <div className="hb-erp-banner ok">{savedNotice}</div>}
      {err && <div className="hb-erp-banner err">{err}</div>}

      <div className="hb-kpi-grid" style={{ marginBottom: 18 }}>
        <div>
          <span className="label">{lang === "ar" ? "ميزانية الإيرادات" : "Revenue Budget"}</span>
          <strong>{money(totalRevBudget)}</strong>
          <small>
            {t("erpActualYtd")}: {money(budgetReport?.totalRevenueActual || 0)}
          </small>
        </div>
        <div>
          <span className="label">{lang === "ar" ? "ميزانية المصروفات" : "Expense Budget"}</span>
          <strong>{money(totalExpBudget)}</strong>
          <small>
            {t("erpActualYtd")}: {money(budgetReport?.totalExpenseActual || 0)}
          </small>
        </div>
        <div>
          <span className="label">{lang === "ar" ? "الربح المخطط" : "Planned Net Profit"}</span>
          <strong>{money(plannedNet)}</strong>
          <small>
            {t("erpActualYtd")}: {money(budgetReport?.actualNetProfit || 0)}
          </small>
        </div>
      </div>

      <div className="hb-erp-table-wrap">
        <table className="hb-erp-table">
          <thead>
            <tr>
              <th>{t("erpAccount")}</th>
              <th>{t("erpAnnualTarget")}</th>
              <th>{t("erpActualYtd")}</th>
              <th>{t("erpVariance")}</th>
              <th>{t("erpUtilization")}</th>
              <th>{lang === "ar" ? "توزيع / تفاصيل" : "Plan"}</th>
            </tr>
          </thead>
          <tbody>
            {drafts.map((row) => {
              const variance =
                row.kind === "revenue"
                  ? row.actualYtd - row.annualTarget
                  : row.annualTarget - row.actualYtd;
              const pct =
                row.annualTarget > 0
                  ? Math.round((row.actualYtd / row.annualTarget) * 100)
                  : 0;
              const overBudget =
                row.kind === "expense" &&
                row.annualTarget > 0 &&
                row.actualYtd > row.annualTarget;
              const isOpen = expandedCode === row.accountCode;

              return (
                <React.Fragment key={row.accountCode}>
                  <tr className={overBudget ? "is-overbudget" : ""}>
                    <td>
                      <strong dir="ltr">{row.accountCode}</strong>{" "}
                      <span>{lang === "ar" ? row.accountNameAr : row.accountName}</span>
                      <small className="hb-erp-subcell">
                        {row.kind === "revenue"
                          ? lang === "ar"
                            ? "إيراد"
                            : "Revenue"
                          : lang === "ar"
                            ? "مصروف"
                            : "Expense"}
                      </small>
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="500"
                        dir="ltr"
                        className="hb-erp-inline-input"
                        value={row.annualTarget}
                        onChange={(e) =>
                          updateAnnualTarget(row.accountCode, e.target.value, "seasonal")
                        }
                      />
                    </td>
                    <td dir="ltr">
                      <strong>{money(row.actualYtd)}</strong>
                    </td>
                    <td dir="ltr">
                      <span className={variance >= 0 ? "is-positive" : "is-negative"}>
                        {variance >= 0 ? "+" : ""}
                        {money(variance)}
                      </span>
                    </td>
                    <td>
                      <div className="hb-erp-util">
                        <div className="hb-erp-util-track">
                          <span
                            className={overBudget ? "over" : row.kind}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <small dir="ltr">
                          {pct}%{" "}
                          {overBudget && (
                            <em className="hb-erp-warn-tag">
                              {t("erpOverBudgetAlert")}
                            </em>
                          )}
                        </small>
                      </div>
                    </td>
                    <td>
                      <div className="hb-erp-row-actions">
                        <button
                          type="button"
                          className="hb-erp-mini-btn"
                          onClick={() =>
                            updateAnnualTarget(row.accountCode, row.annualTarget, "even")
                          }
                        >
                          {t("erpDistributeEven")}
                        </button>
                        <button
                          type="button"
                          className="hb-erp-mini-btn"
                          onClick={() =>
                            updateAnnualTarget(row.accountCode, row.annualTarget, "seasonal")
                          }
                        >
                          {t("erpDistributeSeasonal")}
                        </button>
                        <button
                          type="button"
                          className="hb-erp-mini-btn primary"
                          onClick={() =>
                            setExpandedCode(isOpen ? null : row.accountCode)
                          }
                        >
                          {t("erpEditMonthly")}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="hb-erp-month-drawer">
                      <td colSpan={6}>
                        <div className="hb-erp-month-grid">
                          {monthNames.map((mLabel, mIdx) => (
                            <label key={mIdx}>
                              <span>{mLabel}</span>
                              <input
                                type="number"
                                min="0"
                                dir="ltr"
                                value={row.monthlyPlan[mIdx] || 0}
                                onChange={(e) =>
                                  updateMonthCell(row.accountCode, mIdx, e.target.value)
                                }
                              />
                              <small dir="ltr">
                                {lang === "ar" ? "فعلي" : "Act"}:{" "}
                                {money(row.monthlyActual[mIdx] || 0)}
                              </small>
                            </label>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
