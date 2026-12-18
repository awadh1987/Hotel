import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { routes } from "./data";
import { mediaOf, src as mediaSrc } from "./media";
import { useActiveHotel } from "./PlatformContext";

export const src = mediaSrc;
export const num = (n) => String(n).padStart(2, "0");

export function Photo({ id, alt, className = "", eager = false, style }) {
  const [failed, setFailed] = useState(false);
  const item = mediaOf(id);
  const resolvedAlt = alt ?? item.label ?? "";

  return (
    <figure className={"photo " + className} style={style}>
      {failed ? (
        <div className="photo-fallback" role="img" aria-label={resolvedAlt}>
          <span>{resolvedAlt || "Hotel Booking"}</span>
        </div>
      ) : (
        <img
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
          alt={resolvedAlt}
          loading={eager ? "eager" : "lazy"}
          src={item.url}
          style={{ objectPosition: item.pos }}
          onError={() => setFailed(true)}
        />
      )}
    </figure>
  );
}

export function Arrow({ deg = 0 }) {
  return (
    <svg
      aria-hidden="true"
      width="26"
      height="18"
      viewBox="0 0 26 18"
      style={{ transform: "rotate(" + deg + "deg)" }}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
    >
      <path d="M0 9h24m-7-7 7 7-7 7" />
    </svg>
  );
}

export function Action({ to, children, solid = false, ...props }) {
  const Tag = to ? Link : "button";
  return (
    <Tag
      to={to}
      className={"label action " + (solid ? "solid" : "")}
      {...props}
    >
      {children}
    </Tag>
  );
}

export function Logo({ text }) {
  const hotel = useActiveHotel();
  const label = (text || hotel?.name || "HOTEL BOOKING").toUpperCase();
  const fontSize =
    label.length > 14 ? 46 : label.length > 10 ? 58 : label.length > 7 ? 68 : 78;
  return (
    <svg
      role="img"
      aria-label={label}
      className="logo"
      viewBox="0 0 640 104"
      fill="currentColor"
    >
      <text
        x="320"
        y="78"
        textAnchor="middle"
        fontFamily="'Syne Variable', 'Syne', sans-serif"
        fontSize={fontSize}
        fontWeight="600"
        letterSpacing="2.2"
      >
        {label}
      </text>
    </svg>
  );
}

export function Sun() {
  return (
    <svg
      aria-hidden="true"
      className="sun"
      viewBox="0 0 120 76"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {Array.from({ length: 13 }, (_, i) => (
        <path
          key={i}
          transform={"rotate(" + (i * 14 - 84) + " 60 44)"}
          d={"M60 25L60 " + (i % 2 ? 12 : 6)}
        />
      ))}
      <path d="M46 44a14 14 0 0 1 28 0" />
      <path d="M6 52 L34 26 L54 46 L68 34 L88 22 L114 52" />
      <path d="M4 56 H116 M18 62 H102 M34 68 H86" strokeOpacity="0.72" />
    </svg>
  );
}

export function Modal({ label, close, children, className = "" }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current,
      trigger = document.activeElement;
    d.showModal();
    return () => {
      d.close();
      trigger?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <button aria-label="Dismiss" className="close" onClick={close}>
        <span />
      </button>
      {children}
    </dialog>
  );
}

export function Controls({ i, count, change }) {
  return (
    <div className="controls">
      <span className="count label" aria-live="polite">
        {num(i + 1)}
        <i style={{ "--progress": ((i + 1) / count) * 100 + "%" }} />
        {num(count)}
      </span>
      {[-1, 1].map((v) => (
        <button
          key={v}
          aria-label={v < 0 ? "Previous photograph" : "Next photograph"}
          className="circle"
          onClick={() => change((i + v + count) % count)}
        >
          <Arrow deg={v < 0 ? 180 : 0} />
        </button>
      ))}
    </div>
  );
}

export function useSwipe(step) {
  const start = useRef([]);
  return {
    onTouchStart: (e) =>
      (start.current = [e.touches[0].clientX, e.touches[0].clientY]),
    onTouchEnd: (e) => {
      const dx = start.current[0] - e.changedTouches[0].clientX,
        dy = start.current[1] - e.changedTouches[0].clientY;
      if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.4))
        step(dx > 0 ? 1 : -1);
    },
  };
}

