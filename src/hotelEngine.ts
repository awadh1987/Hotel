import { plus, nights, isValidStayDate } from './stay.js';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'NOK' | 'CHF' | 'JPY' | 'AED';

export const SUPPORTED_CURRENCIES: CurrencyCode[] = [
  'USD',
  'EUR',
  'GBP',
  'NOK',
  'CHF',
  'JPY',
  'AED',
];

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; prefix: boolean; label: string }
> = {
  USD: { symbol: '$', prefix: true, label: 'USD ($)' },
  EUR: { symbol: '€', prefix: true, label: 'EUR (€)' },
  GBP: { symbol: '£', prefix: true, label: 'GBP (£)' },
  NOK: { symbol: 'NOK ', prefix: true, label: 'NOK (kr)' },
  CHF: { symbol: 'CHF ', prefix: true, label: 'CHF' },
  JPY: { symbol: '¥', prefix: true, label: 'JPY (¥)' },
  AED: { symbol: 'AED ', prefix: true, label: 'AED' },
};

export interface HotelTheme {
  paper: string;
  ink: string;
  sea: string;
  olive: string;
  vermilion: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  vibe: string;
  theme: HotelTheme;
}

export const PLATFORM_DEFAULT_THEME: HotelTheme = {
  paper: '#f7f6f2',
  ink: '#182226',
  sea: '#122129',
  olive: '#3b4e47',
  vermilion: '#c45534',
};

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'nordic-slate',
    name: 'Nordic Slate',
    vibe: 'Birch timber, Otta slate & Falu red',
    theme: {
      paper: '#f7f6f2',
      ink: '#1b2a2f',
      sea: '#10242e',
      olive: '#3e544a',
      vermilion: '#b83b28',
    },
  },
  {
    id: 'mediterranean-chalk',
    name: 'Mediterranean Chalk',
    vibe: 'Sun-warmed limestone, olive & terracotta',
    theme: {
      paper: '#fbf7f0',
      ink: '#26231f',
      sea: '#173245',
      olive: '#5b6647',
      vermilion: '#c45534',
    },
  },
  {
    id: 'kyoto-hinoki',
    name: 'Kyoto Hinoki',
    vibe: 'Washi ivory, sumi ink, moss & persimmon',
    theme: {
      paper: '#f6f3eb',
      ink: '#202221',
      sea: '#1d2b24',
      olive: '#4c5e4b',
      vermilion: '#b54426',
    },
  },
  {
    id: 'alpine-obsidian',
    name: 'Alpine Mineral',
    vibe: 'Glacier linen, graphite & burnt amber',
    theme: {
      paper: '#f4f4f1',
      ink: '#16181a',
      sea: '#1b222c',
      olive: '#424b45',
      vermilion: '#a65328',
    },
  },
  {
    id: 'desert-limestone',
    name: 'Desert Travertine',
    vibe: 'Sandstone plaster, espresso & ochre',
    theme: {
      paper: '#f9f3ea',
      ink: '#2b221b',
      sea: '#2f2620',
      olive: '#6c5a44',
      vermilion: '#b64b2a',
    },
  },
];

export interface HotelRoom {
  slug: string;
  name: string;
  type: string;
  size: number;
  max: number;
  view: string;
  beds: string;
  level: string;
  feature: string;
  rate: number;
  line: string;
  copy: string;
  photos: string[];
  captions: string[];
  i?: number;
  url?: string;
}

export interface HotelExperience {
  id: string;
  title: string;
  time: string;
  price: number;
  copy: string;
  pic: string;
}

export interface HotelOffer {
  id: string;
  name: string;
  min: number;
  discount: number;
  gift?: string;
  copy: string;
  pic?: string;
}

export interface HotelPromoCode {
  code: string;
  pct: number;
  minNights: number;
  label: string;
}

