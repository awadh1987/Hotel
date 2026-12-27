import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatMoney,
  slugifyHotelName,
  buildTenantIdentifiers,
  validateCustomDomain,
  datesOverlap,
  hasBlackoutOverlap,
  computeCommercialTotals,
  validateHotelDraft,
  computeHotelStay,
  sanitizeHotelPayload,
  generateConfirmationCode,
  generateInvoiceNumber,
  THEME_PRESETS,
  isSafeMediaSource,
  sanitizeMediaSource,
  computeHoldExpiry,
  computeExtendedHold,
  computeRemainingHold,
  canExtendBookingHold,
  escapeCsvCell,
  resolveThemeModePalette,
} from './hotelEngine.ts';
import {
  BUILT_IN_HOTELS,
  normalizeHotel,
  createBlankHotelTemplate,
} from './hotelsCatalog.js';

test('formatMoney supports SAR and bilingual Arabic/English formatting', () => {
  assert.equal(formatMoney(2450, 'SAR', 'en'), 'SAR 2,450');
  assert.equal(formatMoney(2450, 'SAR', 'ar'), '2,450 ر.س');
  assert.equal(formatMoney(690, 'EUR', 'en'), '€690');
  assert.equal(formatMoney(165000, 'JPY', 'en'), '¥165,000');
});

test('buildTenantIdentifiers produces deterministic PostgreSQL tenant keys and schema namespaces', () => {
  const ids = buildTenantIdentifiers('Dar AlUla Resort!');
  assert.equal(ids.tenantKey, 'tn_dar_alula_resort');
  assert.equal(ids.dbSchemaName, 'tenant_dar_alula_resort');
});

test('validateCustomDomain accepts valid hostnames and rejects URLs/spaces', () => {
  assert.equal(validateCustomDomain(''), true);
  assert.equal(validateCustomDomain('booking.daralula.sa'), true);
  assert.equal(validateCustomDomain('https://booking.daralula.sa'), false);
  assert.equal(validateCustomDomain('bad domain.com'), false);
});

test('datesOverlap accurately prevents double booking while allowing back-to-back checkout/checkin', () => {
  assert.equal(datesOverlap('2026-10-10', '2026-10-13', '2026-10-12', '2026-10-15'), true);
  assert.equal(datesOverlap('2026-10-10', '2026-10-13', '2026-10-13', '2026-10-16'), false);
  assert.equal(datesOverlap('2026-10-10', '2026-10-13', '2026-10-08', '2026-10-10'), false);
});

test('hasBlackoutOverlap catches blocked stay nights and ignores checkout date', () => {
  const blocked = ['2026-11-15', '2026-11-20'];
  assert.equal(hasBlackoutOverlap('2026-11-14', '2026-11-16', blocked), '2026-11-15');
  assert.equal(hasBlackoutOverlap('2026-11-16', '2026-11-20', blocked), null);
});

test('computeCommercialTotals computes service fee, VAT, grand total, deposit, and balance', () => {
  const res = computeCommercialTotals({
    roomAmount: 2000,
    extrasTotal: 0,
    serviceFeePct: 5,
    vatPct: 15,
    depositPct: 25,
  });
  assert.equal(res.serviceFeeAmount, 100);
  assert.equal(res.vatAmount, 315);
  assert.equal(res.grandTotal, 2415);
  assert.equal(res.depositDue, 604);
  assert.equal(res.balanceAtProperty, 1811);
});

test('validateHotelDraft rejects malformed slugs, custom domains, and empty rooms', () => {
  const bad = {
    ...createBlankHotelTemplate(),
    name: '',
    slug: 'INVALID SLUG!',
    receiptPrefix: '123',
    customDomain: 'https://bad/url',
    rooms: [],
  };
  const errors = validateHotelDraft(bad);
  assert.ok(errors.length >= 5);

  const good = createBlankHotelTemplate({ name: 'Qasr Diriyah', slug: 'qasr-diriyah' });
  assert.deepEqual(validateHotelDraft(good), []);
});

