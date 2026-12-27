import { plus, nights, isValidStayDate } from './stay.js';

export type CurrencyCode =
  | 'SAR'
  | 'AED'
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'NOK'
  | 'CHF'
  | 'JPY';

export type LangCode = 'ar' | 'en';

export const SUPPORTED_CURRENCIES: CurrencyCode[] = [
  'SAR',
  'AED',
  'USD',
  'EUR',
  'GBP',
  'NOK',
  'CHF',
  'JPY',
];

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; symbolAr: string; prefix: boolean; label: string }
> = {
  SAR: { symbol: 'SAR ', symbolAr: 'ر.س', prefix: true, label: 'SAR (ر.س)' },
  AED: { symbol: 'AED ', symbolAr: 'د.إ', prefix: true, label: 'AED (د.إ)' },
  USD: { symbol: '$', symbolAr: '$', prefix: true, label: 'USD ($)' },
  EUR: { symbol: '€', symbolAr: '€', prefix: true, label: 'EUR (€)' },
  GBP: { symbol: '£', symbolAr: '£', prefix: true, label: 'GBP (£)' },
  NOK: { symbol: 'NOK ', symbolAr: 'كرونة', prefix: true, label: 'NOK (kr)' },
  CHF: { symbol: 'CHF ', symbolAr: 'فرنك', prefix: true, label: 'CHF' },
  JPY: { symbol: '¥', symbolAr: '¥', prefix: true, label: 'JPY (¥)' },
};

export type ThemeAppearance = 'light' | 'dark' | 'transparent';

export interface HotelTheme {
  paper: string;
  ink: string;
  sea: string;
  olive: string;
  vermilion: string;
  brandColor?: string;
  appearance?: ThemeAppearance;
  templateId?: string;
  glassOpacity?: number; // 45..92 for transparent glass theme
  allowGuestThemeSwitch?: boolean;
  allowedThemes?: ThemeAppearance[];
}

export interface ThemePreset {
  id: string;
  name: string;
  nameAr: string;
  appearance: ThemeAppearance;
  vibe: string;
  vibeAr: string;
  theme: HotelTheme;
}

