import React, { useMemo, useState } from "react";
import { useI18n } from "../../i18n";
import { formatMoney } from "../../hotelEngine";
import {
  HOSPITALITY_DEPARTMENTS,
  PAYMENT_METHODS,
  buildAccountingCsv,
} from "../../accountingEngine";

export function TransactionsManager({
  kind,
  hotel,
  fiscalYear,
  settings,
  accounts,
  transactions,
  onCreate,
  onUpdate,
}) {
  const { lang, t } = useI18n();
  const isIncome = kind === "income";
  const currency = hotel?.currency || "SAR";
  const money = (v) => formatMoney(Math.round(Number(v) || 0), currency, lang);

  const ledgerAccounts = useMemo(
    () =>
      (accounts || []).filter((a) =>
        isIncome ? a.category === "revenue" : a.category === "expense",
      ),
    [accounts, isIncome],
  );
  const settlementAccounts = useMemo(
    () =>
      (accounts || []).filter((a) =>
        ["1000", "1010", "1100", "2000", "2100"].includes(a.code),
      ),
    [accounts],
  );

  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deptFilter, setDeptFilter] = useState("all");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const defaultDate = `${fiscalYear}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(
    Math.min(28, new Date().getDate()),
  ).padStart(2, "0")}`;

  const [form, setForm] = useState(() => ({
    txDate: defaultDate,
    dueDate: defaultDate,
    counterparty: "",
    description: "",
    accountCode: isIncome ? "4000" : "5000",
    paymentAccountCode: "1010",
    department: isIncome ? "rooms" : "housekeeping",
    reference: "",
    subtotal: "",
    vatPct: Number(hotel?.vatPct ?? 15),
    paymentMethod: "bank_transfer",
    status: isIncome ? "paid" : "paid",
    notes: "",
  }));

  const calcSubtotal = Math.max(0, Math.round(Number(form.subtotal) || 0));
  const calcVat = Math.round((calcSubtotal * (Number(form.vatPct) || 0)) / 100);
  const calcTotal = calcSubtotal + calcVat;
  const threshold = Number(settings?.expenseApprovalThreshold || 0);
  const willRequireApproval = !isIncome && threshold > 0 && calcTotal > threshold;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (transactions || []).filter((tx) => {
      if (tx.kind !== kind) return false;
      if (statusFilter !== "all" && tx.status !== statusFilter) return false;
      if (deptFilter !== "all" && tx.department !== deptFilter) return false;
      if (!q) return true;
      return (
        (tx.txNumber || "").toLowerCase().includes(q) ||
        (tx.counterparty || "").toLowerCase().includes(q) ||
        (tx.description || "").toLowerCase().includes(q) ||
        (tx.reference || "").toLowerCase().includes(q)
      );
    });
  }, [transactions, kind, statusFilter, deptFilter, search]);

  const totals = useMemo(() => {
    const active = filtered.filter((tx) => tx.status !== "voided");
    return {
      count: active.length,
      subtotal: active.reduce((s, tx) => s + (Number(tx.subtotal) || 0), 0),
      vat: active.reduce((s, tx) => s + (Number(tx.vatAmount) || 0), 0),
      total: active.reduce((s, tx) => s + (Number(tx.totalAmount) || 0), 0),
    };
  }, [filtered]);

  async function handleSubmit(e) {
    e.preventDefault();
    setErr("");
    if (!form.counterparty.trim() || !form.description.trim() || calcSubtotal <= 0) {
      setErr(
        lang === "ar"
          ? "يرجى إدخال اسم الجهة والوصف ومبلغ صحيح أكبر من صفر."
          : "Please enter counterparty, description, and a valid amount.",
      );
      return;
    }
    if (!isIncome && settings?.requireReceiptRef && !form.reference.trim()) {
      setErr(
        lang === "ar"
          ? "السياسة المالية تتطلب إدخال رقم الفاتورة / الإيصال للمصروفات."
          : "Accounting policy requires an invoice or receipt reference for expenses.",
      );
      return;
    }
    setSaving(true);
    try {
      await onCreate({
        ...form,
        kind,
        subtotal: calcSubtotal,
        vatPct: Number(form.vatPct) || 0,
      });
      setForm((prev) => ({
        ...prev,
        counterparty: "",
        description: "",
        reference: "",
        subtotal: "",
        notes: "",
      }));
      setShowForm(false);
    } catch (error) {
      setErr(error?.message || "Unable to save entry.");
    } finally {
      setSaving(false);
    }
  }

  function handleExportCsv() {
    const headers = [
      "Number",
      "Date",
      "Kind",
      "Counterparty",
      "Description",
      "Account",
      "Department",
      "Reference",
      "Subtotal",
      "VAT",
      "Total",
      "Status",
      "Reconciled",
    ];
    const rows = filtered.map((tx) => [
      tx.txNumber,
      tx.txDate,
      tx.kind,
      tx.counterparty,
      tx.description,
      tx.accountCode,
      tx.department,
      tx.reference || "",
      tx.subtotal,
      tx.vatAmount,
      tx.totalAmount,
      tx.status,
      tx.reconciled ? "Yes" : "No",
    ]);
    const csv = buildAccountingCsv(headers, rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${hotel.slug}-${kind}s-FY${fiscalYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function statusLabel(st) {
    if (st === "draft") return t("erpStatusDraft");
    if (st === "pending_approval") return t("erpStatusPending");
    if (st === "approved") return t("erpStatusApproved");
    if (st === "paid") return t("erpStatusPaid");
    if (st === "voided") return t("erpStatusVoided");
    return st;
  }

  const acctMap = useMemo(
    () => new Map((accounts || []).map((a) => [a.code, a])),
    [accounts],
  );

  return (
    <div className="hb-erp-section" data-testid={`erp-${kind}s-panel`}>
      <div className="hb-erp-toolbar">
        <div className="hb-erp-toolbar-left">
          <button
            type="button"
            className="label action solid"
            onClick={() => setShowForm((v) => !v)}
            data-testid={`erp-add-${kind}-toggle`}
          >
            {isIncome ? t("erpAddIncome") : t("erpAddExpense")}
          </button>
          <button type="button" className="label action" onClick={handleExportCsv}>
            {t("exportCsvBtn")}
          </button>
        </div>

        <div className="hb-erp-filters">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              lang === "ar" ? "بحث بالرقم أو الجهة أو البيان…" : "Search voucher, vendor, ref…"
            }
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">{t("filterAll")}</option>
            <option value="pending_approval">{t("erpStatusPending")}</option>
            <option value="approved">{t("erpStatusApproved")}</option>
            <option value="paid">{t("erpStatusPaid")}</option>
            <option value="voided">{t("erpStatusVoided")}</option>
          </select>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            <option value="all">{t("erpDepartment")}</option>
            {HOSPITALITY_DEPARTMENTS.map((d) => (
              <option key={d.id} value={d.id}>
                {lang === "ar" ? d.ar : d.en}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary strip */}
      <div className="hb-erp-strip-stats">
        <span>
          {lang === "ar" ? "عدد السندات" : "Vouchers"}: <strong>{totals.count}</strong>
        </span>
        <span>
          {t("erpSubtotal")}: <strong>{money(totals.subtotal)}</strong>
        </span>
        <span>
          {lang === "ar" ? "الضريبة" : "VAT"}: <strong>{money(totals.vat)}</strong>
        </span>
        <span>
          {t("erpTotalAmount")}: <strong>{money(totals.total)}</strong>
        </span>
      </div>

      {/* Add Transaction Form */}
      {showForm && (
        <form className="hb-share-box hb-erp-form" onSubmit={handleSubmit}>
          <div className="hb-section-bar">
            <span className="label">
              {isIncome ? t("erpAddIncome") : t("erpAddExpense")}
            </span>
            <button
              type="button"
              className="text"
              onClick={() => setShowForm(false)}
            >
              {t("actionCancel")}
            </button>
          </div>

          {!isIncome && threshold > 0 && (
            <p className="hb-erp-policy-hint">
              {t("erpThresholdNotice", { amount: money(threshold) })}
            </p>
          )}
          {err && (
            <p className="hb-erp-banner err" role="alert">
              {err}
            </p>
          )}

          <div className="hb-form-grid">
            <label>
              <span>{t("erpCounterparty")}</span>
              <input
                required
                value={form.counterparty}
                onChange={(e) =>
                  setForm({ ...form, counterparty: e.target.value })
                }
                placeholder={
                  isIncome
                    ? lang === "ar"
                      ? "شركة / نزيل / وكالة سياحية"
                      : "Guest / Corporate Client"
                    : lang === "ar"
                      ? "اسم المورد أو مزود الخدمة"
                      : "Vendor or Supplier Name"
                }
              />
            </label>
            <label>
              <span>{t("erpDescription")}</span>
              <input
                required
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder={
                  isIncome
                    ? lang === "ar"
                      ? "حجز فعالية خاصة / ضيافة"
                      : "Private event / stay settlement"
                    : lang === "ar"
                      ? "توريد بياضات / صيانة تكييف"
                      : "Linens supply / HVAC maintenance"
                }
              />
            </label>
            <label>
              <span>{t("erpAccount")}</span>
              <select
                value={form.accountCode}
                onChange={(e) =>
                  setForm({ ...form, accountCode: e.target.value })
                }
              >
                {ledgerAccounts.map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.code} — {lang === "ar" ? a.nameAr : a.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>{t("erpPaymentAccount")}</span>
              <select
                value={form.paymentAccountCode}
                onChange={(e) =>
                  setForm({ ...form, paymentAccountCode: e.target.value })
                }
              >
                {settlementAccounts.map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.code} — {lang === "ar" ? a.nameAr : a.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>{t("erpDepartment")}</span>
              <select
                value={form.department}
                onChange={(e) =>
                  setForm({ ...form, department: e.target.value })
                }
              >
                {HOSPITALITY_DEPARTMENTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {lang === "ar" ? d.ar : d.en}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>{t("erpPaymentMethod")}</span>
              <select
                value={form.paymentMethod}
                onChange={(e) =>
                  setForm({ ...form, paymentMethod: e.target.value })
                }
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.id} value={pm.id}>
                    {lang === "ar" ? pm.ar : pm.en}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>{t("erpDate")}</span>
              <input
                type="date"
                dir="ltr"
                required
                value={form.txDate}
                onChange={(e) => setForm({ ...form, txDate: e.target.value })}
              />
            </label>
            <label>
              <span>{t("erpReference")}</span>
              <input
                dir="ltr"
                required={!isIncome && Boolean(settings?.requireReceiptRef)}
                value={form.reference}
                onChange={(e) =>
                  setForm({ ...form, reference: e.target.value })
                }
                placeholder="INV-2026-0092"
              />
            </label>
            <label>
              <span>
                {t("erpSubtotal")} ({currency})
              </span>
              <input
                type="number"
                min="1"
                step="1"
                dir="ltr"
                required
                value={form.subtotal}
                onChange={(e) => setForm({ ...form, subtotal: e.target.value })}
              />
            </label>
            <label>
              <span>{t("erpVatPct")}</span>
              <input
                type="number"
                min="0"
                max="30"
                step="0.5"
                dir="ltr"
                value={form.vatPct}
                onChange={(e) => setForm({ ...form, vatPct: e.target.value })}
              />
            </label>
          </div>

          <div className="hb-erp-form-footer">
            <div className="hb-erp-calc-preview">
              <span>
                {t("erpSubtotal")}: <strong>{money(calcSubtotal)}</strong>
              </span>
              <span>
                {lang === "ar" ? "الضريبة" : "VAT"}: <strong>{money(calcVat)}</strong>
              </span>
              <span>
                {t("erpTotalAmount")}: <strong>{money(calcTotal)}</strong>
              </span>
              {willRequireApproval && (
                <em className="hb-erp-warn-tag">{t("erpStatusPending")}</em>
              )}
            </div>
            <button
              type="submit"
              className="label action solid"
              disabled={saving}
              data-testid={`erp-submit-${kind}-btn`}
            >
              {saving ? t("studioSaving") : t("erpSaveEntry")}
            </button>
          </div>
        </form>
      )}

      {/* Transactions Ledger Table */}
      <div className="hb-erp-table-wrap">
        <table className="hb-erp-table">
          <thead>
            <tr>
              <th>{t("erpReference")}</th>
              <th>{t("erpDate")}</th>
              <th>{t("erpCounterparty")}</th>
              <th>{t("erpAccount")}</th>
              <th>{t("erpTotalAmount")}</th>
              <th>{lang === "ar" ? "الحالة" : "Status"}</th>
              <th>{lang === "ar" ? "إجراءات" : "Actions"}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 40).map((tx) => {
              const acc = acctMap.get(tx.accountCode);
              return (
                <tr key={tx.id} className={tx.status === "voided" ? "is-voided" : ""}>
                  <td dir="ltr">
                    <strong>{tx.txNumber}</strong>
                    {tx.reference && <small className="hb-erp-subcell">{tx.reference}</small>}
                  </td>
                  <td dir="ltr">{tx.txDate}</td>
                  <td>
                    <strong>{tx.counterparty}</strong>
                    <small className="hb-erp-subcell">{tx.description}</small>
                  </td>
                  <td>
                    <span dir="ltr">{tx.accountCode}</span>{" "}
                    <small className="hb-erp-subcell">
                      {acc ? (lang === "ar" ? acc.nameAr : acc.name) : tx.department}
                    </small>
                  </td>
                  <td dir="ltr">
                    <strong>{money(tx.totalAmount)}</strong>
                    {tx.vatAmount > 0 && (
                      <small className="hb-erp-subcell">
                        VAT {money(tx.vatAmount)}
                      </small>
                    )}
                  </td>
                  <td>
                    <span className={`hb-erp-status st-${tx.status}`}>
                      {statusLabel(tx.status)}
                    </span>
                    {tx.reconciled && (
                      <small className="hb-erp-reconciled">
                        {t("erpReconciledTag")}
                      </small>
                    )}
                  </td>
                  <td>
                    <div className="hb-erp-row-actions">
                      {tx.status === "pending_approval" && (
                        <button
                          type="button"
                          className="hb-erp-mini-btn primary"
                          onClick={() => onUpdate(tx.id, { status: "approved" })}
                        >
                          {t("erpApproveBtn")}
                        </button>
                      )}
                      {(tx.status === "approved" || tx.status === "draft") && (
                        <button
                          type="button"
                          className="hb-erp-mini-btn primary"
                          onClick={() => onUpdate(tx.id, { status: "paid" })}
                        >
                          {t("erpMarkPaidBtn")}
                        </button>
                      )}
                      {tx.status === "paid" && !tx.reconciled && (
                        <button
                          type="button"
                          className="hb-erp-mini-btn"
                          onClick={() => onUpdate(tx.id, { reconciled: true })}
                        >
                          {t("erpReconcileBtn")}
                        </button>
                      )}
                      {tx.status !== "voided" && (
                        <button
                          type="button"
                          className="hb-erp-mini-btn danger"
                          onClick={() => onUpdate(tx.id, { status: "voided" })}
                        >
                          {t("erpVoidBtn")}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
