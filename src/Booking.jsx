import { VisitSummary } from "./Itinerary";
import React, { useEffect, useState } from "react";
import { useSearchParams, useLocation, Link } from "react-router-dom";
import { plus, iso, date, nights } from "./stay";
import { Arrow, Action, Photo, HoldCountdown } from "./ui";
import { KeyKeepsake } from "./Engravings";
import { useActiveHotel, usePlatform } from "./PlatformContext";
import { useI18n } from "./i18n";
import {
  computeHotelStay,
  todayInTimezone,
} from "./hotelEngine";
import { formatGuestMoney, resolveEffectiveDisplayCurrency } from "./currencyEngine";
import { CurrencySwitcherWidget } from "./components/CurrencySwitcherWidget";

const DAYS_AR = ["ن", "ث", "ر", "خ", "ج", "س", "ح"];
const DAYS_EN = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function Calendar({ s, hotelToday, update }) {
  const { lang, isRtl, t } = useI18n();
  const [month, show] = useState(
    () => (s.start || hotelToday).slice(0, 7) + "-01",
  );
  const shift = (n) => {
    const d = new Date(month);
    d.setUTCMonth(d.getUTCMonth() + n);
    return iso(d);
  };
  const last = plus(hotelToday, 730),
    first = hotelToday,
    offset = (new Date(month).getUTCDay() + 6) % 7;
  const { start, end } = s;
  const choose = (d) =>
    !start || end || d <= start
      ? update({ in: d, out: "", step: "" })
      : update({ out: d, step: "" });

  const monthHeading = new Intl.DateTimeFormat(lang === "ar" ? "ar-SA" : "en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(month));

  return (
    <div className="calendar">
      <div className="row">
        <button
          type="button"
          disabled={month <= first}
          aria-label="Earlier month"
          onClick={() => show(shift(-1))}
        >
          <Arrow deg={isRtl ? 0 : 180} />
        </button>
        <h3 aria-live="polite">{monthHeading}</h3>
        <button
          type="button"
          disabled={shift(1) > last}
          aria-label="Following month"
          onClick={() => show(shift(1))}
        >
          <Arrow deg={isRtl ? 180 : 0} />
        </button>
      </div>
      <div className="days">
        {(lang === "ar" ? DAYS_AR : DAYS_EN).map((v) => (
          <span key={v}>{v}</span>
        ))}
        {Array.from({ length: nights(month, shift(1)) }, (_, i) => {
          const d = plus(month, i);
          return (
            <button
              key={d}
              type="button"
              style={i === 0 ? { gridColumn: offset + 1 } : {}}
              disabled={
                d < first || d > last || (d === last && (!start || !!end))
              }
              aria-label={date(d)}
              aria-pressed={d === start || d === end}
              className={d > start && d < end ? "between" : ""}
              onClick={() => choose(d)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <div className="row">
        <small aria-live="polite">
          {!start
            ? t("pickArrival")
            : !end
              ? t("pickDeparture")
              : s.length === 1
                ? t("nightSingle")
                : t("nightsCount", { n: s.length })}
        </small>
        <button
          type="button"
          className="text"
          onClick={() => update({ in: "", out: "" })}
        >
          {t("resetDates")}
        </button>
      </div>
    </div>
  );
}

function Counter({ label, value, min, limit, set }) {
  return (
    <div className="row counter">
      <span>{label}</span>
      <button
        type="button"
        aria-label={"Decrease " + label}
        onClick={() => set(value - 1)}
        disabled={value <= min}
      >
        −
      </button>
      {value}
      <button
        type="button"
        aria-label={"Increase " + label}
        disabled={value >= limit}
        onClick={() => set(value + 1)}
      >
        +
      </button>
    </div>
  );
}

export function Booking() {
  const hotel = useActiveHotel();
  const { user, checkAvailability, createBooking, displayCurrency } = usePlatform();
  const { lang, t, tField } = useI18n();
  const hotelToday = todayInTimezone(hotel.timezone || "Asia/Riyadh");
  const [q, change] = useSearchParams();
  const [unavailableRooms, setUnavailableRooms] = useState([]);

  const checkInParam = q.get("in") || "";
  const checkOutParam = q.get("out") || "";

  useEffect(() => {
    let active = true;
    if (!checkInParam || !checkOutParam || checkOutParam <= checkInParam) {
      setUnavailableRooms([]);
      return;
    }
    checkAvailability(hotel.slug, checkInParam, checkOutParam).then((res) => {
      if (active) setUnavailableRooms(res?.unavailableRooms || []);
    });
    return () => {
      active = false;
    };
  }, [hotel.slug, checkInParam, checkOutParam, checkAvailability]);

  const s = computeHotelStay(hotel, q, hotelToday, unavailableRooms);
  const {
    start,
    end,
    length,
    offer,
    promo,
    promoInput,
    promoInvalid,
    guests,
    room,
    selected,
    subtotal,
    serviceFeePct,
    serviceFeeAmount,
    vatPct,
    vatAmount,
    depositPct,
    depositDue,
    balanceAtProperty,
    total,
    options,
    adults,
    kids,
  } = s;

  const [details, setDetails] = useState({
    name: user?.displayName || "",
    email: user?.email || "",
    phone: "",
    notes: "",
  });
  const [promoDraft, setPromoDraft] = useState(promoInput || "");
  const [bookingType, setBookingType] = useState("confirmed");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const receiptState = useLocation().state;
  const receipt = receiptState?.receipt;
  const invoiceNumber = receiptState?.invoiceNumber;
  const confirmedEmail = receiptState?.guestEmail || details.email;
  const receiptStatus = receiptState?.status || "confirmed";
  const receiptHoldHours = receiptState?.holdHours || hotel.defaultHoldHours || 24;
  const receiptHoldExpiresAt = receiptState?.holdExpiresAtIso || null;

  useEffect(() => {
    if (user) {
      setDetails((prev) => ({
        ...prev,
        name: prev.name || user.displayName || "",
        email: prev.email || user.email || "",
      }));
    }
  }, [user]);

  useEffect(() => {
    setPromoDraft(promoInput || "");
  }, [promoInput]);

  const requested = Number(q.get("step"));
  const maxStage = !s.ready ? 0 : !room?.available ? 1 : receipt ? 4 : 3;
  const stage =
    Number.isInteger(requested) && requested > 0
      ? Math.min(maxStage, requested)
      : 0;

  const update = (values, replace = true) => {
    const p = new URLSearchParams(q);
    for (const [k, v] of Object.entries(values)) {
      p.delete(k);
      if (Array.isArray(v)) v.forEach((id) => p.append(k, id));
      else if (v) p.set(k, v);
    }
    change(p, { replace });
  };

  function go(n, values = {}) {
    update({ ...values, step: n }, false);
  }

  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector(".booking h1")?.focus({ preventScroll: true });
  }, [stage]);

  function toggle(id) {
    update({
      add: selected.some((x) => x.id === id)
        ? q.getAll("add").filter((x) => x !== id)
        : [...q.getAll("add"), id],
    });
  }

  function applyPromo(e) {
    e.preventDefault();
    update({ promo: promoDraft.trim().toUpperCase() });
  }

  async function confirm(e) {
    e.preventDefault();
    if (
      !details.name.trim() ||
      !details.email.trim() ||
      !s.ready ||
      !room?.available ||
      receipt
    )
      return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const record = await createBooking(hotel, {
        roomSlug: room.slug,
        roomName: tField(room, "name"),
        checkIn: start,
        checkOut: end,
        nights: length,
        adults,
        children: kids,
        offerId: offer?.id || "",
        promoCode: promo?.code || "",
        extras: selected.map((x) => x.id),
        roomSubtotal: room.base,
        extrasSubtotal: s.extrasTotal,
        discountAmount: room.discount,
        vatPct,
        vatAmount,
        serviceFeePct,
        serviceFeeAmount,
        totalAmount: total,
        depositDue,
        balanceAtProperty,
        guestName: details.name,
        guestEmail: details.email,
        guestPhone: details.phone,
        notes: details.notes,
        bookingType:
          hotel.tempHoldEnabled !== false ? bookingType : "confirmed",
        lang,
      });
      const complete = new URLSearchParams(q);
      complete.set("step", "4");
      change(complete, {
        replace: true,
        state: {
          receipt: record.confirmationCode,
          invoiceNumber: record.invoiceNumber,
          guestEmail: record.guestEmail,
          savedToCloud: record.savedToCloud,
          status: record.status,
          bookingType: record.bookingType,
          holdHours: record.holdHours,
          holdExpiresAtIso: record.holdExpiresAtIso || null,
        },
      });
    } catch (err) {
      setSubmitError(err?.message || "Unable to confirm reservation.");
    } finally {
      setSubmitting(false);
    }
  }

  const order = room ? [room, ...options.filter((r) => r !== room)] : options;
  const hotelName = tField(hotel, "name");
  const activeCurrency = resolveEffectiveDisplayCurrency(displayCurrency, hotel.currency);
  const money = (v) => formatGuestMoney(v, hotel.currency, displayCurrency, lang);
  const base = hotel.baseUrl;
  const partyLabel = `${adults} ${t("adults")}${kids ? ` · ${kids} ${t("children")}` : ""}`;

  const stageHeadings = [
    t("stage0Title"),
    t("stage1Title"),
    t("stage2Title"),
    t("stage3Title"),
    details.name
      ? t("stage4Welcome", { name: details.name.trim().split(" ")[0] })
      : t("stage4Confirmed"),
  ];

  return (
    <section className="booking" data-stage={stage}>
      <div className="ed-s2-head">
        <div className="ed-folio-sm">
          {hotelName}
          <br />
          {t("directBookingBadge")}
        </div>
        <div className="ed-s2-title">
          <h1 className="ed-display" tabIndex={-1}>
            {stageHeadings[stage]}
          </h1>
        </div>
        <div className="ed-num">{String(stage + 1).padStart(2, "0")}</div>
      </div>

      <div className="ed-meta">
        <span>
          {t("theProperty")}
          <strong>{hotelName}</strong>
        </span>
        <span>
          {t("quickGuests")}
          <strong>{partyLabel}</strong>
        </span>
        <span>
          {t("stepDates")}
          <strong dir="ltr">
            {start && end ? start + " – " + end : t("chooseDate")}
          </strong>
        </span>
        <span>
          {t("grandTotalLabel")}
          <strong>{total ? money(total) : activeCurrency}</strong>
        </span>
      </div>

      <div style={{ margin: "14px 0 6px" }}>
        <CurrencySwitcherWidget hotelCurrency={hotel.currency} compact />
      </div>

      {stage < 4 && (
        <nav>
          {[
            t("stepDates"),
            t("stepRooms"),
            t("stepExperiences"),
            t("stepSummary"),
          ].map((title, i) => (
            <button
              type="button"
              className="label"
              key={title}
              aria-current={stage === i ? "step" : undefined}
              disabled={i >= stage}
              onClick={() => go(i)}
            >
              {i + 1}. {title}
            </button>
          ))}
        </nav>
      )}

      <div className="bookgrid">
        <div>
          {stage === 0 && (
            <>
              {offer && (
                <div className="offer">
                  <div className="row">
                    <h3>{tField(offer, "name")}</h3>
                    <button
                      type="button"
                      className="text"
                      onClick={() => update({ offer: "" })}
                    >
                      {t("removeBtn")}
                    </button>
                  </div>
                  <p>{tField(offer, "copy")}</p>
                </div>
              )}
              <div className="datepair">
                {[start, end].map((d, i) => (
                  <div key={i}>
                    <span className="label">
                      {i ? t("departing") : t("arriving")}
                    </span>
                    <span dir="ltr">{d || t("chooseDate")}</span>
                  </div>
                ))}
              </div>
              <Calendar s={s} hotelToday={hotelToday} update={update} />
              {s.blackoutHit && (
                <p role="alert" style={{ color: "var(--vermilion)" }}>
                  {t("blackoutError", { date: s.blackoutHit })}
                </p>
              )}
              {end && !s.ready && !s.blackoutHit && (
                <p role="alert">
                  {t("minNightsBadge", { n: s.min })}
                </p>
              )}
              <div className="mobileParty">
                <Party {...{ s, update }} />
              </div>
              <Action solid disabled={!s.ready} onClick={() => go(1)}>
                {t("seeAvailableRooms")}
              </Action>
            </>
          )}

          {stage === 1 && (
            <>
              {room && !room.available && (
                <p role="status">
                  {tField(room, "name")}:{" "}
                  {room.closedByReservation
                    ? t("alreadyReservedMsg")
                    : t("upToGuests", { n: room.max })}
                </p>
              )}
              {!order.some((r) => r.available) ? (
                <>
                  <h3>{t("noOpenRooms")}</h3>
                  <p>{t("noOpenRoomsDesc")}</p>
                  <Action onClick={() => go(0)}>{t("adjustDates")}</Action>
                </>
              ) : (
                order
                  .filter((r) => r.available)
                  .map((r) => (
                    <article className="result" key={r.slug}>
                      <Link to={r.url}>
                        <Photo id={r.photos[0]} alt={tField(r, "name")} />
                      </Link>
                      <div>
                        <h3>
                          <Link to={r.url}>{tField(r, "name")}</Link>
                        </h3>
                        <small>
                          {r.size} m² · {t("upToGuests", { n: r.max })} ·{" "}
                          {tField(r, "view")}
                        </small>
                        <p>
                          {money(r.amount)} ·{" "}
                          {length === 1
                            ? t("nightSingle")
                            : t("nightsCount", { n: length })}
                        </p>
                        <Action onClick={() => go(2, { room: r.slug })}>
                          {t("chooseRoom")}
                        </Action>
                      </div>
                    </article>
                  ))
              )}
            </>
          )}

          {stage === 2 && (
            <>
              <div className="row">
                <p>{t("optionalExperiences")}</p>
                <Action onClick={() => go(3)}>{t("continueBtn")}</Action>
              </div>
              {(hotel.experiences || []).length === 0 ? (
                <p>{t("noExperiences")}</p>
              ) : (
                hotel.experiences.map((x) => (
                  <article className="result" key={x.id}>
                    <Photo id={x.pic || "trip-0"} />
                    <div>
                      <h3>{tField(x, "title")}</h3>
                      <small>
                        {tField(x, "time")} ·{" "}
                        {s.price(x) ? money(x.price) : t("complimentary")}
                      </small>
                      <p className="ed-extra-copy">{tField(x, "copy")}</p>
                      {s.price(x) > 0 && (
                        <button
                          type="button"
                          className="text"
                          aria-pressed={selected.includes(x)}
                          onClick={() => toggle(x.id)}
                        >
                          {selected.includes(x)
                            ? t("removeBtn")
                            : t("includeBtn")}
                        </button>
                      )}
                    </div>
                  </article>
                ))
              )}
              <Action solid onClick={() => go(3)}>
                {t("reviewSummary")}
              </Action>
            </>
          )}

          {stage === 3 && (
            <form onSubmit={confirm}>
              <h3>{t("guestDetails")}</h3>
              <p>
                {hotelName} ({tField(hotel, "location")})
              </p>

              {submitError && (
                <div className="hb-alert hb-alert-error" role="alert">
                  {submitError}
                </div>
              )}

              <label>
                {t("guestName")}
                <input
                  required
                  autoComplete="name"
                  maxLength="80"
                  pattern=".*\S.*"
                  value={details.name}
                  onChange={(e) =>
                    setDetails({ ...details, name: e.target.value })
                  }
                />
              </label>

              <label>
                {t("guestEmail")}
                <input
                  type="email"
                  required
                  autoComplete="email"
                  maxLength="120"
                  dir="ltr"
                  value={details.email}
                  onChange={(e) =>
                    setDetails({ ...details, email: e.target.value })
                  }
                />
              </label>

              <label>
                {t("guestPhone")}
                <input
                  type="tel"
                  maxLength="40"
                  dir="ltr"
                  value={details.phone}
                  onChange={(e) =>
                    setDetails({ ...details, phone: e.target.value })
                  }
                />
              </label>

              <label>
                {t("arrivalNotes")}
                <input
                  maxLength="300"
                  placeholder={t("arrivalNotesPlaceholder")}
                  value={details.notes}
                  onChange={(e) =>
                    setDetails({ ...details, notes: e.target.value })
                  }
                />
              </label>

              {hotel.tempHoldEnabled !== false && (
                <div>
                  <span className="label">{t("bookingModeTitle")}</span>
                  <div className="hb-booking-modes" role="radiogroup">
                    <button
                      type="button"
                      className={`hb-mode-option ${
                        bookingType === "confirmed" ? "selected" : ""
                      }`}
                      aria-pressed={bookingType === "confirmed"}
                      data-testid="booking-mode-confirmed"
                      onClick={() => setBookingType("confirmed")}
                    >
                      <strong>{t("bookingModeConfirmed")}</strong>
                      <span>{t("bookingModeConfirmedDesc")}</span>
                    </button>
                    <button
                      type="button"
                      className={`hb-mode-option ${
                        bookingType === "temp_hold" ? "selected" : ""
                      }`}
                      aria-pressed={bookingType === "temp_hold"}
                      data-testid="booking-mode-temp-hold"
                      onClick={() => setBookingType("temp_hold")}
                    >
                      <strong>
                        {t("bookingModeTempHold", {
                          h: hotel.defaultHoldHours || 24,
                        })}
                      </strong>
                      <span>{t("bookingModeTempHoldDesc")}</span>
                    </button>
                  </div>
                </div>
              )}

              <p>
                {t("checkInOut")}:{" "}
                <strong dir="ltr">
                  {hotel.checkInTime || "15:00"} / {hotel.checkOutTime || "12:00"}
                </strong>
                <br />
                {t("freeCancelHours", { h: hotel.freeCancellationHours ?? 72 })}
              </p>

              <Action solid type="submit" disabled={submitting}>
                {submitting
                  ? t("confirming")
                  : bookingType === "temp_hold" && hotel.tempHoldEnabled !== false
                    ? t("confirmTempHoldBtn", {
                        h: hotel.defaultHoldHours || 24,
                      })
                    : t("confirmReservation")}
              </Action>
            </form>
          )}

          {stage === 4 && (
            <div className="receipt" role="status">
              <KeyKeepsake />
              <h3>
                {receiptStatus === "pending_hold"
                  ? `${t("statusPendingHold")} — ${hotelName}`
                  : `${t("invoiceTitle")} — ${hotelName}`}
              </h3>
              <p>
                {t("confirmationCodeLabel")}:{" "}
                <strong dir="ltr">{receipt}</strong>
                {invoiceNumber && (
                  <>
                    <br />
                    {t("invoiceNumberLabel")}:{" "}
                    <strong dir="ltr">{invoiceNumber}</strong>
                  </>
                )}
              </p>
              {receiptStatus === "pending_hold" && receiptHoldExpiresAt && (
                <div className="hb-temp-hold-banner" style={{ textAlign: "start" }}>
                  <p style={{ margin: 0, flex: "1 1 240px", fontSize: 14 }}>
                    {t("tempHoldReceiptBanner", { h: receiptHoldHours })}
                  </p>
                  <HoldCountdown expiresAt={receiptHoldExpiresAt} />
                </div>
              )}
              <p>{t("savedInPg")}</p>
              <button
                type="button"
                className="text"
                onClick={() => window.print()}
              >
                {t("printInvoice")}
              </button>
              <br />
              <div
                style={{
                  display: "flex",
                  gap: 12,
                  justifyContent: "center",
                  flexWrap: "wrap",
                  marginTop: 14,
                }}
              >
                <Action to={base}>{t("backToHotel", { name: hotelName })}</Action>
                <Action
                  solid
                  to={`${base}/lookup?code=${encodeURIComponent(receipt || "")}&email=${encodeURIComponent(confirmedEmail || "")}`}
                >
                  {t("lookupThisBooking")}
                </Action>
              </div>
            </div>
          )}
        </div>

        <aside key={stage}>
          {hotel.isFlagshipPanorama && <VisitSummary q={q} length={length} />}
          {stage === 0 ? (
            <>
              <div className="desktopParty">
                <Party {...{ s, update }} />
              </div>
              <Photo id={room?.photos[0] || hotel.heroPhotoId || "salon"} />
              {room && (
                <>
                  <h3>{tField(room, "name")}</h3>
                  <p>
                    {room.size} m² · {t("upToGuests", { n: room.max })}
                    <br />
                    {t("cardFrom")} {money(room.rate)} {t("cardPerNight")}
                  </p>
                </>
              )}
              <small>
                {t("vatLabel", { pct: hotel.vatPct ?? 15 })} ·{" "}
                {t("depositDueLabel", { pct: hotel.depositPct ?? 25 })}
              </small>
            </>
          ) : (
            <>
              <div className="row">
                <h3>{t("staySummary")}</h3>
                {stage < 4 && (
                  <button
                    type="button"
                    className="text"
                    onClick={() => go(0)}
                  >
                    {t("changeDates")}
                  </button>
                )}
              </div>
              <p>
                <span dir="ltr">
                  {start} – {end}
                </span>
                <br />
                {partyLabel} ·{" "}
                {length === 1
                  ? t("nightSingle")
                  : t("nightsCount", { n: length })}
              </p>
              {offer && <p>{tField(offer, "name")}</p>}

              {stage >= 1 && stage < 4 && (hotel.promoCodes?.length || 0) > 0 && (
                <form className="hb-checkout-promo" onSubmit={applyPromo}>
                  <span className="label">{t("promoCode")}</span>
                  <div className="hb-checkout-promo-row">
                    <input
                      aria-label={t("promoCode")}
                      placeholder={hotel.promoCodes[0]?.code || "PROMO"}
                      value={promoDraft}
                      dir="ltr"
                      onChange={(e) =>
                        setPromoDraft(e.target.value.toUpperCase())
                      }
                    />
                    <button type="submit">{t("applyBtn")}</button>
                  </div>
                  {promo && (
                    <small
                      style={{
                        color: "var(--olive)",
                        display: "block",
                        marginTop: 6,
                      }}
                    >
                      {t("promoApplied", { code: promo.code, pct: promo.pct })}
                    </small>
                  )}
                  {promoInvalid && (
                    <small
                      style={{
                        color: "var(--vermilion)",
                        display: "block",
                        marginTop: 6,
                      }}
                    >
                      {t("promoInvalid")}
                    </small>
                  )}
                </form>
              )}

              {stage >= 2 && room && (
                <>
                  <Photo id={room.photos[0]} />
                  <div className="row">
                    <span>{tField(room, "name")}</span>
                    <span>{money(room.base)}</span>
                  </div>
                  <div className="ed-open-block ed-open-compact">
                    <div className="ed-open-title">{t("nightByNight")}</div>
                    {room.fees.map((n, i) => (
                      <div className="row" key={i}>
                        <span dir="ltr">{plus(start, i)}</span>
                        <span>{money(n)}</span>
                      </div>
                    ))}
                  </div>
                  {room.offerDiscount > 0 && (
                    <div className="row">
                      <span>{t("offerReduction")}</span>
                      <span>−{money(room.offerDiscount)}</span>
                    </div>
                  )}
                  {room.promoDiscount > 0 && promo && (
                    <div className="row">
                      <span>
                        {t("promoReduction")} ({promo.code})
                      </span>
                      <span>−{money(room.promoDiscount)}</span>
                    </div>
                  )}
                  {selected.map((x) => (
                    <div className="row" key={x.id}>
                      <span>{tField(x, "title")}</span>
                      <span>
                        {s.price(x) ? money(x.price) : t("complimentary")}
                      </span>
                    </div>
                  ))}
                  <div className="row">
                    <span>{t("subtotalLabel")}</span>
                    <span>{money(subtotal)}</span>
                  </div>
                  {serviceFeeAmount > 0 && (
                    <div className="row">
                      <span>{t("serviceFeeLabel", { pct: serviceFeePct })}</span>
                      <span>{money(serviceFeeAmount)}</span>
                    </div>
                  )}
                  {vatAmount > 0 && (
                    <div className="row">
                      <span>{t("vatLabel", { pct: vatPct })}</span>
                      <span>{money(vatAmount)}</span>
                    </div>
                  )}
                  <h3 className="row total" aria-live="polite">
                    <span>{t("grandTotalLabel")}</span>
                    <span key={total} className="figure-in">
                      {money(total)}
                    </span>
                  </h3>
                  <div className="hb-deposit-box">
                    <div className="row">
                      <small>{t("depositDueLabel", { pct: depositPct })}</small>
                      <strong>{money(depositDue)}</strong>
                    </div>
                    <div className="row">
                      <small>{t("balanceAtPropertyLabel")}</small>
                      <span>{money(balanceAtProperty)}</span>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </aside>
      </div>
    </section>
  );
}

function Party({ s, update }) {
  const { t } = useI18n();
  return (
    <div className="party">
      <h3>{t("travellers")}</h3>
      <Counter
        label={t("adults")}
        min={1}
        limit={6 - s.kids}
        value={s.adults}
        set={(adults) => update({ adults })}
      />
      <Counter
        label={t("children")}
        min={0}
        limit={6 - s.adults}
        value={s.kids}
        set={(kids) => update({ kids })}
      />
    </div>
  );
}
