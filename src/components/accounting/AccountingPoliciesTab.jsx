import React, { useEffect, useState } from "react";
import { useI18n } from "../../i18n";
import { MONTH_LABELS_AR, MONTH_LABELS_EN } from "../../accountingEngine";

export function AccountingPoliciesTab({
  hotel,
  fiscalYear,
  settings,
  periods,
  onSaveSettings,
  onTogglePeriod,
}) {
  const { lang, t } = useI18n();
  const monthNames = lang === "ar" ? MONTH_LABELS_AR : MONTH_LABELS_EN;
  const [draft, setDraft] = useState(settings || {});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    setDraft(settings || {});
  }, [settings]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setNotice("");
    setErr("");
    try {
      await onSaveSettings(draft);
      setNotice(
        lang === "ar"
          ? "تم حفظ الإعدادات والسياسات المحاسبية بنجاح."
          : "Accounting policies & fiscal settings saved.",
      );
    } catch (error) {
      setErr(error?.message || "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="hb-erp-section" data-testid="erp-policies-panel">
      <form className="hb-share-box hb-erp-form" onSubmit={handleSubmit}>
        <div className="hb-section-bar">
          <span className="label">{t("erpPolicySettingsTitle")}</span>
          <button
            type="submit"
            className="label action solid"
            disabled={saving}
            data-testid="erp-save-policies-btn"
          >
            {saving ? t("studioSaving") : t("erpSavePoliciesBtn")}
          </button>
        </div>

        {notice && <div className="hb-erp-banner ok">{notice}</div>}
        {err && <div className="hb-erp-banner err">{err}</div>}

        <div className="hb-form-grid" style={{ marginTop: 14 }}>
          <label>
            <span>{t("erpAccountingMethod")}</span>
            <select
              value={draft.accountingMethod || "accrual"}
              onChange={(e) =>
                setDraft({ ...draft, accountingMethod: e.target.value })
              }
            >
              <option value="accrual">{t("erpMethodAccrual")}</option>
              <option value="cash">{t("erpMethodCash")}</option>
            </select>
          </label>

          <label>
            <span>{t("erpTaxRegime")}</span>
            <select
              value={draft.taxRegime || "vat_standard"}
              onChange={(e) =>
                setDraft({ ...draft, taxRegime: e.target.value })
              }
            >
              <option value="vat_standard">{t("erpTaxStandard")}</option>
              <option value="vat_inclusive">{t("erpTaxInclusive")}</option>
              <option value="tax_exempt">{t("erpTaxExempt")}</option>
            </select>
          </label>

          <label>
            <span>{t("erpTrnLabel")}</span>
            <input
              dir="ltr"
              value={draft.taxRegistrationNumber || ""}
              onChange={(e) =>
                setDraft({ ...draft, taxRegistrationNumber: e.target.value })
              }
              placeholder="310482910400003"
            />
          </label>

          <label>
            <span>{t("erpRevTriggerLabel")}</span>
            <select
              value={draft.revenueRecognitionTrigger || "on_confirmation"}
              onChange={(e) =>
                setDraft({ ...draft, revenueRecognitionTrigger: e.target.value })
              }
            >
              <option value="on_confirmation">{t("erpTriggerConfirm")}</option>
              <option value="on_check_in">{t("erpTriggerCheckIn")}</option>
              <option value="on_payment">{t("erpTriggerPayment")}</option>
            </select>
          </label>

          <label>
            <span>
              {t("erpApprovalThresholdLabel")} ({hotel?.currency || "SAR"})
            </span>
            <input
              type="number"
              min="0"
              dir="ltr"
              value={draft.expenseApprovalThreshold ?? 5000}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  expenseApprovalThreshold: Number(e.target.value) || 0,
                })
              }
            />
          </label>

          <label>
            <span>{t("erpDepreciationLabel")}</span>
            <select
              value={draft.depreciationMethod || "straight_line"}
              onChange={(e) =>
                setDraft({ ...draft, depreciationMethod: e.target.value })
              }
            >
              <option value="straight_line">
                {lang === "ar" ? "القسط الثابت (Straight-Line)" : "Straight-Line"}
              </option>
              <option value="declining_balance">
                {lang === "ar"
                  ? "القسط المتناقص (Declining Balance)"
                  : "Declining Balance"}
              </option>
            </select>
          </label>

          <label>
            <span>{t("erpLockDateLabel")}</span>
            <input
              type="date"
              dir="ltr"
              value={draft.lockPeriodBeforeDate || ""}
              onChange={(e) =>
                setDraft({ ...draft, lockPeriodBeforeDate: e.target.value })
              }
            />
          </label>

          <label>
            <span>{lang === "ar" ? "شهر بداية السنة المالية" : "Fiscal Year Start Month"}</span>
            <select
              value={draft.fiscalYearStartMonth || 1}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  fiscalYearStartMonth: Number(e.target.value) || 1,
                })
              }
            >
              {monthNames.map((m, idx) => (
                <option key={idx} value={idx + 1}>
                  {idx + 1} — {m}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div style={{ marginTop: 12 }}>
          <label className="hb-checkbox-row">
            <input
              type="checkbox"
              checked={draft.autoPostBookings !== false}
              onChange={(e) =>
                setDraft({ ...draft, autoPostBookings: e.target.checked })
              }
            />
            <span>{t("erpAutoPostLabel")}</span>
          </label>
          <label className="hb-checkbox-row" style={{ borderTop: 0 }}>
            <input
              type="checkbox"
              checked={draft.requireReceiptRef !== false}
              onChange={(e) =>
                setDraft({ ...draft, requireReceiptRef: e.target.checked })
              }
            />
            <span>{t("erpRequireRefLabel")}</span>
          </label>
        </div>

        <div className="hb-form-grid" style={{ marginTop: 12 }}>
          <label>
            <span>{lang === "ar" ? "السياسة المحاسبية (عربي)" : "Accounting Policy Notes (AR)"}</span>
            <textarea
              rows={3}
              value={draft.policyNotesAr || ""}
              onChange={(e) =>
                setDraft({ ...draft, policyNotesAr: e.target.value })
              }
            />
          </label>
          <label>
            <span>{lang === "ar" ? "السياسة المحاسبية (EN)" : "Accounting Policy Notes (EN)"}</span>
            <textarea
              rows={3}
              dir="ltr"
              value={draft.policyNotes || ""}
              onChange={(e) =>
                setDraft({ ...draft, policyNotes: e.target.value })
              }
            />
          </label>
        </div>
      </form>

      {/* 12-Month Fiscal Period Closing Grid */}
      <section className="hb-share-box">
        <span className="label">
          {t("erpFiscalPeriodsTitle")} — FY {fiscalYear}
        </span>
        <div className="hb-erp-periods-grid">
          {(periods || []).map((p) => {
            const isClosed = p.status === "closed";
            return (
              <div
                key={p.month}
                className={`hb-erp-period-card ${isClosed ? "closed" : "open"}`}
              >
                <div>
                  <span className="label" dir="ltr">
                    {fiscalYear}-{String(p.month).padStart(2, "0")}
                  </span>
                  <strong>{monthNames[p.month - 1]}</strong>
                  <small>{isClosed ? t("erpPeriodClosed") : t("erpPeriodOpen")}</small>
                </div>
                <button
                  type="button"
                  className={`hb-erp-mini-btn ${isClosed ? "" : "primary"}`}
                  onClick={() =>
                    onTogglePeriod(p.month, isClosed ? "open" : "closed")
                  }
                >
                  {isClosed ? t("erpReopenPeriodBtn") : t("erpClosePeriodBtn")}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