export interface HotelRecord {
  slug: string;
  ownerId: string;
  name: string;
  tagline: string;
  location: string;
  region: string;
  founded: string;
  receiptPrefix: string;
  currency: CurrencyCode;
  timezone: string;
  contactEmail: string;
  contactPhone: string;
  checkInTime: string;
  checkOutTime: string;
  weekendSurchargePct: number;
  peakSurchargePct: number;
  theme: HotelTheme;
  heroPhotoId: string;
  story: string;
  rooms: HotelRoom[];
  experiences: HotelExperience[];
  offers: HotelOffer[];
  promoCodes: HotelPromoCode[];
  published: boolean;
  isBuiltIn?: boolean;
  isFlagshipPanorama?: boolean;
  isCloud?: boolean;
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PREFIX_RE = /^[A-Z]{2,4}$/;

export function formatMoney(
  amount: number,
  currency: CurrencyCode = 'USD',
): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const meta = CURRENCY_META[currency] || CURRENCY_META.USD;
  return meta.symbol + safe.toLocaleString('en-US');
}

export function slugifyHotelName(input: string): string {
  return String(input || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function todayInTimezone(timezone = 'UTC'): string {
  try {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: timezone }).format(
      new Date(),
    );
  } catch {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'UTC' }).format(
      new Date(),
    );
  }
}

export function validateHotelDraft(draft: Partial<HotelRecord>): string[] {
  const errors: string[] = [];
  const name = (draft.name || '').trim();
  const slug = (draft.slug || '').trim();
  const location = (draft.location || '').trim();
  const prefix = (draft.receiptPrefix || '').trim().toUpperCase();

  if (!name || name.length > 80) {
    errors.push('Hotel name must be between 1 and 80 characters.');
  }
  if (!SLUG_RE.test(slug) || slug.length < 2 || slug.length > 48) {
    errors.push(
      'URL slug must be 2–48 lowercase letters, numbers, or hyphens (e.g. villa-alba).',
    );
  }
  if (!location || location.length > 100) {
    errors.push('Location is required (max 100 characters).');
  }
  if (!PREFIX_RE.test(prefix)) {
    errors.push('Receipt prefix must be 2–4 uppercase letters (e.g. VA).');
  }
  if (
    !draft.currency ||
    !SUPPORTED_CURRENCIES.includes(draft.currency as CurrencyCode)
  ) {
    errors.push('Choose a supported currency.');
  }
  const t = draft.theme;
  if (
    !t ||
    !HEX_RE.test(t.paper) ||
    !HEX_RE.test(t.ink) ||
    !HEX_RE.test(t.sea) ||
    !HEX_RE.test(t.olive) ||
    !HEX_RE.test(t.vermilion)
  ) {
    errors.push('All five brand theme colors must be valid 6-digit hex codes.');
  }
  if (!Array.isArray(draft.rooms) || draft.rooms.length === 0) {
    errors.push('Add at least one bookable room or suite.');
  } else if (draft.rooms.length > 24) {
    errors.push('A hotel may list up to 24 room categories.');
  }
  return errors;
}

export function computeHotelNightlyRate(
  baseRate: number,
  dateStr: string,
  hotel: Pick<
    HotelRecord,
    'slug' | 'weekendSurchargePct' | 'peakSurchargePct'
  >,
): number {
  const d = new Date(dateStr);
  const dow = d.getUTCDay();
  const month = d.getUTCMonth();
  const isWeekend = dow === 5 || dow === 6;
  const isPeak = [0, 1, 5, 6, 7, 11].includes(month);

  if (hotel.slug === 'kaldra' && hotel.weekendSurchargePct === undefined) {
    return baseRate + (isWeekend ? 750 : 0) + (isPeak ? 1200 : 0);
  }

  const weekendAdd = isWeekend
    ? Math.round(baseRate * ((hotel.weekendSurchargePct || 0) / 100))
    : 0;
  const peakAdd = isPeak
    ? Math.round(baseRate * ((hotel.peakSurchargePct || 0) / 100))
    : 0;
  return baseRate + weekendAdd + peakAdd;
}