export const PLATFORM_DEFAULT_THEME: HotelTheme = {
  paper: '#f7f6f2',
  ink: '#182226',
  sea: '#122129',
  olive: '#3b4e47',
  vermilion: '#c45534',
  brandColor: '#3b4e47',
  appearance: 'light',
  templateId: 'nordic-slate',
  glassOpacity: 74,
  allowGuestThemeSwitch: true,
  allowedThemes: ['light', 'dark', 'transparent'],
};

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'desert-limestone',
    name: 'AlUla Sandstone',
    nameAr: 'رمال العُلا (فاتح)',
    appearance: 'light',
    vibe: 'Warm sandstone, espresso & burnt ochre',
    vibeAr: 'حجر رملي دافئ وإسبريسو ومغرة ذهبية',
    theme: {
      paper: '#f9f4ec',
      ink: '#281f18',
      sea: '#2e241d',
      olive: '#6d573d',
      vermilion: '#b64b2a',
      brandColor: '#8a5d34',
      appearance: 'light',
      templateId: 'desert-limestone',
      glassOpacity: 76,
      allowGuestThemeSwitch: true,
      allowedThemes: ['light', 'dark', 'transparent'],
    },
  },
  {
    id: 'obsidian-gold',
    name: 'Obsidian & Desert Gold',
    nameAr: 'أوبسيديان وذهب الصحراء (داكن)',
    appearance: 'dark',
    vibe: 'Deep obsidian canvas, warm ivory & brushed gold',
    vibeAr: 'خلفية أوبسيديان داكنة مع عاجي دافئ وذهب مطفي',
    theme: {
      paper: '#0f1114',
      ink: '#f3eee4',
      sea: '#171b20',
      olive: '#c99a45',
      vermilion: '#e07a52',
      brandColor: '#c99a45',
      appearance: 'dark',
      templateId: 'obsidian-gold',
      glassOpacity: 72,
      allowGuestThemeSwitch: true,
      allowedThemes: ['light', 'dark', 'transparent'],
    },
  },
  {
    id: 'midnight-fjord',
    name: 'Midnight Fjord',
    nameAr: 'فيورد منتصف الليل (داكن)',
    appearance: 'dark',
    vibe: 'Nordic abyss slate, crisp mist & glacier blue',
    vibeAr: 'أردواز ليلي عميق وضباب نقي وأزرق جليدي',
    theme: {
      paper: '#0b141a',
      ink: '#edf2f5',
      sea: '#13222b',
      olive: '#4d9bb5',
      vermilion: '#d96b52',
      brandColor: '#4d9bb5',
      appearance: 'dark',
      templateId: 'midnight-fjord',
      glassOpacity: 70,
      allowGuestThemeSwitch: true,
      allowedThemes: ['light', 'dark', 'transparent'],
    },
  },
  {
    id: 'desert-glass',
    name: 'Frosted Desert Glass',
    nameAr: 'زجاج الصحراء الشفاف (شفاف)',
    appearance: 'transparent',
    vibe: 'Translucent smoked glass floating over architectural backdrop',
    vibeAr: 'ألواح زجاجية شفافة عائمة فوق خلفية معمارية فاخرة',
    theme: {
      paper: '#161412',
      ink: '#f7f3eb',
      sea: '#1e1a16',
      olive: '#c88c4b',
      vermilion: '#e07148',
      brandColor: '#c88c4b',
      appearance: 'transparent',
      templateId: 'desert-glass',
      glassOpacity: 66,
      allowGuestThemeSwitch: true,
      allowedThemes: ['light', 'dark', 'transparent'],
    },
  },
  {
    id: 'ocean-glass',
    name: 'Atlantic Mist Glass',
    nameAr: 'زجاج الضباب الأطلسي (شفاف)',
    appearance: 'transparent',
    vibe: 'Frosted coastal glass with deep marine emerald accents',
    vibeAr: 'زجاج ساحلي شفاف بلمسات زمردية بحرية عميقة',
    theme: {
      paper: '#0d1920',
      ink: '#f1f6f8',
      sea: '#122631',
      olive: '#3b9b8e',
      vermilion: '#e07b5c',
      brandColor: '#3b9b8e',
      appearance: 'transparent',
      templateId: 'ocean-glass',
      glassOpacity: 64,
      allowGuestThemeSwitch: true,
      allowedThemes: ['light', 'dark', 'transparent'],
    },
  },
  {
    id: 'nordic-slate',
    name: 'Nordic Slate',
    nameAr: 'الأردواز الشمالي (فاتح)',
    appearance: 'light',
    vibe: 'Birch timber, Otta slate & Falu red',
    vibeAr: 'خشب البتولا وحجر الأردواز وأحمر فالو',
    theme: {
      paper: '#f7f6f2',
      ink: '#1b2a2f',
      sea: '#10242e',
      olive: '#3e544a',
      vermilion: '#b83b28',
      brandColor: '#3e544a',
      appearance: 'light',
      templateId: 'nordic-slate',
      glassOpacity: 74,
      allowGuestThemeSwitch: true,
      allowedThemes: ['light', 'dark', 'transparent'],
    },
  },
  {
    id: 'mediterranean-chalk',
    name: 'Mediterranean Chalk',
    nameAr: 'جير البحر المتوسط (فاتح)',
    appearance: 'light',
    vibe: 'Sun-warmed limestone, olive & terracotta',
    vibeAr: 'حجر جيري دافئ وزيتوني وتيراكوتا',
    theme: {
      paper: '#fbf7f0',
      ink: '#26231f',
      sea: '#173245',
      olive: '#5b6647',
      vermilion: '#c45534',
      brandColor: '#5b6647',
      appearance: 'light',
      templateId: 'mediterranean-chalk',
      glassOpacity: 74,
      allowGuestThemeSwitch: true,
      allowedThemes: ['light', 'dark', 'transparent'],
    },
  },
  {
    id: 'kyoto-hinoki',
    name: 'Kyoto Hinoki',
    nameAr: 'خشب الهينوكي الياباني (فاتح)',
    appearance: 'light',
    vibe: 'Washi ivory, sumi ink, moss & persimmon',
    vibeAr: 'ورق واشي عاجي وحبر سومي وأخضر الطحالب',
    theme: {
      paper: '#f6f3eb',
      ink: '#202221',
      sea: '#1d2b24',
      olive: '#4c5e4b',
      vermilion: '#b54426',
      brandColor: '#4c5e4b',
      appearance: 'light',
      templateId: 'kyoto-hinoki',
      glassOpacity: 74,
      allowGuestThemeSwitch: true,
      allowedThemes: ['light', 'dark', 'transparent'],
    },
  },
];

export interface HotelRoom {
  slug: string;
  name: string;
  nameAr?: string;
  type: string;
  typeAr?: string;
  size: number;
  max: number;
  view: string;
  viewAr?: string;
  beds: string;
  bedsAr?: string;
  level: string;
  levelAr?: string;
  feature: string;
  featureAr?: string;
  rate: number;
  line: string;
  lineAr?: string;
  copy: string;
  copyAr?: string;
  photos: string[];
  captions: string[];
  i?: number;
  url?: string;
}

export interface HotelExperience {
  id: string;
  title: string;
  titleAr?: string;
  time: string;
  timeAr?: string;
  price: number;
  copy: string;
  copyAr?: string;
  pic: string;
}

export interface HotelOffer {
  id: string;
  name: string;
  nameAr?: string;
  min: number;
  discount: number;
  gift?: string;
  copy: string;
  copyAr?: string;
  pic?: string;
}

export interface HotelPromoCode {
  code: string;
  pct: number;
  minNights: number;
  label: string;
  labelAr?: string;
}

export interface HotelFaqItem {
  q: string;
  qAr: string;
  a: string;
  aAr: string;
}

export interface HotelLandingConfig {
  heroStyle?: 'panorama' | 'split' | 'immersive' | 'editorial';
  announcementEnabled?: boolean;
  announcementAr?: string;
  announcementEn?: string;
  ctaLabelAr?: string;
  ctaLabelEn?: string;
  showQuickBar?: boolean;
  showStory?: boolean;
  showRooms?: boolean;
  showExperiences?: boolean;
  showOffers?: boolean;
  showFaq?: boolean;
  showContact?: boolean;
  highlights?: Array<{ titleAr: string; titleEn: string }>;
}

