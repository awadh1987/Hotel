import React, { useMemo, useState } from "react";
import { useI18n } from "../../i18n";
import { formatMoney } from "../../hotelEngine";
import {
  HOSPITALITY_DEPARTMENTS,
  validateJournalLines,
} from "../../accountingEngine";

export function GeneralLedgerTab({
  hotel,
  fiscalYear,
  accounts,
  journalEntries,
  onAddAccount,
  onPostJournal,
  onVoidJournal,
}) {
  const { lang, t } = useI18n();
  const currency = hotel?.currency || "SAR";
  const money = (v) => formatMoney(Math.round(Number(v) || 0), currency, lang);

  const [view, setView] = useState("journals"); // journals | coa
  const [showJournalForm, setShowJournalForm] = useState(false);
  const [showAcctForm, setShowAcctForm] = useState(false);
  const [expandedJe, setExpandedJe] = useState(null);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  const defaultDate = `${fiscalYear}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(
    Math.min(28, new Date().getDate()),
  ).padStart(2, "0")}`;

  const [jeForm, setJeForm] = useState({
    entryDate: defaultDate,
    reference: "",
    description: "",
    lines: [
      { accountCode: "1010", debit: 1000, credit: 0, memo: "" },
      { accountCode: "4000", debit: 0, credit: 1000, memo: "" },
    ],
  });

  const [acctForm, setAcctForm] = useState({
    code: "",
    name: "",
    nameAr: "",
    category: "expense",
    department: "admin",
  });

  const balanceCheck = useMemo(
    () => validateJournalLines(jeForm.lines),
    [jeForm.lines],
  );

  const acctMap = useMemo(
    () => new Map((accounts || []).map((a) => [a.code, a])),
    [accounts],
  );

  function updateLine(idx, patch) {
    setJeForm((prev) => ({
      ...prev,
      lines: prev.lines.map((l, i) => (i === idx ? { ...l, ...patch } : l)),
    }));
  }

  function addLine() {
    setJeForm((prev) => ({
      ...prev,
      lines: [
        ...prev.lines,
        { accountCode: accounts?.[0]?.code || "1010", debit: 0, credit: 0, memo: "" },
      ],
    }));
  }

  function removeLine(idx) {
    if (jeForm.lines.length <= 2) return;
    setJeForm((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== idx),
    }));
  }

  async function handlePostJournal(e) {
    e.preventDefault();
    setErr("");
    if (!balanceCheck.valid) {
      setErr(balanceCheck.error || "Journal entry is out of balance.");
      return;
    }
    setSaving(true);
    try {
      await onPostJournal(jeForm);
      setJeForm({
        entryDate: defaultDate,
        reference: "",
        description: "",
        lines: [
          { accountCode: "1010", debit: 0, credit: 0, memo: "" },
          { accountCode: "4000", debit: 0, credit: 0, memo: "" },
        ],
      });
      setShowJournalForm(false);
    } catch (error) {
      setErr(error?.message || "Unable to post journal entry.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddAccount(e) {
    e.preventDefault();
    setErr("");
    setSaving(true);
    try {
      await onAddAccount(acctForm);
      setAcctForm({
        code: "",
        name: "",
        nameAr: "",
        category: "expense",
        department: "admin",
      });
      setShowAcctForm(false);
    } catch (error) {
      setErr(error?.message || "Unable to create ledger account.");
    } finally {
      setSaving(false);
    }
  }

  const categoryLabels = {
    asset: lang === "ar" ? "الأصول" : "Assets",
    liability: lang === "ar" ? "الالتزامات" : "Liabilities",
    equity: lang === "ar" ? "حقوق الملكية" : "Equity",
    revenue: lang === "ar" ? "الإيرادات" : "Revenue",
    expense: lang === "ar" ? "المصروفات" : "Expenses",
  };

  return (
    <div className="hb-erp-section" data-testid="erp-ledger-panel">
      <div className="hb-erp-toolbar">
        <div className="hb-filter-tabs" role="tablist">
          <button
            type="button"
            aria-pressed={view === "journals"}
            onClick={() => setView("journals")}
          >
            {t("erpJournalLedgerTitle")} ({journalEntries?.length || 0})
          </button>
          <button
            type="button"
            aria-pressed={view === "coa"}
            onClick={() => setView("coa")}
          >
            {t("erpCoaTitle")} ({accounts?.length || 0})
          </button>
        </div>

        <div className="hb-erp-toolbar-left">
          {view === "journals" ? (
            <button
              type="button"
              className="label action solid"
              onClick={() => setShowJournalForm((v) => !v)}
              data-testid="erp-new-journal-btn"
            >
              + {t("erpManualJournalTitle")}
            </button>
          ) : (
            <button
              type="button"
              className="label action solid"
              onClick={() => setShowAcctForm((v) => !v)}
              data-testid="erp-new-account-btn"
            >
              {t("erpAddAccount")}
            </button>
          )}
        </div>
      </div>

      {err && (
        <div className="hb-erp-banner err" role="alert">
          {err}
        </div>
      )}

      {/* Manual Double-Entry Journal Builder */}
      {view === "journals" && showJournalForm && (
        <form className="hb-share-box hb-erp-form" onSubmit={handlePostJournal}>
          <div className="hb-section-bar">
            <span className="label">{t("erpManualJournalTitle")}</span>
            <span
              className={`hb-erp-balance-pill ${
                balanceCheck.valid ? "ok" : "err"
              }`}
            >
              {balanceCheck.valid
                ? t("erpBalancedBadge")
                : `${t("erpUnbalancedBadge")} (Δ ${money(
                    Math.abs(balanceCheck.totalDebit - balanceCheck.totalCredit),
                  )})`}
            </span>
          </div>

          <div className="hb-form-grid" style={{ marginBottom: 14 }}>
            <label>
              <span>{t("erpDate")}</span>
              <input
                type="date"
                dir="ltr"
                required
                value={jeForm.entryDate}
                onChange={(e) =>
                  setJeForm({ ...jeForm, entryDate: e.target.value })
                }
              />
            </label>
            <label>
              <span>{t("erpReference")}</span>
              <input
                dir="ltr"
                value={jeForm.reference}
                onChange={(e) =>
                  setJeForm({ ...jeForm, reference: e.target.value })
                }
                placeholder="ADJ-2026-01"
              />
            </label>
            <label className="hb-span-2">
              <span>{t("erpDescription")}</span>
              <input
                required
                value={jeForm.description}
                onChange={(e) =>
                  setJeForm({ ...jeForm, description: e.target.value })
                }
                placeholder={
                  lang === "ar"
                    ? "قيد تسوية شهرية / إهلاك أصول فندقية"
                    : "Monthly depreciation or accrual adjustment"
                }
              />
            </label>
          </div>

          <div className="hb-erp-je-lines">
            {jeForm.lines.map((line, idx) => (
              <div key={idx} className="hb-erp-je-line-row">
                <select
                  value={line.accountCode}
                  onChange={(e) =>
                    updateLine(idx, { accountCode: e.target.value })
                  }
                >
                  {(accounts || []).map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.code} — {lang === "ar" ? a.nameAr : a.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  step="1"
                  dir="ltr"
                  placeholder={t("erpDebit")}
                  value={line.debit}
                  onChange={(e) =>
                    updateLine(idx, {
                      debit: Number(e.target.value) || 0,
                      credit: Number(e.target.value) > 0 ? 0 : line.credit,
                    })
                  }
                />
                <input
                  type="number"
                  min="0"
                  step="1"
                  dir="ltr"
                  placeholder={t("erpCredit")}
                  value={line.credit}
                  onChange={(e) =>
                    updateLine(idx, {
                      credit: Number(e.target.value) || 0,
                      debit: Number(e.target.value) > 0 ? 0 : line.debit,
                    })
                  }
                />
                <input
                  placeholder={lang === "ar" ? "بيان السطر" : "Line memo"}
                  value={line.memo || ""}
                  onChange={(e) => updateLine(idx, { memo: e.target.value })}
                />
                <button
                  type="button"
                  className="text"
                  disabled={jeForm.lines.length <= 2}
                  onClick={() => removeLine(idx)}
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="hb-erp-form-footer">
            <div className="hb-erp-calc-preview">
              <button type="button" className="label action" onClick={addLine}>
                {t("erpAddLine")}
              </button>
              <span>
                {t("erpDebit")}: <strong>{money(balanceCheck.totalDebit)}</strong>
              </span>
              <span>
                {t("erpCredit")}: <strong>{money(balanceCheck.totalCredit)}</strong>
              </span>
            </div>
            <button
              type="submit"
              className="label action solid"
              disabled={!balanceCheck.valid || saving}
              data-testid="erp-post-journal-btn"
            >
              {saving ? t("studioSaving") : t("erpPostJournalBtn")}
            </button>
          </div>
        </form>
      )}

      {/* Add Custom Account Form */}
      {view === "coa" && showAcctForm && (
        <form className="hb-share-box hb-erp-form" onSubmit={handleAddAccount}>
          <span className="label">{t("erpAddAccount")}</span>
          <div className="hb-form-grid" style={{ marginTop: 12 }}>
            <label>
              <span>{t("erpAccountCode")}</span>
              <input
                dir="ltr"
                required
                pattern="[0-9]{4,6}"
                placeholder="6600"
                value={acctForm.code}
                onChange={(e) => setAcctForm({ ...acctForm, code: e.target.value })}
              />
            </label>
            <label>
              <span>{t("erpAccountCategory")}</span>
              <select
                value={acctForm.category}
                onChange={(e) =>
                  setAcctForm({ ...acctForm, category: e.target.value })
                }
              >
                {Object.entries(categoryLabels).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>{t("erpAccountNameAr")}</span>
              <input
                required
                value={acctForm.nameAr}
                onChange={(e) =>
                  setAcctForm({ ...acctForm, nameAr: e.target.value })
                }
                placeholder="مصروفات الاستدامة والطاقة النظيفة"
              />
            </label>
            <label>
              <span>{t("erpAccountNameEn")}</span>
              <input
                dir="ltr"
                required
                value={acctForm.name}
                onChange={(e) => setAcctForm({ ...acctForm, name: e.target.value })}
                placeholder="Sustainability & Solar Operations"
              />
            </label>
            <label>
              <span>{t("erpDepartment")}</span>
              <select
                value={acctForm.department}
                onChange={(e) =>
                  setAcctForm({ ...acctForm, department: e.target.value })
                }
              >
                {HOSPITALITY_DEPARTMENTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {lang === "ar" ? d.ar : d.en}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="hb-erp-form-footer">
            <span />
            <button type="submit" className="label action solid" disabled={saving}>
              {saving ? t("studioSaving") : t("erpAddAccount")}
            </button>
          </div>
        </form>
      )}

      {/* Journals List or COA Table */}
      {view === "journals" ? (
        <div className="hb-erp-table-wrap">
          <table className="hb-erp-table">
            <thead>
              <tr>
                <th>#</th>
                <th>{t("erpDate")}</th>
                <th>{t("erpDescription")}</th>
                <th>{t("erpDebit")}</th>
                <th>{t("erpCredit")}</th>
                <th>{lang === "ar" ? "الحالة" : "Status"}</th>
                <th>{lang === "ar" ? "إجراء" : "Action"}</th>
              </tr>
            </thead>
            <tbody>
              {(journalEntries || []).slice(0, 45).map((je) => {
                const isOpen = expandedJe === je.id;
                return (
                  <React.Fragment key={je.id || je.entryNumber}>
                    <tr className={je.status === "voided" ? "is-voided" : ""}>
                      <td dir="ltr">
                        <strong>{je.entryNumber}</strong>
                        {je.reference && (
                          <small className="hb-erp-subcell">{je.reference}</small>
                        )}
                      </td>
                      <td dir="ltr">{je.entryDate}</td>
                      <td>
                        <strong>
                          {lang === "ar"
                            ? je.descriptionAr || je.description
                            : je.description}
                        </strong>
                        <small className="hb-erp-subcell">{je.sourceType}</small>
                      </td>
                      <td dir="ltr">{money(je.totalDebit)}</td>
                      <td dir="ltr">{money(je.totalCredit)}</td>
                      <td>
                        <span className={`hb-erp-status st-${je.status}`}>
                          {je.status}
                        </span>
                      </td>
                      <td>
                        <div className="hb-erp-row-actions">
                          <button
                            type="button"
                            className="hb-erp-mini-btn"
                            onClick={() => setExpandedJe(isOpen ? null : je.id)}
                          >
                            {isOpen
                              ? lang === "ar"
                                ? "إخفاء"
                                : "Hide"
                              : lang === "ar"
                                ? "الأسطر"
                                : "Lines"}
                          </button>
                          {je.status === "posted" && (
                            <button
                              type="button"
                              className="hb-erp-mini-btn danger"
                              onClick={() => onVoidJournal(je.id)}
                            >
                              {t("erpVoidBtn")}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="hb-erp-month-drawer">
                        <td colSpan={7}>
                          <table className="hb-erp-subtable">
                            <thead>
                              <tr>
                                <th>{t("erpAccount")}</th>
                                <th>{t("erpDescription")}</th>
                                <th>{t("erpDebit")}</th>
                                <th>{t("erpCredit")}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(je.lines || []).map((l, idx) => {
                                const acc = acctMap.get(l.accountCode);
                                return (
                                  <tr key={idx}>
                                    <td>
                                      <strong dir="ltr">{l.accountCode}</strong>{" "}
                                      {acc
                                        ? lang === "ar"
                                          ? acc.nameAr
                                          : acc.name
                                        : ""}
                                    </td>
                                    <td>{l.memo || "—"}</td>
                                    <td dir="ltr">
                                      {l.debit > 0 ? money(l.debit) : "—"}
                                    </td>
                                    <td dir="ltr">
                                      {l.credit > 0 ? money(l.credit) : "—"}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="hb-erp-table-wrap">
          <table className="hb-erp-table">
            <thead>
              <tr>
                <th>{t("erpAccountCode")}</th>
                <th>{t("erpAccountNameAr")}</th>
                <th>{t("erpAccountNameEn")}</th>
                <th>{t("erpAccountCategory")}</th>
                <th>{t("erpDepartment")}</th>
              </tr>
            </thead>
            <tbody>
              {(accounts || []).map((acc) => (
                <tr key={acc.code}>
                  <td dir="ltr">
                    <strong>{acc.code}</strong>
                  </td>
                  <td>{acc.nameAr}</td>
                  <td dir="ltr">{acc.name}</td>
                  <td>{categoryLabels[acc.category] || acc.category}</td>
                  <td>{acc.department}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