export function computeHotelStay(
  hotel: HotelRecord,
  q: URLSearchParams,
  referenceToday?: string,
) {
  const refToday = referenceToday || todayInTimezone(hotel.timezone);
  const a = q.get('in') || '';
  const b = q.get('out') || '';
  const adults = Number(q.get('adults')) || 2;
  const kids = Number(q.get('kids')) || 0;
  const guests = adults + kids;
  const offerList = hotel.offers || [];
  const extrasList = hotel.experiences || [];
  const promoList = hotel.promoCodes || [];
  const maxRoomCapacity = Math.max(
    4,
    ...(hotel.rooms || []).map((r) => Number(r.max) || 2),
  );

  const offer = offerList.find((o) => o.id === q.get('offer'));
  const min = offer?.min || 1;
  const start = isValidStayDate(a, refToday) ? a : null;
  const end = start && isValidStayDate(b, refToday) && b > a ? b : null;
  const length = end ? nights(a, b) : 0;
  const party =
    Number.isInteger(adults) &&
    Number.isInteger(kids) &&
    adults >= 1 &&
    kids >= 0 &&
    guests <= Math.min(12, maxRoomCapacity + 2);
  const ready = party && length >= min && length <= 30;

  const rawPromo = (q.get('promo') || '').trim().toUpperCase();
  const matchedPromo = rawPromo
    ? promoList.find(
        (p) =>
          p.code.toUpperCase() === rawPromo &&
          length >= (Number(p.minNights) || 1),
      ) || null
    : null;

  const options = (hotel.rooms || []).map((r, idx) => {
    const i = typeof r.i === 'number' ? r.i : idx;
    const fees = Array.from({ length: Math.min(length, 30) }, (_, dayIdx) =>
      computeHotelNightlyRate(r.rate, plus(a, dayIdx), hotel),
    );
    const base = fees.reduce((sum, val) => sum + val, 0);
    const closed =
      hotel.slug === 'kaldra' &&
      i !== 7 &&
      fees.some((_, dayIdx) => (Date.parse(a) / 86400000 + dayIdx + 7 * i) % 43 === 0);
    const offerDiscount = offer?.discount ? Math.round(base * offer.discount) : 0;
    const afterOffer = base - offerDiscount;
    const promoDiscount = matchedPromo
      ? Math.round(afterOffer * (matchedPromo.pct / 100))
      : 0;
    const discount = offerDiscount + promoDiscount;
    return {
      ...r,
      i,
      fees,
      closed,
      available: ready && guests <= r.max && !closed,
      base,
      offerDiscount,
      promoDiscount,
      discount,
      amount: Math.max(0, base - discount),
    };
  });

  const room = options.find((r) => r.slug === q.get('room'));
  const selected = extrasList.filter(
    (x) => x.id === offer?.gift || q.getAll('add').includes(x.id),
  );
  const price = (x: HotelExperience) => (x.id === offer?.gift ? 0 : x.price);
  const extrasTotal = selected.reduce((sum, x) => sum + price(x), 0);
  const total = (room?.amount || 0) + extrasTotal;

  return {
    start,
    end,
    length,
    guests,
    adults,
    kids,
    party,
    offer,
    promo: matchedPromo,
    promoInput: rawPromo,
    promoInvalid: Boolean(rawPromo) && !matchedPromo && ready,
    min,
    ready,
    options,
    room,
    selected,
    extrasTotal,
    total,
    price,
  };
}

