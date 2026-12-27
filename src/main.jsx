import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  Navigate,
  Routes,
  Route,
  useLocation,
  useNavigationType,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { Logo, Menu, Footer, Action, Arrow, ThemeModeSwitch } from "./ui";
import { Home } from "./Home";
import { articles, guides, pages } from "./data";
import { Room, Rooms } from "./Rooms";
import { Booking } from "./Booking";
import { GuestLookup } from "./GuestLookup";
import {
  Story,
  Dining,
  Wellness,
  Beach,
  Collection,
  Index,
  Article,
  MapPage,
  Gallery,
  Contact,
} from "./Pages";
import "@fontsource-variable/syne";
import "@fontsource-variable/dm-sans";
import "@fontsource/allura/latin-400.css";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import "./style.css";
import "./rivieraday.css";
import "./illustrated.css";
import "./horizontal.css";
import "./editorial.css";
import "./loader.css";
import "./platform.css";
import { Planner, PlannerLink, Itinerary } from "./Itinerary";
import { Effects } from "./Effects";
import {
  useHorizontalEngine,
  scrollElementIntoStage,
  scrollStageBy,
  scrollStageTo,
} from "./scroll";
import {
  PlatformErrorBoundary,
  PlatformProvider,
  HotelScopeProvider,
  usePlatform,
  applyBrandTheme,
} from "./PlatformContext";
import { LanguageProvider, LanguageSwitch, useI18n } from "./i18n";
import {
  PLATFORM_DEFAULT_THEME,
  resolveHostToTenantRoute,
} from "./hotelEngine";
import { PlatformDirectory } from "./PlatformDirectory";
import { HotelStorefront } from "./HotelStorefront";
import { BrandStudio } from "./BrandStudio";

const positions = new Map();
history.scrollRestoration = "manual";

function HotelShell({ standaloneRoute = false }) {
  const { hotelSlug } = useParams();
  const { hotels, loadingHotels } = usePlatform();
  const { t } = useI18n();
  const rawHotel = hotels.find((h) => h.slug === hotelSlug);

  const scopedHotel = useMemo(() => {
    if (!rawHotel) return null;
    const baseUrl = standaloneRoute ? `/${rawHotel.slug}` : `/h/${rawHotel.slug}`;
    return {
      ...rawHotel,
      baseUrl,
      isStandaloneRoute: standaloneRoute,
      rooms: (rawHotel.rooms || []).map((r) => ({
        ...r,
        url: `${baseUrl}/rooms/${r.slug}`,
      })),
    };
  }, [rawHotel, standaloneRoute]);

  if (!scopedHotel) {
    if (loadingHotels) {
      return (
        <div className="hb-error-boundary">
          <span className="label">{t("brandTitle")}</span>
          <p>{t("loadingHotels")}</p>
        </div>
      );
    }
    return (
      <div className="hb-error-boundary">
        <span className="label">{t("brandTitle")}</span>
        <h1>{t("hotelNotFound")}</h1>
        <p>
          {t("hotelNotFoundDesc")}{" "}
          <code dir="ltr">{standaloneRoute ? `/${hotelSlug}` : `/h/${hotelSlug}`}</code>.
        </p>
        <Action solid to="/">
          {t("browseAllHotels")}
        </Action>
      </div>
    );
  }

  return (
    <HotelScopeProvider hotel={scopedHotel}>
      <Routes>
        <Route
          path="admin"
          element={<BrandStudio lockedSlug={scopedHotel.slug} initialTab="brand" />}
        />
        <Route
          path="admin/accounting"
          element={
            <BrandStudio lockedSlug={scopedHotel.slug} initialTab="accounting" />
          }
        />
        <Route
          path="accounting"
          element={<Navigate to={`${scopedHotel.baseUrl}/admin/accounting`} replace />}
        />
        <Route path="*" element={<HotelApp hotel={scopedHotel} />} />
      </Routes>
    </HotelScopeProvider>
  );
}

