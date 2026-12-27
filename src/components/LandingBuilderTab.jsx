import React from "react";
import { useI18n } from "../i18n";

export function LandingBuilderTab({ draft, onChangeLanding }) {
  const { lang, t } = useI18n();
  const landing = draft.landingConfig || {};

  function patch(key, value) {
    onChangeLanding({ ...landing, [key]: value });
  }

  function updateTrust(langKey, index, value) {
    const list = [...(landing[langKey] || [])];
    list[index] = value;
    patch(langKey, list);
  }

  function addTrustItem() {
    patch("trustHighlightsAr", [
      ...(landing.trustHighlightsAr || []),
      "ميزة حجز مباشر جديدة",
    ]);
    patch("trustHighlightsEn", [
      ...(landing.trustHighlightsEn || []),
      "New direct booking benefit",
    ]);
  }

  function removeTrustItem(index) {
    patch(
      "trustHighlightsAr",
      (landing.trustHighlightsAr || []).filter((_, i) => i !== index),
    );
    patch(
      "trustHighlightsEn",
      (landing.trustHighlightsEn || []).filter((_, i) => i !== index),
    );
  }

  const heroStyles = [
    { id: "immersive", label: t("heroStyleImmersive") },
    { id: "split", label: t("heroStyleSplit") },
    { id: "editorial", label: t("heroStyleEditorial") },
    { id: "panorama", label: t("heroStylePanorama") },
  ];

  const sections = [
    ["showQuickBar", t("secQuickBar")],
    ["showStory", t("secStory")],
    ["showRooms", t("secRooms")],
    ["showExperiences", t("secExperiences")],
    ["showOffers", t("secOffers")],
    ["showFaq", t("secFaq")],
    ["showContact", t("secContact")],
  ];

  const trustCount = Math.max(
    landing.trustHighlightsAr?.length || 0,
    landing.trustHighlightsEn?.length || 0,
  );

  return (
    <div className="hb-isolation-panel" data-testid="landing-builder-tab">
      <div className="hb-share-box">
        <span className="label">{t("landingHeroStyle")}</span>
        <div className="hb-mode-radio-row" role="radiogroup">
          {heroStyles.map((st) => (
            <button
              key={st.id}
              type="button"
              className={`hb-mode-radio-btn ${
                (landing.heroStyle || "split") === st.id ? "active" : ""
              }`}
              aria-pressed={(landing.heroStyle || "split") === st.id}
              onClick={() => patch("heroStyle", st.id)}
            >
              {st.label}
            </button>
          ))}
        </div>

        <label className="hb-checkbox-row" style={{ marginBottom: 14 }}>
          <input
            type="checkbox"
            checked={Boolean(landing.announcementEnabled)}
            onChange={(e) => patch("announcementEnabled", e.target.checked)}
          />
          <span>{t("announcementToggle")}</span>
        </label>

        <div className="hb-form-grid">
          <label>
            <span>{t("announcementAr")}</span>
            <input
              maxLength={180}
              value={landing.announcementAr || ""}
              onChange={(e) => patch("announcementAr", e.target.value)}
              placeholder="عرض الحجز المباشر: ترقية مجانية وإلغاء مرن"
            />
          </label>
          <label>
            <span>{t("announcementEn")}</span>
            <input
              maxLength={180}
              dir="ltr"
              value={landing.announcementEn || ""}
              onChange={(e) => patch("announcementEn", e.target.value)}
              placeholder="Direct booking offer: complimentary upgrade & flexible cancel"
            />
          </label>
          <label>
            <span>{t("customCtaAr")}</span>
            <input
              maxLength={60}
              value={landing.ctaLabelAr || ""}
              onChange={(e) => patch("ctaLabelAr", e.target.value)}
              placeholder="احجز إقامتك الآن"
            />
          </label>
          <label>
            <span>{t("customCtaEn")}</span>
            <input
              maxLength={60}
              dir="ltr"
              value={landing.ctaLabelEn || ""}
              onChange={(e) => patch("ctaLabelEn", e.target.value)}
              placeholder="Reserve your stay"
            />
          </label>
        </div>
      </div>

      <div className="hb-share-box">
        <span className="label">{t("sectionVisibilityTitle")}</span>
        <div className="hb-form-grid" style={{ marginTop: 12 }}>
          {sections.map(([key, label]) => (
            <label
              key={key}
              className="hb-checkbox-row"
              style={{ borderTop: 0, paddingTop: 4 }}
            >
              <input
                type="checkbox"
                checked={landing[key] !== false}
                onChange={(e) => patch(key, e.target.checked)}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="hb-share-box">
        <div className="hb-section-bar">
          <span className="label">{t("trustHighlightsTitle")}</span>
          {trustCount < 6 && (
            <button type="button" className="label action" onClick={addTrustItem}>
              + {t("includeBtn")}
            </button>
          )}
        </div>
        <div className="hb-promo-list">
          {Array.from({ length: trustCount }).map((_, idx) => (
            <div key={idx} className="hb-exp-editor-row" style={{ gridTemplateColumns: "1fr 1fr auto" }}>
              <input
                value={landing.trustHighlightsAr?.[idx] || ""}
                maxLength={80}
                placeholder={lang === "ar" ? "النص بالعربية" : "Arabic highlight"}
                onChange={(e) => updateTrust("trustHighlightsAr", idx, e.target.value)}
              />
              <input
                dir="ltr"
                value={landing.trustHighlightsEn?.[idx] || ""}
                maxLength={80}
                placeholder="English highlight"
                onChange={(e) => updateTrust("trustHighlightsEn", idx, e.target.value)}
              />
              <button
                type="button"
                className="text"
                onClick={() => removeTrustItem(idx)}
              >
                {t("removeBtn")}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
