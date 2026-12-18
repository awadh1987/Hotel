import React, { createContext, useContext, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { formatRate } from "./data";
import { Action, Arrow, Photo } from "./ui";
import {
  itineraryChoices,
  itineraryGroups,
  choiceById,
  sanitizeSavedItems,
  hydrateAndSortItems,
  toggleItineraryItem,
  scheduleItineraryItem,
  swapItineraryItems,
  calculateExtrasTotal,
  buildReservationSearchParams,
} from "./itineraryLogic";

export const choices = itineraryChoices;
const context = createContext();
const STORAGE_KEY = "kaldra.itinerary.v1";

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return sanitizeSavedItems(saved);
  } catch {
    return [];
  }
}

export function Planner({ children }) {
  const [items, set] = useState(load),
    [temporary, flag] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      flag(true);
    }
  }, [items]);

  const list = hydrateAndSortItems(items);

  function toggle(id) {
    set((prev) => toggleItineraryItem(prev, id));
  }
  function schedule(item, day) {
    set((prev) => scheduleItineraryItem(prev, item.id, day));
  }
  function move(a, b) {
    if (!a || !b) return;
    set((prev) => swapItineraryItems(prev, a.idx, b.idx));
  }

  return (
    <context.Provider value={{ list, toggle, schedule, move, temporary }}>
      {children}
    </context.Provider>
  );
}

function Ribbon({ filled }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 22 26"
      width="18"
      height="22"
      stroke="currentColor"
      strokeWidth="1.45"
      fill={filled ? "currentColor" : "none"}
    >
      <path d="M4 2h14v21l-7-5-7 5Z" />
    </svg>
  );
}

export function PlannerLink() {
  const { list } = useContext(context);
  return (
    <Link
      to="/itinerary"
      aria-label={"Your days, " + list.length + " saved"}
      className="label mydays"
      title="Your days"
    >
      <Ribbon filled={!!list.length} />
      <span>Your days</span>
      {list.length > 0 && <b>{list.length}</b>}
    </Link>
  );
}

export function Save({ id, compact = false }) {
  const { list, toggle } = useContext(context);
  const item = choiceById(id);
  if (!item) return null;
  const saved = list.some((v) => v.id === id);
  const replace =
    !saved && item.group === "Stay" && list.some((v) => v.group === "Stay");
  return (
    <button
      className={"save " + (compact ? "compact" : "")}
      aria-pressed={saved}
      aria-label={
        (saved ? "Remove " : replace ? "Swap saved cabin for " : "Keep ") +
        item.title
      }
      onClick={() => toggle(id)}
    >
      <Ribbon filled={saved} />
      {!compact &&
        (saved
          ? "Saved to days"
          : replace
            ? "Swap saved cabin"
            : "Save to days")}
    </button>
  );
}

