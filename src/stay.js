import { extras, offers, rooms } from "./data.js";

const DAY_MS = 86400000;
export const WEEKEND_SURCHARGE = 750;
export const PEAK_SEASON_SURCHARGE = 1200;
export const MAX_GUESTS_PER_BOOKING = 5;
export const MAX_STAY_NIGHTS = 30;

export const iso = (t) => new Date(t).toISOString().slice(0, 10);

export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Oslo" }).format(
    new Date(),
  );

export const plus = (d, n) => iso(Date.parse(d) + DAY_MS * n);

export const date = (
  d,
  options = { day: "numeric", month: "short", year: "numeric" },
) => new Date(d).toLocaleDateString("en-GB", { timeZone: "UTC", ...options });

export const nights = (start, end) =>
  (Date.parse(end) - Date.parse(start)) / DAY_MS;

export const isValidStayDate = (d, referenceToday = today()) =>
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  iso(d) === d &&
  d >= referenceToday &&
  d <= plus(referenceToday, 730);

export function nightlyRate(baseRate, dateStr) {
  const t = new Date(dateStr);
  const dow = t.getUTCDay();
  const month = t.getUTCMonth();
  // Fri/Sat weekend supplement + peak fjord summer (Jun–Aug) and winter aurora (Dec–Feb) seasons
  const weekend = dow === 5 || dow === 6 ? WEEKEND_SURCHARGE : 0;
  const peak = [0, 1, 5, 6, 7, 11].includes(month) ? PEAK_SEASON_SURCHARGE : 0;
  return baseRate + weekend + peak;
}

export function stay(q, referenceToday = today()) {
  const a = q.get("in");
  const b = q.get("out");
  const adults = Number(q.get("adults")) || 2;
  const kids = Number(q.get("kids")) || 0;
  const guests = adults + kids;
  const offer = offers.find((o) => o.id === q.get("offer"));
  const min = offer?.min || 1;
  const start = isValidStayDate(a, referenceToday) ? a : null;
  const end = start && isValidStayDate(b, referenceToday) && b > a ? b : null;
  const length = end ? nights(a, b) : 0;
  const party =
    Number.isInteger(adults) &&
    Number.isInteger(kids) &&
    adults >= 1 &&
    kids >= 0 &&
    guests <= MAX_GUESTS_PER_BOOKING;
  const ready = party && length >= min && length <= MAX_STAY_NIGHTS;

  const options = rooms.map((r) => {
    const fees = Array.from(
      { length: Math.min(length, MAX_STAY_NIGHTS) },
      (_, i) => nightlyRate(r.rate, plus(a, i)),
    );
    const base = fees.reduce((s, v) => s + v, 0);
    // Stagger fictional timber-care nights. The flagship Kaldra Suite stays open year-round.
    const closed =
      r.i !== 7 &&
      fees.some((_, i) => (Date.parse(a) / DAY_MS + i + 7 * r.i) % 43 === 0);
    const discount = offer?.discount ? Math.round(base * offer.discount) : 0;
    return {
      ...r,
      fees,
      closed,
      available: ready && guests <= r.max && !closed,
      base,
      discount,
      amount: base - discount,
    };
  });

  const room = options.find((r) => r.slug === q.get("room"));
  const selected = extras.filter(
    (x) => x.id === offer?.gift || q.getAll("add").includes(x.id),
  );
  const price = (x) => (x.id === offer?.gift ? 0 : x.price);
  const total =
    (room?.amount || 0) + selected.reduce((s, x) => s + price(x), 0);

  return {
    start,
    end,
    length,
    guests,
    adults,
    kids,
    party,
    offer,
    min,
    ready,
    options,
    room,
    selected,
    total,
    price,
  };
}
