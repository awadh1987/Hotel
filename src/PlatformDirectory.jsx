import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { usePlatform } from "./PlatformContext";
import { formatMoney } from "./hotelEngine";
import { Photo, Arrow } from "./ui";

export function PlatformDirectory() {
  const { hotels, user, signIn, signOut, authNotice, loadingHotels } =
    usePlatform();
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
        h.name.toLowerCase().includes(q) ||
        (h.location || "").toLowerCase().includes(q) ||
        (h.region || "").toLowerCase().includes(q) ||
        (h.tagline || "").toLowerCase().includes(q) ||
        h.slug.toLowerCase().includes(q)
      );
    });
  }, [hotels, search, currencyFilter]);

  return (
    <div className="hb-platform">
      <header className="hb-topbar">
        <Link to="/" className="hb-brandmark" aria-label="Hotel Booking Home">
          <span className="hb-monogram" aria-hidden="true">
            HB
          </span>
          <span className="hb-brandtext">
            <strong>HOTEL BOOKING</strong>
            <small>Multi-Hotel Direct Platform</small>
          </span>
        </Link>

        <nav className="hb-topnav" aria-label="Platform navigation">
          <Link to="/studio" className="hb-navlink">
            Hotel Studio
          </Link>
          {user ? (
            <div className="hb-userchip">
              <span>{user.displayName || user.email}</span>
              <button type="button" className="text" onClick={signOut}>
                Sign out
              </button>
            </div>
          ) : (
            <button type="button" className="hb-navlink" onClick={signIn}>
              Hotelier sign in
            </button>
          )}
          <Link to="/studio?new=1" className="label action solid hb-launch-btn">
            Launch your hotel
          </Link>
        </nav>
      </header>

      <main id="main" className="hb-main" tabIndex={-1}>
        <section className="hb-hero">
          <div className="hb-hero-copy">
            <span className="label hb-kicker">
              White-label hospitality engine · {hotels.length} live properties
            </span>
            <h1 className="hb-display">
              One booking platform.
              <br />
              Every hotel in its own brand.
            </h1>
            <p className="hb-lead">
              Each property operates independently with its own visual identity,
              URL, currency, rooms, seasonal pricing, promo codes, and live
              reservations desk. Explore a branded hotel below or configure your
              own in minutes.
            </p>
            <div className="hb-hero-actions">
              <Link to="/studio?new=1" className="label action solid">
                Set up a new hotel
              </Link>
              <Link to="/studio" className="label action">
                Open Brand Studio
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
              <span className="label">Isolated brands</span>
              <strong>Dedicated /h/slug</strong>
              <p>Custom palette, typography &amp; storefront per hotel</p>
            </div>
            <div>
              <span className="label">Multi-currency</span>
              <strong>7 Currencies</strong>
              <p>USD, EUR, GBP, NOK, CHF, JPY &amp; AED with weekend/peak rules</p>
            </div>
            <div>
              <span className="label">Direct engine</span>
              <strong>Zero commission</strong>
              <p>Promo codes, add-ons, PDF itineraries &amp; embeddable widget</p>
            </div>
          </div>
        </section>

        <section className="hb-directory-bar" aria-label="Filter hotels">
          <label className="hb-search">
            <span className="sr-only">Search hotels by name or destination</span>
            <input
              type="search"
              placeholder="Search hotels, destinations, or regions…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="hb-filter-tabs" role="group" aria-label="Filter by currency">
            {currencies.map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={currencyFilter === code}
                onClick={() => setCurrencyFilter(code)}
              >
                {code === "ALL" ? "All currencies" : code}
              </button>
            ))}
          </div>
        </section>

        <section className="hb-grid" aria-label="Registered hotels">
          {loadingHotels && hotels.length === 0 ? (
            <p className="hb-empty">Loading hotel collection…</p>
          ) : visible.length === 0 ? (
            <div className="hb-empty">
              <h3>No properties match “{search}”</h3>
              <button
                type="button"
                className="label action"
                onClick={() => {
                  setSearch("");
                  setCurrencyFilter("ALL");
                }}
              >
                Reset filters
              </button>
            </div>
          ) : (
            visible.map((hotel) => {
              const lowestRate = hotel.rooms?.length
                ? Math.min(...hotel.rooms.map((r) => Number(r.rate) || 0))
                : 0;
              return (
                <article
                  key={hotel.slug}
                  className="hb-hotel-card"
                  style={{
                    "--card-paper": hotel.theme.paper,
                    "--card-ink": hotel.theme.ink,
                    "--card-olive": hotel.theme.olive,
                    "--card-vermilion": hotel.theme.vermilion,
                    "--card-sea": hotel.theme.sea,
                  }}
                >
                  <Link
                    to={hotel.baseUrl}
                    className="hb-card-media"
                    aria-label={"Open " + hotel.name + " branded website"}
                  >
                    <Photo id={hotel.heroPhotoId || "cover"} alt={hotel.name} eager />
                    <div className="hb-palette-strip" aria-hidden="true">
                      <i style={{ background: hotel.theme.paper }} />
                      <i style={{ background: hotel.theme.ink }} />
                      <i style={{ background: hotel.theme.sea }} />
                      <i style={{ background: hotel.theme.olive }} />
                      <i style={{ background: hotel.theme.vermilion }} />
                    </div>
                  </Link>

                  <div className="hb-card-body">
                    <div className="hb-card-meta">
                      <span className="label">
                        {hotel.location}
                        {hotel.region ? " · " + hotel.region : ""}
                      </span>
                      <span className="hb-slug-code">/h/{hotel.slug}</span>
                    </div>

                    <h2 className="hb-card-title">
                      <Link to={hotel.baseUrl}>{hotel.name}</Link>
                    </h2>
                    <p className="hb-card-tagline">{hotel.tagline}</p>

                    <div className="hb-card-facts">
                      <span>
                        <small>Rooms</small>
                        <strong>{hotel.rooms.length} categories</strong>
                      </span>
                      <span>
                        <small>From</small>
                        <strong>
                          {formatMoney(lowestRate, hotel.currency)} / night
                        </strong>
                      </span>
                      <span>
                        <small>Setup</small>
                        <strong>
                          {hotel.isCloud
                            ? "Cloud synced"
                            : hotel.isBuiltIn
                              ? "Showcase"
                              : "Local draft"}
                        </strong>
                      </span>
                    </div>

                    <div className="hb-card-actions">
                      <Link
                        to={hotel.baseUrl}
                        className="label action solid hb-card-primary"
                      >
                        Visit branded site <Arrow />
                      </Link>
                      <Link
                        to={hotel.baseUrl + "/reservations"}
                        className="label action"
                      >
                        Book direct
                      </Link>
                      <Link
                        to={"/studio?hotel=" + hotel.slug}
                        className="hb-edit-link"
                      >
                        Configure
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
            <span className="label">Built for independent hotels &amp; groups</span>
            <h2>Everything a hotel needs to run separately</h2>
          </div>
          <div className="hb-arch-grid">
            <article>
              <span className="hb-arch-num">01</span>
              <h3>Brand-Isolated Storefront</h3>
              <p>
                Every hotel gets its own URL slug, custom color system, rooms
                catalog, local experiences, and confirmation prefix—with zero
                cross-hotel branding clutter.
              </p>
            </article>
            <article>
              <span className="hb-arch-num">02</span>
              <h3>Dynamic Pricing &amp; Promo Codes</h3>
              <p>
                Configure your currency, timezone, Friday/Saturday weekend
                supplements, peak season uplifts, multi-night packages, and
                direct-booking promo codes.
              </p>
            </article>
            <article>
              <span className="hb-arch-num">03</span>
              <h3>Live Cloud Bookings Desk</h3>
              <p>
                Each hotel owner manages their own incoming guest reservations,
                revenue KPIs, arrival notes, and stay statuses secured by
                per-property access control.
              </p>
            </article>
            <article>
              <span className="hb-arch-num">04</span>
              <h3>Instant Website Embed</h3>
              <p>
                Share your direct booking link or paste a single iframe snippet
                from Brand Studio to run Hotel Booking seamlessly inside any
                hotel’s existing website.
              </p>
            </article>
          </div>
        </section>
      </main>

      <footer className="hb-footer">
        <div>
          <strong>HOTEL BOOKING</strong>
          <span>Multi-Hotel White-Label Direct Reservations</span>
        </div>
        <div className="hb-footer-links">
          <Link to="/studio">Hotel Brand Studio</Link>
          <Link to="/studio?new=1">Add a Property</Link>
          <Link to="/h/kaldra">KALDRA Flagship</Link>
        </div>
      </footer>
    </div>
  );
}
