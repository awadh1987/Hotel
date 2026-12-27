// Pure multi-currency exchange rate engine for guest booking storefronts and checkout
// Supports SAR, AED, USD, and EUR guest display currencies with deterministic reference rates
// and full cross-conversion from any property billing currency.

import { formatMoney } from './hotelEngine.ts';

export type DisplayCurrencyCode = 'SAR' | 'AED' | 'USD' | 'EUR';

export interface DisplayCurrencyOption {
  code: DisplayCurrencyCode;
  symbolEn: string;
  symbolAr: string;
  nameEn: string;
  nameAr: string;
  flag: string;
}

export const GUEST_DISPLAY_CURRENCIES: DisplayCurrencyOption[] = [
  {
    code: 'SAR',
    symbolEn: 'SAR',
    symbolAr: 'ر.س',
    nameEn: 'Saudi Riyal',
    nameAr: 'ريال سعودي',
    flag: 'SA',
  },
  {
    code: 'AED',
    symbolEn: 'AED',
    symbolAr: 'د.إ',
    nameEn: 'UAE Dirham',
    nameAr: 'درهم إماراتي',
    flag: 'AE',
  },
  {
    code: 'USD',
    symbolEn: '$',
    symbolAr: '$',
    nameEn: 'US Dollar',
    nameAr: 'دولار أمريكي',
    flag: 'US',
  },
  {
    code: 'EUR',
    symbolEn: '€',
    symbolAr: '€',
    nameEn: 'Euro',
    nameAr: 'يورو أوروبي',
    flag: 'EU',
  },
];

// Reference rates per 1 USD (GCC pegged rates + major international hospitality currencies)
export const USD_EXCHANGE_RATES: Record<string, number> = {
  USD: 1.0,
  SAR: 3.75,
  AED: 3.6725,
  EUR: 0.92,
  NOK: 10.65,
  JPY: 152.0,
  GBP: 0.79,
  CHF: 0.88,
  QAR: 3.64,
  KWD: 0.307,
  BHD: 0.376,
  OMR: 0.385,
  EGP: 49.2,
  TRY: 34.5,
};

export function isSupportedDisplayCurrency(code: unknown): code is DisplayCurrencyCode {
  return code === 'SAR' || code === 'AED' || code === 'USD' || code === 'EUR';
}

export function resolveEffectiveDisplayCurrency(
  selectedCurrency: string | null | undefined,
  hotelBillingCurrency: string | null | undefined,
): DisplayCurrencyCode {
  const chosen = String(selectedCurrency || '').toUpperCase();
  if (isSupportedDisplayCurrency(chosen)) return chosen;
  const billing = String(hotelBillingCurrency || 'SAR').toUpperCase();
  if (isSupportedDisplayCurrency(billing)) return billing;
  return 'SAR';
}

export function getExchangeRate(
  fromCurrency: string,
  toCurrency: string,
  rates: Record<string, number> = USD_EXCHANGE_RATES,
): number {
  const from = String(fromCurrency || 'SAR').toUpperCase();
  const to = String(toCurrency || 'SAR').toUpperCase();
  if (from === to) return 1;

  const fromPerUsd = Number(rates[from]);
  const toPerUsd = Number(rates[to]);
  if (!Number.isFinite(fromPerUsd) || fromPerUsd <= 0 || !Number.isFinite(toPerUsd) || toPerUsd <= 0) {
    return 1;
  }
  return Number((toPerUsd / fromPerUsd).toFixed(4));
}

export function convertCurrencyAmount(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: Record<string, number> = USD_EXCHANGE_RATES,
): number {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return 0;
  const from = String(fromCurrency || 'SAR').toUpperCase();
  const to = String(toCurrency || 'SAR').toUpperCase();
  if (from === to) return Math.round(numeric);

  const fromPerUsd = Number(rates[from]);
  const toPerUsd = Number(rates[to]);
  if (!Number.isFinite(fromPerUsd) || fromPerUsd <= 0 || !Number.isFinite(toPerUsd) || toPerUsd <= 0) {
    return Math.round(numeric);
  }
  const exact = (numeric / fromPerUsd) * toPerUsd;
  return Math.round(exact);
}

export function formatGuestMoney(
  amountInHotelCurrency: number,
  hotelCurrency: string,
  displayCurrency: string | null | undefined,
  lang: 'ar' | 'en' = 'ar',
  rates: Record<string, number> = USD_EXCHANGE_RATES,
): string {
  const target = resolveEffectiveDisplayCurrency(displayCurrency, hotelCurrency);
  const converted = convertCurrencyAmount(
    amountInHotelCurrency,
    hotelCurrency || 'SAR',
    target,
    rates,
  );
  return formatMoney(converted, target, lang);
}

export interface ExchangeRatePair {
  code: DisplayCurrencyCode;
  rateFromBase: number;
  convertedSample: number;
  labelEn: string;
  labelAr: string;
  isBase: boolean;
}

export function buildExchangeRateMatrix(
  baseCurrency: string,
  sampleNightlyRate = 1000,
  rates: Record<string, number> = USD_EXCHANGE_RATES,
): ExchangeRatePair[] {
  const base = String(baseCurrency || 'SAR').toUpperCase();
  return GUEST_DISPLAY_CURRENCIES.map((opt) => ({
    code: opt.code,
    rateFromBase: getExchangeRate(base, opt.code, rates),
    convertedSample: convertCurrencyAmount(sampleNightlyRate, base, opt.code, rates),
    labelEn: opt.nameEn,
    labelAr: opt.nameAr,
    isBase: base === opt.code,
  }));
}
