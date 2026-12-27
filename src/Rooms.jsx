import { Save } from "./Itinerary";
import React, { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Action, Photo, Viewer, Modal, Controls, num } from "./ui";
import { today, plus } from "./stay";
import { useActiveHotel } from "./PlatformContext";
import { useI18n } from "./i18n";
import { computeHotelStay, formatMoney, todayInTimezone } from "./hotelEngine";

export function Rooms() {
  const hotel = useActiveHotel();
  const { lang, t, tField } = useI18n();
  const hotelRooms = hotel.rooms || [];
  const [filter, set] = useState("All");

  const filterOptions = useMemo(() => {
    const types = Array.from(new Set(hotelRooms.map((r) => r.type).filter(Boolean)));
    const hasFour = hotelRooms.some((r) => r.max >= 4);
    return ["All", ...types, ...(hasFour ? ["For four"] : [])];
  }, [hotelRooms]);

  const visible = hotelRooms.filter(
    (r) =>
      filter === "All" ||
      filter === r.type ||
      (filter === "For four" && r.max >= 4),
  );
  const [hovered, setHovered] = useState(hotelRooms[0]?.slug || "");
  const preview = visible.find((r) => r.slug === hovered) || visible[0];

  return (
    <div className="ed-page">
      <div className="ed-dir">
        <aside className="ed-dir-rail">
          <div>
            <div className="ed-folio">{tField(hotel, "name")}</div>
            <div className="ed-folio">{t("roomsAndSuites")}</div>
          </div>
          <div className="ed-dir-filters" role="group" aria-label="Filter rooms">
            {filterOptions.map((f) => (
              <button key={f} aria-pressed={filter === f} onClick={() => set(f)}>
                {f === "All" ? (lang === "ar" ? "الكل" : "All") : f}
              </button>
            ))}
          </div>
          <div className="ed-copy">
            <p>{tField(hotel, "story") || tField(hotel, "tagline")}</p>
          </div>
          {preview && (
            <Link to={preview.url} className="ed-dir-preview">
              <Photo
                key={preview.slug}
                id={preview.photos[0]}
                alt={tField(preview, "name")}
                eager
              />
              <figcaption>
                {num((preview.i ?? 0) + 1)} · {tField(preview, "name")} —{" "}
                {tField(preview, "view")}
              </figcaption>
            </Link>
          )}
        </aside>

        <section className="ed-dir-list" aria-label="Rooms directory">
          {visible.map((r) => (
            <Link
              key={r.slug}
              to={r.url}
              className="ed-dir-row"
              onMouseEnter={() => setHovered(r.slug)}
              onFocus={() => setHovered(r.slug)}
            >
              <div>
                <span className="ed-dir-name">{tField(r, "name")}</span>
                <span className="ed-dir-sub">
                  {r.size} m² · {t("upToGuests", { n: r.max })} ·{" "}
                  {tField(r, "view")} · {t("cardFrom")}{" "}
                  {formatMoney(r.rate, hotel.currency, lang)} {t("cardPerNight")}
                </span>
              </div>
              <span className="ed-dir-index">{num((r.i ?? 0) + 1)}</span>
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}

function Plan({ r }) {
  const idx = r.i ?? 0;
  const suite = idx >= 4 || r.size >= 60,
    flip = idx % 2 === 1,
    deck = idx !== 1 && idx !== 6;
  const x = flip ? 310 : 120,
    b = flip ? 120 : 310;
  return (
    <svg
      viewBox="0 0 430 320"
      className="plan"
      role="img"
      aria-label={r.name + " layout drawing"}
    >
      <g stroke="currentColor" fill="none">
        {idx === 7 && (
          <rect x="39" y="256" width="95" height="35" rx="4" fill="#c6dbe0" />
        )}
        {[0, 3, 4, 5].includes(idx) &&
          [65, 365].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="273" r="14" />
              <circle cx={cx + 20} cy="283" r="6" />
              <circle cx={cx - 20} cy="264" r="6" />
            </g>
          ))}
        <g strokeWidth="4">
          <path d="M180 23H22V244H408V23H225M215 23V112M215 141V165" />
          <path d={"M" + (flip ? 22 : 215) + " 141h71m35 0h85"} />
          {suite && <path d="M215 199v45" />}
        </g>
        <path d="M180 23v45q45 0 45-45" />
        <rect x={x - 56} y="46" width="112" height="93" />
        <path d={"M" + (x - 56) + " 72h112"} />
        {[-47, 5].map((m) => (
          <rect key={m} x={x + m} y="50" width="42" height="17" rx="4" />
        ))}
        <rect
          x={b - 68}
          y="34"
          width="135"
          height="40"
          rx={idx % 3 === 0 ? 0 : 19}
        />
        <circle cx={b + 50} cy="53" r="4" />
        <rect x={b - 67} y="152" width="65" height="29" rx="4" />
        <circle cx={b + 38} cy="183" r="22" />
        <path d={"M" + (x - 50) + " 220h100v15h-100z"} />
        {deck && (
          <path
            strokeDasharray="4 3"
            d={
              "M" +
              (idx === 2 ? 121 : 22) +
              " 244v56H" +
              (idx === 2 ? 309 : 408) +
              "V244"
            }
          />
        )}
      </g>
      <g fontSize="14" fill="currentColor" textAnchor="middle">
        <text x={x} y="181">
          Sleeping
        </text>
        <text x={b} y="112">
          Stone bath
        </text>
        <text x={b} y="229">
          {suite ? "Living salon" : "Reading nook"}
        </text>
        {deck && (
          <text x="215" y="278">
            {r.feature}
          </text>
        )}
      </g>
    </svg>
  );
}

export function Room({ r: propRoom }) {
  const hotel = useActiveHotel();
  const { roomSlug } = useParams();
  const hotelRooms = hotel.rooms || [];
  const r =
    propRoom ||
    hotelRooms.find((item) => item.slug === roomSlug) ||
    hotelRooms[0];

  const [i, set] = useState(0),
    [view, show] = useState(""),
    [arrival, a] = useState(""),
    [end, b] = useState("");

  const hotelToday = todayInTimezone(hotel.timezone || "UTC") || today();
  const q = new URLSearchParams({
    room: r.slug,
    in: arrival,
    out: end,
    adults: 2,
  });
  const s = computeHotelStay(hotel, q, hotelToday);
  const related = hotelRooms
    .filter((item) => item.slug !== r.slug)
    .slice(0, 3);
  const base = hotel.baseUrl;

  return (
    <div className="ed-page">
      <section className="ed-band ed-room-stage">
        <div className="ed-s2-head">
          <div className="ed-folio-sm">
            <Link to={base + "/rooms"}>Rooms &amp; Suites</Link>
            <br />
            {r.type}
          </div>
          <div className="ed-s2-title">
            <h1 className="ed-display">{r.name}</h1>
          </div>
          <div className="ed-num">{num((r.i ?? 0) + 1)}</div>
        </div>

        <div className="ed-meta">
          <span>
            Floor area<strong>{r.size} m²</strong>
          </span>
          <span>
            Occupancy<strong>Up to {r.max} guests</strong>
          </span>
          <span>
            Aspect<strong>{r.view}</strong>
          </span>
          <span>
            Nightly rate
            <strong>From {formatMoney(r.rate, hotel.currency)}</strong>
          </span>
        </div>

        <div className="ed-s2-stage">
          <div className="ed-s2-inset">
            <button
              aria-label={"View " + (r.captions[1] || r.name)}
              onClick={() => {
                set(1 % r.photos.length);
                show("photos");
              }}
            >
              <Photo
                id={r.photos[1] || r.photos[0]}
                alt={r.captions[1] || r.name}
              />
            </button>
          </div>

          <div className="ed-s2-copy ed-copy">
            <p>{r.line}</p>
            <p>{r.copy}</p>
            <p>
              {r.beds} · {r.feature}
            </p>
            <div className="ed-actions">
              <Action to="#availability">Check dates</Action>
              <Action onClick={() => show("plan")}>See room layout</Action>
              {hotel.isFlagshipPanorama && <Save id={r.slug} />}
            </div>
          </div>

          <div className="ed-s2-hero">
            <section className="roomshow">
              <button
                className="openpic"
                aria-label="Open full-screen photographs"
                onClick={() => show("photos")}
              >
                <Photo
                  key={i}
                  id={r.photos[i] || r.photos[0]}
                  alt={r.captions[i] || r.name}
                  eager
                />
              </button>
              <div className="row">
                <button onClick={() => show("photos")} className="label">
                  ＋ Open gallery
                </button>
                <Controls i={i} count={r.photos.length} change={set} />
              </div>
            </section>
          </div>
        </div>
      </section>

      <section className="ed-band">
        <div className="ed-s3-head">
          <div className="ed-folio-sm">Inside {r.name}</div>
          <h2 className="ed-h2">Architecture &amp; Appointments</h2>
          <div className="ed-folio-sm">{r.level}</div>
        </div>

        <div className="ed-s3-top">
          <div className="ed-s3-wide">
            <button
              style={{ width: "100%", display: "block" }}
              onClick={() => {
                set(Math.min(2, r.photos.length - 1));
                show("photos");
              }}
            >
              <Photo
                id={r.photos[2] || r.photos[0]}
                alt={r.captions[2] || r.name}
              />
            </button>
          </div>

          <div className="ed-s3-col1">
            <ul className="ed-room-list">
              {[
                r.feature,
                r.captions[1] || r.view,
                r.beds,
                "Natural woven linens & local botanical bath amenities",
              ].map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>

          <div className="ed-s3-col2">
            <ul className="ed-room-list">
              {[
                "Check-in from " + (hotel.checkInTime || "15:00"),
                "Check-out by " + (hotel.checkOutTime || "11:00"),
                "Morning breakfast & house concierge included",
                "Direct booking rates in " + hotel.currency,
              ].map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="availability" className="ed-band">
        <div className="ed-avail">
          <div>
            <span className="ed-avail-rate">
              From {formatMoney(r.rate, hotel.currency)} a night
            </span>
            <h2 className="ed-h2">Stay in {r.name}</h2>
            <p role="status" style={{ marginTop: 18 }}>
              {s.ready
                ? s.room?.available
                  ? "Open · " +
                    formatMoney(s.total, hotel.currency) +
                    " for " +
                    s.length +
                    (s.length === 1 ? " night" : " nights")
                  : "Booked on these dates. Try another window."
                : "Pick dates to preview an estimate for two guests."}
            </p>
          </div>
          <div className="ed-avail-controls">
            <div>
              <label>
                Arriving
                <input
                  type="date"
                  min={hotelToday}
                  max={plus(hotelToday, 729)}
                  value={arrival}
                  onChange={(e) => {
                    a(e.target.value);
                    b("");
                  }}
                />
              </label>
              <label>
                Departing
                <input
                  type="date"
                  disabled={!s.start}
                  min={s.start ? plus(s.start, 1) : hotelToday}
                  max={
                    s.start
                      ? [plus(s.start, 30), plus(hotelToday, 730)].sort()[0]
                      : undefined
                  }
                  value={end}
                  onChange={(e) => b(e.target.value)}
                />
              </label>
            </div>
            <div className="ed-actions">
              <Action
                solid
                to={
                  base +
                  "/reservations?" +
                  q +
                  (s.ready ? "&step=1" : "")
                }
              >
                {s.ready
                  ? s.room?.available
                    ? "Continue reservation"
                    : "Browse other rooms"
                  : "Go to reservations"}
              </Action>
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="ed-band">
          <div className="ed-dir">
            <div className="ed-dir-rail" style={{ position: "static" }}>
              <div className="ed-folio">More rooms at {hotel.name}</div>
              <div className="ed-actions">
                <Action to={base + "/rooms"}>
                  All {hotelRooms.length} rooms &amp; suites
                </Action>
              </div>
            </div>
            <div className="ed-dir-list">
              {related.map((other) => (
                <Link key={other.slug} to={other.url} className="ed-dir-row">
                  <div>
                    <span className="ed-dir-name">{other.name}</span>
                    <span className="ed-dir-sub">
                      {other.size} m² · Up to {other.max} · {other.view} · From{" "}
                      {formatMoney(other.rate, hotel.currency)} a night
                    </span>
                  </div>
                  <span className="ed-dir-index">{num((other.i ?? 0) + 1)}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {view === "photos" && (
        <Viewer
          photos={r.photos}
          captions={r.captions}
          index={i}
          close={() => show("")}
        />
      )}
      {view === "plan" && (
        <Modal label="Room layout" close={() => show("")} className="floor">
          <h3>{r.name}</h3>
          <ExplorePlan r={r} />
          <small>
            {r.size} m² · {r.level} · Architectural sketch plan, not to scale
          </small>
        </Modal>
      )}
    </div>
  );
}

function ExplorePlan({ r }) {
  const [area, select] = useState(0);
  const idx = r.i ?? 0;
  const flip = idx % 2 === 1;
  const points = [
    [flip ? 72 : 28, 28],
    [flip ? 28 : 72, 20],
    ...([1, 6].includes(idx) ? [[flip ? 28 : 72, 54]] : [[50, 85]]),
  ];
  return (
    <div className="planTour">
      <div className="planDrawing">
        <Plan r={r} />
        {r.captions.map((caption, n) => (
          <button
            key={caption + n}
            aria-label={caption}
            aria-pressed={area === n}
            onClick={() => select(n)}
            style={{
              left: points[n % points.length][0] + "%",
              top: points[n % points.length][1] + "%",
            }}
          >
            {n + 1}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <Photo key={area} id={r.photos[area] || r.photos[0]} eager />
        <em>{r.captions[area] || r.name}</em>
      </div>
    </div>
  );
}
