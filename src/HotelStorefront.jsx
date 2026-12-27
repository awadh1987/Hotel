import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useActiveHotel, usePlatform } from "./PlatformContext";
import { useI18n } from "./i18n";
import {
  buildTenantDomainHierarchy,
  todayInTimezone,
} from "./hotelEngine";
import { formatGuestMoney } from "./currencyEngine";
import { CurrencySwitcherWidget } from "./components/CurrencySwitcherWidget";
import { mediaOf } from "./media";
import { plus } from "./stay";
import { Photo, Action, Controls, num } from "./ui";

function HeroSlideshow({ hotel, hotelName, hotelLocation, showControls = true }) {
  const slides = useMemo(() => {
    const seen = new Set();
    const out = [];
    const add = (id) => {
      if (!id || seen.has(id)) return;
      seen.add(id);
      out.push(id);
    };
    add(hotel.heroPhotoId || "cover");
    for (const r of hotel.rooms || []) {
      if (r?.photos?.[0]) add(r.photos[0]);
      if (out.length >= 4) break;
    }
    for (const fb of ["cover", "salon", "swim", "sunset"]) {
      if (out.length >= 4) break;
      add(fb);
    }
    return out.slice(0, 4);
  }, [hotel]);

  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [hotel.slug]);

  useEffect(() => {
    if (
      slides.length < 2 ||
      (typeof matchMedia !== "undefined" &&
        matchMedia("(prefers-reduced-motion: reduce)").matches)
    ) {
      return undefined;
    }
    const timer = setInterval(() => {
      setIdx((p) => (p + 1) % slides.length);
    }, 6400);
    return () => clearInterval(timer);
  }, [slides.length]);

  return (
    <div className="hb-hero-cinema">
      <div className="cinema">
        {slides.map((id, j) => {
          const item = mediaOf(id);
          return (
            <img
              key={`${id}-${j}`}
              {...(!item.isCustom ? { crossOrigin: "anonymous" } : {})}
              referrerPolicy="no-referrer"
              src={item.url}
              alt={`${hotelName} — ${item.label || hotelLocation}`}
              style={{ objectPosition: item.pos }}
              className={idx === j ? "show" : ""}
              aria-hidden={idx !== j}
              fetchPriority={j === 0 ? "high" : "low"}
            />
          );
        })}
      </div>
      {showControls && slides.length > 1 && (
        <div className="hb-hero-cinema-ctrl" dir="ltr">
          <Controls i={idx} count={slides.length} change={setIdx} />
        </div>
      )}
    </div>
  );
}

