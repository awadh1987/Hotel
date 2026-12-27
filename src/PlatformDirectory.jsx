import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { usePlatform } from "./PlatformContext";
import { useI18n, LanguageSwitch } from "./i18n";
import { buildTenantDomainHierarchy, formatMoney } from "./hotelEngine";
import { Photo, Arrow, ThemeModeSwitch } from "./ui";
import { Effects } from "./Effects";

export function PlatformDirectory() {
  const { hotels, user, signIn, signOut, authNotice, loadingHotels } =
    usePlatform();
  const { lang, isRtl, t, tField } = useI18n();
  const [search, setSearch] = useState("");
  const [currencyFilter, setCurrencyFilter] = useState("ALL");

  const currencies = useMemo(() => {
    const set = new Set(hotels.map((h) => h.currency));
    return ["ALL", ...Array.from(set)];
  }, [hotels]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hotels.filter((h) => {
      const matchesCurrency =
        currencyFilter === "ALL" || h.currency === currencyFilter;
      if (!matchesCurrency) return false;
      if (!q) return true;
      return (
        (h.name || "").toLowerCase().includes(q) ||
        (h.nameAr || "").toLowerCase().includes(q) ||
        (h.location || "").toLowerCase().includes(q) ||
        (h.locationAr || "").toLowerCase().includes(q) ||
        (h.region || "").toLowerCase().includes(q) ||
        (h.regionAr || "").toLowerCase().includes(q) ||
        (h.tagline || "").toLowerCase().includes(q) ||
        (h.taglineAr || "").toLowerCase().includes(q) ||
        h.slug.toLowerCase().includes(q)
      );
    });
  }, [hotels, search, currencyFilter]);

  function themeLabel(appearance) {
    if (appearance === "dark") return t("themeDark");
    if (appearance === "transparent") return t("themeTransparent");
    return t("themeLight");
  }

  return (
    <div className="hb-platform">
      <Effects path="/" />
      <header className="hb-topbar">
        <Link to="/" className="hb-brandmark" aria-label="Hotel Booking Home">
          <span className="hb-monogram" aria-hidden="true">
            HB
          </span>
          <span className="hb-brandtext">
            <strong>{t("brandTitle")}</strong>
            <small>{t("brandSub")}</small>
          </span>
        </Link>

        <nav className="hb-topnav" aria-label="Platform navigation">
          <ThemeModeSwitch compact />
          <LanguageSwitch />
          <Link to="/studio" className="hb-navlink">
            {t("navStudio")}
          </Link>
          {user ? (
            <div className="hb-userchip">
              <span>{user.displayName || user.email}</span>
              <button type="button" className="text" onClick={signOut}>
                {t("navSignOut")}
              </button>
            </div>
          ) : (
            <button type="button" className="hb-navlink" onClick={signIn}>
              {t("navSignIn")}
            </button>
          )}
          <Link to="/studio?new=1" className="label action solid hb-launch-btn">
            {t("navLaunchHotel")}
          </Link>
        </nav>
      </header>

      <main id="main" className="hb-main" tabIndex={-1}>
        <section className="hb-hero">
          <div className="hb-hero-copy">
            <span className="label hb-kicker">
              {t("heroKicker", { count: hotels.length })}
            </span>
            <h1 className="hb-display">
              {t("heroTitleLine1")}
              <br />
              {t("heroTitleLine2")}
            </h1>
            <p className="hb-lead">{t("heroLead")}</p>
            <div className="hb-hero-actions">
              <Link to="/studio?new=1" className="label action solid">
                {t("heroCtaPrimary")}
              </Link>
              <Link to="/studio" className="label action">
                {t("heroCtaSecondary")}
              </Link>
              <Link to="/dar-alula/panorama" className="label action">
                {t("openPanoramaSlides")}
              </Link>
            </div>
            {authNotice && (
              <p className="hb-notice" role="status">
                {authNotice}
              </p>
            )}
          </div>

          <div className="hb-hero-stats" aria-label="Platform capabilities">
            <div>
              <span className="label">{t("stat1Label")}</span>
              <strong>{t("stat1Val")}</strong>
              <p>{t("stat1Desc")}</p>
            </div>
            <div>
              <span className="label">{t("stat2Label")}</span>
              <strong>{t("stat2Val")}</strong>
              <p>{t("stat2Desc")}</p>
            </div>
            <div>
              <span className="label">{t("stat3Label")}</span>
              <strong>{t("stat3Val")}</strong>
              <p>{t("stat3Desc")}</p>
            </div>
          </div>
        </section>

        <section className="hb-directory-bar" aria-label="Filter hotels">
          <label className="hb-search">
            <span className="sr-only">{t("searchPlaceholder")}</span>
            <input
              type="search"
              placeholder={t("searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div
            className="hb-filter-tabs"
            role="group"
            aria-label="Filter by currency"
          >
            {currencies.map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={currencyFilter === code}
                onClick={() => setCurrencyFilter(code)}
              >
                {code === "ALL" ? t("allCurrencies") : code}
              </button>
            ))}
          </div>
        </section>

        <section className="hb-grid" aria-label="Registered hotels">
          {loadingHotels && hotels.length === 0 ? (
            <p className="hb-empty">{t("loadingHotels")}</p>
          ) : visible.length === 0 ? (
            <div className="hb-empty">
              <h3>{t("noMatch")}</h3>
              <button
                type="button"
                className="label action"
                onClick={() => {
                  setSearch("");
                  setCurrencyFilter("ALL");
                }}
              >
                {t("resetFilters")}
              </button>
            </div>
          ) : (
            visible.map((hotel) => {
              const lowestRate = hotel.rooms?.length
                ? Math.min(...hotel.rooms.map((r) => Number(r.rate) || 0))
                : 0;
              const name = tField(hotel, "name");
              const location = tField(hotel, "location");
              const region = tField(hotel, "region");
              const tagline = tField(hotel, "tagline");
              const standaloneUrl = `/${hotel.slug}`;
              const domainInfo = buildTenantDomainHierarchy(hotel);
              const cardAccent =
                hotel.theme.brandColor || hotel.theme.olive || "#3e544a";
              const isDarkCard =
                hotel.theme.appearance === "dark" ||
                hotel.theme.appearance === "transparent";
              return (
                <article
                  key={hotel.slug}
                  className="hb-hotel-card"
                  style={{
                    "--card-paper": hotel.theme.paper,
                    "--card-ink": hotel.theme.ink,
                    "--card-olive": cardAccent,
                    "--card-vermilion": hotel.theme.vermilion,
                    "--card-sea": hotel.theme.sea,
                    "--brand": cardAccent,
                    "--on-accent": isDarkCard ? "#0d1115" : "#faf7ef",
                  }}
                >
                  <Link
                    to={standaloneUrl}
                    className="hb-card-media"
                    aria-label={name}
                  >
                    <Photo
                      id={hotel.heroPhotoId || "cover"}
                      alt={name}
                      eager
                    />
                    <div className="hb-palette-strip" aria-hidden="true">
                      <i style={{ background: hotel.theme.paper }} />
                      <i style={{ background: hotel.theme.ink }} />
                      <i style={{ background: cardAccent }} />
                      <i style={{ background: hotel.theme.olive }} />
                      <i style={{ background: hotel.theme.vermilion }} />
                    </div>
                  </Link>

                  <div className="hb-card-body">
                    <div className="hb-card-meta">
                      <span className="label">
                        {location}
                        {region ? " · " + region : ""} ·{" "}
                        {themeLabel(hotel.theme.appearance)}
                      </span>
                      <span className="hb-slug-code" dir="ltr">
                        {domainInfo.primaryHost}
                      </span>
                    </div>

                    <h2 className="hb-card-title">
                      <Link to={standaloneUrl}>{name}</Link>
                    </h2>
                    <p className="hb-card-tagline">{tagline}</p>

                    <div className="hb-card-facts">
                      <span>
                        <small>{t("cardRooms")}</small>
                        <strong>
                          {hotel.rooms.length} {t("cardCategories")}
                        </strong>
                      </span>
                      <span>
                        <small>{t("cardFrom")}</small>
                        <strong>
                          {formatMoney(lowestRate, hotel.currency, lang)}{" "}
                          {t("cardPerNight")}
                        </strong>
                      </span>
                      <span>
                        <small>{t("cardIsolation")}</small>
                        <strong>
                          {hotel.isCloud
                            ? t("cardIsolatedPg")
                            : t("cardLocalDraft")}
                        </strong>
                      </span>
                    </div>

                    <div className="hb-card-subdomains" aria-label={t("publicDomainsHeading")}>
                      <Link to={`${standaloneUrl}/panorama`} title={domainInfo.publicSubdomains[1]?.host}>
                        {t("navPanoramaSlides")}
                      </Link>
                      <span aria-hidden="true">·</span>
                      <Link to={`${standaloneUrl}/reservations`} title={domainInfo.publicSubdomains[2]?.host}>
                        {t("cardBookDirect")}
                      </Link>
                      <span aria-hidden="true">·</span>
                      <Link to={`${standaloneUrl}/lookup`} title={domainInfo.publicSubdomains[3]?.host}>
                        {t("manageBooking")}
                      </Link>
                    </div>

                    <div className="hb-card-actions">
                      <Link
                        to={standaloneUrl}
                        className="label action solid hb-card-primary"
                      >
                        {t("cardVisitSite")} <Arrow deg={isRtl ? 180 : 0} />
                      </Link>
                      <Link
                        to={`${standaloneUrl}/reservations`}
                        className="label action"
                      >
                        {t("cardBookDirect")}
                      </Link>
                      <Link
                        to={`${standaloneUrl}/admin`}
                        className="hb-edit-link"
                      >
                        {t("openControlPanel")}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>

        <section className="hb-architecture">
          <div className="hb-arch-head">
            <span className="label">{t("pillarsKicker")}</span>
            <h2>{t("pillarsTitle")}</h2>
          </div>
          <div className="hb-arch-grid">
            <article>
              <span className="hb-arch-num">01</span>
              <h3>{t("p1Title")}</h3>
              <p>{t("p1Body")}</p>
            </article>
            <article>
              <span className="hb-arch-num">02</span>
              <h3>{t("p2Title")}</h3>
              <p>{t("p2Body")}</p>
            </article>
            <article>
              <span className="hb-arch-num">03</span>
              <h3>{t("p3Title")}</h3>
              <p>{t("p3Body")}</p>
            </article>
            <article>
              <span className="hb-arch-num">04</span>
              <h3>{t("p4Title")}</h3>
              <p>{t("p4Body")}</p>
            </article>
          </div>
        </section>
      </main>

      <footer className="hb-footer">
        <div>
          <strong>{t("brandTitle")}</strong>
          <span>{t("footerTag")}</span>
        </div>
        <div className="hb-footer-links">
          <Link to="/studio">{t("footerStudio")}</Link>
          <Link to="/studio?new=1">{t("footerAdd")}</Link>
          <Link to="/dar-alula">{t("footerFlagship")}</Link>
        </div>
      </footer>
    </div>
  );
}
