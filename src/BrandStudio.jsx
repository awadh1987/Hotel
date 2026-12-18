import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { usePlatform } from "./PlatformContext";
import {
  SUPPORTED_CURRENCIES,
  THEME_PRESETS,
  formatMoney,
  slugifyHotelName,
  validateHotelDraft,
} from "./hotelEngine";
import { createBlankHotelTemplate } from "./hotelsCatalog";
import { Photo } from "./ui";

const HERO_OPTIONS = [
  { id: "cover", label: "Cliffside Lodge Dawn" },
  { id: "salon", label: "Timber & Slate Suite" },
  { id: "food-0", label: "Hearth Dining Table" },
  { id: "spa-0", label: "Sauna & Basalt Plunge" },
  { id: "shore-2", label: "Wooden Launch & Pier" },
  { id: "sunset", label: "Starlight Sanctuary" },
];

const TIMEZONES = [
  "Europe/Oslo",
  "Europe/Lisbon",
  "Europe/Rome",
  "Europe/London",
  "Europe/Zurich",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Tokyo",
  "Asia/Dubai",
  "UTC",
];

const TABS = [
  { id: "brand", label: "1. Brand & Theme" },
  { id: "rooms", label: "2. Rooms & Rates" },
  { id: "pricing", label: "3. Pricing & Promos" },
  { id: "bookings", label: "4. Bookings Desk" },
  { id: "share", label: "5. Share & Embed" },
];