export const DEFAULT_LANDING_CONFIG: Required<HotelLandingConfig> = {
  heroStyle: 'split',
  announcementEnabled: false,
  announcementAr: 'حجز مباشر مضمون بأفضل سعر مع إلغاء مجاني مرن',
  announcementEn: 'Best direct rate guaranteed with flexible free cancellation',
  ctaLabelAr: '',
  ctaLabelEn: '',
  showQuickBar: true,
  showStory: true,
  showRooms: true,
  showExperiences: true,
  showOffers: true,
  showFaq: true,
  showContact: true,
  highlights: [
    { titleAr: 'تأكيد فوري ومباشر', titleEn: 'Instant Direct Confirmation' },
    { titleAr: 'فاتورة ضريبية رسمية', titleEn: 'Official Tax Invoice' },
    { titleAr: 'حجز مؤقت مرن بمهلة زمنية', titleEn: 'Flexible Temporary Room Hold' },
    { titleAr: 'خدمة كونسيرج على مدار الساعة', titleEn: '24/7 Direct Concierge' },
  ],
};

export interface HotelRecord {
  id?: number;
  tenantKey?: string;
  dbSchemaName?: string;
  isolationTier?: 'isolated_partition' | 'dedicated_schema';
  isolatedLanding?: boolean;
  customDomain?: string;
  customDomainVerified?: boolean;
  defaultLang?: LangCode;
  slug: string;
  ownerId: string;
  name: string;
  nameAr?: string;
  tagline: string;
  taglineAr?: string;
  location: string;
  locationAr?: string;
  region: string;
  regionAr?: string;
  founded: string;
  receiptPrefix: string;
  currency: CurrencyCode;
  timezone: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber?: string;
  checkInTime: string;
  checkOutTime: string;
  weekendSurchargePct: number;
  peakSurchargePct: number;
  vatPct?: number;
  serviceFeePct?: number;
  depositPct?: number;
  freeCancellationHours?: number;
  tempHoldEnabled?: boolean;
  defaultHoldHours?: number;
  maxHoldExtensions?: number;
  autoCancelExpiredHolds?: boolean;
  hotelAdminEmails?: string[];
  landingConfig?: HotelLandingConfig;
  theme: HotelTheme;
  heroPhotoId: string;
  story: string;
  storyAr?: string;
  rooms: HotelRoom[];
  experiences: HotelExperience[];
  offers: HotelOffer[];
  promoCodes: HotelPromoCode[];
  blackoutDates?: string[];
  faq?: HotelFaqItem[];
  published: boolean;
  isBuiltIn?: boolean;
  isFlagshipPanorama?: boolean;
  isCloud?: boolean;
  baseUrl?: string;
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PREFIX_RE = /^[A-Z]{2,4}$/;
const DOMAIN_RE =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MEDIA_ID_RE = /^[a-z0-9_-]{2,48}$/i;
const SAFE_DATA_IMG_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isSafeMediaSource(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const s = value.trim();
  if (!s || s.length > 420_000) return false;
  if (MEDIA_ID_RE.test(s)) return true;
  if (SAFE_DATA_IMG_RE.test(s)) return true;
  try {
    const parsed = new URL(s);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeMediaSource(value: unknown, fallback = 'salon'): string {
  if (typeof value === 'string' && isSafeMediaSource(value)) {
    return value.trim();
  }
  return fallback;
}

export function computeHoldExpiry(
  holdHours: number,
  fromDate: Date = new Date(),
): Date {
  const safeHours = Math.max(1, Math.min(168, Math.round(Number(holdHours) || 24)));
  return new Date(fromDate.getTime() + safeHours * 3_600_000);
}

export function computeExtendedHold(
  currentExpiresAt: Date | string | null | undefined,
  addHours: number,
  nowMs: number = Date.now(),
): { nextExpiresAt: Date; addedHours: number } {
  const safeAdd = Math.max(1, Math.min(168, Math.round(Number(addHours) || 6)));
  const currentMs = currentExpiresAt ? new Date(currentExpiresAt).getTime() : 0;
  const baseMs = Number.isFinite(currentMs) && currentMs > nowMs ? currentMs : nowMs;
  return {
    nextExpiresAt: new Date(baseMs + safeAdd * 3_600_000),
    addedHours: safeAdd,
  };
}

export function computeRemainingHold(
  holdExpiresAt: Date | string | null | undefined,
  nowMs: number = Date.now(),
) {
  if (!holdExpiresAt) {
    return {
      expired: true,
      totalSeconds: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      urgency: 'expired' as const,
      formatted: '00:00:00',
    };
  }
  const targetMs = new Date(holdExpiresAt).getTime();
  if (!Number.isFinite(targetMs) || targetMs <= nowMs) {
    return {
      expired: true,
      totalSeconds: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      urgency: 'expired' as const,
      formatted: '00:00:00',
    };
  }
  const totalSeconds = Math.floor((targetMs - nowMs) / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const formatted =
    days > 0
      ? `${days}d ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
      : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  const urgency =
    totalSeconds <= 3600
      ? ('critical' as const)
      : totalSeconds <= 7200
        ? ('warning' as const)
        : ('normal' as const);
  return {
    expired: false,
    totalSeconds,
    days,
    hours,
    minutes,
    seconds,
    urgency,
    formatted,
  };
}

export function canExtendBookingHold(params: {
  status: string;
  holdExtendedCount?: number;
  maxHoldExtensions?: number;
}): { allowed: boolean; reason?: string } {
  const { status, holdExtendedCount = 0, maxHoldExtensions = 3 } = params;
  if (status !== 'pending_hold' && status !== 'expired') {
    return {
      allowed: false,
      reason: 'Only temporary hold bookings can be extended.',
    };
  }
  if (maxHoldExtensions > 0 && holdExtendedCount >= maxHoldExtensions) {
    return {
      allowed: false,
      reason: `Maximum hold extensions (${maxHoldExtensions}) reached.`,
    };
  }
  return { allowed: true };
}

export function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function resolveThemeModePalette(
  baseTheme: HotelTheme,
  overrideAppearance?: ThemeAppearance,
): HotelTheme {
  const base = { ...PLATFORM_DEFAULT_THEME, ...(baseTheme || {}) };
  const target = overrideAppearance || base.appearance || 'light';
  const brand = HEX_RE.test(base.brandColor || '')
    ? base.brandColor!
    : base.olive;

  if (target === (base.appearance || 'light')) {
    return {
      ...base,
      appearance: target,
      brandColor: brand,
    };
  }
  if (target === 'dark') {
    return {
      ...base,
      paper: '#0f1318',
      ink: '#f2f0ea',
      sea: '#171f27',
      olive: brand,
      brandColor: brand,
      appearance: 'dark',
    };
  }
  if (target === 'transparent') {
    return {
      ...base,
      paper: '#11161c',
      ink: '#f6f4ef',
      sea: '#19222b',
      olive: brand,
      brandColor: brand,
      appearance: 'transparent',
      glassOpacity: base.glassOpacity ?? 68,
    };
  }
  return {
    ...base,
    paper: '#f8f6f0',
    ink: '#1a2328',
    sea: '#122129',
    olive: brand,
    brandColor: brand,
    appearance: 'light',
  };
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode = 'SAR',
  lang: LangCode = 'en',
): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const meta = CURRENCY_META[currency] || CURRENCY_META.SAR;
  const formatted = safe.toLocaleString('en-US');
  if (lang === 'ar' && (currency === 'SAR' || currency === 'AED' || currency === 'NOK' || currency === 'CHF')) {
    return `${formatted} ${meta.symbolAr}`;
  }
  return meta.symbol + formatted;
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

export function buildTenantIdentifiers(slug: string): {
  tenantKey: string;
  dbSchemaName: string;
} {
  const clean = slugifyHotelName(slug || 'hotel').replace(/-/g, '_') || 'hotel';
  return {
    tenantKey: `tn_${clean}`,
    dbSchemaName: `tenant_${clean}`,
  };
}

export function validateCustomDomain(domain: string): boolean {
  const clean = String(domain || '').trim().toLowerCase();
  if (!clean) return true;
  if (clean.includes('://') || clean.includes('/') || clean.includes(' ')) {
    return false;
  }
  return DOMAIN_RE.test(clean);
}

export function datesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  if (!DATE_RE.test(aStart) || !DATE_RE.test(aEnd) || !DATE_RE.test(bStart) || !DATE_RE.test(bEnd)) {
    return false;
  }
  if (aEnd <= aStart || bEnd <= bStart) return false;
  return aStart < bEnd && aEnd > bStart;
}

export function hasBlackoutOverlap(
  checkIn: string,
  checkOut: string,
  blackoutDates: string[] = [],
): string | null {
  if (!DATE_RE.test(checkIn) || !DATE_RE.test(checkOut) || checkOut <= checkIn) {
    return null;
  }
  if (!Array.isArray(blackoutDates) || blackoutDates.length === 0) return null;
  const set = new Set(blackoutDates.filter((d) => DATE_RE.test(d)));
  const len = Math.min(31, nights(checkIn, checkOut));
  for (let i = 0; i < len; i++) {
    const day = plus(checkIn, i);
    if (set.has(day)) return day;
  }
  return null;
}

export function computeCommercialTotals(params: {
  roomAmount: number;
  extrasTotal: number;
  vatPct?: number;
  serviceFeePct?: number;
  depositPct?: number;
}) {
  const netSubtotal = Math.max(
    0,
    Math.round((params.roomAmount || 0) + (params.extrasTotal || 0)),
  );
  const serviceFeePct = Math.max(0, Math.min(30, Number(params.serviceFeePct) || 0));
  const vatPct = Math.max(0, Math.min(30, Number(params.vatPct) || 0));
  const depositPct = Math.max(0, Math.min(100, Number(params.depositPct ?? 25)));

  const serviceFeeAmount = Math.round(netSubtotal * (serviceFeePct / 100));
  const taxableBase = netSubtotal + serviceFeeAmount;
  const vatAmount = Math.round(taxableBase * (vatPct / 100));
  const grandTotal = taxableBase + vatAmount;
  const depositDue = Math.round(grandTotal * (depositPct / 100));
  const balanceAtProperty = Math.max(0, grandTotal - depositDue);

  return {
    netSubtotal,
    serviceFeePct,
    serviceFeeAmount,
    vatPct,
    vatAmount,
    grandTotal,
    depositPct,
    depositDue,
    balanceAtProperty,
  };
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
      'URL slug must be 2–48 lowercase letters, numbers, or hyphens (e.g. dar-alula).',
    );
  }
  if (!location || location.length > 100) {
    errors.push('Location is required (max 100 characters).');
  }
  if (!PREFIX_RE.test(prefix)) {
    errors.push('Receipt prefix must be 2–4 uppercase letters (e.g. DA).');
  }
  if (
    !draft.currency ||
    !SUPPORTED_CURRENCIES.includes(draft.currency as CurrencyCode)
  ) {
    errors.push('Choose a supported currency.');
  }
  if (draft.customDomain && !validateCustomDomain(draft.customDomain)) {
    errors.push('Custom domain must be a valid hostname (e.g. booking.myhotel.com).');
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
  unavailableRoomSlugs: string[] = [],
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
  const blackoutHit =
    start && end ? hasBlackoutOverlap(start, end, hotel.blackoutDates || []) : null;
  const party =
    Number.isInteger(adults) &&
    Number.isInteger(kids) &&
    adults >= 1 &&
    kids >= 0 &&
    guests <= Math.min(12, maxRoomCapacity + 2);
  const ready = party && length >= min && length <= 30 && !blackoutHit;

  const rawPromo = (q.get('promo') || '').trim().toUpperCase();
  const matchedPromo = rawPromo
    ? promoList.find(
        (p) =>
          p.code.toUpperCase() === rawPromo &&
          length >= (Number(p.minNights) || 1),
      ) || null
    : null;

  const bookedSet = new Set(unavailableRoomSlugs);

  const options = (hotel.rooms || []).map((r, idx) => {
    const i = typeof r.i === 'number' ? r.i : idx;
    const fees = Array.from({ length: Math.min(length, 30) }, (_, dayIdx) =>
      computeHotelNightlyRate(r.rate, plus(a, dayIdx), hotel),
    );
    const base = fees.reduce((sum, val) => sum + val, 0);
    const closedByReservation = bookedSet.has(r.slug);
    const closed = closedByReservation || Boolean(blackoutHit);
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
      closedByReservation,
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

  const commercial = computeCommercialTotals({
    roomAmount: room?.amount || 0,
    extrasTotal,
    vatPct: hotel.vatPct ?? 15,
    serviceFeePct: hotel.serviceFeePct ?? 0,
    depositPct: hotel.depositPct ?? 25,
  });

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
    blackoutHit,
    min,
    ready,
    options,
    room,
    selected,
    extrasTotal,
    subtotal: commercial.netSubtotal,
    serviceFeePct: commercial.serviceFeePct,
    serviceFeeAmount: commercial.serviceFeeAmount,
    vatPct: commercial.vatPct,
    vatAmount: commercial.vatAmount,
    depositPct: commercial.depositPct,
    depositDue: commercial.depositDue,
    balanceAtProperty: commercial.balanceAtProperty,
    total: commercial.grandTotal,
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

export function generateInvoiceNumber(prefix = 'HB'): string {
  const yr = new Date().getUTCFullYear();
  const cleanPrefix = (prefix || 'HB').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4) || 'HB';
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 5).toUpperCase()
      : Math.random().toString(36).slice(2, 7).toUpperCase();
  return `INV-${cleanPrefix}-${yr}-${rand}`;
}

export function sanitizeHotelPayload(
  draft: HotelRecord,
  ownerId: string,
  timestamps?: { createdAt?: unknown; updatedAt?: unknown },
) {
  const clamp = (s: unknown, max: number) => String(s || '').trim().slice(0, max);
  const slug = slugifyHotelName(draft.slug || draft.name);
  const ids = buildTenantIdentifiers(slug);
  const cleanDomain = clamp(draft.customDomain || '', 120).toLowerCase();

  return {
    ownerId: clamp(ownerId, 128),
    slug,
    tenantKey: ids.tenantKey,
    dbSchemaName: ids.dbSchemaName,
    isolationTier:
      draft.isolationTier === 'dedicated_schema'
        ? ('dedicated_schema' as const)
        : ('isolated_partition' as const),
    isolatedLanding: draft.isolatedLanding !== false,
    customDomain: validateCustomDomain(cleanDomain) ? cleanDomain : '',
    customDomainVerified: Boolean(draft.customDomainVerified && cleanDomain),
    defaultLang: draft.defaultLang === 'en' ? ('en' as const) : ('ar' as const),
    name: clamp(draft.name, 80),
    nameAr: clamp(draft.nameAr || draft.name, 80),
    tagline: clamp(draft.tagline, 180),
    taglineAr: clamp(draft.taglineAr || draft.tagline, 180),
    location: clamp(draft.location, 100),
    locationAr: clamp(draft.locationAr || draft.location, 100),
    region: clamp(draft.region, 100),
    regionAr: clamp(draft.regionAr || draft.region, 100),
    founded: clamp(draft.founded, 12),
    receiptPrefix:
      clamp(draft.receiptPrefix, 4)
        .toUpperCase()
        .replace(/[^A-Z]/g, '')
        .slice(0, 4) || 'HB',
    currency: SUPPORTED_CURRENCIES.includes(draft.currency)
      ? draft.currency
      : 'SAR',
    timezone: clamp(draft.timezone || 'Asia/Riyadh', 64),
    contactEmail: clamp(draft.contactEmail, 120),
    contactPhone: clamp(draft.contactPhone, 40),
    whatsappNumber: clamp(draft.whatsappNumber || draft.contactPhone, 40),
    checkInTime: clamp(draft.checkInTime || '15:00', 16),
    checkOutTime: clamp(draft.checkOutTime || '12:00', 16),
    weekendSurchargePct: Math.min(
      100,
      Math.max(0, Number(draft.weekendSurchargePct) || 0),
    ),
    peakSurchargePct: Math.min(
      100,
      Math.max(0, Number(draft.peakSurchargePct) || 0),
    ),
    vatPct: Math.min(30, Math.max(0, Math.round(Number(draft.vatPct ?? 15)))),
    serviceFeePct: Math.min(
      30,
      Math.max(0, Math.round(Number(draft.serviceFeePct ?? 5))),
    ),
    depositPct: Math.min(
      100,
      Math.max(0, Math.round(Number(draft.depositPct ?? 25))),
    ),
    freeCancellationHours: Math.min(
      720,
      Math.max(0, Math.round(Number(draft.freeCancellationHours ?? 72))),
    ),
    tempHoldEnabled: draft.tempHoldEnabled !== false,
    defaultHoldHours: Math.min(
      168,
      Math.max(1, Math.round(Number(draft.defaultHoldHours ?? 24))),
    ),
    maxHoldExtensions: Math.min(
      10,
      Math.max(0, Math.round(Number(draft.maxHoldExtensions ?? 3))),
    ),
    autoCancelExpiredHolds: draft.autoCancelExpiredHolds !== false,
    hotelAdminEmails: Array.from(
      new Set(
        (draft.hotelAdminEmails || [])
          .map((e) => String(e || '').trim().toLowerCase())
          .filter((e) => EMAIL_RE.test(e)),
      ),
    ).slice(0, 15),
    landingConfig: {
      heroStyle:
        draft.landingConfig?.heroStyle === 'panorama' ||
        draft.landingConfig?.heroStyle === 'immersive' ||
        draft.landingConfig?.heroStyle === 'editorial'
          ? draft.landingConfig.heroStyle
          : 'split',
      announcementEnabled: Boolean(draft.landingConfig?.announcementEnabled),
      announcementAr: clamp(
        draft.landingConfig?.announcementAr || DEFAULT_LANDING_CONFIG.announcementAr,
        160,
      ),
      announcementEn: clamp(
        draft.landingConfig?.announcementEn || DEFAULT_LANDING_CONFIG.announcementEn,
        160,
      ),
      ctaLabelAr: clamp(draft.landingConfig?.ctaLabelAr || '', 60),
      ctaLabelEn: clamp(draft.landingConfig?.ctaLabelEn || '', 60),
      showQuickBar: draft.landingConfig?.showQuickBar !== false,
      showStory: draft.landingConfig?.showStory !== false,
      showRooms: draft.landingConfig?.showRooms !== false,
      showExperiences: draft.landingConfig?.showExperiences !== false,
      showOffers: draft.landingConfig?.showOffers !== false,
      showFaq: draft.landingConfig?.showFaq !== false,
      showContact: draft.landingConfig?.showContact !== false,
      highlights: (
        Array.isArray(draft.landingConfig?.highlights) &&
        draft.landingConfig!.highlights!.length > 0
          ? draft.landingConfig!.highlights!
          : DEFAULT_LANDING_CONFIG.highlights
      )
        .slice(0, 6)
        .map((h) => ({
          titleAr: clamp(h.titleAr || h.titleEn, 80),
          titleEn: clamp(h.titleEn || h.titleAr, 80),
        })),
    },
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
      brandColor: HEX_RE.test(draft.theme?.brandColor || '')
        ? draft.theme.brandColor
        : HEX_RE.test(draft.theme?.olive)
          ? draft.theme.olive
          : PLATFORM_DEFAULT_THEME.brandColor,
      appearance:
        draft.theme?.appearance === 'dark' ||
        draft.theme?.appearance === 'transparent'
          ? draft.theme.appearance
          : 'light',
      templateId: clamp(draft.theme?.templateId || 'desert-limestone', 40),
      glassOpacity: Math.min(
        92,
        Math.max(45, Math.round(Number(draft.theme?.glassOpacity ?? 72))),
      ),
      allowGuestThemeSwitch: draft.theme?.allowGuestThemeSwitch !== false,
      allowedThemes: (
        Array.isArray(draft.theme?.allowedThemes) &&
        draft.theme.allowedThemes.length > 0
          ? draft.theme.allowedThemes.filter(
              (m) => m === 'light' || m === 'dark' || m === 'transparent',
            )
          : ['light', 'dark', 'transparent']
      ) as ThemeAppearance[],
    },
    heroPhotoId: sanitizeMediaSource(draft.heroPhotoId || 'cover', 'cover'),
    story: clamp(draft.story, 1200),
    storyAr: clamp(draft.storyAr || draft.story, 1200),
    rooms: (draft.rooms || []).slice(0, 24).map((r, i) => {
      const cleanPhotos = (
        Array.isArray(r.photos) && r.photos.length
          ? r.photos.map((p) => sanitizeMediaSource(p, 'salon'))
          : ['salon', 'dawn-0', 'food-0']
      ).slice(0, 8);
      const cleanCaptions = (
        Array.isArray(r.captions) && r.captions.length
          ? r.captions.map((c) => clamp(c, 120))
          : ['Main sleeping suite', 'Architectural detail', 'Evening ambiance']
      ).slice(0, 8);
      while (cleanCaptions.length < cleanPhotos.length) {
        cleanCaptions.push(`Gallery view ${cleanCaptions.length + 1}`);
      }
      return {
        slug:
          slugifyHotelName(r.slug || r.name || `room-${i + 1}`) || `room-${i + 1}`,
        name: clamp(r.name, 80),
        nameAr: clamp(r.nameAr || r.name, 80),
        type: clamp(r.type || 'Suites', 40),
        typeAr: clamp(r.typeAr || r.type || 'أجنحة', 40),
        size: Math.max(10, Math.min(999, Number(r.size) || 40)),
        max: Math.max(1, Math.min(12, Number(r.max) || 2)),
        view: clamp(r.view || 'Signature view', 80),
        viewAr: clamp(r.viewAr || r.view || 'إطلالة مميزة', 80),
        beds: clamp(r.beds || 'King bed', 80),
        bedsAr: clamp(r.bedsAr || r.beds || 'سرير كينج فاخر', 80),
        level: clamp(r.level || 'Main wing', 60),
        levelAr: clamp(r.levelAr || r.level || 'الجناح الرئيسي', 60),
        feature: clamp(r.feature || 'Private terrace', 80),
        featureAr: clamp(r.featureAr || r.feature || 'شرفة خاصة', 80),
        rate: Math.max(1, Math.min(1000000, Number(r.rate) || 350)),
        line: clamp(r.line || '', 160),
        lineAr: clamp(r.lineAr || r.line || '', 160),
        copy: clamp(r.copy || '', 400),
        copyAr: clamp(r.copyAr || r.copy || '', 400),
        photos: cleanPhotos,
        captions: cleanCaptions,
      };
    }),
    experiences: (draft.experiences || []).slice(0, 20).map((x, i) => ({
      id: slugifyHotelName(x.id || x.title || `exp-${i + 1}`) || `exp-${i + 1}`,
      title: clamp(x.title, 80),
      titleAr: clamp(x.titleAr || x.title, 80),
      time: clamp(x.time || '2 hours', 40),
      timeAr: clamp(x.timeAr || x.time || 'ساعتان', 40),
      price: Math.max(0, Math.min(1000000, Number(x.price) || 0)),
      copy: clamp(x.copy || '', 320),
      copyAr: clamp(x.copyAr || x.copy || '', 320),
      pic: sanitizeMediaSource(x.pic || 'trip-0', 'trip-0'),
    })),
    offers: (draft.offers || []).slice(0, 12).map((o, i) => ({
      id:
        slugifyHotelName(o.id || o.name || `offer-${i + 1}`) || `offer-${i + 1}`,
      name: clamp(o.name, 80),
      nameAr: clamp(o.nameAr || o.name, 80),
      min: Math.max(1, Math.min(30, Number(o.min) || 2)),
      discount: Math.max(0, Math.min(0.6, Number(o.discount) || 0)),
      gift: clamp(o.gift || '', 40),
      copy: clamp(o.copy || '', 320),
      copyAr: clamp(o.copyAr || o.copy || '', 320),
      pic: clamp(o.pic || 'cover', 40),
    })),
    promoCodes: (draft.promoCodes || [])
      .slice(0, 15)
      .map((p) => ({
        code: clamp(p.code, 24)
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, ''),
        pct: Math.max(1, Math.min(60, Number(p.pct) || 10)),
        minNights: Math.max(1, Math.min(30, Number(p.minNights) || 1)),
        label: clamp(p.label || 'Direct booking privilege', 80),
        labelAr: clamp(p.labelAr || p.label || 'ميزة الحجز المباشر', 80),
      }))
      .filter((p) => p.code.length >= 3),
    blackoutDates: Array.from(
      new Set(
        (draft.blackoutDates || [])
          .map((d) => String(d || '').trim())
          .filter((d) => DATE_RE.test(d)),
      ),
    ).slice(0, 90),
    faq: (draft.faq || []).slice(0, 10).map((f) => ({
      q: clamp(f.q, 180),
      qAr: clamp(f.qAr || f.q, 180),
      a: clamp(f.a, 400),
      aAr: clamp(f.aAr || f.a, 400),
    })),
    published: draft.published !== false,
    ...(timestamps?.createdAt ? { createdAt: timestamps.createdAt } : {}),
    ...(timestamps?.updatedAt ? { updatedAt: timestamps.updatedAt } : {}),
  };
}

// ============================================================================
// MULTI-TENANT DOMAINS & SUBDOMAINS HIERARCHY ENGINE
// ============================================================================

export const PLATFORM_ROOT_DOMAIN = 'hotelbooking.app';

export interface TenantSubdomainNode {
  id: 'storefront' | 'panorama' | 'booking' | 'guests' | 'admin' | 'accounting';
  host: string;
  customHost?: string;
  routePath: string;
  scope: 'public' | 'internal';
  labelEn: string;
  labelAr: string;
  purposeEn: string;
  purposeAr: string;
}

export function buildTenantDomainHierarchy(
  hotel: { slug: string; customDomain?: string },
  rootDomain = PLATFORM_ROOT_DOMAIN,
): {
  rootDomain: string;
  tenantBaseHost: string;
  primaryHost: string;
  customRootDomain: string;
  nodes: TenantSubdomainNode[];
  subdomains: TenantSubdomainNode[];
  publicSubdomains: TenantSubdomainNode[];
  internalSubdomains: TenantSubdomainNode[];
} {
  const slug = slugifyHotelName(hotel.slug || 'hotel');
  const tenantBaseHost = `${slug}.${rootDomain}`;
  const cleanCustom = String(hotel.customDomain || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '');
  const customRoot = cleanCustom.replace(/^(www|booking|book|stay|reserve)\./, '');

  const nodes: TenantSubdomainNode[] = [
    {
      id: 'storefront',
      host: tenantBaseHost,
      customHost: cleanCustom || (customRoot ? `www.${customRoot}` : ''),
      routePath: `/${slug}`,
      scope: 'public',
      labelEn: 'Primary Property Domain',
      labelAr: 'النطاق الرئيسي للفندق',
      purposeEn: 'Standalone guest landing page, rooms, dining & brand experience',
      purposeAr: 'الصفحة الرئيسية المستقلة والغرف والمطاعم وتجربة العلامة التجارية',
    },
    {
      id: 'panorama',
      host: `story.${tenantBaseHost}`,
      customHost: customRoot ? `story.${customRoot}` : '',
      routePath: `/${slug}/panorama`,
      scope: 'public',
      labelEn: 'Panoramic Slides Story',
      labelAr: 'نطاق عرض الشرائح البانورامي',
      purposeEn: 'Horizontal day-to-night editorial slides motion showcase',
      purposeAr: 'عرض الشرائح الأفقي التفاعلي لقصة الفندق من الفجر حتى الليل',
    },
    {
      id: 'booking',
      host: `book.${tenantBaseHost}`,
      customHost: customRoot ? `booking.${customRoot}` : '',
      routePath: `/${slug}/reservations`,
      scope: 'public',
      labelEn: 'Direct Booking Engine',
      labelAr: 'نطاق محرك الحجز المباشر',
      purposeEn: 'Live availability, VAT calculation, promo codes & temporary holds',
      purposeAr: 'التوافر المباشر وحساب الضريبة وأكواد الخصم والحجز المؤقت بمؤقت',
    },
    {
      id: 'guests',
      host: `guests.${tenantBaseHost}`,
      customHost: customRoot ? `guests.${customRoot}` : '',
      routePath: `/${slug}/lookup`,
      scope: 'public',
      labelEn: 'Guest Self-Service Portal',
      labelAr: 'بوابة الخدمة الذاتية للنزلاء',
      purposeEn: 'Reservation lookup, live hold countdown & bilingual tax invoices',
      purposeAr: 'الاستعلام عن الحجز ومؤقت الحجز المؤقت والفواتير الضريبية',
    },
    {
      id: 'admin',
      host: `admin.${tenantBaseHost}`,
      customHost: customRoot ? `admin.${customRoot}` : '',
      routePath: `/${slug}/admin`,
      scope: 'internal',
      labelEn: 'Tenant Control Panel',
      labelAr: 'بيئة لوحة تحكم الفندق (داخلي)',
      purposeEn: 'Internal isolated workspace for themes, rooms, media studio & bookings desk',
      purposeAr: 'بيئة عمل داخلية معزولة للثيمات والغرف واستوديو الوسائط ومكتب الحجوزات',
    },
    {
      id: 'accounting',
      host: `erp.${tenantBaseHost}`,
      customHost: customRoot ? `erp.${customRoot}` : '',
      routePath: `/${slug}/admin/accounting`,
      scope: 'internal',
      labelEn: 'Internal Accounting & ERP Workspace',
      labelAr: 'بيئة النظام المحاسبي والـ ERP (داخلي)',
      purposeEn: 'Internal workspace only: USALI P&L, double-entry ledger, budgets & VAT',
      purposeAr: 'بيئة عمل داخلية حصراً: القيد المزدوج، المصروفات، الإيرادات، الميزانيات والضريبة',
    },
  ];

  return {
    rootDomain,
    tenantBaseHost,
    primaryHost: cleanCustom || tenantBaseHost,
    customRootDomain: customRoot,
    nodes,
    subdomains: nodes,
    publicSubdomains: nodes.filter((n) => n.scope === 'public'),
    internalSubdomains: nodes.filter((n) => n.scope === 'internal'),
  };
}

export function resolveHostToTenantRoute(
  rawHost: string,
  hotels: Array<{ slug: string; customDomain?: string }>,
  rootDomain = PLATFORM_ROOT_DOMAIN,
): { slug: string; routePath: string; matchedSubdomain: string } | null {
  const host = String(rawHost || '')
    .trim()
    .toLowerCase()
    .split(':')[0];
  if (!host) return null;

  for (const h of hotels) {
    const hierarchy = buildTenantDomainHierarchy(h, rootDomain);
    for (const node of hierarchy.nodes) {
      if (host === node.host || (node.customHost && host === node.customHost)) {
        return {
          slug: h.slug,
          routePath: node.routePath,
          matchedSubdomain: node.id,
        };
      }
    }
    if (h.customDomain && host === h.customDomain.toLowerCase()) {
      return {
        slug: h.slug,
        routePath: `/${h.slug}`,
        matchedSubdomain: 'storefront',
      };
    }
  }
  return null;
}

