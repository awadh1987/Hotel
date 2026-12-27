import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GUEST_DISPLAY_CURRENCIES,
  buildExchangeRateMatrix,
  convertCurrencyAmount,
  formatGuestMoney,
  getExchangeRate,
  resolveEffectiveDisplayCurrency,
} from './currencyEngine.ts';

test('GUEST_DISPLAY_CURRENCIES exposes SAR, AED, USD, and EUR', () => {
  const codes = GUEST_DISPLAY_CURRENCIES.map((c) => c.code);
  assert.deepEqual(codes, ['SAR', 'AED', 'USD', 'EUR']);
});

test('getExchangeRate computes accurate pegged and cross rates', () => {
  assert.equal(getExchangeRate('SAR', 'SAR'), 1);
  assert.equal(getExchangeRate('USD', 'SAR'), 3.75);
  assert.equal(getExchangeRate('USD', 'AED'), 3.6725);
  assert.equal(getExchangeRate('SAR', 'USD'), 0.2667);
  assert.equal(getExchangeRate('SAR', 'AED'), 0.9793);
  assert.equal(getExchangeRate('SAR', 'EUR'), 0.2453);
});

test('convertCurrencyAmount converts hotel billing currencies cleanly into SAR, AED, USD, EUR', () => {
  // 3,750 SAR = 1,000 USD = 3,673 AED = 920 EUR
  assert.equal(convertCurrencyAmount(3750, 'SAR', 'USD'), 1000);
  assert.equal(convertCurrencyAmount(3750, 'SAR', 'AED'), 3673);
  assert.equal(convertCurrencyAmount(3750, 'SAR', 'EUR'), 920);
  assert.equal(convertCurrencyAmount(3750, 'SAR', 'SAR'), 3750);

  // Non-GCC billing currency (NOK -> USD -> SAR)
  const nokToUsd = convertCurrencyAmount(10650, 'NOK', 'USD');
  assert.equal(nokToUsd, 1000);
});

test('resolveEffectiveDisplayCurrency falls back to hotel currency if supported else SAR', () => {
  assert.equal(resolveEffectiveDisplayCurrency('EUR', 'SAR'), 'EUR');
  assert.equal(resolveEffectiveDisplayCurrency(null, 'EUR'), 'EUR');
  assert.equal(resolveEffectiveDisplayCurrency(null, 'NOK'), 'SAR');
  assert.equal(resolveEffectiveDisplayCurrency('INVALID', 'AED'), 'AED');
});

test('formatGuestMoney formats converted amounts bilingually', () => {
  const usdEn = formatGuestMoney(3750, 'SAR', 'USD', 'en');
  assert.match(usdEn, /\$1,000/);

  const aedAr = formatGuestMoney(3750, 'SAR', 'AED', 'ar');
  assert.match(aedAr, /3,673/);
  assert.match(aedAr, /د\.إ/);
});

test('buildExchangeRateMatrix returns all 4 target currencies with sample conversions', () => {
  const matrix = buildExchangeRateMatrix('SAR', 3750);
  assert.equal(matrix.length, 4);
  assert.equal(matrix.find((m) => m.code === 'SAR')?.isBase, true);
  assert.equal(matrix.find((m) => m.code === 'USD')?.convertedSample, 1000);
  assert.equal(matrix.find((m) => m.code === 'EUR')?.convertedSample, 920);
});