function HotelApp({ hotel }) {
  const { pathname, hash, key } = useLocation(),
    nav = useNavigationType();
  const [searchParams] = useSearchParams();
  const { t, tField } = useI18n();
  const base = hotel.baseUrl;
  const subPath = pathname.slice(base.length).replace(/\/+$/, "") || "/";
  const [menu, setMenu] = useState(false),
    [scroll, setScroll] = useState(false),
    [rail, setRail] = useState({ pct: 0, canPrev: false, canNext: false });
  const stageRef = useRef(null);

  const isStandalone =
    Boolean(hotel.isStandaloneRoute) ||
    searchParams.get("standalone") === "1" ||
    Boolean(hotel.isolatedLanding);
  const standaloneQ = searchParams.get("standalone") === "1" ? "?standalone=1" : "";
  const isPanoramaHome =
    subPath === "/panorama" ||
    (subPath === "/" &&
      (Boolean(hotel.isFlagshipPanorama) ||
        hotel.landingConfig?.heroStyle === "panorama"));
  const book = subPath === "/reservations";
  const currentRoom = hotel.rooms.find(
    (r) => "/rooms/" + r.slug === subPath,
  );
  const bookUrl = currentRoom
    ? `${base}/reservations?room=${currentRoom.slug}`
    : `${base}/reservations${standaloneQ}`;
  const hotelName = tField(hotel, "name");

  useHorizontalEngine(stageRef, isPanoramaHome);

  useLayoutEffect(() => {
    const pageTitle =
      subPath === "/"
        ? hotelName
        : subPath === "/rooms"
          ? t("roomsAndSuites")
          : subPath === "/reservations"
            ? t("directBookingBadge")
            : subPath === "/lookup"
              ? t("manageBooking")
              : currentRoom
                ? tField(currentRoom, "name")
                : pages[subPath] || hotelName;
    const hotelLocation = tField(hotel, "location");
    document.title =
      pageTitle === hotelName
        ? hotelLocation
          ? `${hotelName} · ${hotelLocation}`
          : hotelName
        : `${pageTitle} — ${hotelName}`;
    document.documentElement.classList.toggle("h-mode", isPanoramaHome);
    setMenu(false);

    if (nav !== "POP" && !book && !hash)
      document.querySelector("main")?.focus({ preventScroll: true });

    if (isPanoramaHome) {
      const stage = stageRef.current;
      if (!stage) return;

      let frame;
      function measure() {
        frame = null;
        const x = Math.abs(stage.scrollLeft);
        const max = Math.max(0, stage.scrollWidth - stage.clientWidth);
        setScroll(x > 55);
        positions.set(key, x);
        setRail({
          pct: max > 4 ? Math.min(100, Math.max(0, (x / max) * 100)) : 0,
          canPrev: x > 32,
          canNext: max > 32 && x < max - 32,
        });
      }
      const onScroll = () => {
        if (!frame) frame = requestAnimationFrame(measure);
      };

      const target = hash ? document.getElementById(hash.slice(1)) : null;
      if (target) {
        requestAnimationFrame(() => scrollElementIntoStage(target, 0, true));
      } else {
        scrollStageTo(nav === "POP" ? positions.get(key) || 0 : 0, true);
      }

      measure();
      stage.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      const ro = new ResizeObserver(onScroll);
      ro.observe(stage);
      if (stage.firstElementChild) ro.observe(stage.firstElementChild);

      return () => {
        stage.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        ro.disconnect();
        if (frame) cancelAnimationFrame(frame);
      };
    }

    setRail({ pct: 0, canPrev: false, canNext: false });
    function update() {
      setScroll(scrollY > 55);
      positions.set(key, scrollY);
    }
    if (!book || nav === "POP") {
      const target = hash ? document.getElementById(hash.slice(1)) : null;
      if (target) target.scrollIntoView();
      else window.scrollTo(0, nav === "POP" ? positions.get(key) || 0 : 0);
    }
    update();
    addEventListener("scroll", update, { passive: true });
    return () => {
      removeEventListener("scroll", update);
      document.documentElement.classList.remove("h-mode");
    };
  }, [key, isPanoramaHome, hotelName, subPath, isStandalone]);

  useEffect(() => {
    const stage = isPanoramaHome ? stageRef.current : null;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.classList.add("seen");
            obs.unobserve(e.target);
          }
      },
      isPanoramaHome
        ? { root: stage, rootMargin: "0px 140px 0px 140px" }
        : { rootMargin: "100px" },
    );
    document.querySelectorAll("main .photo").forEach((el) => {
      const offscreen = isPanoramaHome
        ? el.getBoundingClientRect().left > innerWidth
        : el.getBoundingClientRect().top > innerHeight;
      if (offscreen) {
        el.classList.add("reveal");
        obs.observe(el);
      }
    });
    return () => obs.disconnect();
  }, [subPath, isPanoramaHome]);

  const showEdgeNav =
    isPanoramaHome && scroll && (rail.canPrev || rail.canNext);

  return (
    <>
      <a className="skip" href="#main">
        {t("skipContent")}
      </a>
      <header className={`site ${isPanoramaHome && !scroll ? "clear" : ""}`.trim()}>
        <button
          className="hamburger label"
          onClick={() => setMenu(true)}
          aria-expanded={menu}
        >
          <i />
          {t("menuIndex")}
        </button>
        {(!isPanoramaHome || scroll) && (
          <Link to={base + standaloneQ} className="brand" aria-label={hotelName}>
            <Logo />
          </Link>
        )}
        <div className="tools">
          {hotel.theme?.allowGuestThemeSwitch !== false && (
            <ThemeModeSwitch allowed={hotel.theme?.allowedThemes} compact />
          )}
          <LanguageSwitch />
          {hotel.isFlagshipPanorama && !book && subPath !== "/itinerary" && (
            <PlannerLink />
          )}
          {book ? (
            <Link className="label leave" to={base + standaloneQ}>
              {t("leaveBooking")}
            </Link>
          ) : (
            <Link className="label reserve" to={bookUrl}>
              {t("reserveBtn")}
            </Link>
          )}
        </div>
      </header>
      <Effects path={subPath} />
      {menu && <Menu close={() => setMenu(false)} />}
      <div
        id="h-stage"
        className={isPanoramaHome ? "h-stage" : "v-stage"}
        ref={stageRef}
      >
        <main
          id="main"
          key={hotel.slug + subPath}
          tabIndex={-1}
          className={
            isPanoramaHome
              ? "home"
              : ["/dining", "/fjord", "/beach"].includes(subPath)
                ? "full"
                : "inner"
          }
        >
          <Routes>
            <Route
              index
              element={
                hotel.isFlagshipPanorama ||
                hotel.landingConfig?.heroStyle === "panorama" ? (
                  <Home />
                ) : (
                  <HotelStorefront />
                )
              }
            />
            <Route path="panorama" element={<Home />} />
            <Route path="rooms" element={<Rooms />} />
            <Route path="rooms/:roomSlug" element={<Room />} />
            <Route path="reservations" element={<Booking />} />
            <Route path="lookup" element={<GuestLookup />} />
            <Route path="itinerary" element={<Itinerary />} />
            <Route path="story" element={<Story />} />
            <Route path="dining" element={<Dining />} />
            <Route path="wellness" element={<Wellness />} />
            <Route path="fjord" element={<Beach />} />
            <Route path="beach" element={<Beach />} />
            <Route path="map" element={<MapPage />} />
            <Route
              path="experiences"
              element={<Collection kind="experiences" />}
            />
            <Route path="offers" element={<Collection kind="offers" />} />
            <Route path="destination" element={<Index />} />
            <Route path="journal" element={<Index journal />} />
            <Route path="gallery" element={<Gallery />} />
            <Route path="contact" element={<Contact />} />
            {articles.map((a) => (
              <Route
                key={a.url}
                path={a.url.slice(1)}
                element={<Article a={a} items={articles} />}
              />
            ))}
            {guides.map((a) => (
              <Route
                key={a.url}
                path={a.url.slice(1)}
                element={<Article a={a} items={guides} />}
              />
            ))}
            <Route path="*" element={<Navigate to={base} replace />} />
          </Routes>
        </main>
        {!book && <Footer />}
      </div>
      {isPanoramaHome && (rail.canPrev || rail.canNext) && (
        <div className="h-progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${rail.pct / 100})` }} />
        </div>
      )}
      {showEdgeNav && (
        <div className="h-nav" aria-label="Horizontal navigation">
          <button
            type="button"
            className="circle"
            aria-label="Scroll left"
            disabled={!rail.canPrev}
            onClick={() => scrollStageBy(-Math.min(760, innerWidth * 0.72))}
          >
            <Arrow deg={180} />
          </button>
          <button
            type="button"
            className="circle"
            aria-label="Scroll right"
            disabled={!rail.canNext}
            onClick={() => scrollStageBy(Math.min(760, innerWidth * 0.72))}
          >
            <Arrow />
          </button>
        </div>
      )}
    </>
  );
}

