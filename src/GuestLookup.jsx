import React, { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useActiveHotel, usePlatform } from "./PlatformContext";
import { useI18n } from "./i18n";
import { formatMoney } from "./hotelEngine";
import { HoldCountdown } from "./ui";

export function GuestLookup() {
  const hotel = useActiveHotel();
  const { lookupBooking, guestCancelBooking } = usePlatform();
  const { lang, t, tField } = useI18n();
  const [searchParams] = useSearchParams();

  const initialCode = searchParams.get("code") || "";
  const initialEmail = searchParams.get("email") || "";
  const [code, setCode] = useState(initialCode);
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [booking, setBooking] = useState(null);

  const hotelName = tField(hotel, "name");
  const money = (v) => formatMoney(v, booking?.currency || hotel.currency, lang);

  const statusLabel = (st) => {
    if (st === "pending_hold") return t("statusPendingHold");
    if (st === "expired") return t("statusExpired");
    if (st === "checked_in") return t("statusCheckedIn");
    if (st === "completed") return t("statusCompleted");
    if (st === "cancelled") return t("statusCancelled");
    return t("statusConfirmed");
  };

  async function runLookup(targetCode, targetEmail) {
    if (!targetCode.trim() || !targetEmail.trim()) return;
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const found = await lookupBooking(
        hotel.slug,
        targetCode.trim(),
        targetEmail.trim(),
      );
      setBooking(found);
    } catch (err) {
      setBooking(null);
      setError(err?.message || "Reservation not found.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialCode && initialEmail) {
      void runLookup(initialCode, initialEmail);
    }
  }, [hotel.slug, initialCode, initialEmail]);

  async function handleSearch(e) {
    e.preventDefault();
    await runLookup(code, email);
  }

  async function handleCancel() {
    if (!booking) return;
    setCancelling(true);
    setError("");
    try {
      const updated = await guestCancelBooking(
        hotel.slug,
        booking.confirmationCode,
        booking.guestEmail,
      );
      setBooking(updated);
      setNotice(t("lookupCancelledMsg"));
    } catch (err) {
      setError(err?.message || "Unable to cancel reservation.");
    } finally {
      setCancelling(false);
    }
  }

  return (
    <section className="ed-page hb-lookup-page">
      <div className="ed-s2-head">
        <div className="ed-folio-sm">
          {hotelName}
          <br />
          {t("lookupKicker")}
        </div>
        <div className="ed-s2-title">
          <h1 className="ed-display" tabIndex={-1}>
            {t("lookupTitle")}
          </h1>
        </div>
        <div className="ed-num">01</div>
      </div>

      <p className="hb-lookup-lead">{t("lookupLead")}</p>

      <form className="hb-lookup-form" onSubmit={handleSearch}>
        <label>
          <span>{t("confirmationCodeLabel")}</span>
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder={t("lookupCodePlaceholder")}
            dir="ltr"
          />
        </label>
        <label>
          <span>{t("guestEmail")}</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("lookupEmailPlaceholder")}
            dir="ltr"
          />
        </label>
        <button type="submit" className="label action solid" disabled={loading}>
          {loading ? t("lookupSearching") : t("lookupSubmit")}
        </button>
      </form>

      {error && (
        <div className="hb-alert hb-alert-error" role="alert">
          {error}
        </div>
      )}

      {notice && (
        <div className="hb-alert hb-alert-ok" role="status">
          {notice}
        </div>
      )}

      {booking && (
        <article className="hb-invoice-card">
          <div className="hb-invoice-head">
            <div>
              <span className="label">{t("invoiceTitle")}</span>
              <h2>{hotelName}</h2>
              <small>
                {tField(hotel, "location")}
                {tField(hotel, "region") ? " · " + tField(hotel, "region") : ""}
              </small>
            </div>
            <div className="hb-invoice-codes">
              <span className={`hb-status-badge status-${booking.status}`}>
                {statusLabel(booking.status)}
              </span>
              <div>
                <small>{t("confirmationCodeLabel")}</small>
                <strong dir="ltr">{booking.confirmationCode}</strong>
              </div>
              {booking.invoiceNumber && (
                <div>
                  <small>{t("invoiceNumberLabel")}</small>
                  <strong dir="ltr">{booking.invoiceNumber}</strong>
                </div>
              )}
            </div>
          </div>

          {booking.status === "pending_hold" && booking.holdExpiresAtIso && (
            <div className="hb-temp-hold-banner">
              <div>
                <p style={{ margin: 0, fontSize: 14 }}>
                  {t("tempHoldReceiptBanner", {
                    h: booking.holdHours || hotel.defaultHoldHours || 24,
                  })}
                </p>
                {booking.holdExtendedCount > 0 && (
                  <small style={{ opacity: 0.8 }}>
                    {t("extendedMeta", {
                      count: booking.holdExtendedCount,
                      max: hotel.maxHoldExtensions ?? 3,
                      hours: booking.holdExtendedHoursTotal || 0,
                    })}
                  </small>
                )}
              </div>
              <HoldCountdown
                expiresAt={booking.holdExpiresAtIso}
                onExpire={() => void runLookup(booking.confirmationCode, booking.guestEmail)}
              />
            </div>
          )}

          <div className="hb-invoice-meta">
            <div>
              <small>{t("guestName")}</small>
              <strong>{booking.guestName}</strong>
            </div>
            <div>
              <small>{t("stepRooms")}</small>
              <strong>{booking.roomName}</strong>
            </div>
            <div>
              <small>{t("arriving")}</small>
              <strong dir="ltr">{booking.checkIn}</strong>
            </div>
            <div>
              <small>{t("departing")}</small>
              <strong dir="ltr">{booking.checkOut}</strong>
            </div>
          </div>

          <div className="hb-invoice-lines">
            <div className="row">
              <span>{t("subtotalLabel")}</span>
              <strong>
                {money(
                  (booking.roomSubtotal || 0) -
                    (booking.discountAmount || 0) +
                    (booking.extrasSubtotal || 0),
                )}
              </strong>
            </div>
            {booking.serviceFeeAmount > 0 && (
              <div className="row">
                <span>
                  {t("serviceFeeLabel", { pct: booking.serviceFeePct || 0 })}
                </span>
                <span>{money(booking.serviceFeeAmount)}</span>
              </div>
            )}
            {booking.vatAmount > 0 && (
              <div className="row">
                <span>{t("vatLabel", { pct: booking.vatPct || 0 })}</span>
                <span>{money(booking.vatAmount)}</span>
              </div>
            )}
            <div className="row total">
              <strong>{t("grandTotalLabel")}</strong>
              <strong>{money(booking.totalAmount)}</strong>
            </div>
            {booking.depositDue > 0 && (
              <div className="row">
                <span>
                  {t("depositDueLabel", { pct: hotel.depositPct ?? 25 })}
                </span>
                <span>{money(booking.depositDue)}</span>
              </div>
            )}
            {booking.balanceAtProperty > 0 && (
              <div className="row">
                <span>{t("balanceAtPropertyLabel")}</span>
                <span>{money(booking.balanceAtProperty)}</span>
              </div>
            )}
          </div>

          <div className="hb-invoice-actions">
            <button
              type="button"
              className="label action"
              onClick={() => window.print()}
            >
              {t("printInvoice")}
            </button>
            {(booking.status === "confirmed" ||
              booking.status === "pending_hold") && (
              <button
                type="button"
                className="label action hb-danger-btn"
                disabled={cancelling}
                onClick={handleCancel}
              >
                {t("lookupCancelBtn")}
              </button>
            )}
            <Link to={hotel.baseUrl} className="text">
              {t("backToHotel", { name: hotelName })}
            </Link>
          </div>
        </article>
      )}
    </section>
  );
}
