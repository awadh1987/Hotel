import React, { useMemo } from "react";
import { useI18n } from "../i18n";
import { usePlatform } from "../PlatformContext";
import {
  GUEST_DISPLAY_CURRENCIES,
  buildExchangeRateMatrix,
  formatGuestMoney,
  getExchangeRate,
  resolveEffectiveDisplayCurrency,
} from "../currencyEngine";

export function CurrencySwitcherWidget({
  hotelCurrency = "SAR",
  sampleRate = 0,
  compact = false,
}) {
  const { lang, t } = useI18n();
  const { displayCurrency, setDisplayCurrency } = usePlatform();

  const baseCode = String(hotelCurrency || "SAR").toUpperCase();
  const activeCode = resolveEffectiveDisplayCurrency(displayCurrency, baseCode);
  const activeRate = getExchangeRate(baseCode, activeCode);
  const isConverted = baseCode !== activeCode;

  const matrix = useMemo(
    () => buildExchangeRateMatrix(baseCode, sampleRate || 1000),
    [baseCode, sampleRate],
  );

  return (
    <div
      className={`hb-fx-widget ${compact ? "is-compact" : ""}`}
      data-testid="currency-switcher-widget"
      role="region"
      aria-label={t("fxWidgetKicker")}
    >
      <div className="hb-fx-head">
        <div className="hb-fx-title">
          <span className="label">{t("fxWidgetKicker")}</span>
          {!compact && (
            <small className="hb-fx-note">
              {isConverted
                ? t("fxReferenceNote", { base: baseCode })
                : t("fxNativeBilling", { base: baseCode })}
            </small>
          )}
        </div>

        <div
          className="hb-fx-buttons"
          role="group"
          aria-label={t("fxDisplayCurrency")}
        >
          {GUEST_DISPLAY_CURRENCIES.map((opt) => {
            const active = activeCode === opt.code;
            const pair = matrix.find((m) => m.code === opt.code);
            return (
              <button
                key={opt.code}
                type="button"
                aria-pressed={active}
                data-currency={opt.code}
                className={`hb-fx-btn ${active ? "is-active" : ""}`}
                onClick={() => setDisplayCurrency(opt.code)}
                title={`${lang === "ar" ? opt.nameAr : opt.nameEn} (1 ${baseCode} = ${pair?.rateFromBase ?? 1} ${opt.code})`}
              >
                <span className="hb-fx-code" dir="ltr">
                  {opt.code}
                </span>
                <span className="hb-fx-sym">
                  {lang === "ar" ? opt.symbolAr : opt.symbolEn}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {!compact && (
        <div className="hb-fx-meta-strip">
          <div className="hb-fx-rate-readout">
            <span className="label">{t("fxRateLabel")}:</span>{" "}
            <strong dir="ltr">
              1 {baseCode} = {activeRate.toFixed(activeRate === 1 ? 2 : 4)} {activeCode}
            </strong>
          </div>
          {sampleRate > 0 && (
            <div className="hb-fx-sample">
              <span className="label">{t("fxFromNightly")}:</span>{" "}
              <strong data-testid="fx-sample-rate">
                {formatGuestMoney(sampleRate, baseCode, activeCode, lang)}
              </strong>
            </div>
          )}
          <div className="hb-fx-pairs" dir="ltr" aria-label="Exchange rate reference">
            {matrix
              .filter((p) => p.code !== baseCode)
              .map((p) => (
                <span key={p.code} className={p.code === activeCode ? "is-current" : ""}>
                  {p.code} {p.rateFromBase.toFixed(3)}
                </span>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
