import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useActiveHotel } from "./PlatformContext";
import { formatMoney } from "./hotelEngine";
import { Photo, Action, num } from "./ui";

export function HotelStorefront() {
  const hotel = useActiveHotel();
  const [copiedCode, setCopiedCode] = useState("");
  const base = hotel.baseUrl;
  const lowestRate = hotel.rooms?.length
    ? Math.min(...hotel.rooms.map((r) => Number(r.rate) || 0))
    : 0;
  const featuredPromo = hotel.promoCodes?.[0] || null;

  function copyPromo(code) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(""), 2200);
  }

  return (
    <div className="ed-page hb-storefront">
      {/* Brand Hero */}
      <section className="hb-sf-hero">
        <div className="hb-sf-hero-head">
          <span className="label">
            {hotel.location}
            {hotel.region ? " · " + hotel.region : ""}
            {hotel.founded ? " · Est. " + hotel.founded : ""}
          </span>
          <h1 className="hb-sf-display">{hotel.name}</h1>
          <p className="hb-sf-tagline">{hotel.tagline}</p>
          <div className="hb-sf-cta-row">
            <Action solid to={base + "/reservations"}>
              Reserve a stay
            </Action>
            <Action to={base + "/rooms"}>
              Explore {hotel.rooms.length} rooms &amp; suites
            </Action>
          </div>
        </div>
        <div className="hb-sf-hero-media">
          <Photo
            id={hotel.heroPhotoId || "cover"}
            alt={hotel.name + " in " + hotel.location}
            eager
          />
        </div>
      </section>

      {/* Editorial Story & Key Facts */}
      <section className="ed-band hb-sf-story">
        <div className="ed-meta">
          <span>
            Nightly rates
            <strong>From {formatMoney(lowestRate, hotel.currency)}</strong>
          </span>
          <span>
            Accommodation
            <strong>{hotel.rooms.length} curated categories</strong>
          </span>
          <span>
            Check-in / out
            <strong>
              {hotel.checkInTime || "15:00"} · {hotel.checkOutTime || "11:00"}
            </strong>
          </span>
          <span>
            Direct privilege
            <strong>
              {featuredPromo
                ? `${featuredPromo.pct}% off with ${featuredPromo.code}`
                : "Best direct rate guaranteed"}
            </strong>
          </span>
        </div>

        <div className="hb-sf-story-grid">
          <div>
            <span className="label">The Property</span>
            <h2 className="ed-h2">Welcome to {hotel.name}</h2>
          </div>
          <div className="hb-sf-story-copy">
            <p>{hotel.story || hotel.tagline}</p>
            {featuredPromo && (
              <div className="hb-promo-banner">
                <div>
                  <span className="label">Direct booking privilege</span>
                  <strong>
                    Use code <code>{featuredPromo.code}</code> for{" "}
                    {featuredPromo.pct}% off stays
                    {featuredPromo.minNights > 1
                      ? ` of ${featuredPromo.minNights}+ nights`
                      : ""}
                  </strong>
                </div>
                <div className="hb-promo-actions">
                  <button
                    type="button"
                    className="label action"
                    onClick={() => copyPromo(featuredPromo.code)}
                  >
                    {copiedCode === featuredPromo.code ? "Copied" : "Copy code"}
                  </button>
                  <Action
                    solid
                    to={base + "/reservations?promo=" + featuredPromo.code}
                  >
                    Apply &amp; book
                  </Action>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Rooms & Suites Preview */}
      <section className="ed-band">
        <div className="hb-sf-section-head">
          <div>
            <span className="label">Stay with us</span>
            <h2 className="ed-h2">Rooms &amp; Suites</h2>
          </div>
          <Action to={base + "/rooms"}>View all rooms</Action>
        </div>

        <div className="hb-sf-rooms-grid">
          {hotel.rooms.map((r, idx) => (
            <article key={r.slug} className="hb-sf-room-card">
              <Link to={r.url} className="hb-sf-room-img">
                <Photo id={r.photos[0]} alt={r.name} />
              </Link>
              <div className="hb-sf-room-body">
                <div className="row">
                  <span className="label">
                    {num(idx + 1)} · {r.type}
                  </span>
                  <span className="hb-sf-rate">
                    From {formatMoney(r.rate, hotel.currency)}
                  </span>
                </div>
                <h3>
                  <Link to={r.url}>{r.name}</Link>
                </h3>
                <p className="hb-sf-room-meta">
                  {r.size} m² · Up to {r.max} guests · {r.view}
                </p>
                <p>{r.line || r.copy}</p>
                <div className="hb-sf-room-links">
                  <Link to={r.url} className="text">
                    View details
                  </Link>
                  <Link
                    to={base + "/reservations?room=" + r.slug}
                    className="label action"
                  >
                    Reserve
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Local Experiences */}
      {hotel.experiences?.length > 0 && (
        <section className="ed-band">
          <div className="hb-sf-section-head">
            <div>
              <span className="label">Curated by the house</span>
              <h2 className="ed-h2">Local Experiences</h2>
            </div>
            <Action to={base + "/reservations"}>Add to your stay</Action>
          </div>
          <div className="hb-sf-exp-grid">
            {hotel.experiences.map((x) => (
              <article key={x.id} className="hb-sf-exp-card">
                <Photo id={x.pic || "trip-0"} alt={x.title} />
                <div>
                  <span className="label">
                    {x.time} ·{" "}
                    {x.price > 0
                      ? formatMoney(x.price, hotel.currency)
                      : "Complimentary"}
                  </span>
                  <h3>{x.title}</h3>
                  <p>{x.copy}</p>
                  <Link
                    to={base + "/reservations?add=" + x.id}
                    className="text"
                  >
                    Include in booking →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Seasonal Offers */}
      {hotel.offers?.length > 0 && (
        <section className="ed-band">
          <div className="hb-sf-section-head">
            <div>
              <span className="label">Direct packages</span>
              <h2 className="ed-h2">Seasonal Offers</h2>
            </div>
          </div>
          <div className="hb-sf-offers-grid">
            {hotel.offers.map((o) => (
              <article key={o.id} className="hb-sf-offer-card">
                <span className="label">
                  Min {o.min} {o.min === 1 ? "night" : "nights"}
                  {o.discount > 0 ? ` · ${Math.round(o.discount * 100)}% off` : ""}
                </span>
                <h3>{o.name}</h3>
                <p>{o.copy}</p>
                <Action solid to={base + "/reservations?offer=" + o.id}>
                  Book this offer
                </Action>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Reception & Concierge */}
      <section className="ed-band hb-sf-contact">
        <div>
          <span className="label">Direct reception</span>
          <h2 className="ed-h2">Plan your arrival at {hotel.name}</h2>
          <p>
            {hotel.location}
            {hotel.region ? ", " + hotel.region : ""}
            <br />
            {hotel.contactEmail && (
              <>
                Email: <strong>{hotel.contactEmail}</strong>
                <br />
              </>
            )}
            {hotel.contactPhone && (
              <>
                Telephone: <strong>{hotel.contactPhone}</strong>
              </>
            )}
          </p>
        </div>
        <div className="hb-sf-contact-actions">
          <Action solid to={base + "/reservations"}>
            Check availability
          </Action>
          <Action to={"/studio?hotel=" + hotel.slug}>
            Manage in Brand Studio
          </Action>
        </div>
      </section>
    </div>
  );
}