function PlatformPageTitle({ titleKey, children }) {
  const { t } = useI18n();
  const { platformAppearance } = usePlatform();
  useEffect(() => {
    document.title = t(titleKey);
    document.documentElement.classList.remove("h-mode");
    applyBrandTheme(PLATFORM_DEFAULT_THEME, {
      overrideAppearance: platformAppearance,
      backdropPhotoId: "cover",
    });
  }, [titleKey, t, platformAppearance]);
  return children;
}

function KaldraRedirect() {
  const { pathname, search, hash } = useLocation();
  return <Navigate to={"/kaldra" + pathname + search + hash} replace />;
}

const FLAGSHIP_PREFIXES = [
  "/rooms",
  "/rooms/*",
  "/reservations",
  "/map",
  "/itinerary",
  "/story",
  "/dining",
  "/wellness",
  "/fjord",
  "/beach",
  "/experiences",
  "/offers",
  "/destination",
  "/destination/*",
  "/journal",
  "/journal/*",
  "/gallery",
  "/contact",
];

function RootRouter() {
  const { hotels } = usePlatform();
  const [searchParams] = useSearchParams();
  const simulatedHost = searchParams.get("host");
  const resolvedHost = useMemo(() => {
    if (!simulatedHost) return null;
    return resolveHostToTenantRoute(simulatedHost, hotels);
  }, [simulatedHost, hotels]);

  if (resolvedHost) {
    return <Navigate to={resolvedHost.routePath} replace />;
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          <PlatformPageTitle titleKey="brandTitle">
            <PlatformDirectory />
          </PlatformPageTitle>
        }
      />
      <Route
        path="/studio"
        element={
          <PlatformPageTitle titleKey="studioSub">
            <BrandStudio />
          </PlatformPageTitle>
        }
      />
      <Route path="/h/:hotelSlug/*" element={<HotelShell />} />
      {FLAGSHIP_PREFIXES.map((p) => (
        <Route key={p} path={p} element={<KaldraRedirect />} />
      ))}
      <Route path="/:hotelSlug/*" element={<HotelShell standaloneRoute />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

createRoot(document.getElementById("root")).render(
  <PlatformErrorBoundary>
    <LanguageProvider>
      <BrowserRouter>
        <PlatformProvider>
          <Planner>
            <RootRouter />
          </Planner>
        </PlatformProvider>
      </BrowserRouter>
    </LanguageProvider>
  </PlatformErrorBoundary>,
);