export function BrandStudio() {
  const {
    hotels,
    user,
    signIn,
    signOut,
    saveHotel,
    removeHotel,
    loadBookingsForHotel,
    changeBookingStatus,
  } = usePlatform();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const wantsNew = searchParams.get("new") === "1";
  const selectedSlug = searchParams.get("hotel") || hotels[0]?.slug || "kaldra";
  const [tab, setTab] = useState("brand");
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
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");
  const [newPromo, setNewPromo] = useState({
    code: "",
    pct: 10,
    minNights: 2,
    label: "Direct Member Offer",
  });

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

  useEffect(() => {
    if (tab !== "bookings" || isCreatingNew) return;
    let active = true;
    const targetHotel = hotels.find((h) => h.slug === draft.slug) || draft;
    setLoadingBookings(true);
    loadBookingsForHotel(targetHotel)
      .then((list) => {
        if (active) setBookings(list || []);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoadingBookings(false);
      });
    return () => {
      active = false;
    };
  }, [tab, draft.slug, isCreatingNew, hotels, loadBookingsForHotel]);

  const bookingKpis = useMemo(() => {
    const confirmed = bookings.filter((b) => b.status !== "cancelled");
    const revenue = confirmed.reduce(
      (sum, b) => sum + (Number(b.totalAmount) || 0),
      0,
    );
    const avgNights = confirmed.length
      ? (
          confirmed.reduce((sum, b) => sum + (Number(b.nights) || 1), 0) /
          confirmed.length
        ).toFixed(1)
      : "0";
    return {
      total: bookings.length,
      activeCount: confirmed.length,
      revenue,
      avgNights,
    };
  }, [bookings]);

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
        const autoPrefix = value
          .replace(/[^A-Za-z]/g, "")
          .slice(0, 2)
          .toUpperCase();
        if (autoPrefix.length >= 2) next.receiptPrefix = autoPrefix;
      }
      return next;
    });
  }

  function updateThemeColor(key, value) {
    setDraft((prev) => ({
      ...prev,
      theme: { ...prev.theme, [key]: value },
    }));
  }

  function addRoom() {
    setDraft((prev) => ({
      ...prev,
      rooms: [
        ...(prev.rooms || []),
        {
          slug: "suite-" + ((prev.rooms?.length || 0) + 1),
          name: "Signature Suite " + ((prev.rooms?.length || 0) + 1),
          type: "Suites",
          size: 52,
          max: 2,
          view: "Panoramic view",
          beds: "King bed",
          level: "Upper floor",
          feature: "Private terrace",
          rate: prev.currency === "JPY" ? 75000 : prev.currency === "NOK" ? 6800 : 520,
          line: "Calm architectural suite with floor-to-ceiling natural light.",
          copy: "Hand-finished natural materials, organic linens, and breakfast included.",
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

  function addExperience() {
    setDraft((prev) => ({
      ...prev,
      experiences: [
        ...(prev.experiences || []),
        {
          id: "exp-" + Date.now().toString(36).slice(-4),
          title: "Private Local Experience",
          time: "2 hours",
          price: prev.currency === "JPY" ? 18000 : prev.currency === "NOK" ? 1900 : 180,
          copy: "Curated private outing arranged directly by our concierge.",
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
      setSearchParams({ hotel: res.slug });
      setFeedback({
        type: "ok",
        text:
          res.storage === "cloud"
            ? `${draft.name} saved and synced live to Cloud Firestore at /h/${res.slug}.`
            : `${draft.name} saved in your browser workspace at /h/${res.slug}. Sign in with Google to sync to Cloud Firestore across devices.`,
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
    const refreshed = await loadBookingsForHotel(targetHotel);
    setBookings(refreshed || []);
  }

  function copyText(key, value) {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2200);
  }

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://hotelbooking.app";
  const storefrontUrl = `${origin}/h/${draft.slug}`;
  const bookingUrl = `${origin}/h/${draft.slug}/reservations`;
  const embedSnippet = `<iframe src="${bookingUrl}" title="Book ${draft.name}" style="width:100%;min-height:820px;border:0;border-radius:12px;" loading="lazy"></iframe>`;

  return (
    <div className="hb-platform hb-studio-shell">
      <header className="hb-topbar">
        <Link to="/" className="hb-brandmark" aria-label="Hotel Booking Directory">
          <span className="hb-monogram" aria-hidden="true">
            HB
          </span>
          <span className="hb-brandtext">
            <strong>HOTEL BOOKING</strong>
            <small>Hotelier Brand Studio</small>
          </span>
        </Link>

        <nav className="hb-topnav" aria-label="Studio actions">
          <Link to="/" className="hb-navlink">
            All Hotels
          </Link>
          {!isCreatingNew && (
            <Link to={"/h/" + draft.slug} className="hb-navlink">
              Open /h/{draft.slug} ↗
            </Link>
          )}
          {user ? (
            <div className="hb-userchip">
              <span>{user.displayName || user.email}</span>
              <button type="button" className="text" onClick={signOut}>
                Sign out
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="label action"
              onClick={signIn}
            >
              Sign in with Google
            </button>
          )}
        </nav>
      </header>

      <div className="hb-studio-layout">
        {/* Left Property Rail */}
        <aside className="hb-studio-rail" aria-label="Hotel properties">
          <div className="hb-rail-head">
            <span className="label">Properties ({hotels.length})</span>
            <button
              type="button"
              className="label action solid hb-new-btn"
              onClick={startNewHotel}
            >
              + New hotel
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
                  style={{ background: h.theme.vermilion }}
                  aria-hidden="true"
                />
                <span>
                  <strong>{h.name}</strong>
                  <small>
                    /h/{h.slug} · {h.currency}
                  </small>
                </span>
              </button>
            ))}
          </div>

          <div className="hb-rail-cloudbox">
            <span className="label">Cloud Sync</span>
            {user ? (
              <p>
                Signed in as <strong>{user.email}</strong>. Saving publishes
                your hotel &amp; bookings directly to Firestore.
              </p>
            ) : (
              <>
                <p>
                  You can create and preview hotels immediately. Sign in with
                  Google to sync properties &amp; guest bookings to the cloud.
                </p>
                <button
                  type="button"
                  className="label action"
                  onClick={signIn}
                >
                  Enable cloud sync
                </button>
              </>
            )}
          </div>
        </aside>

        {/* Main Studio Workspace */}
        <main id="main" className="hb-studio-main" tabIndex={-1}>
          <div className="hb-studio-header">
            <div>
              <span className="label">
                {isCreatingNew
                  ? "New independent hotel setup"
                  : "Configuring /h/" + draft.slug}
              </span>
              <h1>{draft.name || "Untitled Hotel"}</h1>
            </div>
            <div className="hb-studio-header-actions">
              {!isCreatingNew && (
                <button
                  type="button"
                  className="label action"
                  onClick={() => navigate("/h/" + draft.slug)}
                >
                  Preview live site ↗
                </button>
              )}
              <button
                type="button"
                className="label action solid"
                disabled={saving}
                onClick={handleSave}
              >
                {saving
                  ? "Saving…"
                  : user
                    ? "Save & publish"
                    : "Save hotel setup"}
              </button>
            </div>
          </div>

          {errors.length > 0 && (
            <div className="hb-alert hb-alert-error" role="alert">
              <strong>Please review before saving:</strong>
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
                <Link to={"/h/" + draft.slug} className="text">
                  Open /h/{draft.slug} →
                </Link>
              )}
            </div>
          )}

          <div className="hb-studio-tabs" role="tablist" aria-label="Hotel setup sections">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* TAB 1: BRAND & THEME */}
          {tab === "brand" && (
            <div className="hb-studio-split">
              <form className="hb-form-grid" onSubmit={handleSave}>
                <label>
                  <span>Hotel Brand Name</span>
                  <input
                    required
                    maxLength={80}
                    value={draft.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. VILLA ALBA"
                  />
                </label>

                <label>
                  <span>Dedicated URL Slug (/h/slug)</span>
                  <input
                    required
                    maxLength={48}
                    disabled={slugLocked}
                    value={draft.slug}
                    onChange={(e) =>
                      updateField("slug", slugifyHotelName(e.target.value))
                    }
                    placeholder="villa-alba"
                  />
                </label>

                <label className="hb-span-2">
                  <span>Brand Tagline</span>
                  <input
                    maxLength={180}
                    value={draft.tagline || ""}
                    onChange={(e) => updateField("tagline", e.target.value)}
                    placeholder="Sunlit limestone suites overlooking the bay."
                  />
                </label>

                <label>
                  <span>Location / Town</span>
                  <input
                    required
                    maxLength={100}
                    value={draft.location}
                    onChange={(e) => updateField("location", e.target.value)}
                    placeholder="Amalfi · Campania"
                  />
                </label>

                <label>
                  <span>Region &amp; Country</span>
                  <input
                    maxLength={100}
                    value={draft.region || ""}
                    onChange={(e) => updateField("region", e.target.value)}
                    placeholder="Italy"
                  />
                </label>

                <label>
                  <span>Founded Year</span>
                  <input
                    maxLength={12}
                    value={draft.founded || ""}
                    onChange={(e) => updateField("founded", e.target.value)}
                    placeholder="1968"
                  />
                </label>

                <label>
                  <span>Receipt Prefix (2–4 letters)</span>
                  <input
                    required
                    maxLength={4}
                    value={draft.receiptPrefix}
                    onChange={(e) =>
                      updateField(
                        "receiptPrefix",
                        e.target.value.toUpperCase().replace(/[^A-Z]/g, ""),
                      )
                    }
                    placeholder="VA"
                  />
                </label>

                <label>
                  <span>Reservations Email</span>
                  <input
                    type="email"
                    maxLength={120}
                    value={draft.contactEmail || ""}
                    onChange={(e) => updateField("contactEmail", e.target.value)}
                    placeholder="desk@villaalba.com"
                  />
                </label>

                <label>
                  <span>Reception Phone</span>
                  <input
                    maxLength={40}
                    value={draft.contactPhone || ""}
                    onChange={(e) => updateField("contactPhone", e.target.value)}
                    placeholder="+39 089 555 0120"
                  />
                </label>

                <label className="hb-span-2">
                  <span>Hero Photograph Preset</span>
                  <select
                    value={draft.heroPhotoId || "cover"}
                    onChange={(e) => updateField("heroPhotoId", e.target.value)}
                  >
                    {HERO_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="hb-span-2">
                  <span>Property Story</span>
                  <textarea
                    rows={3}
                    maxLength={1200}
                    value={draft.story || ""}
                    onChange={(e) => updateField("story", e.target.value)}
                  />
                </label>

                <div className="hb-span-2 hb-theme-section">
                  <span className="label">Hospitality Palette Presets</span>
                  <div className="hb-preset-row">
                    {THEME_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        className="hb-preset-btn"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            theme: { ...preset.theme },
                          }))
                        }
                      >
                        <span className="hb-preset-swatches" aria-hidden="true">
                          <i style={{ background: preset.theme.paper }} />
                          <i style={{ background: preset.theme.ink }} />
                          <i style={{ background: preset.theme.olive }} />
                          <i style={{ background: preset.theme.vermilion }} />
                        </span>
                        <strong>{preset.name}</strong>
                      </button>
                    ))}
                  </div>

                  <div className="hb-color-grid">
                    {[
                      ["paper", "Background Paper"],
                      ["ink", "Typography Ink"],
                      ["sea", "Deep Night / Accent"],
                      ["olive", "Primary Button"],
                      ["vermilion", "Signature Highlight"],
                    ].map(([key, label]) => (
                      <label key={key} className="hb-color-field">
                        <span>{label}</span>
                        <div>
                          <input
                            type="color"
                            value={draft.theme[key]}
                            onChange={(e) => updateThemeColor(key, e.target.value)}
                          />
                          <code>{draft.theme[key]}</code>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {!isCreatingNew && !draft.isBuiltIn && (
                  <div className="hb-span-2 hb-danger-row">
                    <button
                      type="button"
                      className="text"
                      onClick={async () => {
                        await removeHotel(draft);
                        setSearchParams({ hotel: "kaldra" });
                      }}
                    >
                      Remove this custom hotel
                    </button>
                  </div>
                )}
              </form>

              {/* Live Branded Storefront Preview */}
              <aside className="hb-live-preview" aria-label="Live brand preview">
                <span className="label">Live Brand Preview</span>
                <div
                  className="hb-preview-card"
                  style={{
                    background: draft.theme.paper,
                    color: draft.theme.ink,
                    borderColor: draft.theme.ink + "24",
                  }}
                >
                  <div
                    className="hb-preview-head"
                    style={{ borderColor: draft.theme.ink + "1f" }}
                  >
                    <strong>{draft.name || "HOTEL NAME"}</strong>
                    <span
                      className="hb-preview-btn"
                      style={{
                        background: draft.theme.olive,
                        color: draft.theme.paper,
                      }}
                    >
                      Reserve
                    </span>
                  </div>
                  <div className="hb-preview-photo">
                    <Photo id={draft.heroPhotoId || "cover"} alt="Preview" eager />
                  </div>
                  <div className="hb-preview-copy">
                    <small style={{ color: draft.theme.vermilion }}>
                      {draft.location || "Location"} · {draft.currency}
                    </small>
                    <h3>{draft.name || "HOTEL NAME"}</h3>
                    <p>{draft.tagline}</p>
                    <div className="hb-preview-meta">
                      <span>{draft.rooms?.length || 0} rooms</span>
                      <span>Code {draft.receiptPrefix}-84A2C9</span>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          )}

          {/* TAB 2: ROOMS & RATES */}
          {tab === "rooms" && (
            <div className="hb-rooms-editor">
              <div className="hb-section-bar">
                <p>
                  Configure each bookable room category for{" "}
                  <strong>{draft.name}</strong> in{" "}
                  <strong>{draft.currency}</strong>.
                </p>
                <button
                  type="button"
                  className="label action"
                  onClick={addRoom}
                >
                  + Add room category
                </button>
              </div>

              <div className="hb-room-stack">
                {(draft.rooms || []).map((room, idx) => (
                  <div key={room.slug + idx} className="hb-room-editor-card">
                    <div className="hb-room-editor-head">
                      <strong>
                        {String(idx + 1).padStart(2, "0")} · {room.name}
                      </strong>
                      {draft.rooms.length > 1 && (
                        <button
                          type="button"
                          className="text"
                          onClick={() => deleteRoom(idx)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="hb-form-grid">
                      <label>
                        <span>Room Name</span>
                        <input
                          value={room.name}
                          onChange={(e) => updateRoom(idx, "name", e.target.value)}
                        />
                      </label>
                      <label>
                        <span>Category</span>
                        <input
                          value={room.type}
                          onChange={(e) => updateRoom(idx, "type", e.target.value)}
                        />
                      </label>
                      <label>
                        <span>Base Nightly Rate ({draft.currency})</span>
                        <input
                          type="number"
                          min={1}
                          value={room.rate}
                          onChange={(e) =>
                            updateRoom(idx, "rate", Number(e.target.value))
                          }
                        />
                      </label>
                      <label>
                        <span>Max Guests</span>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={room.max}
                          onChange={(e) =>
                            updateRoom(idx, "max", Number(e.target.value))
                          }
                        />
                      </label>
                      <label>
                        <span>Size (m²)</span>
                        <input
                          type="number"
                          min={12}
                          value={room.size}
                          onChange={(e) =>
                            updateRoom(idx, "size", Number(e.target.value))
                          }
                        />
                      </label>
                      <label>
                        <span>View / Aspect</span>
                        <input
                          value={room.view}
                          onChange={(e) => updateRoom(idx, "view", e.target.value)}
                        />
                      </label>
                      <label className="hb-span-2">
                        <span>Short Editorial Description</span>
                        <input
                          value={room.line || ""}
                          onChange={(e) => updateRoom(idx, "line", e.target.value)}
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: PRICING, PROMO CODES & EXPERIENCES */}
          {tab === "pricing" && (
            <div className="hb-pricing-editor">
              <div className="hb-form-grid">
                <label>
                  <span>Currency</span>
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
                  <span>Property Timezone</span>
                  <select
                    value={draft.timezone}
                    onChange={(e) => updateField("timezone", e.target.value)}
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>Friday / Saturday Surcharge (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={draft.weekendSurchargePct ?? 12}
                    onChange={(e) =>
                      updateField("weekendSurchargePct", Number(e.target.value))
                    }
                  />
                </label>

                <label>
                  <span>Peak Season Surcharge (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={draft.peakSurchargePct ?? 18}
                    onChange={(e) =>
                      updateField("peakSurchargePct", Number(e.target.value))
                    }
                  />
                </label>

                <label>
                  <span>Check-in Time</span>
                  <input
                    value={draft.checkInTime || "15:00"}
                    onChange={(e) => updateField("checkInTime", e.target.value)}
                  />
                </label>

                <label>
                  <span>Check-out Time</span>
                  <input
                    value={draft.checkOutTime || "11:00"}
                    onChange={(e) => updateField("checkOutTime", e.target.value)}
                  />
                </label>
              </div>

              {/* Promo Codes */}
              <section className="hb-subpanel">
                <h3>Direct-Booking Promo Codes</h3>
                <div className="hb-promo-add-row">
                  <input
                    placeholder="CODE (e.g. DIRECT15)"
                    maxLength={24}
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
                    + Add promo
                  </button>
                </div>

                <div className="hb-promo-list">
                  {(draft.promoCodes || []).map((p) => (
                    <div key={p.code} className="hb-promo-row">
                      <span>
                        <strong>{p.code}</strong> · {p.pct}% off · min{" "}
                        {p.minNights} {p.minNights === 1 ? "night" : "nights"} (
                        {p.label})
                      </span>
                      <button
                        type="button"
                        className="text"
                        onClick={() => removePromoCode(p.code)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {/* Bookable Experiences */}
              <section className="hb-subpanel">
                <div className="hb-section-bar">
                  <h3>Bookable Experiences &amp; Add-ons</h3>
                  <button
                    type="button"
                    className="label action"
                    onClick={addExperience}
                  >
                    + Add experience
                  </button>
                </div>
                {(draft.experiences || []).map((x, idx) => (
                  <div key={x.id + idx} className="hb-exp-editor-row">
                    <input
                      value={x.title}
                      onChange={(e) =>
                        updateExperience(idx, "title", e.target.value)
                      }
                      aria-label="Experience title"
                    />
                    <input
                      value={x.time}
                      onChange={(e) =>
                        updateExperience(idx, "time", e.target.value)
                      }
                      aria-label="Duration or hour"
                    />
                    <input
                      type="number"
                      min={0}
                      value={x.price}
                      onChange={(e) =>
                        updateExperience(idx, "price", Number(e.target.value))
                      }
                      aria-label="Experience price"
                    />
                    <button
                      type="button"
                      className="text"
                      onClick={() => removeExperience(idx)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </section>
            </div>
          )}

          {/* TAB 4: BOOKINGS DESK */}
          {tab === "bookings" && (
            <div className="hb-bookings-desk">
              <div className="ed-meta">
                <span>
                  Total Bookings<strong>{bookingKpis.total}</strong>
                </span>
                <span>
                  Active Stays<strong>{bookingKpis.activeCount}</strong>
                </span>
                <span>
                  Confirmed Revenue
                  <strong>
                    {formatMoney(bookingKpis.revenue, draft.currency)}
                  </strong>
                </span>
                <span>
                  Avg Length<strong>{bookingKpis.avgNights} nights</strong>
                </span>
              </div>

              {loadingBookings ? (
                <p>Loading reservations for {draft.name}…</p>
              ) : bookings.length === 0 ? (
                <div className="hb-empty-desk">
                  <h3>No reservations recorded for {draft.name} yet</h3>
                  <p>
                    Complete a booking on your hotel’s direct reservations page
                    and it will appear here immediately.
                  </p>
                  <Link
                    to={"/h/" + draft.slug + "/reservations"}
                    className="label action solid"
                  >
                    Open {draft.name} booking engine
                  </Link>
                </div>
              ) : (
                <div className="hb-bookings-list">
                  {bookings.map((b) => (
                    <article key={b.id} className="hb-booking-row">
                      <div>
                        <span className="label">
                          {b.confirmationCode} · {b.status.replace("_", " ")}
                          {b.savedToCloud ? " · Cloud" : " · Local"}
                        </span>
                        <h3>
                          {b.guestName} — {b.roomName}
                        </h3>
                        <p>
                          {b.checkIn} → {b.checkOut} ({b.nights}{" "}
                          {b.nights === 1 ? "night" : "nights"}) · {b.adults}{" "}
                          adults
                          {b.children ? `, ${b.children} children` : ""} ·{" "}
                          <strong>
                            {formatMoney(b.totalAmount, b.currency)}
                          </strong>
                          {b.promoCode ? ` · Promo ${b.promoCode}` : ""}
                        </p>
                        <small>{b.guestEmail}</small>
                      </div>
                      <div className="hb-booking-controls">
                        {b.status === "confirmed" && (
                          <button
                            type="button"
                            className="label action"
                            onClick={() => handleStatusChange(b, "checked_in")}
                          >
                            Check in
                          </button>
                        )}
                        {b.status === "checked_in" && (
                          <button
                            type="button"
                            className="label action solid"
                            onClick={() => handleStatusChange(b, "completed")}
                          >
                            Complete
                          </button>
                        )}
                        {b.status !== "cancelled" && b.status !== "completed" && (
                          <button
                            type="button"
                            className="text"
                            onClick={() => handleStatusChange(b, "cancelled")}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: SHARE & EMBED */}
          {tab === "share" && (
            <div className="hb-share-panel">
              <div className="hb-share-box">
                <span className="label">Dedicated Branded Storefront</span>
                <p>
                  Give guests a standalone website branded purely as{" "}
                  <strong>{draft.name}</strong>.
                </p>
                <div className="hb-copy-row">
                  <code>{storefrontUrl}</code>
                  <button
                    type="button"
                    className="label action"
                    onClick={() => copyText("site", storefrontUrl)}
                  >
                    {copiedKey === "site" ? "Copied" : "Copy URL"}
                  </button>
                </div>
              </div>

              <div className="hb-share-box">
                <span className="label">Direct Booking Engine URL</span>
                <p>
                  Link your hotel’s “Reserve Now” button straight to{" "}
                  <strong>{draft.name}</strong>’s multi-step checkout.
                </p>
                <div className="hb-copy-row">
                  <code>{bookingUrl}</code>
                  <button
                    type="button"
                    className="label action"
                    onClick={() => copyText("book", bookingUrl)}
                  >
                    {copiedKey === "book" ? "Copied" : "Copy URL"}
                  </button>
                </div>
              </div>

              <div className="hb-share-box">
                <span className="label">Embeddable Website Widget</span>
                <p>
                  Paste this snippet into Squarespace, Webflow, WordPress, or
                  any custom site to embed your branded Hotel Booking engine.
                </p>
                <pre className="hb-code-block">{embedSnippet}</pre>
                <button
                  type="button"
                  className="label action solid"
                  onClick={() => copyText("embed", embedSnippet)}
                >
                  {copiedKey === "embed" ? "Snippet copied" : "Copy embed snippet"}
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
