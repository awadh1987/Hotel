import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Photo, Action, Logo, Sun, Controls } from "./ui";
import { mediaOf } from "./media";
import { articles } from "./data";
import { getStage, scrollElementIntoStage } from "./scroll";
import { NordicEngraving } from "./Engravings";
import { Dial, useDay } from "./Day";
import { EstatePreviewGraphic } from "./Estate";
import { useActiveHotel } from "./PlatformContext";
import { useI18n } from "./i18n";
import { formatMoney } from "./hotelEngine";

function collectSlidePhotos(hotel) {
  const seen = new Set();
  const list = [];
  const push = (id) => {
    if (!id || seen.has(id)) return;
    seen.add(id);
    list.push(id);
  };
  push(hotel?.heroPhotoId || "cover");
  for (const r of hotel?.rooms || []) {
    if (r?.photos?.[0]) push(r.photos[0]);
    if (list.length >= 4) break;
  }
  for (const fallback of ["cover", "salon", "swim", "sunset"]) {
    if (list.length >= 4) break;
    push(fallback);
  }
  return list.slice(0, 4);
}

function Cover({ hotel, slides, hotelName, hotelLocation, hotelRegion }) {
  const { lang, t } = useI18n();
  const [i, change] = useState(0);
  const ref = useRef();

  // Gentle auto-advance when user has not enabled reduced motion
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches || slides.length < 2) return undefined;
    const timer = setInterval(() => {
      change((prev) => (prev + 1) % slides.length);
    }, 6800);
    return () => clearInterval(timer);
  }, [slides.length]);

  useEffect(() => {
    const stage = getStage();
    if (!stage) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const pan = () => {
      if (!media.matches && stage.scrollLeft <= innerWidth && ref.current)
        ref.current.style.transform =
          "translateX(" + stage.scrollLeft * 0.16 + "px)";
    };
    stage.addEventListener("scroll", pan, { passive: true });
    return () => stage.removeEventListener("scroll", pan);
  }, []);

  return (
    <section
      className="cover"
      aria-label={
        lang === "ar"
          ? `من الفجر حتى النجوم في ${hotelName}`
          : `First light to starlight at ${hotelName}`
      }
    >
      <h1>
        <Sun />
        <Logo />
        <span className="label">
          {hotelLocation}
          {hotelRegion ? " · " + hotelRegion : ""}
        </span>
      </h1>
      <div ref={ref} className="cinema">
        {slides.map((id, j) => {
          const item = mediaOf(id);
          return (
            <img
              key={id + "-" + j}
              {...(!item.isCustom ? { crossOrigin: "anonymous" } : {})}
              referrerPolicy="no-referrer"
              className={i === j ? "show" : ""}
              src={item.url}
              style={{ objectPosition: item.pos }}
              alt={`${hotelName} — ${item.label || hotelLocation}`}
              aria-hidden={i !== j}
              fetchPriority={j === 0 ? "high" : "low"}
            />
          );
        })}
      </div>
      <div className="edge" dir="ltr">
        <div className="soundset">
          <Link
            to={`${hotel.baseUrl || `/${hotel.slug}`}/rooms`}
            className="label"
            style={{ color: "#faf7ef", opacity: 0.86 }}
          >
            {hotel.rooms?.length || 0} {t("roomsAndSuites")}
          </Link>
        </div>
        <a
          href="#day"
          aria-label={lang === "ar" ? "اسحب لبدء الرحلة" : "Scroll right to begin"}
          className="discover label"
          onClick={(e) => {
            e.preventDefault();
            scrollElementIntoStage(document.getElementById("day"));
          }}
        >
          {lang === "ar" ? "اسحب لبدء الرحلة" : "Scroll to begin"}
        </a>
        <Controls i={i} count={slides.length} change={change} />
      </div>
    </section>
  );
}