test('computeHotelStay enforces live unavailable rooms, promo codes, and commercial VAT', () => {
  const alula = normalizeHotel(BUILT_IN_HOTELS.find((h) => h.slug === 'dar-alula'));
  const params = new URLSearchParams({
    in: '2026-10-06',
    out: '2026-10-08',
    adults: '2',
    room: 'canyon-suite',
    promo: 'ALULA10',
  });
  const openStay = computeHotelStay(alula, params, '2026-10-01', []);
  assert.equal(openStay.ready, true);
  assert.equal(openStay.room?.available, true);
  assert.equal(openStay.room?.base, 4900);
  assert.equal(openStay.room?.promoDiscount, 490);
  assert.equal(openStay.subtotal, 4410);
  assert.equal(openStay.serviceFeeAmount, 221);
  assert.equal(openStay.vatAmount, 695);
  assert.equal(openStay.total, 5326);

  const lockedStay = computeHotelStay(alula, params, '2026-10-01', ['canyon-suite']);
  assert.equal(lockedStay.room?.available, false);
  assert.equal(lockedStay.room?.closedByReservation, true);
});

test('sanitizeHotelPayload preserves bilingual Arabic fields, isolation metadata, themes, and safe media URLs', () => {
  const draft = {
    ...createBlankHotelTemplate({ name: 'Alba House', nameAr: 'دار ألبا', slug: 'alba-house' }),
    customDomain: 'book.albahouse.sa',
    tempHoldEnabled: true,
    defaultHoldHours: 36,
    maxHoldExtensions: 4,
    hotelAdminEmails: ['Manager@Alba.sa', 'not-an-email'],
    theme: {
      ...THEME_PRESETS[3].theme,
      brandColor: '#c88c4b',
      appearance: 'transparent' as const,
      glassOpacity: 66,
    },
    rooms: [
      {
        ...createBlankHotelTemplate().rooms[0],
        photos: ['salon', 'https://cdn.example.com/room.jpg', 'javascript:alert(1)'],
      },
    ],
  };
  const payload = sanitizeHotelPayload(draft, 'uid_owner_123');
  assert.equal(payload.tenantKey, 'tn_alba_house');
  assert.equal(payload.dbSchemaName, 'tenant_alba_house');
  assert.equal(payload.nameAr, 'دار ألبا');
  assert.equal(payload.customDomain, 'book.albahouse.sa');
  assert.equal(payload.defaultHoldHours, 36);
  assert.equal(payload.maxHoldExtensions, 4);
  assert.deepEqual(payload.hotelAdminEmails, ['manager@alba.sa']);
  assert.equal(payload.theme.appearance, 'transparent');
  assert.equal(payload.theme.brandColor, '#c88c4b');
  assert.deepEqual(payload.rooms[0].photos, [
    'salon',
    'https://cdn.example.com/room.jpg',
    'salon',
  ]);
  assert.match(generateConfirmationCode(payload.receiptPrefix), /^[A-Z]{2,4}-[A-Z0-9]{6}$/);
  assert.match(generateInvoiceNumber(payload.receiptPrefix), /^INV-[A-Z]{2,4}-\d{4}-[A-Z0-9]{5}$/);
});

