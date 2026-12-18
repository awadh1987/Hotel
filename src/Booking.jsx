import { VisitSummary } from "./Itinerary";
import React, { useEffect, useState } from "react";
import { useSearchParams, useLocation, Link } from "react-router-dom";
import { plus, iso, date, nights } from "./stay";
import { Arrow, Action, Photo } from "./ui";
import { KeyKeepsake } from "./Engravings";
import { useActiveHotel, usePlatform } from "./PlatformContext";
import {
  computeHotelStay,
  formatMoney,
  todayInTimezone,
} from "./hotelEngine";

function Calendar({ s, hotelToday, update }) {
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
  return (
    <div className="calendar">
      <div className="row">
        <button
          disabled={month <= first}
          aria-label="Earlier month"
          onClick={() => show(shift(-1))}
        >
          <Arrow deg={180} />
        </button>
        <h3 aria-live="polite">
          {date(month, { month: "long", year: "numeric" })}
        </h3>
        <button
          disabled={shift(1) > last}
          aria-label="Following month"
          onClick={() => show(shift(1))}
        >
          <Arrow />
        </button>
      </div>
      <div className="days">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((v) => (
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
            ? "Pick arrival date"
            : !end
              ? "Pick departure date"
              : s.length + " night" + (s.length === 1 ? "" : "s")}
        </small>
        <button className="text" onClick={() => update({ in: "", out: "" })}>
          Reset dates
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
        aria-label={"Decrease " + label}
        onClick={() => set(value - 1)}
        disabled={value <= min}
      >
        −
      </button>
      {value}
      <button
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
  const { user, signIn, createBooking } = usePlatform();
  const hotelToday = todayInTimezone(hotel.timezone || "UTC");
  const [q, change] = useSearchParams();
  const s = computeHotelStay(hotel, q, hotelToday);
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
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const receiptState = useLocation().state;
  const receipt = receiptState?.receipt;
  const savedToCloud = receiptState?.savedToCloud;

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
    if (!details.name.trim() || !details.email.trim() || !s.ready || !room?.available || receipt)
      return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const record = await createBooking(hotel, {
        roomSlug: room.slug,
        roomName: room.name,
        checkIn: start,
        checkOut: end,
        nights: length,
        adults,
        children: kids,
        totalAmount: total,
        promoCode: promo?.code || "",
        extras: selected.map((x) => x.id),
        guestName: details.name,
        guestEmail: details.email,
        guestPhone: details.phone,
        notes: details.notes,
      });
      const complete = new URLSearchParams(q);
      complete.set("step", "4");
      change(complete, {
        replace: true,
        state: {
          receipt: record.confirmationCode,
          savedToCloud: record.savedToCloud,
        },
      });
    } catch (err) {
      setSubmitError(err?.message || "Unable to confirm reservation.");
    } finally {
      setSubmitting(false);
    }
  }

  const order = room ? [room, ...options.filter((r) => r !== room)] : options;
  const party =
    adults +
    " adult" +
    (adults > 1 ? "s" : "") +
    (kids ? " · " + kids + (kids === 1 ? " child" : " children") : "");
  const money = (v) => formatMoney(v, hotel.currency);
  const base = hotel.baseUrl;

  return (
    <section className="booking" data-stage={stage}>
      <div className="ed-s2-head">
        <div className="ed-folio-sm">
          {hotel.name}
          <br />
          Direct Booking
        </div>
        <div className="ed-s2-title">
          <h1 className="ed-display" tabIndex={-1}>
            {
              [
                "Shape your stay",
                "Pick your room",
                "Add experiences",
                "Confirm your stay",
                details.name
                  ? "Welcome, " + details.name.trim().split(" ")[0]
                  : "Reservation confirmed",
              ][stage]
            }
          </h1>
        </div>
        <div className="ed-num">{String(stage + 1).padStart(2, "0")}</div>
      </div>

      <div className="ed-meta">
        <span>
          Property<strong>{hotel.name}</strong>
        </span>
        <span>
          Guests<strong>{party}</strong>
        </span>
        <span>
          Dates
          <strong>
            {start && end ? date(start) + " – " + date(end) : "Select dates"}
          </strong>
        </span>
        <span>
          Total<strong>{total ? money(total) : hotel.currency}</strong>
        </span>
      </div>

      {stage < 4 && (
        <nav>
          {["Dates", "Rooms", "Experiences", "Summary"].map((title, i) => (
            <button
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
                    <h3>{offer.name}</h3>
                    <button
                      className="text"
                      onClick={() => update({ offer: "" })}
                    >
                      Clear
                    </button>
                  </div>
                  <p>{offer.copy}</p>
                </div>
              )}
              <div className="datepair">
                {[start, end].map((d, i) => (
                  <div key={i}>
                    <span className="label">
                      {i ? "Departing" : "Arriving"}
                    </span>
                    {d ? date(d) : "Choose date"}
                  </div>
                ))}
              </div>
              <Calendar s={s} hotelToday={hotelToday} update={update} />
              {end && !s.ready && (
                <p role="alert">
                  {!s.party
                    ? "Update your guest count."
                    : length > 30
                      ? "Stays may run up to 30 nights."
                      : "This seasonal offer requires at least " +
                        s.min +
                        " nights. Pick longer dates or clear the offer."}
                </p>
              )}
              <div className="mobileParty">
                <Party {...{ s, update }} />
              </div>
              <Action solid disabled={!s.ready} onClick={() => go(1)}>
                See available rooms
              </Action>
            </>
          )}

          {stage === 1 && (
            <>
              {room && !room.available && (
                <p role="status">
                  {room.name}{" "}
                  {guests > room.max
                    ? "sleeps up to " + room.max + " guests."
                    : "is reserved across these dates."}{" "}
                  Pick another room or adjust your dates.
                </p>
              )}
              {!order.some((r) => r.available) ? (
                <>
                  <h3>No open rooms for this search</h3>
                  <p>
                    Try adjusting dates or splitting a larger group across two
                    rooms.
                  </p>
                  <Action onClick={() => go(0)}>Adjust dates</Action>
                </>
              ) : (
                order
                  .filter((r) => r.available)
                  .map((r) => (
                    <article className="result" key={r.slug}>
                      <Link to={r.url}>
                        <Photo id={r.photos[0]} alt={r.name} />
                      </Link>
                      <div>
                        <h3>
                          <Link to={r.url}>{r.name}</Link>
                        </h3>
                        <small>
                          {r.size} m² · Up to {r.max} · {r.view}
                        </small>
                        <p>
                          {money(r.amount)} across {length}{" "}
                          {length === 1 ? "night" : "nights"}
                        </p>
                        <Action onClick={() => go(2, { room: r.slug })}>
                          Choose room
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
                <p>Optional house experiences, billed once per stay.</p>
                <Action onClick={() => go(3)}>Continue</Action>
              </div>
              {(hotel.experiences || []).length === 0 ? (
                <p>No optional add-ons configured for this property.</p>
              ) : (
                hotel.experiences.map((x) => (
                  <article className="result" key={x.id}>
                    <Photo id={x.pic || "trip-0"} />
                    <div>
                      <h3>{x.title}</h3>
                      <small>
                        {x.time} ·{" "}
                        {s.price(x) ? money(x.price) : "Included with offer"}
                      </small>
                      <p className="ed-extra-copy">{x.copy}</p>
                      {s.price(x) > 0 && (
                        <button
                          className="text"
                          aria-pressed={selected.includes(x)}
                          onClick={() => toggle(x.id)}
                        >
                          {selected.includes(x) ? "Remove" : "Include"}
                        </button>
                      )}
                    </div>
                  </article>
                ))
              )}
              <Action solid onClick={() => go(3)}>
                Review summary
              </Action>
            </>
          )}

          {stage === 3 && (
            <form onSubmit={confirm}>
              <h3>Guest details</h3>
              <p>
                Direct reservation for <strong>{hotel.name}</strong> ({hotel.location}).
                {!user && hotel.isCloud && (
                  <>
                    {" "}
                    <button
                      type="button"
                      className="text"
                      onClick={signIn}
                    >
                      Sign in with Google
                    </button>{" "}
                    to sync directly to Cloud Firestore.
                  </>
                )}
              </p>

              {submitError && (
                <p role="alert" style={{ color: "var(--vermilion)" }}>
                  {submitError}
                </p>
              )}

              <label>
                Guest name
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
                Email
                <input
                  type="email"
                  required
                  autoComplete="email"
                  maxLength="120"
                  value={details.email}
                  onChange={(e) =>
                    setDetails({ ...details, email: e.target.value })
                  }
                />
              </label>

              <label>
                Telephone (optional)
                <input
                  type="tel"
                  maxLength="40"
                  value={details.phone}
                  onChange={(e) =>
                    setDetails({ ...details, phone: e.target.value })
                  }
                />
              </label>

              <label>
                Arrival notes (optional)
                <input
                  maxLength="300"
                  placeholder="Estimated arrival time or dietary requests"
                  value={details.notes}
                  onChange={(e) =>
                    setDetails({ ...details, notes: e.target.value })
                  }
                />
              </label>

              <p>
                Check-in from {hotel.checkInTime || "15:00"} · Check-out by{" "}
                {hotel.checkOutTime || "11:00"}
                <br />
                Recorded directly in {hotel.name}’s Bookings Desk. Free
                modifications up to 7 days prior to arrival.
              </p>

              <Action solid type="submit" disabled={submitting}>
                {submitting ? "Confirming…" : "Confirm reservation"}
              </Action>
            </form>
          )}

          {stage === 4 && (
            <div className="receipt" role="status">
              <KeyKeepsake />
              <h3>Reservation confirmed at {hotel.name}</h3>
              <p>
                Confirmation code <strong>{receipt}</strong>
              </p>
              <p>
                {savedToCloud
                  ? "Synced live to Cloud Firestore and logged in the hotel's Bookings Desk."
                  : "Recorded in this property's Bookings Desk. Print or save your keepsake receipt below."}
              </p>
              <button className="text" onClick={() => window.print()}>
                Print or save PDF
              </button>
              <br />
              <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginTop: 12 }}>
                <Action to={base}>Back to {hotel.name}</Action>
                <Action solid to={"/studio?hotel=" + hotel.slug}>
                  View in Bookings Desk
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
                  <h3>{room.name}</h3>
                  <p>
                    {room.size} m² · Up to {room.max} guests
                    <br />
                    From {money(room.rate)} a night
                  </p>
                </>
              )}
              <small>
                Direct rates in {hotel.currency}. Weekend uplift{" "}
                {hotel.weekendSurchargePct ?? 0}% · Peak season{" "}
                {hotel.peakSurchargePct ?? 0}%.
              </small>
            </>
          ) : (
            <>
              <div className="row">
                <h3>Stay summary</h3>
                {stage < 4 && (
                  <button className="text" onClick={() => go(0)}>
                    Change dates
                  </button>
                )}
              </div>
              <p>
                {date(start)} – {date(end)}
                <br />
                {party} · {length} {length === 1 ? "night" : "nights"}
              </p>
              {offer && <p>{offer.name}</p>}

              {stage >= 1 && stage < 4 && (hotel.promoCodes?.length || 0) > 0 && (
                <form className="hb-checkout-promo" onSubmit={applyPromo}>
                  <span className="label">Promo code</span>
                  <div className="hb-checkout-promo-row">
                    <input
                      aria-label="Promo code"
                      placeholder={hotel.promoCodes[0]?.code || "PROMO"}
                      value={promoDraft}
                      onChange={(e) => setPromoDraft(e.target.value.toUpperCase())}
                    />
                    <button type="submit">Apply</button>
                  </div>
                  {promo && (
                    <small style={{ color: "var(--olive)", display: "block", marginTop: 6 }}>
                      Applied {promo.code} ({promo.pct}% off)
                    </small>
                  )}
                  {promoInvalid && (
                    <small style={{ color: "var(--vermilion)", display: "block", marginTop: 6 }}>
                      Code not valid for these dates.
                    </small>
                  )}
                </form>
              )}

              {stage >= 2 && room && (
                <>
                  <Photo id={room.photos[0]} />
                  <div className="row">
                    <span>{room.name}</span>
                    <span>{money(room.base)}</span>
                  </div>
                  <div className="ed-open-block ed-open-compact">
                    <div className="ed-open-title">Night-by-night</div>
                    {room.fees.map((n, i) => (
                      <div className="row" key={i}>
                        {date(plus(start, i))} <span>{money(n)}</span>
                      </div>
                    ))}
                  </div>
                  {room.offerDiscount > 0 && (
                    <div className="row">
                      Offer reduction <span>−{money(room.offerDiscount)}</span>
                    </div>
                  )}
                  {room.promoDiscount > 0 && promo && (
                    <div className="row">
                      Promo {promo.code} ({promo.pct}%){" "}
                      <span>−{money(room.promoDiscount)}</span>
                    </div>
                  )}
                  {selected.map((x) => (
                    <div className="row" key={x.id}>
                      {x.title}
                      <span>
                        {s.price(x) ? money(x.price) : "Complimentary"}
                      </span>
                    </div>
                  ))}
                  <h3 className="row total" aria-live="polite">
                    Total{" "}
                    <span key={total} className="figure-in">
                      {money(total)}
                    </span>
                  </h3>
                  <small>Direct hotel rate · Local taxes included</small>
                </>
              )}
              {stage === 1 &&
                selected.map((x) => (
                  <p key={x.id}>
                    {x.title} ·{" "}
                    {s.price(x) ? money(x.price) : "Complimentary"}
                  </p>
                ))}
            </>
          )}
        </aside>
      </div>
    </section>
  );
}

function Party({ s, update }) {
  return (
    <div className="party">
      <h3>Travellers</h3>
      <Counter
        label="Adults"
        min={1}
        limit={6 - s.kids}
        value={s.adults}
        set={(adults) => update({ adults })}
      />
      <Counter
        label="Children"
        min={0}
        limit={6 - s.adults}
        value={s.kids}
        set={(kids) => update({ kids })}
      />
    </div>
  );
}