export function Itinerary() {
  const { list, schedule, move, temporary } = useContext(context);
  const [busy, working] = useState(false),
    [failed, warn] = useState(false);

  const qs = buildReservationSearchParams(list);
  const amount = calculateExtrasTotal(list);

  async function download() {
    working(true);
    warn(false);
    try {
      const { makePDF } = await import("./postcard");
      await makePDF(list);
    } catch {
      warn(true);
    } finally {
      working(false);
    }
  }

  return (
    <section className="itinerary">
      <div className="ed-s2-head">
        <div className="ed-folio-sm">
          KALDRA
          <br />
          Personal Planner
        </div>
        <div className="ed-s2-title">
          <h1 className="ed-display">Your days on the fjord</h1>
        </div>
        <div className="ed-num">{String(list.length).padStart(2, "0")}</div>
      </div>
      <div className="ed-meta">
        <span>
          Saved entries<strong>{list.length} selected</strong>
        </span>
        <span>
          Priced extras<strong>{formatRate(amount)}</strong>
        </span>
        <span>
          Storage
          <strong>{temporary ? "Session only" : "Saved on device"}</strong>
        </span>
        <span>
          Schedule<strong>Flexible until arrival</strong>
        </span>
      </div>
      <div className="bookgrid">
        <div>
          {!list.length && (
            <div className="blank">
              <Photo id="notes-3" />
              <h3>How shall we spend the week?</h3>
              <p>
                Tap the ribbon beside any cabin, dining table or fjord guide, or
                pick straight from the list opposite.
              </p>
            </div>
          )}
          {list.map((item, i) => (
            <React.Fragment key={item.id}>
              {(i === 0 ||
                list[i - 1]?.day !== item.day ||
                list[i - 1]?.group === "Stay") && (
                <h3>
                  {item.group === "Stay" ? "Chosen cabin" : "Day " + item.day}
                </h3>
              )}
              <div className="planLine">
                <Link to={item.url}>
                  <Photo id={item.pic} alt={item.title} />
                </Link>
                <div>
                  <Link to={item.url}>
                    <h3>{item.title}</h3>
                  </Link>
                  <small>{item.line}</small>
                  {item.group !== "Stay" && (
                    <div className="arrange">
                      <select
                        aria-label={"Schedule day for " + item.title}
                        value={item.day}
                        onChange={(e) => schedule(item, +e.target.value)}
                      >
                        {Array.from({ length: 30 }, (_, j) => (
                          <option key={j} value={j + 1}>
                            Day {j + 1}
                          </option>
                        ))}
                      </select>
                      {[-1, 1].map((d) => (
                        <button
                          key={d}
                          disabled={
                            list[i + d]?.day !== item.day ||
                            list[i + d]?.group === "Stay"
                          }
                          aria-label={
                            (d < 0 ? "Shift up " : "Shift down ") + item.title
                          }
                          onClick={() => move(item, list[i + d])}
                        >
                          <Arrow deg={d * 90} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <Save compact id={item.id} />
              </div>
            </React.Fragment>
          ))}
          {list.length > 0 && (
            <div className="export">
              <div className="row">
                <h3>Priced extras</h3>
                <h3>{formatRate(amount)}</h3>
              </div>
              <p>
                Only ticketed expeditions carry into your stay total. Hearth
                tables and village walks stay purely for your own notebook.
                Confirm hours on arrival.
              </p>
              <Action solid to={"/reservations?" + qs}>
                Carry to booking
              </Action>
              <button className="text" disabled={busy} onClick={download}>
                {busy ? "Building…" : "Save itinerary PDF"}
              </button>
              {failed && (
                <p role="alert">
                  Could not build the PDF.{" "}
                  <button className="text" onClick={() => window.print()}>
                    Print this sheet
                  </button>
                </p>
              )}
            </div>
          )}
        </div>
        <aside>
          <h3>Collect ideas</h3>
          <p>Tap a ribbon to keep or clear any entry.</p>
          {itineraryGroups.map((group) => (
            <div className="ed-open-block" key={group}>
              <div className="ed-open-title">{group}</div>
              {itineraryChoices
                .filter((c) => c.group === group)
                .map((c) => (
                  <div className="row" key={c.id}>
                    <Link to={c.url}>
                      {c.title}
                      {c.price ? " · " + formatRate(c.price) : ""}
                    </Link>
                    <Save compact id={c.id} />
                  </div>
                ))}
            </div>
          ))}
        </aside>
      </div>
    </section>
  );
}

export function VisitSummary({ q, length }) {
  const { list } = useContext(context);
  if (!q.has("plan")) return null;
  const visits = q
    .getAll("visit")
    .map(choiceById)
    .filter((c) => c && !c.price && c.group !== "Stay");
  const tooLong = length && list.some((c) => c.day > length + 1);
  return (
    <div className="visit">
      <Link className="text" to="/itinerary">
        Your days
      </Link>
      {visits.length > 0 && (
        <p>Own outings · {visits.map((v) => v.title).join(", ")}</p>
      )}
      {!!tooLong && (
        <p>
          Some sketched outings land after check-out. Trim your days in the
          planner.
        </p>
      )}
    </div>
  );
}