function Sprig() {
  return (
    <svg
      className="sprig"
      aria-hidden="true"
      viewBox="0 0 160 90"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 82 Q54 58 84 42 T148 10 M36 66 L50 42 M82 43 L92 22 M64 53 L88 58 M104 30 L124 34" />
      {[
        [48, 46, -58],
        [62, 54, -84],
        [86, 34, -60],
        [102, 26, -82],
        [114, 21, -24],
        [38, 67, 10],
        [70, 56, 14],
        [92, 58, -8],
        [118, 33, 18],
        [130, 15, -4],
      ].map(([x, y, a], idx) => (
        <g
          key={idx}
          transform={"translate(" + x + " " + y + ")rotate(" + a + ")"}
        >
          <path d="M0 0 Q10 -9 28 -2 Q12 8 0 0 L22 -2" />
        </g>
      ))}
    </svg>
  );
}

export function Home() {
  const hotel = useActiveHotel();
  const { lang, dir, t, tField } = useI18n();
  const day = useDay();

  const base = hotel.baseUrl || `/${hotel.slug}`;
  const hotelName = tField(hotel, "name");
  const hotelLocation = tField(hotel, "location");
  const hotelRegion = tField(hotel, "region");
  const hotelTagline = tField(hotel, "tagline");
  const hotelStory = tField(hotel, "story");

  const slides = useMemo(() => collectSlidePhotos(hotel), [hotel]);
  const firstRoom = hotel.rooms?.[0];
  const secondRoom = hotel.rooms?.[1] || firstRoom;
  const thirdRoom = hotel.rooms?.[2] || secondRoom;
  const firstExp = hotel.experiences?.[0];
  const secondExp = hotel.experiences?.[1] || firstExp;
  const lowestRate = hotel.rooms?.length
    ? Math.min(...hotel.rooms.map((r) => Number(r.rate) || 0))
    : 0;

  const isAr = lang === "ar";
  const isKaldra = hotel.slug === "kaldra";

  return (
    <>
      <Cover
        hotel={hotel}
        slides={slides}
        hotelName={hotelName}
        hotelLocation={hotelLocation}
        hotelRegion={hotelRegion}
      />
      <Dial day={day} />

      <section id="day" className="welcome wrap" dir={dir}>
        <Sprig />
        <span className="label">
          {hotelLocation}
          {hotelRegion ? " · " + hotelRegion : ""}
          {hotel.founded ? " · " + hotel.founded : ""}
        </span>
        <h2>{isAr ? `يوم في ${hotelName}` : isKaldra ? "Light on the Fjord" : `A Day at ${hotelName}`}</h2>
        <p>{hotelStory || hotelTagline}</p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
          <Action to={`${base}/story`}>{isAr ? "قصة الفندق" : "The property"}</Action>
          <Action solid to={`${base}/reservations`}>{t("reserveStay")}</Action>
        </div>
      </section>

      <section className="morning wrap" dir={dir}>
        <div className="shutters">
          <Photo
            id={firstRoom?.photos?.[0] || "dawn-0"}
            alt={firstRoom ? tField(firstRoom, "name") : hotelName}
          />
        </div>
        <div>
          <span className="label">
            07:00 · {isAr ? "ضوء الصباح الأول" : "First light"}
          </span>
          <h2>
            {firstRoom
              ? tField(firstRoom, "name")
              : isAr
                ? "استيقظ على الأفق الهادئ"
                : "Wake above the horizon"}
          </h2>
          <p>
            {firstRoom
              ? tField(firstRoom, "copy") || tField(firstRoom, "line")
              : hotelTagline}
            {lowestRate > 0 && (
              <>
                {" "}
                — {t("cardFrom")} {formatMoney(lowestRate, hotel.currency, lang)}{" "}
                {t("cardPerNight")}.
              </>
            )}
          </p>
          <Action to={`${base}/rooms`}>
            {t("exploreRooms", { count: hotel.rooms?.length || 0 })}
          </Action>
        </div>
      </section>

      <section className="breakfast wrap" dir={dir}>
        <div>
          <span className="label">
            09:00 · {isAr ? "مائدة الصباح والضيافة" : "Morning Table"}
          </span>
          <h2>{isAr ? "إفطار محلي طازج" : "Rye, coffee & local harvest"}</h2>
          <p>
            {isAr
              ? `إفطار صباحي مشمول في الإقامة داخل ${hotelName} مع مخبوزات دافئة وقهوة مختصة وإطلالة صباحية هادئة.`
              : `Seasonal morning plates, warm oven breads and freshly roasted coffee served in ${hotelName}’s dining room, included with every stay.`}
          </p>
          <Action to={`${base}/dining`}>
            {isAr ? "المطاعم والضيافة" : "Dining & cellar"}
          </Action>
          <Photo id="dawn-1" />
        </div>
        <Photo id={secondRoom?.photos?.[0] || "dawn-2"} />
      </section>

      <section className="grove" dir={dir}>
        <Photo
          id={firstExp?.pic || "garden"}
          alt={firstExp ? tField(firstExp, "title") : hotelLocation}
        />
        <div>
          <NordicEngraving kind={0} />
          <span className="label">
            11:30 · {isAr ? "تجارب محلية مختارة" : "Curated explorations"}
          </span>
          <h2>
            {firstExp
              ? tField(firstExp, "title")
              : isAr
                ? "اكتشف الوجهة"
                : "Into the landscape"}
          </h2>
          <p>
            {firstExp
              ? tField(firstExp, "copy")
              : isAr
                ? `جولات خاصة ومنسّقة مع خبراء محليين انطلاقاً من ${hotelName}.`
                : `Private guided outings led by local hosts departing straight from ${hotelName}.`}
          </p>
          <Action to={`${base}/experiences`}>
            {isAr ? "استكشف التجارب" : "Private experiences"}
          </Action>
        </div>
      </section>

      <section className="noon" dir={dir}>
        <Photo id={thirdRoom?.photos?.[0] || "shore-2"} />
        <div>
          <span className="label">
            14:00 · {isAr ? "استراحة الظهيرة" : "Midday sanctuary"}
          </span>
          <h2>{isAr ? `هدوء في قلب ${hotelLocation}` : `Out in ${hotelLocation}`}</h2>
          <Action to={`${base}/fjord`}>
            {isAr ? "المرافق والشاطئ" : "Sanctuary & club"}
          </Action>
        </div>
      </section>

      <section className="rest wrap" dir={dir}>
        <Photo id="dusk-0" />
        <div>
          <span className="label">
            16:30 · {isAr ? "السبا والعافية" : "Spa & thermal baths"}
          </span>
          <h2>{isAr ? "سكينة واستشفاء" : "Warmth & stillness"}</h2>
          <p>
            {isAr
              ? "جلسات استرخاء حرارية، ساونا خشبية، وطقوس عافية طبيعية مستلهمة من البيئة المحيطة لاستعادة التوازن قبل المساء."
              : "Unhurried afternoon heat, natural botanicals and serene water rituals designed to restore calm before dusk settles."}
          </p>
          <Action to={`${base}/wellness`}>
            {isAr ? "السبا والحمامات" : "Spa & baths"}
          </Action>
        </div>
        <Photo id="spa-1" />
      </section>

      <section className="evening" dir={dir}>
        <div className="wrap">
          <span className="label">
            18:30 · {isAr ? "ساعة الغروب" : "Golden hour"}
          </span>
          <h2>{isAr ? "أجواء الغروب والضيافة" : "Hour of the embers"}</h2>
          <Photo id="dusk-1" />
          <p>
            {isAr
              ? "مشروبات موسمية محضّرة يدوياً على الشرفة بينما تتبدّل ألوان السماء مع غروب الشمس."
              : "Seasonal house infusions and unhurried conversation on the terrace as evening light deepens across the horizon."}
          </p>
          <Action to={`${base}/dining#bar`}>
            {isAr ? "اللاونج والمساء" : "Evening lounge"}
          </Action>
        </div>
      </section>

      <section className="supper wrap" dir={dir}>
        <Photo id="dusk-2" />
        <div>
          <span className="label">
            20:30 · {isAr ? "عشاء المساء" : "Evening table"}
          </span>
          <h2>{isAr ? "قائمة تذوّق موسمية" : "Seven plates by fire"}</h2>
          <p>
            {isAr
              ? "مكوّنات محلية منتقاة يومياً تُقدّم على ضوء الشموع في تجربة طهي راقية تعبّر عن روح المكان."
              : "Daily regional harvests cooked slowly over open embers and served under tall beeswax light."}
          </p>
          <Action to={`${base}/dining#dinner`}>
            {isAr ? "قائمة العشاء" : "Dinner & cellar"}
          </Action>
        </div>
        <Photo id="dusk-3" />
      </section>

      <section className="beyond wrap" dir={dir}>
        <div>
          <span className="label">
            {isAr ? "غداً · استكشاف المنطقة" : "Tomorrow · Beyond the grounds"}
          </span>
          <h2>
            {secondExp
              ? tField(secondExp, "title")
              : isAr
                ? "رحلات مخصّصة ليومك"
                : "Shape your itinerary"}
          </h2>
          <p>
            {secondExp
              ? tField(secondExp, "copy")
              : isAr
                ? "صمّم برنامج إقامتك الكامل وصدّره كملف PDF منسّق لرحلتك."
                : "Explore local routes, add curated excursions to your booking and craft a bespoke stay itinerary."}
          </p>
          <Action to={`${base}/destination`}>
            {isAr ? "دليل الوجهة" : "Local guides"}
          </Action>
          <br />
          <Action to={`${base}/experiences`}>
            {isAr ? "الرحلات الخاصة" : "Private expeditions"}
          </Action>
          <br />
          <Action to={`${base}/itinerary`}>
            {isAr ? "خطّط أيام إقامتك" : "Shape your days"}
          </Action>
        </div>
        <Photo id="dawn-3" />
      </section>

      <section className="atlas" dir={dir}>
        <Link to={`${base}/map`} aria-label={isAr ? "خريطة المنتجع التفاعلية" : "Open interactive Estate Atlas"}>
          <div className="photo atlas-svg-frame">
            <EstatePreviewGraphic />
          </div>
          <span className="label solid">
            {isAr ? "تجوّل في خريطة المنتجع" : "Walk the grounds"}
          </span>
        </Link>
      </section>

      <section className="journalTease wrap" dir={dir}>
        <span className="label">
          {isAr ? `مذكرات من ${hotelLocation}` : `Dispatches from ${hotelLocation}`}
        </span>
        <h2>{isAr ? "مذكرات المكان" : "Field Notes"}</h2>
        <div className="trio">
          {articles.slice(0, 3).map((a) => (
            <Link key={a.slug} to={`${base}${a.url}`}>
              <Photo id={a.pic} />
              <h3>{a.title}</h3>
            </Link>
          ))}
        </div>
        <Action to={`${base}/journal`}>
          {isAr ? "تصفّح المذكرات" : "Read field notes"}
        </Action>
      </section>

      <section className="closing" dir={dir}>
        <Photo id={slides[3] || "night"} alt={`${hotelName} — starlight`} />
        <div className="goodnight">
          <span className="label">
            23:00 · {isAr ? "تحت النجوم" : "Starlight"}
          </span>
          <div className="script">
            {isAr ? `ليلة هانئة في ${hotelName}` : isKaldra ? "God natt, fra fjorden." : `Goodnight from ${hotelName}.`}
          </div>
        </div>
        <div className="lastcall">
          <Sun />
          <h2>{isAr ? "احجز إقامتك المباشرة" : "Come stay"}</h2>
          <Action to={`${base}/reservations`} solid>
            {t("reserveStay")}
          </Action>
          <Action to={`${base}/offers`}>
            {t("seasonalOffers")}
          </Action>
          <Action to={base}>
            {isAr ? "الواجهة الرئيسية للفندق" : "Hotel storefront"}
          </Action>
        </div>
      </section>
    </>
  );
}
