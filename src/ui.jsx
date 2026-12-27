import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { routes } from "./data";
import { mediaOf, src as mediaSrc } from "./media";
import { useActiveHotel, useThemeControl } from "./PlatformContext";
import { useI18n, LanguageSwitch } from "./i18n";
import { computeRemainingHold } from "./hotelEngine";

export const src = mediaSrc;
export const num = (n) => String(n).padStart(2, "0");

export function Photo({ id, alt, className = "", eager = false, style }) {
  const [failed, setFailed] = useState(false);
  const item = mediaOf(id);
  const resolvedAlt = alt ?? item.label ?? "";

  useEffect(() => {
    setFailed(false);
  }, [id, item.url]);

  return (
    <figure className={"photo " + className} style={style}>
      {failed ? (
        <div className="photo-fallback" role="img" aria-label={resolvedAlt}>
          <span>{resolvedAlt || "Hotel Booking"}</span>
        </div>
      ) : (
        <img
          {...(!item.isCustom ? { crossOrigin: "anonymous" } : {})}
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

export function ThemeModeSwitch({
  value,
  onChange,
  allowed = ["light", "dark", "transparent"],
  compact = false,
  className = "",
}) {
  const ctx = useThemeControl();
  const { t } = useI18n();
  const active = value || ctx?.appearance || "light";
  const handleSelect = onChange || ctx?.setAppearance;
  const modes = (allowed && allowed.length ? allowed : ["light", "dark", "transparent"]).filter(
    (m) => m === "light" || m === "dark" || m === "transparent",
  );

  if (!handleSelect || modes.length < 2) return null;

  const labels = {
    light: t("themeLight"),
    dark: t("themeDark"),
    transparent: t("themeTransparent"),
  };

  return (
    <div
      className={`hb-theme-switch ${compact ? "compact" : ""} ${className}`.trim()}
      role="group"
      aria-label={t("themeSwitcherAria")}
      data-testid="theme-mode-switch"
    >
      {modes.map((mode) => (
        <button
          key={mode}
          type="button"
          className={active === mode ? "active" : ""}
          aria-pressed={active === mode}
          data-theme-mode={mode}
          onClick={() => handleSelect(mode)}
          title={labels[mode]}
        >
          <span className="hb-theme-dot" data-mode={mode} aria-hidden="true" />
          <span>{labels[mode]}</span>
        </button>
      ))}
    </div>
  );
}

export function HoldCountdown({
  expiresAt,
  compact = false,
  onExpire,
  className = "",
}) {
  const { t } = useI18n();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const expiredNotifiedRef = useRef(false);

  useEffect(() => {
    expiredNotifiedRef.current = false;
    if (!expiresAt) return undefined;
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const info = computeRemainingHold(expiresAt, nowMs);

  useEffect(() => {
    if (info.expired && expiresAt && onExpire && !expiredNotifiedRef.current) {
      expiredNotifiedRef.current = true;
      onExpire();
    }
  }, [info.expired, expiresAt, onExpire]);

  if (!expiresAt) return null;

  return (
    <span
      className={`hb-hold-timer urgency-${info.urgency} ${compact ? "compact" : ""} ${className}`.trim()}
      data-testid="hold-countdown"
      aria-live="off"
    >
      <span className="hb-timer-dot" aria-hidden="true" />
      <span className="hb-timer-label">
        {info.expired ? t("holdExpiredLabel") : t("holdRemainingLabel")}
      </span>
      <strong className="hb-timer-clock">
        {info.expired ? "00:00:00" : info.formatted}
      </strong>
    </span>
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
  const { lang, tField } = useI18n();
  const rawLabel = text || tField(hotel, "name") || hotel?.name || "HOTEL BOOKING";
  const isArabic = /[\u0600-\u06FF]/.test(rawLabel);

  if (isArabic || lang === "ar") {
    return (
      <span className="hb-logo-wordmark" aria-label={rawLabel}>
        {rawLabel}
      </span>
    );
  }

  const label = rawLabel.toUpperCase();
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
          {...(!item.isCustom ? { crossOrigin: "anonymous" } : {})}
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
  const { lang, t, tField } = useI18n();
  const [searchParams] = useSearchParams();
  const isStandalone =
    searchParams.get("standalone") === "1" || Boolean(hotel.isolatedLanding);
  const q = searchParams.get("standalone") === "1" ? "?standalone=1" : "";
  const base = hotel.baseUrl || `/${hotel.slug}`;
  const hotelName = tField(hotel, "name");
  const [pic, set] = useState(hotel.heroPhotoId || "cover");

  const hotelLinks = [
    [base + q, hotelName],
    [base + "/panorama" + q, t("navPanoramaSlides")],
    [base + "/rooms" + q, t("roomsAndSuites")],
    [base + "/story" + q, lang === "ar" ? "قصة الفندق" : "The Property"],
    [base + "/dining" + q, lang === "ar" ? "المطاعم والضيافة" : "Dining & Cellar"],
    [base + "/wellness" + q, lang === "ar" ? "السبا والعافية" : "Spa & Wellness"],
    [base + "/experiences" + q, t("localExperiences")],
    [base + "/offers" + q, t("seasonalOffers")],
    [base + "/map" + q, lang === "ar" ? "خريطة المنتجع" : "Estate Map"],
    [base + "/gallery" + q, lang === "ar" ? "معرض الصور" : "Gallery"],
    [base + "/reservations" + q, t("cardBookDirect")],
    [base + "/lookup" + q, t("manageBooking")],
    [base + "/admin", t("tenantControlPanel")],
    ...(!isStandalone
      ? [
          ["/studio?hotel=" + hotel.slug, t("navStudio")],
          ["/", t("navAllHotels")],
        ]
      : []),
  ];

  const half = Math.ceil(hotelLinks.length / 2);

  return (
    <Modal close={close} label="Hotel directory" className="menu">
      <Photo id={pic} key={pic} eager />
      <nav>
        <Link to={base + q} onClick={close} aria-label={hotelName}>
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
        <div
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <Action to={base + "/reservations" + q} onClick={close}>
            {t("reserveStay")}
          </Action>
          <LanguageSwitch />
          {hotel.theme?.allowGuestThemeSwitch !== false && (
            <ThemeModeSwitch allowed={hotel.theme?.allowedThemes} compact />
          )}
          {!isStandalone && (
            <Link to="/" className="label" onClick={close} style={{ opacity: 0.72 }}>
              {t("navAllHotels")}
            </Link>
          )}
        </div>
      </nav>
    </Modal>
  );
}

export function Footer() {
  const hotel = useActiveHotel();
  const { lang, dir, t, tField } = useI18n();
  const [searchParams] = useSearchParams();
  const isStandalone =
    searchParams.get("standalone") === "1" || Boolean(hotel.isolatedLanding);
  const q = searchParams.get("standalone") === "1" ? "?standalone=1" : "";
  const base = hotel.baseUrl || `/${hotel.slug}`;
  const hotelName = tField(hotel, "name");
  const path = useLocation().pathname.replace(/\/+$/, "");
  const subPath = path.slice(base.length).replace(/\/+$/, "") || "/";
  const isPanoramaHome =
    subPath === "/panorama" ||
    (subPath === "/" &&
      (Boolean(hotel.isFlagshipPanorama) ||
        hotel.landingConfig?.heroStyle === "panorama"));

  const links = [
    [base + q, hotelName],
    [base + "/panorama" + q, t("navPanoramaSlides")],
    [base + "/rooms" + q, t("roomsAndSuites")],
    [base + "/story" + q, lang === "ar" ? "قصة الفندق" : "The Property"],
    [base + "/dining" + q, lang === "ar" ? "المطاعم" : "Dining"],
    [base + "/wellness" + q, lang === "ar" ? "السبا والعافية" : "Wellness"],
    [base + "/experiences" + q, t("localExperiences")],
    [base + "/map" + q, lang === "ar" ? "خريطة المنتجع" : "Estate Map"],
    [base + "/reservations" + q, t("cardBookDirect")],
    [base + "/lookup" + q, t("manageBooking")],
    [base + "/admin", t("tenantControlPanel")],
    ...(!isStandalone
      ? [
          ["/studio?hotel=" + hotel.slug, t("navStudio")],
          ["/", t("navAllHotels")],
        ]
      : []),
  ];

  return (
    <footer dir={dir}>
      <div>
        <Link to={base + q} aria-label={hotelName}>
          <Sun />
          <Logo />
        </Link>
        <span className="label">
          {tField(hotel, "location")}
          {tField(hotel, "region") && (
            <>
              <br />
              {tField(hotel, "region")}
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
          {isStandalone ? (
            <>
              © {new Date().getFullYear()} {hotelName}
              {hotel.customDomain ? ` · ${hotel.customDomain}` : ""} ·{" "}
              <Link
                to={base + "/admin"}
                style={{ textDecoration: "underline", textUnderlineOffset: 4 }}
              >
                {t("tenantControlPanel")}
              </Link>
            </>
          ) : (
            <>
              {hotelName} ·{" "}
              <Link
                to="/"
                style={{ textDecoration: "underline", textUnderlineOffset: 4 }}
              >
                {t("brandTitle")}
              </Link>{" "}
              ·{" "}
              <Link
                to={base + "/admin"}
                style={{ textDecoration: "underline", textUnderlineOffset: 4 }}
              >
                {t("tenantControlPanel")}
              </Link>
            </>
          )}
        </span>
        <button
          type="button"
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
              <Arrow deg={180} /> {t("backToStart")}
            </>
          ) : (
            <>
              {t("backToTop")} <Arrow deg={-90} />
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
