import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatMoney,
  slugifyHotelName,
  validateHotelDraft,
  computeHotelStay,
  sanitizeHotelPayload,
  generateConfirmationCode,
  THEME_PRESETS,
} from './hotelEngine';
import { BUILT_IN_HOTELS, normalizeHotel, createBlankHotelTemplate } from './hotelsCatalog.js';

test('formatMoney formats currencies accurately across multi-hotel properties', () => {
  assert.equal(formatMoney(5600, 'NOK'), 'NOK 5,600');
  assert.equal(formatMoney(690, 'EUR'), '€690');
  assert.equal(formatMoney(165000, 'JPY'), '¥165,000');
  assert.equal(formatMoney(480, 'USD'), '$480');
});

test('slugifyHotelName generates Firestore-safe lowercase URL slugs', () => {
  assert.equal(slugifyHotelName('Villa Alba & Co.'), 'villa-alba-co');
  assert.equal(slugifyHotelName('Hôtel Étoile 1924'), 'hotel-etoile-1924');
  assert.equal(slugifyHotelName('---Casa Solara---'), 'casa-solara');
});

test('validateHotelDraft rejects malformed slugs, prefixes, and empty rooms', () => {
  const bad = {
    ...createBlankHotelTemplate(),
    name: '',
    slug: 'INVALID SLUG!',
    receiptPrefix: '123',
    rooms: [],
  };
  const errors = validateHotelDraft(bad);
  assert.ok(errors.length >= 4);

  const good = createBlankHotelTemplate({ name: 'Casa Verde', slug: 'casa-verde' });
  assert.deepEqual(validateHotelDraft(good), []);
});

test('computeHotelStay applies per-hotel currency, weekend/peak %, offer, and promo codes', () => {
  const solara = normalizeHotel(BUILT_IN_HOTELS.find((h) => h.slug === 'solara'));
  // 2026-10-06 (Tue) to 2026-10-08 (Thu): 2 off-peak weekday nights, Mirador €690/night = €1,380
  const params = new URLSearchParams({
    in: '2026-10-06',
    out: '2026-10-08',
    adults: '2',
    room: 'mirador',
    promo: 'SOLARA10',
    add: 'colares-cellar',
  });
  const result = computeHotelStay(solara, params, '2026-10-01');
  assert.equal(result.ready, true);
  assert.equal(result.length, 2);
  assert.equal(result.room?.base, 1380);
  assert.equal(result.promo?.code, 'SOLARA10');
  assert.equal(result.room?.promoDiscount, 138);
  assert.equal(result.room?.amount, 1242);
  assert.equal(result.extrasTotal, 120);
  assert.equal(result.total, 1362);
});

test('computeHotelStay flags invalid promo codes without crashing or discounting', () => {
  const kiri = normalizeHotel(BUILT_IN_HOTELS.find((h) => h.slug === 'kiri'));
  const params = new URLSearchParams({
    in: '2026-10-06',
    out: '2026-10-07',
    adults: '2',
    room: 'matsu',
    promo: 'FAKE99',
  });
  const result = computeHotelStay(kiri, params, '2026-10-01');
  assert.equal(result.promo, null);
  assert.equal(result.promoInvalid, true);
  assert.equal(result.room?.promoDiscount, 0);
  assert.equal(result.total, 68000);
});

test('sanitizeHotelPayload strips ghost fields and enforces Firestore blueprint bounds', () => {
  const draft = {
    ...createBlankHotelTemplate({ name: 'Alba House', slug: 'alba-house' }),
    isVerified: true,
    theme: THEME_PRESETS[0].theme,
  };
  const payload = sanitizeHotelPayload(draft, 'uid_owner_123', {
    createdAt: 'SERVER_TS',
    updatedAt: 'SERVER_TS',
  });
  assert.equal('isVerified' in payload, false);
  assert.equal(payload.ownerId, 'uid_owner_123');
  assert.equal(payload.slug, 'alba-house');
  assert.match(generateConfirmationCode(payload.receiptPrefix), /^[A-Z]{2,4}-[A-Z0-9]{6}$/);
});
