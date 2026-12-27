import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { usePlatform } from "./PlatformContext";
import { useI18n, LanguageSwitch } from "./i18n";
import {
  SUPPORTED_CURRENCIES,
  THEME_PRESETS,
  buildTenantDomainHierarchy,
  buildTenantIdentifiers,
  resolveThemeModePalette,
  slugifyHotelName,
  validateHotelDraft,
} from "./hotelEngine";
import { createBlankHotelTemplate } from "./hotelsCatalog";
import { Photo, ThemeModeSwitch } from "./ui";
import { RoomMediaStudio } from "./components/RoomMediaStudio";
import { LandingBuilderTab } from "./components/LandingBuilderTab";
import { BookingControlDesk } from "./components/BookingControlDesk";
import { AccountingErpWorkspace } from "./components/accounting/AccountingErpWorkspace";

const TIMEZONES = [
  "Asia/Riyadh",
  "Asia/Dubai",
  "Asia/Kuwait",
  "Africa/Cairo",
  "Europe/Oslo",
  "Europe/Lisbon",
  "Europe/Rome",
  "Europe/London",
  "Europe/Zurich",
  "America/New_York",
  "Asia/Tokyo",
  "UTC",
];

export function BrandStudio({ lockedSlug = null, initialTab = "brand" }) {
  const {
    hotels,
    user,
    signIn,
    signOut,
    saveHotel,
    removeHotel,
    loadBookingsForHotel,
    changeBookingStatus,
    updateBookingDetails,
    extendBookingHold,
    sweepExpiredHolds,
  } = usePlatform();
  const { lang, t, tField } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const isWorkspaceLocked = Boolean(lockedSlug);
  const wantsNew = !isWorkspaceLocked && searchParams.get("new") === "1";
  const selectedSlug =
    lockedSlug || searchParams.get("hotel") || hotels[0]?.slug || "dar-alula";
  const urlTab = searchParams.get("tab");
  const [tab, setTab] = useState(urlTab || initialTab || "brand");
  const [isCreatingNew, setIsCreatingNew] = useState(wantsNew);
  const [draft, setDraft] = useState(() =>
    wantsNew
      ? createBlankHotelTemplate({ ownerId: user?.uid || "local-owner" })
      : structuredClone(
          hotels.find((h) => h.slug === selectedSlug) || hotels[0],
        ),
  );
  const [slugLocked, setSlugLocked] = useState(!wantsNew);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [errors, setErrors] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");
  const [newBlackout, setNewBlackout] = useState("");
  const [newStaffEmail, setNewStaffEmail] = useState("");
  const [newPromo, setNewPromo] = useState({
    code: "",
    pct: 10,
    minNights: 2,
    label: "Direct Member Offer",
  });

  useEffect(() => {
    if (urlTab) setTab(urlTab);
    else if (initialTab) setTab(initialTab);
  }, [initialTab, urlTab]);

  const TABS = [
    { id: "brand", label: t("studioTabBrand") },
    { id: "landing", label: t("studioTabLanding") },
    { id: "rooms", label: t("studioTabRoomsMedia") },
    { id: "pricing", label: t("studioTabPricingTimers") },
    { id: "bookings", label: t("studioTabBookingsDesk") },
    { id: "isolation", label: t("studioTabIsolationStaff") },
    { id: "share", label: t("studioTabShareEmbed") },
    { id: "accounting", label: t("studioTabAccountingErp") },
  ];

  useEffect(() => {
    if (wantsNew) {
      setIsCreatingNew(true);
      setSlugLocked(false);
      setDraft(createBlankHotelTemplate({ ownerId: user?.uid || "local-owner" }));
      setErrors([]);
      setFeedback(null);
      return;
    }
    const found = hotels.find((h) => h.slug === selectedSlug);
    if (found) {
      setIsCreatingNew(false);
      setSlugLocked(true);
      setDraft(structuredClone(found));
      setErrors([]);
    }
  }, [selectedSlug, wantsNew, hotels.length]);

  const refreshBookingsData = async () => {
    if (isCreatingNew) return;
    const targetHotel = hotels.find((h) => h.slug === draft.slug) || draft;
    setLoadingBookings(true);
    try {
      const res = await loadBookingsForHotel(targetHotel);
      setBookings(res?.bookings || []);
      setAnalytics(res?.analytics || null);
      setAuditLogs(res?.auditLogs || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingBookings(false);
    }
  };

  useEffect(() => {
    if ((tab !== "bookings" && tab !== "isolation") || isCreatingNew) return;
    void refreshBookingsData();
  }, [tab, draft.slug, isCreatingNew, hotels]);

  const tenantIds = useMemo(
    () => buildTenantIdentifiers(draft.slug || draft.name || "hotel"),
    [draft.slug, draft.name],
  );

  const domainHierarchy = useMemo(
    () => buildTenantDomainHierarchy(draft),
    [draft],
  );

  const previewPalette = useMemo(
    () => resolveThemeModePalette(draft.theme, draft.theme?.appearance),
    [draft.theme],
  );

  function startNewHotel() {
    setSearchParams({ new: "1" });
    setTab("brand");
  }

  function selectHotel(slug) {
    setSearchParams({ hotel: slug });
    setFeedback(null);
  }

  function updateField(key, value) {
    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "name" && !slugLocked) {
        const autoSlug = slugifyHotelName(value);
        next.slug = autoSlug;
        const ids = buildTenantIdentifiers(autoSlug);
        next.tenantKey = ids.tenantKey;
        next.dbSchemaName = ids.dbSchemaName;
        const autoPrefix = value
          .replace(/[^A-Za-z]/g, "")
          .slice(0, 2)
          .toUpperCase();
        if (autoPrefix.length >= 2) next.receiptPrefix = autoPrefix;
      }
      if (key === "slug" && !slugLocked) {
        const ids = buildTenantIdentifiers(value);
        next.tenantKey = ids.tenantKey;
        next.dbSchemaName = ids.dbSchemaName;
      }
      return next;
    });
  }

  function updateThemeField(key, value) {
    setDraft((prev) => {
      const nextTheme = { ...prev.theme, [key]: value };
      if (key === "brandColor") {
        nextTheme.olive = value;
      }
      return { ...prev, theme: nextTheme };
    });
  }

  function toggleAllowedTheme(mode) {
    setDraft((prev) => {
      const current = Array.isArray(prev.theme?.allowedThemes)
        ? prev.theme.allowedThemes
        : ["light", "dark", "transparent"];
      const exists = current.includes(mode);
      const nextList = exists
        ? current.filter((m) => m !== mode)
        : [...current, mode];
      const ensured = nextList.length > 0 ? nextList : [prev.theme?.appearance || "light"];
      return {
        ...prev,
        theme: { ...prev.theme, allowedThemes: ensured },
      };
    });
  }

  function addRoom() {
    const n = (draft.rooms?.length || 0) + 1;
    setDraft((prev) => ({
      ...prev,
      rooms: [
        ...(prev.rooms || []),
        {
          slug: "suite-" + n,
          name: "Signature Suite " + n,
          nameAr: "جناح مميز " + n,
          type: "Suites",
          typeAr: "أجنحة",
          size: 55,
          max: 2,
          view: "Panoramic view",
          viewAr: "إطلالة بانورامية",
          beds: "King bed",
          bedsAr: "سرير كينج فاخر",
          level: "Upper floor",
          levelAr: "الدور العلوي",
          feature: "Private terrace",
          featureAr: "شرفة خاصة",
          rate: prev.currency === "SAR" ? 1950 : prev.currency === "JPY" ? 75000 : 520,
          line: "Calm architectural suite with floor-to-ceiling natural light.",
          lineAr: "جناح معماري هادئ بإضاءة طبيعية وإطلالة مفتوحة.",
          copy: "Hand-finished natural materials, organic linens, and breakfast included.",
          copyAr: "خامات طبيعية فاخرة وبياضات عضوية شاملة الإفطار اليومي.",
          photos: ["salon", "dawn-0", "food-0"],
          captions: ["Main bedroom", "Morning light", "Dining detail"],
        },
      ],
    }));
  }

  function updateRoom(index, key, value) {
    setDraft((prev) => {
      const nextRooms = [...prev.rooms];
      const updated = { ...nextRooms[index], [key]: value };
      if (key === "name" && !nextRooms[index].slug) {
        updated.slug = slugifyHotelName(value);
      }
      nextRooms[index] = updated;
      return { ...prev, rooms: nextRooms };
    });
  }

  function updateRoomMedia(index, nextPhotos, nextCaptions) {
    setDraft((prev) => {
      const nextRooms = [...prev.rooms];
      nextRooms[index] = {
        ...nextRooms[index],
        photos: nextPhotos,
        captions: nextCaptions,
      };
      return { ...prev, rooms: nextRooms };
    });
  }

  function deleteRoom(index) {
    setDraft((prev) => ({
      ...prev,
      rooms: prev.rooms.filter((_, idx) => idx !== index),
    }));
  }

  function addPromoCode() {
    const clean = newPromo.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (clean.length < 3) return;
    setDraft((prev) => ({
      ...prev,
      promoCodes: [
        ...(prev.promoCodes || []).filter((p) => p.code !== clean),
        {
          code: clean,
          pct: Math.max(1, Math.min(60, Number(newPromo.pct) || 10)),
          minNights: Math.max(1, Math.min(30, Number(newPromo.minNights) || 1)),
          label: newPromo.label.trim() || "Direct Offer",
          labelAr: newPromo.label.trim() || "عرض الحجز المباشر",
        },
      ],
    }));
    setNewPromo({ code: "", pct: 10, minNights: 2, label: "Direct Member Offer" });
  }

  function removePromoCode(code) {
    setDraft((prev) => ({
      ...prev,
      promoCodes: (prev.promoCodes || []).filter((p) => p.code !== code),
    }));
  }

  function addBlackoutDate() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newBlackout)) return;
    setDraft((prev) => ({
      ...prev,
      blackoutDates: Array.from(
        new Set([...(prev.blackoutDates || []), newBlackout]),
      ).sort(),
    }));
    setNewBlackout("");
  }

  function removeBlackoutDate(dateStr) {
    setDraft((prev) => ({
      ...prev,
      blackoutDates: (prev.blackoutDates || []).filter((d) => d !== dateStr),
    }));
  }

  function addStaffAdmin() {
    const clean = newStaffEmail.trim().toLowerCase();
    if (!clean || !clean.includes("@")) return;
    setDraft((prev) => ({
      ...prev,
      hotelAdminEmails: Array.from(
        new Set([...(prev.hotelAdminEmails || []), clean]),
      ).slice(0, 12),
    }));
    setNewStaffEmail("");
  }

  function removeStaffAdmin(email) {
    setDraft((prev) => ({
      ...prev,
      hotelAdminEmails: (prev.hotelAdminEmails || []).filter((e) => e !== email),
    }));
  }

  function addExperience() {
    setDraft((prev) => ({
      ...prev,
      experiences: [
        ...(prev.experiences || []),
        {
          id: "exp-" + Date.now().toString(36).slice(-4),
          title: "Private Local Experience",
          titleAr: "تجربة محلية خاصة",
          time: "2 hours",
          timeAr: "ساعتان",
          price: prev.currency === "SAR" ? 650 : 180,
          copy: "Curated private outing arranged directly by our concierge.",
          copyAr: "تجربة خاصة منسقة مباشرة عبر خدمة الكونسيرج في الفندق.",
          pic: "shore-2",
        },
      ],
    }));
  }

  function updateExperience(index, key, value) {
    setDraft((prev) => {
      const next = [...(prev.experiences || [])];
      next[index] = { ...next[index], [key]: value };
      return { ...prev, experiences: next };
    });
  }

  function removeExperience(index) {
    setDraft((prev) => ({
      ...prev,
      experiences: (prev.experiences || []).filter((_, i) => i !== index),
    }));
  }

  async function handleSave(e) {
    e?.preventDefault();
    const validationErrors = validateHotelDraft(draft);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      setFeedback(null);
      return;
    }
    setErrors([]);
    setSaving(true);
    try {
      const res = await saveHotel(draft);
      setIsCreatingNew(false);
      setSlugLocked(true);
      if (!isWorkspaceLocked) {
        setSearchParams({ hotel: res.slug });
      }
      setFeedback({
        type: "ok",
        text:
          res.storage === "cloud"
            ? lang === "ar"
              ? `تم حفظ ${tField(draft, "name")} ومزامنته في مساحة PostgreSQL المعزولة (/${res.slug}).`
              : `${draft.name} saved to isolated PostgreSQL partition (${tenantIds.dbSchemaName}) at /${res.slug}.`
            : lang === "ar"
              ? `تم حفظ ${tField(draft, "name")} محلياً للمعاينة على /${res.slug}. سجّل الدخول بحساب Google للحفظ الدائم في PostgreSQL.`
              : `${draft.name} saved locally at /${res.slug}. Sign in with Google to persist to Cloud SQL PostgreSQL.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err?.message || "Could not save hotel settings.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(booking, nextStatus) {
    const targetHotel = hotels.find((h) => h.slug === draft.slug) || draft;
    await changeBookingStatus(targetHotel, booking, nextStatus);
    await refreshBookingsData();
  }

  async function handleUpdateDetails(booking, patch) {
    const targetHotel = hotels.find((h) => h.slug === draft.slug) || draft;
    await updateBookingDetails(targetHotel, booking, patch);
    await refreshBookingsData();
  }

  async function handleExtendHold(booking, addHours, reason) {
    const targetHotel = hotels.find((h) => h.slug === draft.slug) || draft;
    await extendBookingHold(targetHotel, booking, addHours, reason);
    await refreshBookingsData();
  }

  async function handleSweepExpired() {
    const targetHotel = hotels.find((h) => h.slug === draft.slug) || draft;
    await sweepExpiredHolds(targetHotel);
    await refreshBookingsData();
  }

  function copyText(key, value) {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2200);
  }

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://hotelbooking.app";
  const cleanSlugUrl = `${origin}/${draft.slug}`;
  const bookingUrl = `${origin}/${draft.slug}/reservations`;
  const lookupUrl = `${origin}/${draft.slug}/lookup`;
  const adminUrl = `${origin}/${draft.slug}/admin`;
  const embedSnippet = `<iframe src="${bookingUrl}?standalone=1" title="Book ${draft.name}" style="width:100%;min-height:840px;border:0;border-radius:12px;" loading="lazy"></iframe>`;
  const displayName = tField(draft, "name") || draft.name || "Untitled";

  return (
    <div className="hb-platform hb-studio-shell">
      <header className="hb-topbar">
        <Link
          to={isWorkspaceLocked ? `/${draft.slug}` : "/"}
          className="hb-brandmark"
          aria-label="Hotel Control Panel"
        >
          <span className="hb-monogram" aria-hidden="true">
            {isWorkspaceLocked ? (draft.receiptPrefix || "HB").slice(0, 2) : "HB"}
          </span>
          <span className="hb-brandtext">
            <strong>{isWorkspaceLocked ? displayName : t("brandTitle")}</strong>
            <small>
              {isWorkspaceLocked ? t("workspaceModeBadge") : t("studioSub")}
            </small>
          </span>
        </Link>

        <nav className="hb-topnav" aria-label="Control panel navigation">
          <ThemeModeSwitch compact />
          <LanguageSwitch />
          <Link to="/" className="hb-navlink">
            {t("backToAllHotels")}
          </Link>
          {!isCreatingNew && (
            <Link to={`/${draft.slug}`} className="hb-navlink" dir="ltr">
              /{draft.slug} ↗
            </Link>
          )}
          {user ? (
            <div className="hb-userchip">
              <span>{user.displayName || user.email}</span>
              <button type="button" className="text" onClick={signOut}>
                {t("navSignOut")}
              </button>
            </div>
          ) : (
            <button type="button" className="label action" onClick={signIn}>
              {t("navSignIn")}
            </button>
          )}
        </nav>
      </header>

      <div
        className={`hb-studio-layout ${
          isWorkspaceLocked ? "workspace-locked" : ""
        }`}
      >
        {!isWorkspaceLocked && (
          <aside className="hb-studio-rail" aria-label="Hotel properties">
            <div className="hb-rail-head">
              <span className="label">
                {t("studioProps", { count: hotels.length })}
              </span>
              <button
                type="button"
                className="label action solid hb-new-btn"
                onClick={startNewHotel}
              >
                {t("studioNewHotel")}
              </button>
            </div>

            <div className="hb-rail-list">
              {hotels.map((h) => (
                <button
                  key={h.slug}
                  type="button"
                  className={
                    "hb-rail-item " +
                    (!isCreatingNew && draft.slug === h.slug ? "active" : "")
                  }
                  onClick={() => selectHotel(h.slug)}
                >
                  <span
                    className="hb-swatch-dot"
                    style={{ background: h.theme.brandColor || h.theme.vermilion }}
                    aria-hidden="true"
                  />
                  <span>
                    <strong>{tField(h, "name")}</strong>
                    <small dir="ltr">
                      /{h.slug} · {h.theme.appearance || "light"} · {h.currency}
                    </small>
                  </span>
                </button>
              ))}
            </div>

            <div className="hb-rail-cloudbox">
              <span className="label">PostgreSQL Cloud Sync</span>
              {user ? (
                <p>
                  {t("studioSignedInAs")} <strong dir="ltr">{user.email}</strong>.
                </p>
              ) : (
                <>
                  <p>{t("studioSignInSync")}</p>
                  <button type="button" className="label action" onClick={signIn}>
                    {t("navSignIn")}
                  </button>
                </>
              )}
            </div>
          </aside>
        )}

        <main id="main" className="hb-studio-main" tabIndex={-1}>
          <div className="hb-studio-header">
            <div>
              <span className="label" dir="ltr">
                {tenantIds.dbSchemaName} · {tenantIds.tenantKey} ·{" "}
                {draft.theme?.appearance || "light"}
              </span>
              <h1>{displayName}</h1>
            </div>
            <div className="hb-studio-header-actions">
              {!isCreatingNew && (
                <button
                  type="button"
                  className="label action"
                  onClick={() => navigate(`/${draft.slug}`)}
                >
                  {t("studioPreviewLive")}
                </button>
              )}
              <button
                type="button"
                className="label action solid"
                disabled={saving}
                onClick={handleSave}
              >
                {saving
                  ? t("studioSaving")
                  : user
                    ? t("studioSavePublish")
                    : t("studioSaveLocal")}
              </button>
            </div>
          </div>

          {errors.length > 0 && (
            <div className="hb-alert hb-alert-error" role="alert">
              <ul>
                {errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {feedback && (
            <div
              className={
                "hb-alert " +
                (feedback.type === "error" ? "hb-alert-error" : "hb-alert-ok")
              }
              role="status"
            >
              <span>{feedback.text}</span>
              {feedback.type === "ok" && (
                <Link to={`/${draft.slug}`} className="text">
                  /{draft.slug} ↗
                </Link>
              )}
            </div>
          )}

          <div className="hb-studio-tabs" role="tablist">
            {TABS.map((tb) => (
              <button
                key={tb.id}
                type="button"
                role="tab"
                aria-selected={tab === tb.id}
                onClick={() => setTab(tb.id)}
              >
                {tb.label}
              </button>
            ))}
          </div>

          {/* TAB 1: BRAND & MULTI-THEME STUDIO */}
          {tab === "brand" && (
            <div className="hb-studio-split">
              <form className="hb-form-grid" onSubmit={handleSave}>
                <label>
                  <span>{lang === "ar" ? "اسم الفندق (عربي)" : "Hotel Name (Arabic)"}</span>
                  <input
                    maxLength={80}
                    value={draft.nameAr || ""}
                    onChange={(e) => updateField("nameAr", e.target.value)}
                    placeholder="دار العُلا"
                  />
                </label>

                <label>
                  <span>{lang === "ar" ? "اسم الفندق (إنجليزي)" : "Hotel Name (English)"}</span>
                  <input
                    required
                    maxLength={80}
                    dir="ltr"
                    value={draft.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="DAR ALULA"
                  />
                </label>

                <label>
                  <span>{lang === "ar" ? "الرابط المستقل (/<slug>)" : "Standalone Slug URL (/<slug>)"}</span>
                  <input
                    required
                    maxLength={48}
                    disabled={slugLocked}
                    dir="ltr"
                    value={draft.slug}
                    onChange={(e) =>
                      updateField("slug", slugifyHotelName(e.target.value))
                    }
                    placeholder="dar-alula"
                  />
                </label>

                <label>
                  <span>{lang === "ar" ? "بادئة رمز التأكيد (2-4 حروف)" : "Receipt Prefix"}</span>
                  <input
                    required
                    maxLength={4}
                    dir="ltr"
                    value={draft.receiptPrefix}
                    onChange={(e) =>
                      updateField(
                        "receiptPrefix",
                        e.target.value.toUpperCase().replace(/[^A-Z]/g, ""),
                      )
                    }
                  />
                </label>

                <label className="hb-span-2">
                  <span>{lang === "ar" ? "الشعار التعريفي (عربي)" : "Tagline (Arabic)"}</span>
                  <input
                    maxLength={180}
                    value={draft.taglineAr || ""}
                    onChange={(e) => updateField("taglineAr", e.target.value)}
                  />
                </label>

                <label className="hb-span-2">
                  <span>{lang === "ar" ? "الشعار التعريفي (إنجليزي)" : "Tagline (English)"}</span>
                  <input
                    maxLength={180}
                    dir="ltr"
                    value={draft.tagline || ""}
                    onChange={(e) => updateField("tagline", e.target.value)}
                  />
                </label>

                <label>
                  <span>{lang === "ar" ? "المدينة / الموقع (عربي)" : "Location (Arabic)"}</span>
                  <input
                    maxLength={100}
                    value={draft.locationAr || ""}
                    onChange={(e) => updateField("locationAr", e.target.value)}
                  />
                </label>

                <label>
                  <span>{lang === "ar" ? "المدينة / الموقع (إنجليزي)" : "Location (English)"}</span>
                  <input
                    required
                    maxLength={100}
                    dir="ltr"
                    value={draft.location}
                    onChange={(e) => updateField("location", e.target.value)}
                  />
                </label>

                <label>
                  <span>{lang === "ar" ? "البريد الرسمي للحجوزات" : "Reservations Email"}</span>
                  <input
                    type="email"
                    maxLength={120}
                    dir="ltr"
                    value={draft.contactEmail || ""}
                    onChange={(e) => updateField("contactEmail", e.target.value)}
                  />
                </label>

                <label>
                  <span>{lang === "ar" ? "رقم الهاتف / واتساب الكونسيرج" : "Reception / WhatsApp"}</span>
                  <input
                    maxLength={40}
                    dir="ltr"
                    value={draft.whatsappNumber || draft.contactPhone || ""}
                    onChange={(e) => {
                      updateField("whatsappNumber", e.target.value);
                      updateField("contactPhone", e.target.value);
                    }}
                  />
                </label>

                <label className="hb-span-2">
                  <span>{lang === "ar" ? "قصة الفندق (عربي)" : "Property Story (Arabic)"}</span>
                  <textarea
                    rows={2}
                    maxLength={1200}
                    value={draft.storyAr || ""}
                    onChange={(e) => updateField("storyAr", e.target.value)}
                  />
                </label>

                <label className="hb-span-2">
                  <span>{lang === "ar" ? "قصة الفندق (إنجليزي)" : "Property Story (English)"}</span>
                  <textarea
                    rows={2}
                    maxLength={1200}
                    dir="ltr"
                    value={draft.story || ""}
                    onChange={(e) => updateField("story", e.target.value)}
                  />
                </label>

                {/* Hero Media Studio */}
                <div className="hb-span-2">
                  <RoomMediaStudio
                    singleMode
                    maxPhotos={1}
                    title={t("heroMediaStudioTitle")}
                    photos={[draft.heroPhotoId || "sunset"]}
                    captions={[displayName]}
                    onChange={(nextPhotos) =>
                      updateField("heroPhotoId", nextPhotos[0] || "sunset")
                    }
                  />
                </div>

                {/* Multi-Mode Theme & Brand Color Studio */}
                <div className="hb-span-2 hb-theme-section">
                  <span className="label">{t("appearanceModeLabel")}</span>
                  <div className="hb-mode-radio-row">
                    {[
                      ["light", t("themeLight")],
                      ["dark", t("themeDark")],
                      ["transparent", t("themeTransparent")],
                    ].map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        className={`hb-mode-radio-btn ${
                          (draft.theme?.appearance || "light") === mode ? "active" : ""
                        }`}
                        onClick={() => updateThemeField("appearance", mode)}
                      >
                        <span className="hb-theme-dot" data-mode={mode} />
                        {label}
                      </button>
                    ))}
                  </div>

                  {draft.theme?.appearance === "transparent" && (
                    <label style={{ marginBottom: 16 }}>
                      <span>
                        {t("glassOpacityLabel")}:{" "}
                        <strong>{draft.theme?.glassOpacity ?? 68}%</strong>
                      </span>
                      <input
                        type="range"
                        min={30}
                        max={92}
                        value={draft.theme?.glassOpacity ?? 68}
                        onChange={(e) =>
                          updateThemeField("glassOpacity", Number(e.target.value))
                        }
                      />
                    </label>
                  )}

                  <span className="label">{t("themeTemplatesLabel")}</span>
                  <div className="hb-template-grid">
                    {THEME_PRESETS.map((preset) => {
                      const isSelected = draft.theme?.templateId === preset.id;
                      const modeText =
                        preset.appearance === "dark"
                          ? t("themeDark")
                          : preset.appearance === "transparent"
                            ? t("themeTransparent")
                            : t("themeLight");
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          className={`hb-template-card ${isSelected ? "selected" : ""}`}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              theme: {
                                ...prev.theme,
                                ...preset.theme,
                                templateId: preset.id,
                              },
                            }))
                          }
                        >
                          <div className="hb-template-card-top">
                            <span>{lang === "ar" ? preset.nameAr : preset.name}</span>
                            <span className="hb-template-mode-tag">{modeText}</span>
                          </div>
                          <span className="hb-preset-swatches" aria-hidden="true">
                            <i style={{ background: preset.theme.paper }} />
                            <i style={{ background: preset.theme.ink }} />
                            <i style={{ background: preset.theme.brandColor }} />
                            <i style={{ background: preset.theme.vermilion }} />
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="hb-color-grid">
                    {[
                      ["brandColor", t("brandColorLabel")],
                      ["paper", lang === "ar" ? "الخلفية" : "Paper"],
                      ["ink", lang === "ar" ? "النصوص" : "Ink"],
                      ["sea", lang === "ar" ? "ثانوي" : "Secondary"],
                      ["vermilion", lang === "ar" ? "التمييز" : "Highlight"],
                    ].map(([key, label]) => (
                      <label key={key} className="hb-color-field">
                        <span>{label}</span>
                        <div>
                          <input
                            type="color"
                            value={draft.theme?.[key] || "#9c4a2d"}
                            onChange={(e) => updateThemeField(key, e.target.value)}
                          />
                          <code dir="ltr">{draft.theme?.[key] || "#9c4a2d"}</code>
                        </div>
                      </label>
                    ))}
                  </div>

                  <label className="hb-checkbox-row" style={{ marginTop: 16 }}>
                    <input
                      type="checkbox"
                      checked={draft.theme?.allowGuestThemeSwitch !== false}
                      onChange={(e) =>
                        updateThemeField("allowGuestThemeSwitch", e.target.checked)
                      }
                    />
                    <span>{t("allowGuestThemeSwitch")}</span>
                  </label>

                  {draft.theme?.allowGuestThemeSwitch !== false && (
                    <div style={{ marginTop: 10 }}>
                      <span className="label">{t("allowedGuestThemes")}</span>
                      <div className="hb-mode-radio-row">
                        {[
                          ["light", t("themeLight")],
                          ["dark", t("themeDark")],
                          ["transparent", t("themeTransparent")],
                        ].map(([mode, label]) => {
                          const checked = (
                            draft.theme?.allowedThemes || ["light", "dark", "transparent"]
                          ).includes(mode);
                          return (
                            <label
                              key={mode}
                              className="hb-checkbox-row"
                              style={{ borderTop: 0, paddingTop: 0 }}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleAllowedTheme(mode)}
                              />
                              <span>{label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {!isCreatingNew && !draft.isBuiltIn && !isWorkspaceLocked && (
                  <div className="hb-span-2 hb-danger-row">
                    <button
                      type="button"
                      className="text"
                      onClick={async () => {
                        await removeHotel(draft);
                        setSearchParams({ hotel: "dar-alula" });
                      }}
                    >
                      {lang === "ar" ? "حذف هذا الفندق" : "Remove this custom hotel"}
                    </button>
                  </div>
                )}
              </form>

              <aside className="hb-live-preview" aria-label="Live brand preview">
                <span className="label">
                  {lang === "ar" ? "معاينة الهوية والسمة" : "Live Theme & Brand Preview"}
                </span>
                <div
                  className="hb-preview-card"
                  style={{
                    background:
                      previewPalette.appearance === "transparent"
                        ? "rgba(12, 24, 34, 0.78)"
                        : previewPalette.paper,
                    color: previewPalette.ink,
                    borderColor:
                      previewPalette.appearance === "light"
                        ? previewPalette.ink + "24"
                        : "rgba(255,255,255,0.22)",
                  }}
                >
                  <div
                    className="hb-preview-head"
                    style={{
                      borderColor:
                        previewPalette.appearance === "light"
                          ? previewPalette.ink + "1f"
                          : "rgba(255,255,255,0.16)",
                    }}
                  >
                    <strong>{displayName}</strong>
                    <span
                      className="hb-preview-btn"
                      style={{
                        background: previewPalette.brandColor,
                        color:
                          previewPalette.appearance === "light"
                            ? "#faf7ef"
                            : "#0d1115",
                      }}
                    >
                      {t("reserveBtn")}
                    </span>
                  </div>
                  <div className="hb-preview-photo">
                    <Photo id={draft.heroPhotoId || "sunset"} alt="Preview" eager />
                  </div>
                  <div className="hb-preview-copy">
                    <small style={{ color: previewPalette.vermilion }}>
                      {tField(draft, "location")} · {draft.currency} ·{" "}
                      {previewPalette.appearance.toUpperCase()}
                    </small>
                    <h3>{displayName}</h3>
                    <p>{tField(draft, "tagline")}</p>
                    <div className="hb-preview-meta">
                      <span>
                        {draft.rooms?.length || 0} {t("cardCategories")}
                      </span>
                      <span dir="ltr">/{draft.slug}</span>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          )}

          {/* TAB 2: HOME LANDING PAGE BUILDER */}
          {tab === "landing" && (
            <LandingBuilderTab
              draft={draft}
              onChangeLanding={(nextLanding) =>
                updateField("landingConfig", nextLanding)
              }
            />
          )}

          {/* TAB 3: ROOMS & MEDIA STUDIO PER ROOM */}
          {tab === "rooms" && (
            <div className="hb-rooms-editor">
              <div className="hb-section-bar">
                <p>
                  <strong>{displayName}</strong> · {draft.currency}
                </p>
                <button type="button" className="label action" onClick={addRoom}>
                  {lang === "ar" ? "+ إضافة فئة غرفة" : "+ Add room category"}
                </button>
              </div>

              <div className="hb-room-stack">
                {(draft.rooms || []).map((room, idx) => (
                  <div key={room.slug + idx} className="hb-room-editor-card">
                    <div className="hb-room-editor-head">
                      <strong>
                        {String(idx + 1).padStart(2, "0")} · {tField(room, "name")}
                      </strong>
                      {draft.rooms.length > 1 && (
                        <button
                          type="button"
                          className="text"
                          onClick={() => deleteRoom(idx)}
                        >
                          {t("removeBtn")}
                        </button>
                      )}
                    </div>
                    <div className="hb-form-grid">
                      <label>
                        <span>{lang === "ar" ? "اسم الغرفة (عربي)" : "Room Name (Arabic)"}</span>
                        <input
                          value={room.nameAr || ""}
                          onChange={(e) => updateRoom(idx, "nameAr", e.target.value)}
                        />
                      </label>
                      <label>
                        <span>{lang === "ar" ? "اسم الغرفة (إنجليزي)" : "Room Name (English)"}</span>
                        <input
                          dir="ltr"
                          value={room.name}
                          onChange={(e) => updateRoom(idx, "name", e.target.value)}
                        />
                      </label>
                      <label>
                        <span>
                          {lang === "ar"
                            ? `السعر الأساسي لليلة (${draft.currency})`
                            : `Base Nightly Rate (${draft.currency})`}
                        </span>
                        <input
                          type="number"
                          min={1}
                          dir="ltr"
                          value={room.rate}
                          onChange={(e) =>
                            updateRoom(idx, "rate", Number(e.target.value))
                          }
                        />
                      </label>
                      <label>
                        <span>{lang === "ar" ? "الحد الأقصى للضيوف" : "Max Guests"}</span>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          dir="ltr"
                          value={room.max}
                          onChange={(e) =>
                            updateRoom(idx, "max", Number(e.target.value))
                          }
                        />
                      </label>
                      <label>
                        <span>{lang === "ar" ? "المساحة (م²)" : "Size (m²)"}</span>
                        <input
                          type="number"
                          min={12}
                          dir="ltr"
                          value={room.size}
                          onChange={(e) =>
                            updateRoom(idx, "size", Number(e.target.value))
                          }
                        />
                      </label>
                      <label>
                        <span>{lang === "ar" ? "الإطلالة" : "View"}</span>
                        <input
                          value={lang === "ar" ? room.viewAr || room.view : room.view}
                          onChange={(e) =>
                            updateRoom(
                              idx,
                              lang === "ar" ? "viewAr" : "view",
                              e.target.value,
                            )
                          }
                        />
                      </label>
                    </div>

                    {/* Visual Room Media Studio per room */}
                    <RoomMediaStudio
                      photos={room.photos || ["salon"]}
                      captions={room.captions || []}
                      onChange={(nextP, nextC) => updateRoomMedia(idx, nextP, nextC)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: PRICING, TAXES & TEMP HOLD TIMERS */}
          {tab === "pricing" && (
            <div className="hb-pricing-editor">
              <div className="hb-form-grid">
                <label>
                  <span>{lang === "ar" ? "العملة" : "Currency"}</span>
                  <select
                    value={draft.currency}
                    onChange={(e) => updateField("currency", e.target.value)}
                  >
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>{lang === "ar" ? "المنطقة الزمنية" : "Property Timezone"}</span>
                  <select
                    value={draft.timezone}
                    onChange={(e) => updateField("timezone", e.target.value)}
                    dir="ltr"
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>{lang === "ar" ? "ضريبة القيمة المضافة VAT (%)" : "VAT / Tax (%)"}</span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    dir="ltr"
                    value={draft.vatPct ?? 15}
                    onChange={(e) => updateField("vatPct", Number(e.target.value))}
                  />
                </label>

                <label>
                  <span>{lang === "ar" ? "رسوم الخدمة (%)" : "Service Fee (%)"}</span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    dir="ltr"
                    value={draft.serviceFeePct ?? 5}
                    onChange={(e) =>
                      updateField("serviceFeePct", Number(e.target.value))
                    }
                  />
                </label>

                <label>
                  <span>{lang === "ar" ? "نسبة العربون عند التأكيد (%)" : "Booking Deposit (%)"}</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    dir="ltr"
                    value={draft.depositPct ?? 25}
                    onChange={(e) =>
                      updateField("depositPct", Number(e.target.value))
                    }
                  />
                </label>

                <label>
                  <span>{lang === "ar" ? "مهلة الإلغاء المجاني (ساعات)" : "Free Cancellation Window (hours)"}</span>
                  <input
                    type="number"
                    min={0}
                    max={720}
                    dir="ltr"
                    value={draft.freeCancellationHours ?? 72}
                    onChange={(e) =>
                      updateField("freeCancellationHours", Number(e.target.value))
                    }
                  />
                </label>

                <label>
                  <span>{lang === "ar" ? "زيادة عطلة نهاية الأسبوع (%)" : "Weekend Surcharge (%)"}</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    dir="ltr"
                    value={draft.weekendSurchargePct ?? 12}
                    onChange={(e) =>
                      updateField("weekendSurchargePct", Number(e.target.value))
                    }
                  />
                </label>

                <label>
                  <span>{lang === "ar" ? "زيادة موسم الذروة (%)" : "Peak Season Surcharge (%)"}</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    dir="ltr"
                    value={draft.peakSurchargePct ?? 18}
                    onChange={(e) =>
                      updateField("peakSurchargePct", Number(e.target.value))
                    }
                  />
                </label>
              </div>

              {/* Temporary Hold & Auto-Cancel Timer Policy */}
              <section className="hb-subpanel">
                <h3>{t("tempHoldSettingsTitle")}</h3>
                <label className="hb-checkbox-row" style={{ borderTop: 0, paddingTop: 6 }}>
                  <input
                    type="checkbox"
                    checked={draft.tempHoldEnabled !== false}
                    onChange={(e) =>
                      updateField("tempHoldEnabled", e.target.checked)
                    }
                  />
                  <span>{t("tempHoldEnableToggle")}</span>
                </label>

                <div className="hb-form-grid" style={{ marginTop: 14 }}>
                  <label>
                    <span>{t("defaultHoldHoursLabel")}</span>
                    <input
                      type="number"
                      min={1}
                      max={168}
                      dir="ltr"
                      value={draft.defaultHoldHours ?? 24}
                      onChange={(e) =>
                        updateField("defaultHoldHours", Number(e.target.value))
                      }
                    />
                    <div className="hb-hour-presets">
                      {[6, 12, 24, 48, 72].map((h) => (
                        <button
                          key={h}
                          type="button"
                          className={
                            Number(draft.defaultHoldHours ?? 24) === h
                              ? "active"
                              : ""
                          }
                          onClick={() => updateField("defaultHoldHours", h)}
                        >
                          {h}h
                        </button>
                      ))}
                    </div>
                  </label>

                  <label>
                    <span>{t("maxHoldExtensionsLabel")}</span>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      dir="ltr"
                      value={draft.maxHoldExtensions ?? 3}
                      onChange={(e) =>
                        updateField("maxHoldExtensions", Number(e.target.value))
                      }
                    />
                  </label>
                </div>

                <label className="hb-checkbox-row" style={{ marginTop: 14 }}>
                  <input
                    type="checkbox"
                    checked={draft.autoCancelExpiredHolds !== false}
                    onChange={(e) =>
                      updateField("autoCancelExpiredHolds", e.target.checked)
                    }
                  />
                  <span>{t("autoCancelToggle")}</span>
                </label>
              </section>

              {/* Blackout Dates */}
              <section className="hb-subpanel">
                <h3>{t("studioBlackoutDates")}</h3>
                <div className="hb-promo-add-row">
                  <input
                    type="date"
                    dir="ltr"
                    value={newBlackout}
                    onChange={(e) => setNewBlackout(e.target.value)}
                  />
                  <button
                    type="button"
                    className="label action"
                    onClick={addBlackoutDate}
                  >
                    {t("studioAddBlackout")}
                  </button>
                </div>
                {(draft.blackoutDates || []).length > 0 && (
                  <div className="hb-promo-list">
                    {draft.blackoutDates.map((d) => (
                      <div key={d} className="hb-promo-row">
                        <strong dir="ltr">{d}</strong>
                        <button
                          type="button"
                          className="text"
                          onClick={() => removeBlackoutDate(d)}
                        >
                          {t("removeBtn")}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Promo Codes */}
              <section className="hb-subpanel">
                <h3>{t("promoCode")}</h3>
                <div className="hb-promo-add-row">
                  <input
                    placeholder="ALULA15"
                    maxLength={24}
                    dir="ltr"
                    value={newPromo.code}
                    onChange={(e) =>
                      setNewPromo({
                        ...newPromo,
                        code: e.target.value.toUpperCase(),
                      })
                    }
                  />
                  <input
                    type="number"
                    min={1}
                    max={60}
                    dir="ltr"
                    value={newPromo.pct}
                    onChange={(e) =>
                      setNewPromo({ ...newPromo, pct: Number(e.target.value) })
                    }
                    aria-label="Discount percentage"
                  />
                  <input
                    type="number"
                    min={1}
                    max={30}
                    dir="ltr"
                    value={newPromo.minNights}
                    onChange={(e) =>
                      setNewPromo({
                        ...newPromo,
                        minNights: Number(e.target.value),
                      })
                    }
                    aria-label="Minimum nights"
                  />
                  <button
                    type="button"
                    className="label action"
                    onClick={addPromoCode}
                  >
                    + {t("applyBtn")}
                  </button>
                </div>

                <div className="hb-promo-list">
                  {(draft.promoCodes || []).map((p) => (
                    <div key={p.code} className="hb-promo-row">
                      <span>
                        <strong dir="ltr">{p.code}</strong> · {p.pct}% ·{" "}
                        {t("minNightsBadge", { n: p.minNights })}
                      </span>
                      <button
                        type="button"
                        className="text"
                        onClick={() => removePromoCode(p.code)}
                      >
                        {t("removeBtn")}
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {/* Experiences */}
              <section className="hb-subpanel">
                <div className="hb-section-bar">
                  <h3>{t("localExperiences")}</h3>
                  <button
                    type="button"
                    className="label action"
                    onClick={addExperience}
                  >
                    + {t("includeBtn")}
                  </button>
                </div>
                {(draft.experiences || []).map((x, idx) => (
                  <div key={x.id + idx} className="hb-exp-editor-row">
                    <input
                      value={lang === "ar" ? x.titleAr || x.title : x.title}
                      onChange={(e) =>
                        updateExperience(
                          idx,
                          lang === "ar" ? "titleAr" : "title",
                          e.target.value,
                        )
                      }
                    />
                    <input
                      value={lang === "ar" ? x.timeAr || x.time : x.time}
                      onChange={(e) =>
                        updateExperience(
                          idx,
                          lang === "ar" ? "timeAr" : "time",
                          e.target.value,
                        )
                      }
                    />
                    <input
                      type="number"
                      min={0}
                      dir="ltr"
                      value={x.price}
                      onChange={(e) =>
                        updateExperience(idx, "price", Number(e.target.value))
                      }
                    />
                    <button
                      type="button"
                      className="text"
                      onClick={() => removeExperience(idx)}
                    >
                      {t("removeBtn")}
                    </button>
                  </div>
                ))}
              </section>
            </div>
          )}

          {/* TAB 5: UPGRADED BOOKINGS DESK & TIMERS */}
          {tab === "bookings" && (
            <BookingControlDesk
              draft={draft}
              bookings={bookings}
              analytics={analytics}
              loading={loadingBookings}
              onStatusChange={handleStatusChange}
              onUpdateDetails={handleUpdateDetails}
              onExtendHold={handleExtendHold}
              onSweepExpired={handleSweepExpired}
            />
          )}

          {/* TAB 6: ISOLATION, DOMAIN & HOTEL ADMIN USERS */}
          {tab === "isolation" && (
            <div className="hb-isolation-panel">
              <div className="hb-share-box">
                <span className="label">{t("studioIsolationTitle")}</span>
                <div className="hb-iso-grid">
                  <div>
                    <small>{t("studioTenantKey")}</small>
                    <code dir="ltr">{draft.tenantKey || tenantIds.tenantKey}</code>
                  </div>
                  <div>
                    <small>{t("studioDbSchema")}</small>
                    <code dir="ltr">
                      {draft.dbSchemaName || tenantIds.dbSchemaName}
                    </code>
                  </div>
                  <div>
                    <small>{t("studioIsolationMode")}</small>
                    <select
                      value={draft.isolationTier || "schema_isolated"}
                      onChange={(e) => updateField("isolationTier", e.target.value)}
                    >
                      <option value="schema_isolated">
                        PostgreSQL Schema-Isolated Partition
                      </option>
                      <option value="dedicated_db">
                        Dedicated Enterprise PostgreSQL DB
                      </option>
                    </select>
                  </div>
                </div>

                <label className="hb-checkbox-row">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.isolatedLanding)}
                    onChange={(e) =>
                      updateField("isolatedLanding", e.target.checked)
                    }
                  />
                  <span>{t("studioIsolatedLandingToggle")}</span>
                </label>
              </div>

              {/* Hotel Admin Users (delegated extension & control panel authority) */}
              <div className="hb-share-box">
                <span className="label">{t("staffAdminsTitle")}</span>
                <div className="hb-promo-add-row" style={{ gridTemplateColumns: "1fr auto" }}>
                  <input
                    type="email"
                    dir="ltr"
                    value={newStaffEmail}
                    placeholder={t("staffAdminPlaceholder")}
                    onChange={(e) => setNewStaffEmail(e.target.value)}
                  />
                  <button
                    type="button"
                    className="label action"
                    onClick={addStaffAdmin}
                  >
                    + {t("staffAddBtn")}
                  </button>
                </div>
                {(draft.hotelAdminEmails || []).length > 0 && (
                  <div className="hb-promo-list">
                    {draft.hotelAdminEmails.map((email) => (
                      <div key={email} className="hb-promo-row">
                        <strong dir="ltr">{email}</strong>
                        <button
                          type="button"
                          className="text"
                          onClick={() => removeStaffAdmin(email)}
                        >
                          {t("removeBtn")}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="hb-share-box">
                <span className="label">{t("studioCustomDomain")}</span>
                <div className="hb-copy-row">
                  <input
                    dir="ltr"
                    placeholder="stay.yourhotel.com"
                    value={draft.customDomain || ""}
                    onChange={(e) =>
                      updateField("customDomain", e.target.value.toLowerCase())
                    }
                    style={{
                      flex: 1,
                      padding: "11px 14px",
                      border: "1px solid var(--line)",
                    }}
                  />
                </div>
                {draft.customDomain && (
                  <div className="hb-dns-box">
                    <span className="label">{t("studioDnsGuide")}</span>
                    <pre className="hb-code-block" dir="ltr">
                      {`Type: CNAME\nHost: ${draft.customDomain}\nTarget: ${origin.replace(/^https?:\/\//, "")}\nTXT Verification: hb-tenant=${draft.tenantKey || tenantIds.tenantKey}`}
                    </pre>
                  </div>
                )}
              </div>

              {/* Multi-Tenant Domain & Subdomain Hierarchy Matrix */}
              <div className="hb-share-box">
                <span className="label">{t("publicDomainsHeading")}</span>
                <p style={{ margin: "6px 0 14px", fontSize: 13, opacity: 0.78 }}>
                  {t("domainHierarchyDesc")}
                </p>
                <div className="hb-domain-grid is-public">
                  {domainHierarchy.publicSubdomains.map((sub) => (
                    <div key={sub.id} className="hb-domain-card">
                      <span className="label">
                        {lang === "ar" ? sub.labelAr : sub.labelEn}
                      </span>
                      <strong dir="ltr">{sub.host}</strong>
                      <small dir="ltr">{sub.routePath}</small>
                      <div className="hb-erp-row-actions" style={{ marginTop: 8 }}>
                        <Link to={sub.routePath} className="hb-erp-mini-btn primary">
                          {t("openSubdomainBtn")} ↗
                        </Link>
                        <button
                          type="button"
                          className="hb-erp-mini-btn"
                          onClick={() => copyText("sub-" + sub.id, `https://${sub.host}`)}
                        >
                          {copiedKey === "sub-" + sub.id ? t("copied") : t("copyHostBtn")}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="hb-share-box">
                <span className="label">{t("internalWorkspacesHeading")}</span>
                <p style={{ margin: "6px 0 14px", fontSize: 13, opacity: 0.78 }}>
                  {t("internalWorkspacesDesc")}
                </p>
                <div className="hb-domain-grid is-internal">
                  {domainHierarchy.internalSubdomains.map((sub) => (
                    <div key={sub.id} className="hb-domain-card is-internal">
                      <span className="label">
                        {lang === "ar" ? sub.labelAr : sub.labelEn}
                      </span>
                      <strong dir="ltr">{sub.host}</strong>
                      <small dir="ltr">{sub.routePath}</small>
                      <div className="hb-erp-row-actions" style={{ marginTop: 8 }}>
                        {sub.id === "accounting" ? (
                          <button
                            type="button"
                            className="hb-erp-mini-btn primary"
                            onClick={() => setTab("accounting")}
                          >
                            {t("openSubdomainBtn")} ↗
                          </button>
                        ) : (
                          <Link to={sub.routePath} className="hb-erp-mini-btn primary">
                            {t("openSubdomainBtn")} ↗
                          </Link>
                        )}
                        <button
                          type="button"
                          className="hb-erp-mini-btn"
                          onClick={() => copyText("sub-" + sub.id, `https://${sub.host}`)}
                        >
                          {copiedKey === "sub-" + sub.id ? t("copied") : t("copyHostBtn")}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {auditLogs.length > 0 && (
                <div className="hb-share-box">
                  <span className="label">{t("studioAuditLog")}</span>
                  <div className="hb-promo-list">
                    {auditLogs.map((l) => (
                      <div key={l.id} className="hb-promo-row">
                        <span>
                          <strong dir="ltr">{l.action}</strong> · {l.summary}
                        </span>
                        <small dir="ltr">
                          {new Date(l.createdAtIso).toLocaleString()}
                        </small>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 7: SHARE & EMBED */}
          {tab === "share" && (
            <div className="hb-share-panel">
              <div className="hb-share-box">
                <span className="label">{t("standaloneUrlLabel")}</span>
                <div className="hb-copy-row">
                  <code dir="ltr">{cleanSlugUrl}</code>
                  <button
                    type="button"
                    className="label action"
                    onClick={() => copyText("landing", cleanSlugUrl)}
                  >
                    {copiedKey === "landing" ? t("copied") : t("copyCode")}
                  </button>
                </div>
              </div>

              <div className="hb-share-box">
                <span className="label">{t("tenantControlPanel")} URL</span>
                <div className="hb-copy-row">
                  <code dir="ltr">{adminUrl}</code>
                  <button
                    type="button"
                    className="label action"
                    onClick={() => copyText("admin", adminUrl)}
                  >
                    {copiedKey === "admin" ? t("copied") : t("copyCode")}
                  </button>
                </div>
              </div>

              <div className="hb-share-box">
                <span className="label">{t("directBookingBadge")} URL</span>
                <div className="hb-copy-row">
                  <code dir="ltr">{bookingUrl}</code>
                  <button
                    type="button"
                    className="label action"
                    onClick={() => copyText("booking", bookingUrl)}
                  >
                    {copiedKey === "booking" ? t("copied") : t("copyCode")}
                  </button>
                </div>
              </div>

              <div className="hb-share-box">
                <span className="label">{t("manageBooking")} URL</span>
                <div className="hb-copy-row">
                  <code dir="ltr">{lookupUrl}</code>
                  <button
                    type="button"
                    className="label action"
                    onClick={() => copyText("lookup", lookupUrl)}
                  >
                    {copiedKey === "lookup" ? t("copied") : t("copyCode")}
                  </button>
                </div>
              </div>

              <div className="hb-share-box">
                <span className="label">{t("publicDomainsHeading")}</span>
                <div className="hb-domain-grid is-public" style={{ marginTop: 12 }}>
                  {domainHierarchy.publicSubdomains.map((sub) => (
                    <div key={sub.id} className="hb-domain-card">
                      <span className="label">
                        {lang === "ar" ? sub.labelAr : sub.labelEn}
                      </span>
                      <strong dir="ltr">{sub.host}</strong>
                      <div className="hb-erp-row-actions" style={{ marginTop: 6 }}>
                        <Link to={sub.routePath} className="hb-erp-mini-btn primary">
                          {t("openSubdomainBtn")} ↗
                        </Link>
                        <button
                          type="button"
                          className="hb-erp-mini-btn"
                          onClick={() =>
                            copyText("share-sub-" + sub.id, `${origin}/?host=${sub.host}`)
                          }
                        >
                          {copiedKey === "share-sub-" + sub.id
                            ? t("copied")
                            : t("copyCode")}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="hb-share-box">
                <span className="label">{t("internalWorkspacesHeading")}</span>
                <p style={{ margin: "6px 0 12px", fontSize: 13, opacity: 0.78 }}>
                  {t("internalWorkspacesDesc")}
                </p>
                <div className="hb-domain-grid is-internal">
                  {domainHierarchy.internalSubdomains.map((sub) => (
                    <div key={sub.id} className="hb-domain-card is-internal">
                      <span className="label">
                        {lang === "ar" ? sub.labelAr : sub.labelEn}
                      </span>
                      <strong dir="ltr">{sub.host}</strong>
                      <small dir="ltr">{sub.routePath}</small>
                      <div className="hb-erp-row-actions" style={{ marginTop: 6 }}>
                        {sub.id === "accounting" ? (
                          <button
                            type="button"
                            className="hb-erp-mini-btn primary"
                            onClick={() => setTab("accounting")}
                          >
                            {t("openSubdomainBtn")} ↗
                          </button>
                        ) : (
                          <Link to={sub.routePath} className="hb-erp-mini-btn primary">
                            {t("openSubdomainBtn")} ↗
                          </Link>
                        )}
                        <button
                          type="button"
                          className="hb-erp-mini-btn"
                          onClick={() =>
                            copyText("share-sub-" + sub.id, `${origin}/?host=${sub.host}`)
                          }
                        >
                          {copiedKey === "share-sub-" + sub.id
                            ? t("copied")
                            : t("copyCode")}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="hb-share-box">
                <span className="label">Embeddable Iframe Widget</span>
                <pre className="hb-code-block" dir="ltr">
                  {embedSnippet}
                </pre>
                <button
                  type="button"
                  className="label action"
                  onClick={() => copyText("embed", embedSnippet)}
                >
                  {copiedKey === "embed" ? t("copied") : t("copyCode")}
                </button>
              </div>
            </div>
          )}

          {/* TAB 8: MULTI-TENANT HOSPITALITY ACCOUNTING & ERP */}
          {tab === "accounting" && (
            <AccountingErpWorkspace hotel={draft} />
          )}
        </main>
      </div>
    </div>
  );
}