export function HotelStorefront() {
  const hotel = useActiveHotel();
  const { displayCurrency } = usePlatform();
  const { lang, t, tField } = useI18n();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const guestMoney = (amount) =>
    formatGuestMoney(amount, hotel.currency, displayCurrency, lang);
  const isStandalone =
    Boolean(hotel.isStandaloneRoute) ||
    searchParams.get("standalone") === "1" ||
    Boolean(hotel.isolatedLanding);

  const hotelToday = todayInTimezone(hotel.timezone || "Asia/Riyadh");
  const [quickIn, setQuickIn] = useState(plus(hotelToday, 2));
  const [quickOut, setQuickOut] = useState(plus(hotelToday, 4));
  const [quickAdults, setQuickAdults] = useState(2);
  const [copiedCode, setCopiedCode] = useState("");
  const [openFaq, setOpenFaq] = useState(0);

  const base = hotel.baseUrl || `/${hotel.slug}`;
  const landing = hotel.landingConfig || {};
  const heroStyle =
    landing.heroStyle === "immersive" || landing.heroStyle === "editorial"
      ? landing.heroStyle
      : "split";

  const hotelName = tField(hotel, "name");
  const hotelTagline = tField(hotel, "tagline");
  const hotelLocation = tField(hotel, "location");
  const hotelRegion = tField(hotel, "region");
  const hotelStory = tField(hotel, "story");

  const announcementText =
    lang === "ar"
      ? landing.announcementAr || landing.announcementEn
      : landing.announcementEn || landing.announcementAr;
  const primaryCtaLabel =
    (lang === "ar" ? landing.ctaLabelAr : landing.ctaLabelEn) ||
    t("reserveStay");
  const trustHighlights =
    lang === "ar"
      ? landing.trustHighlightsAr?.length
        ? landing.trustHighlightsAr
        : landing.trustHighlightsEn || []
      : landing.trustHighlightsEn?.length
        ? landing.trustHighlightsEn
        : landing.trustHighlightsAr || [];

  const lowestRate = hotel.rooms?.length
    ? Math.min(...hotel.rooms.map((r) => Number(r.rate) || 0))
    : 0;
  const featuredPromo = hotel.promoCodes?.[0] || null;
  const domainHierarchy = useMemo(() => buildTenantDomainHierarchy(hotel), [hotel]);
  const whatsappClean = (hotel.whatsappNumber || hotel.contactPhone || "").replace(
    /[^\d]/g,
    "",
  );

  function copyPromo(code) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(""), 2200);
  }

  function handleQuickSearch(e) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (quickIn) params.set("in", quickIn);
    if (quickOut && quickOut > quickIn) params.set("out", quickOut);
    params.set("adults", String(quickAdults));
    params.set("step", "1");
    if (searchParams.get("standalone") === "1") params.set("standalone", "1");
    navigate(`${base}/reservations?${params.toString()}`);
  }

  const standaloneQuery = searchParams.get("standalone") === "1" ? "?standalone=1" : "";

  const heroActions = (
    <div className="hb-sf-cta-row">
      <Action solid to={`${base}/reservations${standaloneQuery}`}>
        {primaryCtaLabel}
      </Action>
      <Action to={`${base}/panorama${standaloneQuery}`}>
        {t("openPanoramaSlides")}
      </Action>
      <Action to={`${base}/rooms${standaloneQuery}`}>
        {t("exploreRooms", { count: hotel.rooms.length })}
      </Action>
      <Action to={`${base}/lookup${standaloneQuery}`}>
        {t("manageBooking")}
      </Action>
    </div>
  );

  return (
    <div className="ed-page hb-storefront" data-hero-style={heroStyle}>
      {/* Optional Announcement Banner */}
      {landing.announcementEnabled && announcementText && (
        <div className="hb-announcement-bar" role="status">
          {announcementText}
        </div>
      )}

      {/* Standalone Brand Hero with Ken Burns Cinema Slideshow */}
      {heroStyle === "immersive" ? (
        <section className="hb-sf-hero hero-immersive">
          <div className="hb-sf-hero-bg">
            <HeroSlideshow
              hotel={hotel}
              hotelName={hotelName}
              hotelLocation={hotelLocation}
              showControls
            />
          </div>
          <div className="hb-sf-hero-scrim" aria-hidden="true" />
          <div className="hb-sf-hero-content">
            <span className="label">
              {hotelLocation}
              {hotelRegion ? " · " + hotelRegion : ""}
              {hotel.founded ? " · " + hotel.founded : ""}
            </span>
            <h1 className="hb-sf-display">{hotelName}</h1>
            <p className="hb-sf-tagline">{hotelTagline}</p>
            {heroActions}
          </div>
        </section>
      ) : (
        <section className={`hb-sf-hero hero-${heroStyle}`}>
          <div className="hb-sf-hero-head">
            <span className="label">
              {hotelLocation}
              {hotelRegion ? " · " + hotelRegion : ""}
              {hotel.founded ? " · " + hotel.founded : ""}
            </span>
            <h1 className="hb-sf-display">{hotelName}</h1>
            <p className="hb-sf-tagline">{hotelTagline}</p>
            {heroActions}
          </div>
          <div className="hb-sf-hero-media">
            <HeroSlideshow
              hotel={hotel}
              hotelName={hotelName}
              hotelLocation={hotelLocation}
              showControls
            />
          </div>
        </section>
      )}

      {/* Commercial Trust Highlights Strip */}
      {trustHighlights.length > 0 && (
        <div className="hb-trust-strip" aria-label={t("trustHighlightsTitle")}>
          {trustHighlights.map((item, i) => (
            <React.Fragment key={i}>
              {i > 0 && (
                <span className="hb-trust-sep" aria-hidden="true">
                  ·
                </span>
              )}
              <span>{item}</span>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Guest Currency Exchange Rate Switcher & Quick Availability Bar */}
      <section className="ed-band hb-fx-band">
        <CurrencySwitcherWidget
          hotelCurrency={hotel.currency}
          sampleRate={lowestRate}
        />
      </section>

      {/* Inline Quick Direct Availability Bar */}
      {landing.showQuickBar !== false && (
        <section className="ed-band hb-quickbar-wrap" aria-label={t("checkAvailability")}>
          <form className="hb-quickbar" onSubmit={handleQuickSearch}>
            <label>
              <span className="label">{t("quickCheckIn")}</span>
              <input
                type="date"
                min={hotelToday}
                value={quickIn}
                onChange={(e) => {
                  const v = e.target.value;
                  setQuickIn(v);
                  if (quickOut <= v) setQuickOut(plus(v, 2));
                }}
                dir="ltr"
              />
            </label>
            <label>
              <span className="label">{t("quickCheckOut")}</span>
              <input
                type="date"
                min={plus(quickIn, 1)}
                value={quickOut}
                onChange={(e) => setQuickOut(e.target.value)}
                dir="ltr"
              />
            </label>
            <label>
              <span className="label">{t("quickGuests")}</span>
              <select
                value={quickAdults}
                onChange={(e) => setQuickAdults(Number(e.target.value))}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} {t("adults")}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="label action solid hb-quickbar-btn">
              {t("quickSearchBtn")}
            </button>
          </form>
        </section>
      )}

      {/* Editorial Story & Commercial Guarantee Bar */}
      {landing.showStory !== false && (
        <section className="ed-band hb-sf-story">
          <div className="ed-meta">
            <span>
              {t("nightlyRates")}
              <strong data-testid="storefront-lowest-rate">
                {t("cardFrom")} {guestMoney(lowestRate)}
              </strong>
            </span>
            <span>
              {t("accommodation")}
              <strong>
                {hotel.rooms.length} {t("curatedCategories")}
              </strong>
            </span>
            <span>
              {t("checkInOut")}
              <strong dir="ltr">
                {hotel.checkInTime || "15:00"} · {hotel.checkOutTime || "12:00"}
              </strong>
            </span>
            <span>
              {t("vatAndPolicy")}
              <strong>
                {t("freeCancelHours", { h: hotel.freeCancellationHours ?? 72 })}
              </strong>
            </span>
          </div>

          <div className="hb-sf-story-grid">
            <div>
              <span className="label">{t("theProperty")}</span>
              <h2 className="ed-h2">{t("welcomeTo", { name: hotelName })}</h2>
            </div>
            <div className="hb-sf-story-copy">
              <p>{hotelStory || hotelTagline}</p>
              {featuredPromo && (
                <div className="hb-promo-banner">
                  <div>
                    <span className="label">{t("directPrivilege")}</span>
                    <strong>
                      {t("usePromoText", {
                        code: featuredPromo.code,
                        pct: featuredPromo.pct,
                      })}
                      {featuredPromo.minNights > 1
                        ? " — " + t("minNightsText", { n: featuredPromo.minNights })
                        : ""}
                    </strong>
                  </div>
                  <div className="hb-promo-actions">
                    <button
                      type="button"
                      className="label action"
                      onClick={() => copyPromo(featuredPromo.code)}
                    >
                      {copiedCode === featuredPromo.code ? t("copied") : t("copyCode")}
                    </button>
                    <Action
                      solid
                      to={`${base}/reservations?promo=${featuredPromo.code}`}
                    >
                      {t("applyAndBook")}
                    </Action>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Rooms & Suites Preview */}
      {landing.showRooms !== false && (
        <section className="ed-band">
          <div className="hb-sf-section-head">
            <div>
              <span className="label">{t("stayWithUs")}</span>
              <h2 className="ed-h2">{t("roomsAndSuites")}</h2>
            </div>
            <Action to={`${base}/rooms${standaloneQuery}`}>{t("viewAllRooms")}</Action>
          </div>

          <div className="hb-sf-rooms-grid">
            {hotel.rooms.map((r, idx) => {
              const roomName = tField(r, "name");
              const roomType = tField(r, "type");
              const roomView = tField(r, "view");
              const roomLine = tField(r, "line") || tField(r, "copy");
              const photoCount = r.photos?.length || 1;
              return (
                <article key={r.slug} className="hb-sf-room-card">
                  <Link to={r.url + standaloneQuery} className="hb-sf-room-img">
                    <Photo id={r.photos[0]} alt={roomName} />
                  </Link>
                  <div className="hb-sf-room-body">
                    <div className="row">
                      <span className="label">
                        {num(idx + 1)} · {roomType}
                        {photoCount > 1
                          ? ` · ${t("mediaPhotosCount", { count: photoCount })}`
                          : ""}
                      </span>
                      <span className="hb-sf-rate" data-testid={`room-rate-${r.slug}`}>
                        {t("cardFrom")} {guestMoney(r.rate)}
                      </span>
                    </div>
                    <h3>
                      <Link to={r.url + standaloneQuery}>{roomName}</Link>
                    </h3>
                    <p className="hb-sf-room-meta">
                      {r.size} m² · {t("upToGuests", { n: r.max })} · {roomView}
                    </p>
                    <p>{roomLine}</p>
                    <div className="hb-sf-room-links">
                      <Link to={r.url + standaloneQuery} className="text">
                        {t("viewDetails")}
                      </Link>
                      <Link
                        to={`${base}/reservations?room=${r.slug}`}
                        className="label action"
                      >
                        {t("reserveBtn")}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Local Experiences */}
      {landing.showExperiences !== false && hotel.experiences?.length > 0 && (
        <section className="ed-band">
          <div className="hb-sf-section-head">
            <div>
              <span className="label">{t("curatedExperiences")}</span>
              <h2 className="ed-h2">{t("localExperiences")}</h2>
            </div>
            <Action to={`${base}/reservations${standaloneQuery}`}>
              {t("addToStay")}
            </Action>
          </div>
          <div className="hb-sf-exp-grid">
            {hotel.experiences.map((x) => {
              const title = tField(x, "title");
              const time = tField(x, "time");
              const copy = tField(x, "copy");
              return (
                <article key={x.id} className="hb-sf-exp-card">
                  <Photo id={x.pic || "trip-0"} alt={title} />
                  <div>
                    <span className="label">
                      {time} ·{" "}
                      {x.price > 0
                        ? guestMoney(x.price)
                        : t("complimentary")}
                    </span>
                    <h3>{title}</h3>
                    <p>{copy}</p>
                    <Link
                      to={`${base}/reservations?add=${x.id}`}
                      className="text"
                    >
                      {t("includeInBooking")}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Seasonal Offers */}
      {landing.showOffers !== false && hotel.offers?.length > 0 && (
        <section className="ed-band">
          <div className="hb-sf-section-head">
            <div>
              <span className="label">{t("directPackages")}</span>
              <h2 className="ed-h2">{t("seasonalOffers")}</h2>
            </div>
          </div>
          <div className="hb-sf-offers-grid">
            {hotel.offers.map((o) => (
              <article key={o.id} className="hb-sf-offer-card">
                <span className="label">
                  {t("minNightsBadge", { n: o.min })}
                  {o.discount > 0
                    ? " · " + t("discountOff", { pct: Math.round(o.discount * 100) })
                    : ""}
                </span>
                <h3>{tField(o, "name")}</h3>
                <p>{tField(o, "copy")}</p>
                <Action solid to={`${base}/reservations?offer=${o.id}`}>
                  {t("bookThisOffer")}
                </Action>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Guest FAQ Accordion */}
      {landing.showFaq !== false && hotel.faq?.length > 0 && (
        <section className="ed-band">
          <div className="hb-sf-section-head">
            <div>
              <span className="label">{t("faqKicker")}</span>
              <h2 className="ed-h2">{t("faqTitle")}</h2>
            </div>
          </div>
          <div className="hb-faq-list">
            {hotel.faq.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="hb-faq-item">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span>{lang === "ar" ? item.qAr || item.q : item.q || item.qAr}</span>
                    <i>{isOpen ? "−" : "+"}</i>
                  </button>
                  {isOpen && (
                    <p>{lang === "ar" ? item.aAr || item.a : item.a || item.aAr}</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Direct Reception & Concierge */}
      {landing.showContact !== false && (
        <section className="ed-band hb-sf-contact">
          <div>
            <span className="label">{t("directReception")}</span>
            <h2 className="ed-h2">{t("planArrival", { name: hotelName })}</h2>
            <p>
              {hotelLocation}
              {hotelRegion ? " · " + hotelRegion : ""}
              <br />
              {hotel.contactEmail && (
                <>
                  {t("emailLabel")}: <strong dir="ltr">{hotel.contactEmail}</strong>
                  <br />
                </>
              )}
              {hotel.contactPhone && (
                <>
                  {t("phoneLabel")}: <strong dir="ltr">{hotel.contactPhone}</strong>
                </>
              )}
            </p>
          </div>
          <div className="hb-sf-contact-actions">
            <Action solid to={`${base}/reservations${standaloneQuery}`}>
              {t("checkAvailability")}
            </Action>
            <Action to={`${base}/lookup${standaloneQuery}`}>
              {t("manageBooking")}
            </Action>
            {whatsappClean && (
              <a
                className="label action"
                href={`https://wa.me/${whatsappClean}`}
                target="_blank"
                rel="noreferrer"
              >
                {t("whatsappConcierge")}
              </a>
            )}
            <Action to={`${base}/panorama${standaloneQuery}`}>
              {t("openPanoramaSlides")}
            </Action>
            <Action to={`${base}/admin`}>
              {t("tenantControlPanel")}
            </Action>
            {!isStandalone && (
              <Action to={"/studio?hotel=" + hotel.slug}>
                {t("manageInStudio")}
              </Action>
            )}
          </div>
        </section>
      )}

      {/* Public Guest Domain & Subdomain Hierarchy Strip */}
      <section className="ed-band hb-domain-strip" aria-label={t("publicDomainsHeading")}>
        <div className="hb-sf-section-head">
          <div>
            <span className="label">{t("publicDomainsHeading")}</span>
            <h2 className="ed-h2" style={{ fontSize: "clamp(22px, 2.4vw, 32px)" }}>
              {domainHierarchy.primaryHost}
            </h2>
          </div>
          <Action to={`${base}/reservations${standaloneQuery}`}>{t("cardBookDirect")}</Action>
        </div>
        <div className="hb-domain-grid is-public">
          {domainHierarchy.publicSubdomains.map((sub) => (
            <Link key={sub.id} to={sub.routePath} className="hb-domain-card">
              <span className="label">
                {lang === "ar" ? sub.labelAr : sub.labelEn}
              </span>
              <strong dir="ltr">{sub.host}</strong>
              <small dir="ltr">{sub.routePath}</small>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