export function Viewer({ photos, captions, index, close }) {
  const [i, set] = useState(index);
  function step(d) {
    set((prev) => (prev + d + photos.length) % photos.length);
  }
  useEffect(() => {
    const key = (e) => {
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [photos.length]);
  const item = mediaOf(photos[i]);
  return (
    <Modal close={close} label="Photograph viewer" className="viewer">
      <div className="slide" {...useSwipe(step)}>
        <img
          key={i}
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
          alt={captions[i]}
          src={item.url}
        />
      </div>
      <div className="row">
        <em>{captions[i]}</em>
        <Controls i={i} count={photos.length} change={set} />
      </div>
    </Modal>
  );
}

const menuPics = [
  "cover",
  "house-0",
  "salon",
  "food-0",
  "spa-0",
  "shore-2",
  "trip-0",
  "journey-2",
  "cover",
  "postcards-0",
  "shore-0",
  "extra-1",
  "trip-3",
  "sunset",
  "notes-3",
];

export function Menu({ close }) {
  const hotel = useActiveHotel();
  const base = hotel.baseUrl || "/h/kaldra";
  const [pic, set] = useState(hotel.heroPhotoId || "cover");

  const hotelLinks = hotel.isFlagshipPanorama
    ? Object.entries(routes)
        .slice(1)
        .map(([url, title]) => [base + url, title])
    : [
        [base, hotel.name + " Home"],
        [base + "/rooms", "Rooms & Suites"],
        [base + "/reservations", "Book Direct"],
        ["/studio?hotel=" + hotel.slug, "Hotel Brand Studio"],
        ["/", "All Hotels (Hotel Booking)"],
      ];

  const half = Math.ceil(hotelLinks.length / 2);

  return (
    <Modal close={close} label="Hotel directory" className="menu">
      <Photo id={pic} key={pic} eager />
      <nav>
        <Link to={base} onClick={close} aria-label={hotel.name + " home page"}>
          <Logo />
        </Link>
        <div>
          {[hotelLinks.slice(0, half), hotelLinks.slice(half)].map((group, i) => (
            <div key={i}>
              {group.map(([url, title], j) => {
                const preview = () =>
                  set(menuPics[(j + (i ? half : 0)) % menuPics.length]);
                return (
                  <Link
                    key={url}
                    to={url}
                    onMouseEnter={preview}
                    onFocus={preview}
                    onClick={close}
                  >
                    {title}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <Action to={base + "/reservations"} onClick={close}>
            Reserve a stay
          </Action>
          <Link to="/" className="label" onClick={close} style={{ opacity: 0.72 }}>
            ← All properties
          </Link>
        </div>
      </nav>
    </Modal>
  );
}

export function Footer() {
  const hotel = useActiveHotel();
  const base = hotel.baseUrl || "/h/kaldra";
  const path = useLocation().pathname.replace(/\/+$/, "");
  const isPanoramaHome = hotel.isFlagshipPanorama && path === base;

  const links = hotel.isFlagshipPanorama
    ? Object.entries(routes)
        .slice(1)
        .map(([url, title]) => [base + url, title])
    : [
        [base, "Overview"],
        [base + "/rooms", "Rooms & Suites"],
        [base + "/reservations", "Reserve Direct"],
        ["/studio?hotel=" + hotel.slug, "Brand Studio"],
        ["/", "All Hotels"],
      ];

  return (
    <footer>
      <div>
        <Link to={base} aria-label={hotel.name + " home page"}>
          <Sun />
          <Logo />
        </Link>
        <span className="label">
          {hotel.location}
          {hotel.region && (
            <>
              <br />
              {hotel.region}
            </>
          )}
        </span>
      </div>
      <nav>
        {links.map(([url, title]) => (
          <Link key={url} to={url}>
            {title}
          </Link>
        ))}
      </nav>
      <div className="footnote">
        <span>
          {hotel.name} · Powered by{" "}
          <Link to="/" style={{ textDecoration: "underline", textUnderlineOffset: 4 }}>
            Hotel Booking
          </Link>{" "}
          ·{" "}
          <Link
            to={"/studio?hotel=" + hotel.slug}
            style={{ textDecoration: "underline", textUnderlineOffset: 4 }}
          >
            Brand Studio
          </Link>
        </span>
        <button
          onClick={() => {
            const behavior = matchMedia("(prefers-reduced-motion: reduce)")
              .matches
              ? "instant"
              : "smooth";
            if (isPanoramaHome) {
              document
                .getElementById("h-stage")
                ?.scrollTo({ left: 0, behavior });
            } else {
              window.scrollTo({ top: 0, behavior });
            }
          }}
        >
          {isPanoramaHome ? (
            <>
              <Arrow deg={180} /> Back to start
            </>
          ) : (
            <>
              Top of page <Arrow deg={-90} />
            </>
          )}
        </button>
      </div>
    </footer>
  );
}

export function Intro({ kicker, title, children }) {
  return (
    <div className="intro wrap">
      <span className="label">{kicker}</span>
      <h1>{title}</h1>
      {children}
    </div>
  );
}

export function Spread({ pic, title, kicker, children, reverse = false, id }) {
  return (
    <section id={id} className={"spread wrap " + (reverse ? "reverse" : "")}>
      <Photo id={pic} />
      <div>
        <span className="label">{kicker}</span>
        <h2>{title}</h2>
        {children}
      </div>
    </section>
  );
}

export function Banner({ pic, title, kicker, children, className = "" }) {
  return (
    <section className={"banner " + className}>
      <Photo id={pic} eager />
      <div>
        <span className="label">{kicker}</span>
        <h1>{title}</h1>
        {children}
      </div>
    </section>
  );
}
