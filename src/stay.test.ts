import test from "node:test";
import assert from "node:assert/strict";
import {
  nights,
  plus,
  nightlyRate,
  stay,
  WEEKEND_SURCHARGE,
  PEAK_SEASON_SURCHARGE,
} from "./stay";
import { rooms, extras, formatRate } from "./data";
import {
  sanitizeSavedItems,
  hydrateAndSortItems,
  toggleItineraryItem,
  scheduleItineraryItem,
  swapItineraryItems,
  calculateExtrasTotal,
  buildReservationSearchParams,
} from "./itineraryLogic";

const REF_TODAY = "2026-04-01";

test("nights and plus compute exact UTC date spans", () => {
  assert.equal(nights("2026-05-10", "2026-05-14"), 4);
  assert.equal(plus("2026-05-10", 4), "2026-05-14");
});

test("formatRate renders NOK currency with tabular separators", () => {
  assert.equal(formatRate(5600), "NOK 5,600");
  assert.equal(formatRate(18900), "NOK 18,900");
});

test("nightlyRate applies weekend and peak fjord/aurora seasonal supplements", () => {
  const base = 5600;
  // 2026-04-15 is Wednesday in off-peak April -> base only
  assert.equal(nightlyRate(base, "2026-04-15"), base);
  // 2026-04-17 is Friday in April -> weekend surcharge only
  assert.equal(nightlyRate(base, "2026-04-17"), base + WEEKEND_SURCHARGE);
  // 2026-07-08 is Wednesday in peak July -> peak season surcharge only
  assert.equal(nightlyRate(base, "2026-07-08"), base + PEAK_SEASON_SURCHARGE);
  // 2026-07-11 is Saturday in peak July -> weekend + peak surcharges
  assert.equal(
    nightlyRate(base, "2026-07-11"),
    base + WEEKEND_SURCHARGE + PEAK_SEASON_SURCHARGE,
  );
  // 2026-12-19 is Saturday in peak aurora December -> weekend + peak surcharges
  assert.equal(
    nightlyRate(base, "2026-12-19"),
    base + WEEKEND_SURCHARGE + PEAK_SEASON_SURCHARGE,
  );
});

test("stay enforces offer minimum nights, 15% multi-night discount, and complimentary gifts", () => {
  // 2 nights with 'long' (4-night min) offer -> not ready
  const shortStay = stay(
    new URLSearchParams({
      in: "2026-04-13",
      out: "2026-04-15",
      offer: "long",
      room: "kaldra",
    }),
    REF_TODAY,
  );
  assert.equal(shortStay.ready, false);
  assert.equal(shortStay.min, 4);

  // 4 off-peak weekday nights (Mon–Thu, Apr 13–17) in Kaldra Suite with 15% 'long' discount
  const longStay = stay(
    new URLSearchParams({
      in: "2026-04-13",
      out: "2026-04-17",
      offer: "long",
      room: "kaldra",
    }),
    REF_TODAY,
  );
  assert.equal(longStay.ready, true);
  assert.equal(longStay.room.available, true);
  const expectedBase = rooms[7].rate * 4;
  const expectedDiscount = Math.round(expectedBase * 0.15);
  assert.equal(longStay.room.base, expectedBase);
  assert.equal(longStay.room.discount, expectedDiscount);
  assert.equal(longStay.total, expectedBase - expectedDiscount);

  // 2 nights with 'table' offer includes complimentary hearth supper (price = 0)
  const supperStay = stay(
    new URLSearchParams({
      in: "2026-04-13",
      out: "2026-04-15",
      offer: "table",
      room: "kaldra",
    }),
    REF_TODAY,
  );
  assert.equal(supperStay.selected.some((x) => x.id === "supper"), true);
  const supperExtra = extras.find((x) => x.id === "supper");
  assert.equal(supperStay.price(supperExtra), 0);
  assert.equal(supperStay.total, supperStay.room.amount);
});

test("stay respects cabin occupancy limits and rejects over-capacity bookings", () => {
  const familyOfFour = stay(
    new URLSearchParams({
      in: "2026-04-13",
      out: "2026-04-15",
      adults: "2",
      kids: "2",
      room: "bjork",
    }),
    REF_TODAY,
  );
  // Bjørk Cabin sleeps max 2 -> unavailable for 4 guests
  assert.equal(familyOfFour.ready, true);
  assert.equal(familyOfFour.room.available, false);
  // Kaldra Suite sleeps 4 -> available
  const kaldraOption = familyOfFour.options.find((r) => r.slug === "kaldra");
  assert.equal(kaldraOption.available, true);
});

test("itineraryLogic toggles single Stay, schedules days, swaps order, and totals priced extras", () => {
  let items = [];
  // Add a cabin
  items = toggleItineraryItem(items, "bjork");
  assert.equal(items.length, 1);
  // Adding a second cabin swaps out the first Stay automatically
  items = toggleItineraryItem(items, "kaldra");
  assert.equal(items.length, 1);
  assert.equal(items[0].id, "kaldra");

  // Add two paid expeditions and one free guide
  items = toggleItineraryItem(items, "boat");
  items = toggleItineraryItem(items, "forage");
  items = toggleItineraryItem(items, "undredal");
  assert.equal(items.length, 4);

  // Schedule foraging for Day 2
  items = scheduleItineraryItem(items, "forage", 2);
  const hydrated = hydrateAndSortItems(items);
  assert.equal(hydrated[0].group, "Stay");
  assert.equal(hydrated[0].id, "kaldra");
  assert.equal(hydrated.find((x) => x.id === "forage").day, 2);

  // Total extras includes only priced items (boat 4600 + forage 1850 = 6450)
  assert.equal(calculateExtrasTotal(hydrated), 4600 + 1850);

  // Build reservation query params
  const params = buildReservationSearchParams(hydrated);
  assert.equal(params.get("room"), "kaldra");
  assert.deepEqual(params.getAll("add"), ["boat", "forage"]);
  assert.deepEqual(params.getAll("visit"), ["undredal"]);

  // Sanitize rejects invalid ids or out-of-range days and deduplicates
  const cleaned = sanitizeSavedItems([
    { id: "kaldra", day: 1 },
    { id: "kaldra", day: 2 },
    { id: "nonexistent", day: 1 },
    { id: "boat", day: 99 },
    { id: "forage", day: 3 },
  ]);
  assert.deepEqual(cleaned, [
    { id: "kaldra", day: 1 },
    { id: "forage", day: 3 },
  ]);

  // Swap order
  const swapped = swapItineraryItems(cleaned, 0, 1);
  assert.equal(swapped[0].id, "forage");
  assert.equal(swapped[1].id, "kaldra");
});
