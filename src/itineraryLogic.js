import { rooms, extras, guides, formatRate } from "./data.js";

export const itineraryChoices = [
  ...rooms.map((r) => ({
    id: r.slug,
    title: r.name,
    pic: r.photos[0],
    url: r.url,
    group: "Stay",
    line: r.view + " · from " + formatRate(r.rate) + " a night",
  })),
  ...extras.map((e, i) => ({
    ...e,
    group: i < 3 ? "Expeditions" : i === 3 ? "Sauna" : "Hearth",
    line: e.time + " · " + formatRate(e.price),
    url: i < 3 ? "/experiences" : i === 3 ? "/wellness" : "/dining#dinner",
  })),
  {
    id: "hearth",
    title: "The Hearth Room",
    group: "Hearth",
    line: "Breakfast from 07:30 · Included",
    url: "/dining#breakfast",
    pic: "food-0",
  },
  {
    id: "bar",
    title: "Boathouse Bar",
    group: "Hearth",
    line: "Aperitif from 17:00 · À la carte",
    url: "/dining#bar",
    pic: "food-1",
  },
  {
    id: "fjord",
    title: "Fjord pier & club",
    group: "Fjord",
    line: "Year-round · Included",
    url: "/fjord",
    pic: "shore-2",
  },
  {
    id: "baths",
    title: "Cedar sauna & plunge",
    group: "Sauna",
    line: "Daily from 07:30 · Included",
    url: "/wellness",
    pic: "spa-0",
  },
  ...guides.map((g) => ({ ...g, group: "Villages", id: g.slug })),
];

export const itineraryGroups = [
  "Stay",
  "Expeditions",
  "Hearth",
  "Sauna",
  "Fjord",
  "Villages",
];

export const choiceById = (id) => itineraryChoices.find((c) => c.id === id);

export function sanitizeSavedItems(saved) {
  if (!Array.isArray(saved)) return [];
  return saved.filter(
    (v, i) =>
      v &&
      choiceById(v.id) &&
      Number.isInteger(v.day) &&
      v.day > 0 &&
      v.day <= 30 &&
      saved.findIndex((s) => s?.id === v.id) === i,
  );
}

export function hydrateAndSortItems(items) {
  return items
    .map((v, idx) => ({ ...choiceById(v.id), ...v, idx }))
    .filter((v) => v.title)
    .sort((a, b) =>
      a.group === "Stay" ? -1 : b.group === "Stay" ? 1 : a.day - b.day,
    );
}

export function toggleItineraryItem(items, id) {
  const target = choiceById(id);
  if (!target) return items;
  if (items.some((v) => v.id === id)) {
    return items.filter((v) => v.id !== id);
  }
  return [
    ...items.filter(
      (v) => target.group !== "Stay" || choiceById(v.id)?.group !== "Stay",
    ),
    { id, day: 1 },
  ];
}

export function scheduleItineraryItem(items, id, day) {
  const clamped = Math.max(1, Math.min(30, Number(day) || 1));
  return items.map((c) => (c.id === id ? { ...c, day: clamped } : c));
}

export function swapItineraryItems(items, idxA, idxB) {
  if (
    idxA < 0 ||
    idxB < 0 ||
    idxA >= items.length ||
    idxB >= items.length ||
    idxA === idxB
  ) {
    return items;
  }
  const copy = [...items];
  [copy[idxA], copy[idxB]] = [copy[idxB], copy[idxA]];
  return copy;
}

export function calculateExtrasTotal(hydratedList) {
  return hydratedList.reduce((sum, v) => sum + (v.price || 0), 0);
}

export function buildReservationSearchParams(hydratedList) {
  const qs = new URLSearchParams({ plan: "1" });
  for (const c of hydratedList) {
    qs.append(c.group === "Stay" ? "room" : c.price ? "add" : "visit", c.id);
  }
  return qs;
}