export function generateConfirmationCode(prefix = 'HB'): string {
  const cleanPrefix = (prefix || 'HB')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 4)
    .padEnd(2, 'H');
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()
      : Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${cleanPrefix}-${randomPart}`;
}

export function sanitizeHotelPayload(
  draft: HotelRecord,
  ownerId: string,
  timestamps: { createdAt: unknown; updatedAt: unknown },
) {
  const clamp = (s: unknown, max: number) => String(s || '').trim().slice(0, max);
  return {
    ownerId: clamp(ownerId, 128),
    slug: slugifyHotelName(draft.slug || draft.name),
    name: clamp(draft.name, 80),
    tagline: clamp(draft.tagline, 180),
    location: clamp(draft.location, 100),
    region: clamp(draft.region, 100),
    founded: clamp(draft.founded, 12),
    receiptPrefix: clamp(draft.receiptPrefix, 4)
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 4) || 'HB',
    currency: SUPPORTED_CURRENCIES.includes(draft.currency)
      ? draft.currency
      : 'USD',
    timezone: clamp(draft.timezone || 'UTC', 64),
    contactEmail: clamp(draft.contactEmail, 120),
    contactPhone: clamp(draft.contactPhone, 40),
    checkInTime: clamp(draft.checkInTime || '15:00', 16),
    checkOutTime: clamp(draft.checkOutTime || '11:00', 16),
    weekendSurchargePct: Math.min(
      100,
      Math.max(0, Number(draft.weekendSurchargePct) || 0),
    ),
    peakSurchargePct: Math.min(
      100,
      Math.max(0, Number(draft.peakSurchargePct) || 0),
    ),
    theme: {
      paper: HEX_RE.test(draft.theme?.paper)
        ? draft.theme.paper
        : PLATFORM_DEFAULT_THEME.paper,
      ink: HEX_RE.test(draft.theme?.ink)
        ? draft.theme.ink
        : PLATFORM_DEFAULT_THEME.ink,
      sea: HEX_RE.test(draft.theme?.sea)
        ? draft.theme.sea
        : PLATFORM_DEFAULT_THEME.sea,
      olive: HEX_RE.test(draft.theme?.olive)
        ? draft.theme.olive
        : PLATFORM_DEFAULT_THEME.olive,
      vermilion: HEX_RE.test(draft.theme?.vermilion)
        ? draft.theme.vermilion
        : PLATFORM_DEFAULT_THEME.vermilion,
    },
    heroPhotoId: clamp(draft.heroPhotoId || 'cover', 40),
    story: clamp(draft.story, 1200),
    rooms: (draft.rooms || []).slice(0, 24).map((r, i) => ({
      slug: slugifyHotelName(r.slug || r.name || `room-${i + 1}`) || `room-${i + 1}`,
      name: clamp(r.name, 80),
      type: clamp(r.type || 'Suites', 40),
      size: Math.max(10, Math.min(999, Number(r.size) || 40)),
      max: Math.max(1, Math.min(12, Number(r.max) || 2)),
      view: clamp(r.view || 'Signature view', 80),
      beds: clamp(r.beds || 'King bed', 80),
      level: clamp(r.level || 'Main wing', 60),
      feature: clamp(r.feature || 'Private terrace', 80),
      rate: Math.max(1, Math.min(1000000, Number(r.rate) || 350)),
      line: clamp(r.line || '', 160),
      copy: clamp(r.copy || '', 400),
      photos: (Array.isArray(r.photos) && r.photos.length ? r.photos : ['salon', 'dawn-0', 'food-0']).slice(0, 3),
      captions: (Array.isArray(r.captions) && r.captions.length ? r.captions : ['Main sleeping suite', 'Architectural detail', 'Evening ambiance']).slice(0, 3),
    })),
    experiences: (draft.experiences || []).slice(0, 20).map((x, i) => ({
      id: slugifyHotelName(x.id || x.title || `exp-${i + 1}`) || `exp-${i + 1}`,
      title: clamp(x.title, 80),
      time: clamp(x.time || '2 hours', 40),
      price: Math.max(0, Math.min(1000000, Number(x.price) || 0)),
      copy: clamp(x.copy || '', 320),
      pic: clamp(x.pic || 'trip-0', 40),
    })),
    offers: (draft.offers || []).slice(0, 12).map((o, i) => ({
      id: slugifyHotelName(o.id || o.name || `offer-${i + 1}`) || `offer-${i + 1}`,
      name: clamp(o.name, 80),
      min: Math.max(1, Math.min(30, Number(o.min) || 2)),
      discount: Math.max(0, Math.min(0.6, Number(o.discount) || 0)),
      gift: clamp(o.gift || '', 40),
      copy: clamp(o.copy || '', 320),
      pic: clamp(o.pic || 'cover', 40),
    })),
    promoCodes: (draft.promoCodes || []).slice(0, 15).map((p) => ({
      code: clamp(p.code, 24).toUpperCase().replace(/[^A-Z0-9]/g, ''),
      pct: Math.max(1, Math.min(60, Number(p.pct) || 10)),
      minNights: Math.max(1, Math.min(30, Number(p.minNights) || 1)),
      label: clamp(p.label || 'Direct booking privilege', 80),
    })).filter((p) => p.code.length >= 3),
    published: Boolean(draft.published),
    createdAt: timestamps.createdAt,
    updatedAt: timestamps.updatedAt,
  };
}
