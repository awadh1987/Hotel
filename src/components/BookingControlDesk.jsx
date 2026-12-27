import React, { useMemo, useState } from "react";
import { useI18n } from "../i18n";
import { escapeCsvCell, formatMoney } from "../hotelEngine";
import { HoldCountdown } from "../ui";

export function BookingControlDesk({
  draft,
  bookings = [],
  analytics,
  loading,
  onStatusChange,
  onUpdateDetails,
  onExtendHold,
  onSweepExpired,
}) {
  const { lang, t } = useI18n();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [extendHoursMap, setExtendHoursMap] = useState({});
  const [extendReasonMap, setExtendReasonMap] = useState({});
  const [notesMap, setNotesMap] = useState({});
  const [deskNotice, setDeskNotice] = useState(null);

  const kpis = useMemo(() => {
    if (analytics) return analytics;
    const active = bookings.filter(
      (b) => b.status !== "cancelled" && b.status !== "expired",
    );
    const revenue = active.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);
    const vatCollected = active.reduce((s, b) => s + (Number(b.vatAmount) || 0), 0);
    const nightsTotal = active.reduce((s, b) => s + (Number(b.nights) || 1), 0);
    return {
      totalBookings: bookings.length,
      activeCount: active.length,
      pendingHoldCount: bookings.filter((b) => b.status === "pending_hold").length,
      revenue,
      paidRevenue: 0,
      vatCollected,
      adr: nightsTotal > 0 ? Math.round(revenue / nightsTotal) : 0,
      avgNights: active.length
        ? Number((nightsTotal / active.length).toFixed(1))
        : 0,
    };
  }, [analytics, bookings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) => {
      if (filter === "pending_hold" && b.status !== "pending_hold") return false;
      if (filter === "confirmed" && b.status !== "confirmed") return false;
      if (filter === "checked_in" && b.status !== "checked_in") return false;
      if (
        filter === "closed" &&
        b.status !== "cancelled" &&
        b.status !== "expired" &&
        b.status !== "completed"
      )
        return false;
      if (!q) return true;
      return (
        (b.confirmationCode || "").toLowerCase().includes(q) ||
        (b.invoiceNumber || "").toLowerCase().includes(q) ||
        (b.guestName || "").toLowerCase().includes(q) ||
        (b.guestEmail || "").toLowerCase().includes(q) ||
        (b.roomName || "").toLowerCase().includes(q)
      );
    });
  }, [bookings, filter, query]);

  function statusText(status) {
    if (status === "pending_hold") return t("statusPendingHold");
    if (status === "expired") return t("statusExpired");
    if (status === "checked_in") return t("statusCheckedIn");
    if (status === "completed") return t("statusCompleted");
    if (status === "cancelled") return t("statusCancelled");
    return t("statusConfirmed");
  }

  async function runExtend(booking, hours) {
    setBusyId(booking.id);
    setDeskNotice(null);
    try {
      const reason = extendReasonMap[booking.id] || "";
      await onExtendHold(booking, hours, reason);
      setExtendReasonMap((prev) => ({ ...prev, [booking.id]: "" }));
      setDeskNotice({
        type: "ok",
        text:
          lang === "ar"
            ? `تم تمديد الحجز المؤقت ${booking.confirmationCode} بمقدار +${hours} ساعة.`
            : `Extended temporary hold ${booking.confirmationCode} by +${hours}h.`,
      });
    } catch (err) {
      setDeskNotice({
        type: "error",
        text: err?.message || "Failed to extend hold.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function runPatch(booking, patch) {
    setBusyId(booking.id);
    setDeskNotice(null);
    try {
      await onUpdateDetails(booking, patch);
    } catch (err) {
      setDeskNotice({
        type: "error",
        text: err?.message || "Failed to update reservation.",
      });
    } finally {
      setBusyId(null);
    }
  }

  function exportCsv() {
    const headers = [
      "ConfirmationCode",
      "InvoiceNumber",
      "Status",
      "BookingType",
      "PaymentStatus",
      "Room",
      "CheckIn",
      "CheckOut",
      "Nights",
      "GuestName",
      "GuestEmail",
      "GuestPhone",
      "Currency",
      "TotalAmount",
      "VatAmount",
      "HoldExpiresAt",
      "Extensions",
      "AdminNotes",
    ];
    const lines = [headers.join(",")];
    for (const b of filtered) {
      lines.push(
        [
          b.confirmationCode,
          b.invoiceNumber || "",
          b.status,
          b.bookingType || "confirmed",
          b.paymentStatus || "unpaid",
          b.roomName,
          b.checkIn,
          b.checkOut,
          b.nights,
          b.guestName,
          b.guestEmail,
          b.guestPhone || "",
          b.currency,
          b.totalAmount,
          b.vatAmount || 0,
          b.holdExpiresAtIso || "",
          b.holdExtendedCount || 0,
          b.adminNotes || "",
        ]
          .map(escapeCsvCell)
          .join(","),
      );
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${draft.slug}-bookings.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const maxExt = Number(draft.maxHoldExtensions ?? 3);

  return (
    <div className="hb-bookings-desk" data-testid="booking-control-desk">
      <div className="hb-kpi-grid">
        <div>
          <span className="label">{t("kpiTotalBookings")}</span>
          <strong>{kpis.totalBookings}</strong>
        </div>
        <div>
          <span className="label">{t("kpiPendingHolds")}</span>
          <strong>{kpis.pendingHoldCount ?? 0}</strong>
        </div>
        <div>
          <span className="label">{t("kpiActiveStays")}</span>
          <strong>{kpis.activeCount}</strong>
        </div>
        <div>
          <span className="label">{t("kpiRevenue")}</span>
          <strong>{formatMoney(kpis.revenue, draft.currency, lang)}</strong>
        </div>
        <div>
          <span className="label">{t("kpiPaidRevenue")}</span>
          <strong>{formatMoney(kpis.paidRevenue || 0, draft.currency, lang)}</strong>
        </div>
        <div>
          <span className="label">{t("kpiAdr")}</span>
          <strong>{formatMoney(kpis.adr || 0, draft.currency, lang)}</strong>
        </div>
      </div>

      {deskNotice && (
        <div
          className={`hb-alert ${
            deskNotice.type === "error" ? "hb-alert-error" : "hb-alert-ok"
          }`}
          role="status"
        >
          <span>{deskNotice.text}</span>
        </div>
      )}

      <div className="hb-desk-toolbar">
        <div className="hb-filter-tabs" role="group">
          {[
            ["all", t("filterAll")],
            ["pending_hold", t("filterTempHolds")],
            ["confirmed", t("filterConfirmed")],
            ["checked_in", t("filterCheckedIn")],
            ["closed", t("filterClosed")],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="hb-desk-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchBookingsPlaceholder")}
        />

        <div className="hb-desk-actions">
          <button
            type="button"
            className="label action"
            style={{ marginTop: 0, minHeight: 38, padding: "7px 14px" }}
            onClick={onSweepExpired}
          >
            {t("sweepExpiredBtn")}
          </button>
          <button
            type="button"
            className="label action"
            style={{ marginTop: 0, minHeight: 38, padding: "7px 14px" }}
            onClick={exportCsv}
            disabled={filtered.length === 0}
          >
            ↓ {t("exportCsvBtn")}
          </button>
        </div>
      </div>

      {loading ? (
        <p>{t("lookupSearching")}</p>
      ) : filtered.length === 0 ? (
        <div className="hb-empty-desk">
          <p>{t("noMatch")}</p>
        </div>
      ) : (
        <div className="hb-bookings-list">
          {filtered.map((b) => {
            const isTemp = b.status === "pending_hold" || b.status === "expired";
            const canExtendMore =
              isTemp && (b.holdExtendedCount || 0) < maxExt;
            const customHours = extendHoursMap[b.id] ?? 12;
            const noteVal =
              notesMap[b.id] !== undefined ? notesMap[b.id] : b.adminNotes || "";
            const isBusy = busyId === b.id;

            return (
              <article
                key={b.id || b.confirmationCode}
                className="hb-booking-card-expanded"
                data-booking-code={b.confirmationCode}
              >
                <div className="hb-booking-card-top">
                  <div>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: 8,
                        marginBottom: 6,
                      }}
                    >
                      <span className={`hb-status-badge status-${b.status}`}>
                        {statusText(b.status)}
                      </span>
                      <span className="label" dir="ltr">
                        {b.confirmationCode}
                        {b.invoiceNumber ? ` · ${b.invoiceNumber}` : ""}
                      </span>
                      {b.status === "pending_hold" && b.holdExpiresAtIso && (
                        <HoldCountdown expiresAt={b.holdExpiresAtIso} compact />
                      )}
                    </div>

                    <h3 style={{ margin: "4px 0" }}>
                      {b.guestName} · {b.roomName}
                    </h3>
                    <p style={{ margin: 0, fontSize: 14, opacity: 0.85 }}>
                      <span dir="ltr">
                        {b.checkIn} → {b.checkOut}
                      </span>{" "}
                      ({b.nights}) · {b.adults} {t("adults")} ·{" "}
                      <strong>
                        {formatMoney(b.totalAmount, b.currency || draft.currency, lang)}
                      </strong>
                      {b.vatAmount > 0
                        ? ` (VAT ${formatMoney(b.vatAmount, b.currency || draft.currency, lang)})`
                        : ""}
                    </p>
                    <p style={{ margin: "4px 0 0", fontSize: 13, opacity: 0.72 }} dir="ltr">
                      {b.guestEmail}
                      {b.guestPhone ? ` · ${b.guestPhone}` : ""}
                      {b.holdExtendedCount > 0
                        ? ` · ${t("extendedMeta", {
                            count: b.holdExtendedCount,
                            max: maxExt,
                            hours: b.holdExtendedHoursTotal || 0,
                          })}`
                        : ""}
                    </p>
                  </div>

                  <div className="hb-booking-controls" style={{ flexWrap: "wrap" }}>
                    {b.status === "pending_hold" && (
                      <button
                        type="button"
                        className="label action solid"
                        disabled={isBusy}
                        onClick={() => onStatusChange(b, "confirmed")}
                      >
                        {t("confirmHoldNowBtn")}
                      </button>
                    )}
                    {b.status === "confirmed" && (
                      <button
                        type="button"
                        className="label action"
                        disabled={isBusy}
                        onClick={() => onStatusChange(b, "checked_in")}
                      >
                        {t("actionCheckIn")}
                      </button>
                    )}
                    {b.status === "checked_in" && (
                      <button
                        type="button"
                        className="label action"
                        disabled={isBusy}
                        onClick={() => onStatusChange(b, "completed")}
                      >
                        {t("actionComplete")}
                      </button>
                    )}
                    {b.status !== "cancelled" &&
                      b.status !== "completed" &&
                      b.status !== "expired" && (
                        <button
                          type="button"
                          className="label action hb-danger-btn"
                          disabled={isBusy}
                          onClick={() => onStatusChange(b, "cancelled")}
                        >
                          {t("actionCancel")}
                        </button>
                      )}
                  </div>
                </div>

                {/* Admin Extend Hold Strip */}
                {isTemp && (
                  <div className="hb-extend-strip" data-testid="extend-hold-strip">
                    <span className="label">{t("extendHoldTitle")}:</span>
                    {[2, 6, 12, 24].map((h) => (
                      <button
                        key={h}
                        type="button"
                        className="label action"
                        style={{ marginTop: 0, minHeight: 32, padding: "4px 10px" }}
                        disabled={isBusy || !canExtendMore}
                        onClick={() => runExtend(b, h)}
                      >
                        {t("extendHoldBtn", { h })}
                      </button>
                    ))}
                    <input
                      type="number"
                      min={1}
                      max={168}
                      dir="ltr"
                      style={{ width: 72 }}
                      value={customHours}
                      onChange={(e) =>
                        setExtendHoursMap((prev) => ({
                          ...prev,
                          [b.id]: Number(e.target.value),
                        }))
                      }
                      aria-label={t("extendCustomHours")}
                    />
                    <input
                      type="text"
                      style={{ flex: "1 1 180px" }}
                      value={extendReasonMap[b.id] || ""}
                      placeholder={t("extendReasonPlaceholder")}
                      onChange={(e) =>
                        setExtendReasonMap((prev) => ({
                          ...prev,
                          [b.id]: e.target.value,
                        }))
                      }
                    />
                    <button
                      type="button"
                      className="label action solid"
                      style={{ marginTop: 0, minHeight: 34, padding: "5px 14px" }}
                      disabled={isBusy || !canExtendMore}
                      onClick={() => runExtend(b, customHours)}
                    >
                      {t("extendConfirmBtn")}
                    </button>
                  </div>
                )}

                {/* Payment Status & Internal Front-Desk Notes */}
                <div className="hb-booking-meta-strip">
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <span className="label">{t("paymentStatusLabel")}</span>
                    <select
                      value={b.paymentStatus || "unpaid"}
                      disabled={isBusy}
                      onChange={(e) =>
                        runPatch(b, { paymentStatus: e.target.value })
                      }
                      style={{ padding: "6px 10px", fontSize: 13 }}
                    >
                      <option value="unpaid">{t("payUnpaid")}</option>
                      <option value="deposit_paid">{t("payDeposit")}</option>
                      <option value="paid">{t("payPaid")}</option>
                      <option value="refunded">{t("payRefunded")}</option>
                    </select>
                  </label>

                  <div className="hb-booking-notes-row">
                    <input
                      value={noteVal}
                      maxLength={600}
                      placeholder={t("adminNotesLabel")}
                      onChange={(e) =>
                        setNotesMap((prev) => ({
                          ...prev,
                          [b.id]: e.target.value,
                        }))
                      }
                    />
                    <button
                      type="button"
                      className="label action"
                      style={{ marginTop: 0, minHeight: 34, padding: "5px 12px" }}
                      disabled={isBusy}
                      onClick={() => runPatch(b, { adminNotes: noteVal })}
                    >
                      {t("saveNotesBtn")}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