test('isSafeMediaSource blocks XSS/SVG payloads and accepts presets, https URLs, and raster data URLs', () => {
  assert.equal(isSafeMediaSource('salon'), true);
  assert.equal(isSafeMediaSource('https://example.com/photo.jpg'), true);
  assert.equal(isSafeMediaSource('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);
  assert.equal(isSafeMediaSource('javascript:alert(1)'), false);
  assert.equal(isSafeMediaSource('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(sanitizeMediaSource('javascript:evil()', 'cover'), 'cover');
});

test('temporary hold timer math computes expiry, urgency, and admin extensions accurately', () => {
  const start = new Date('2026-12-18T10:00:00.000Z');
  const exp = computeHoldExpiry(24, start);
  assert.equal(exp.toISOString(), '2026-12-19T10:00:00.000Z');

  // 23 hours 30 minutes left -> normal
  const normal = computeRemainingHold(exp, new Date('2026-12-18T10:30:00.000Z').getTime());
  assert.equal(normal.expired, false);
  assert.equal(normal.urgency, 'normal');
  assert.equal(normal.formatted, '23:30:00');

  // 45 minutes left -> critical
  const critical = computeRemainingHold(exp, new Date('2026-12-19T09:15:00.000Z').getTime());
  assert.equal(critical.urgency, 'critical');
  assert.equal(critical.formatted, '00:45:00');

  // Past expiry -> expired
  const expired = computeRemainingHold(exp, new Date('2026-12-19T10:01:00.000Z').getTime());
  assert.equal(expired.expired, true);
  assert.equal(expired.urgency, 'expired');

  // Admin extends active hold by 12 hours
  const ext = computeExtendedHold(exp, 12, new Date('2026-12-18T12:00:00.000Z').getTime());
  assert.equal(ext.nextExpiresAt.toISOString(), '2026-12-19T22:00:00.000Z');
  assert.equal(ext.addedHours, 12);

  // Admin extension eligibility check
  assert.equal(canExtendBookingHold({ status: 'pending_hold', holdExtendedCount: 1, maxHoldExtensions: 3 }).allowed, true);
  assert.equal(canExtendBookingHold({ status: 'pending_hold', holdExtendedCount: 3, maxHoldExtensions: 3 }).allowed, false);
  assert.equal(canExtendBookingHold({ status: 'confirmed', holdExtendedCount: 0, maxHoldExtensions: 3 }).allowed, false);
});

test('resolveThemeModePalette supports Light, Dark, and Transparent glass overrides while preserving brandColor', () => {
  const lightBase = THEME_PRESETS[0].theme;
  const asDark = resolveThemeModePalette(lightBase, 'dark');
  assert.equal(asDark.appearance, 'dark');
  assert.equal(asDark.brandColor, lightBase.brandColor);
  assert.equal(asDark.paper, '#0f1318');

  const asGlass = resolveThemeModePalette(lightBase, 'transparent');
  assert.equal(asGlass.appearance, 'transparent');
  assert.equal(asGlass.brandColor, lightBase.brandColor);
});

test('escapeCsvCell neutralizes spreadsheet formula prefixes', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A5)'), "'=SUM(A1:A5)");
  assert.equal(escapeCsvCell('Hello, "World"'), '"Hello, ""World"""');
});

test('buildTenantDomainHierarchy and resolveHostToTenantRoute resolve multi-tenant subdomains and custom domains', async () => {
  const { buildTenantDomainHierarchy, resolveHostToTenantRoute } = await import('./hotelEngine.ts');
  const alula = normalizeHotel(BUILT_IN_HOTELS.find((h) => h.slug === 'dar-alula'));
  const hierarchy = buildTenantDomainHierarchy(alula);
  assert.equal(hierarchy.nodes.length, 6);
  assert.equal(hierarchy.publicSubdomains.length, 4);
  assert.equal(hierarchy.internalSubdomains.length, 2);
  assert.equal(hierarchy.nodes.find((s) => s.id === 'accounting')?.scope, 'internal');
  assert.equal(hierarchy.nodes.find((s) => s.id === 'accounting')?.routePath, '/dar-alula/admin/accounting');
  assert.equal(hierarchy.nodes.find((s) => s.id === 'panorama')?.scope, 'public');
  assert.equal(hierarchy.nodes.find((s) => s.id === 'panorama')?.routePath, '/dar-alula/panorama');

  const resolvedErp = resolveHostToTenantRoute('erp.dar-alula.hotelbooking.app', BUILT_IN_HOTELS);
  assert.equal(resolvedErp?.slug, 'dar-alula');
  assert.equal(resolvedErp?.routePath, '/dar-alula/admin/accounting');

  const resolvedStory = resolveHostToTenantRoute('story.kaldra.hotelbooking.app', BUILT_IN_HOTELS);
  assert.equal(resolvedStory?.slug, 'kaldra');
  assert.equal(resolvedStory?.routePath, '/kaldra/panorama');

  const resolvedCustom = resolveHostToTenantRoute('stay.daralula.sa', [
    { slug: 'dar-alula', customDomain: 'stay.daralula.sa' },
  ]);
  assert.equal(resolvedCustom?.slug, 'dar-alula');
  assert.equal(resolvedCustom?.routePath, '/dar-alula');
});
