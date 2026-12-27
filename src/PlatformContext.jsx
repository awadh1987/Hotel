import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  auth,
  authFetch,
  signInWithGoogle,
  signOutUser,
} from "./firebase";
import {
  PLATFORM_DEFAULT_THEME,
  computeExtendedHold,
  computeHoldExpiry,
  generateConfirmationCode,
  generateInvoiceNumber,
  resolveThemeModePalette,
  slugifyHotelName,
} from "./hotelEngine";
import { BUILT_IN_HOTELS, normalizeHotel } from "./hotelsCatalog";
import { mediaOf } from "./media";
import {
  buildBookingJournalLines,
  buildSeedAccountingBundle,
  buildTransactionJournalLines,
  distributeAnnualBudget,
  isDateInLockedPeriod,
  sanitizeAccountingSettings,
  validateJournalLines,
} from "./accountingEngine";

import { isSupportedDisplayCurrency } from "./currencyEngine";

const LOCAL_HOTELS_KEY = "hotelbooking.customHotels.v2";
const LOCAL_BOOKINGS_KEY = "hotelbooking.bookings.v2";
const LOCAL_ACCOUNTING_PREFIX = "hotelbooking.erp.v1.";
const PLATFORM_APPEARANCE_KEY = "hotelbooking.platformAppearance.v1";
const DISPLAY_CURRENCY_KEY = "hotelbooking.displayCurrency.v1";

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export class PlatformErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="hb-error-boundary">
          <span className="label">Hotel Booking</span>
          <h1>حدث خطأ غير متوقع · Something went wrong</h1>
          <p>
            يرجى إعادة تحميل الصفحة أو العودة إلى الدليل الرئيسي.
            <br />
            Please reload the page or return to the property directory.
          </p>
          <button
            type="button"
            className="label action solid"
            onClick={() => {
              this.setState({ error: null });
              window.location.href = "/";
            }}
          >
            Return / العودة للرئيسية
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const PlatformCtx = createContext(null);
const ActiveHotelCtx = createContext(null);
const ThemeControlCtx = createContext(null);

function isLightHex(hex) {
  if (typeof hex !== "string") return false;
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lum = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  return lum > 0.36;
}

export function applyBrandTheme(
  theme = PLATFORM_DEFAULT_THEME,
  { overrideAppearance, backdropPhotoId } = {},
) {
  const resolved = resolveThemeModePalette(theme, overrideAppearance);
  const root = document.documentElement;
  const isDark =
    resolved.appearance === "dark" || resolved.appearance === "transparent";

  root.dataset.appearance = resolved.appearance;
  root.style.setProperty("--paper", resolved.paper);
  root.style.setProperty("--ink", resolved.ink);
  root.style.setProperty("--sea", resolved.sea);
  root.style.setProperty("--olive", resolved.olive);
  root.style.setProperty("--vermilion", resolved.vermilion);
  root.style.setProperty("--brand", resolved.brandColor);
  root.style.setProperty(
    "--line",
    isDark ? "rgba(244, 240, 232, 0.2)" : `${resolved.ink}26`,
  );
  const rawGlass = Number(resolved.glassOpacity) || 64;
  root.style.setProperty(
    "--surface",
    resolved.appearance === "transparent"
      ? `rgba(11, 24, 34, ${Math.max(0.26, Math.min(0.62, (rawGlass - 16) / 100)).toFixed(2)})`
      : resolved.appearance === "dark"
        ? "rgba(255, 255, 255, 0.045)"
        : "color-mix(in srgb, var(--ink) 3.5%, var(--paper))",
  );
  root.style.setProperty(
    "--aside-bg",
    resolved.appearance === "transparent"
      ? `rgba(9, 20, 29, ${Math.max(0.38, Math.min(0.72, (rawGlass - 6) / 100)).toFixed(2)})`
      : resolved.appearance === "dark"
        ? "#181d22"
        : "color-mix(in srgb, var(--ink) 5%, var(--paper))",
  );
  root.style.setProperty(
    "--on-accent",
    isLightHex(resolved.brandColor) ? "#0d1115" : "#faf7ef",
  );
  root.style.setProperty("--glass-opacity", String(rawGlass / 100));

  const backdropUrl = mediaOf(backdropPhotoId || "cover").url;
  root.style.setProperty("--backdrop-image", `url("${backdropUrl}")`);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", resolved.paper);
}

export function PlatformProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [serverHotels, setServerHotels] = useState([]);
  const [localHotels, setLocalHotels] = useState(() =>
    readStorage(LOCAL_HOTELS_KEY, []),
  );
  const [localBookings, setLocalBookings] = useState(() =>
    readStorage(LOCAL_BOOKINGS_KEY, []),
  );
  const [platformAppearance, setPlatformAppearanceState] = useState(() => {
    const saved = readStorage(PLATFORM_APPEARANCE_KEY, "light");
    return saved === "dark" || saved === "transparent" ? saved : "light";
  });
  const [displayCurrency, setDisplayCurrencyState] = useState(() => {
    const saved = readStorage(DISPLAY_CURRENCY_KEY, null);
    return isSupportedDisplayCurrency(saved) ? saved : null;
  });
  const [loadingHotels, setLoadingHotels] = useState(true);
  const [authNotice, setAuthNotice] = useState("");

  const setPlatformAppearance = useCallback((mode) => {
    const next = mode === "dark" || mode === "transparent" ? mode : "light";
    setPlatformAppearanceState(next);
    writeStorage(PLATFORM_APPEARANCE_KEY, next);
  }, []);

  const setDisplayCurrency = useCallback((code) => {
    const next = isSupportedDisplayCurrency(code) ? code : null;
    setDisplayCurrencyState(next);
    writeStorage(DISPLAY_CURRENCY_KEY, next);
  }, []);

  useEffect(() => {
    applyBrandTheme(PLATFORM_DEFAULT_THEME, {
      overrideAppearance: platformAppearance,
      backdropPhotoId: "cover",
    });
  }, [platformAppearance]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshHotels = useCallback(async () => {
    setLoadingHotels(true);
    try {
      const res = await authFetch("/api/hotels", { method: "GET" }, true);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.hotels) && data.hotels.length > 0) {
          setServerHotels(
            data.hotels.map((h) => normalizeHotel({ ...h, isCloud: true })),
          );
        }
      }
    } catch (err) {
      console.warn("Falling back to built-in hotel catalog:", err);
    } finally {
      setLoadingHotels(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    void refreshHotels();
  }, [authReady, user, refreshHotels]);

  const hotels = useMemo(() => {
    const map = new Map();
    const baseList = serverHotels.length > 0 ? serverHotels : BUILT_IN_HOTELS;
    for (const h of baseList) {
      const norm = normalizeHotel(h);
      map.set(norm.slug, norm);
    }
    for (const h of localHotels) {
      const norm = normalizeHotel({ ...h, isBuiltIn: false });
      map.set(norm.slug, norm);
    }
    return Array.from(map.values());
  }, [serverHotels, localHotels]);

  const signIn = useCallback(async () => {
    setAuthNotice("");
    try {
      const u = await signInWithGoogle();
      return u;
    } catch (err) {
      setAuthNotice(err?.message || "Google sign-in was cancelled.");
      return null;
    }
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
  }, []);

  const saveHotel = useCallback(
    async (draft, { mode = "auto" } = {}) => {
      const slug = slugifyHotelName(draft.slug || draft.name);
      const useServer =
        mode === "cloud" || (mode === "auto" && Boolean(user?.uid));

      if (useServer && user?.uid) {
        const res = await authFetch("/api/studio/hotels", {
          method: "POST",
          body: JSON.stringify(draft),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Unable to save hotel configuration.");
        }
        await refreshHotels();
        return { ok: true, slug: data.hotel?.slug || slug, storage: "cloud" };
      }

      const localRecord = normalizeHotel({
        ...draft,
        slug,
        ownerId: user?.uid || "local-owner",
        isCloud: false,
        isBuiltIn: false,
        updatedAtLocal: new Date().toISOString(),
      });
      setLocalHotels((prev) => {
        const next = [localRecord, ...prev.filter((x) => x.slug !== slug)];
        writeStorage(LOCAL_HOTELS_KEY, next);
        return next;
      });
      return { ok: true, slug, storage: "local" };
    },
    [user, refreshHotels],
  );

  const removeHotel = useCallback(
    async (hotel) => {
      if (hotel.isCloud && user?.uid) {
        const res = await authFetch(
          `/api/studio/hotels/${encodeURIComponent(hotel.slug)}`,
          { method: "DELETE" },
        );
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Unable to remove hotel.");
        }
        await refreshHotels();
      }
      setLocalHotels((prev) => {
        const next = prev.filter((x) => x.slug !== hotel.slug);
        writeStorage(LOCAL_HOTELS_KEY, next);
        return next;
      });
    },
    [user, refreshHotels],
  );

  const checkAvailability = useCallback(async (hotelSlug, checkIn, checkOut) => {
    if (!hotelSlug || !checkIn || !checkOut || checkOut <= checkIn) {
      return { unavailableRooms: [], blackoutDates: [] };
    }
    try {
      const res = await fetch(
        `/api/hotels/${encodeURIComponent(hotelSlug)}/availability?in=${encodeURIComponent(checkIn)}&out=${encodeURIComponent(checkOut)}`,
      );
      if (!res.ok) return { unavailableRooms: [], blackoutDates: [] };
      return await res.json();
    } catch {
      return { unavailableRooms: [], blackoutDates: [] };
    }
  }, []);

  const createBooking = useCallback(async (hotel, details) => {
    if (hotel.isCloud !== false) {
      const res = await authFetch(
        `/api/hotels/${encodeURIComponent(hotel.slug)}/bookings`,
        {
          method: "POST",
          body: JSON.stringify(details),
        },
        true,
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.error || "Unable to confirm reservation on selected dates.",
        );
      }
      const saved = {
        ...data.booking,
        hotelSlug: hotel.slug,
        savedToCloud: true,
      };
      setLocalBookings((prev) => {
        const next = [
          saved,
          ...prev.filter((b) => b.confirmationCode !== saved.confirmationCode),
        ].slice(0, 100);
        writeStorage(LOCAL_BOOKINGS_KEY, next);
        return next;
      });
      return saved;
    }

    // Local-only draft hotel fallback
    const confirmationCode = generateConfirmationCode(hotel.receiptPrefix);
    const invoiceNumber = generateInvoiceNumber(hotel.receiptPrefix);
    const isTempHold =
      details.bookingType === "temp_hold" && hotel.tempHoldEnabled !== false;
    const holdHours = isTempHold ? Number(hotel.defaultHoldHours) || 24 : 0;
    const holdExpiresAtIso = isTempHold
      ? computeHoldExpiry(holdHours).toISOString()
      : null;

    const localEntry = {
      id: Date.now(),
      hotelSlug: hotel.slug,
      tenantKey: hotel.tenantKey,
      confirmationCode,
      invoiceNumber,
      roomSlug: details.roomSlug,
      roomName: details.roomName,
      checkIn: details.checkIn,
      checkOut: details.checkOut,
      nights: Number(details.nights) || 1,
      adults: Number(details.adults) || 2,
      children: Number(details.children) || 0,
      currency: hotel.currency,
      roomSubtotal: Number(details.roomSubtotal) || 0,
      extrasSubtotal: Number(details.extrasSubtotal) || 0,
      discountAmount: Number(details.discountAmount) || 0,
      vatPct: Number(details.vatPct) || 0,
      vatAmount: Number(details.vatAmount) || 0,
      serviceFeePct: Number(details.serviceFeePct) || 0,
      serviceFeeAmount: Number(details.serviceFeeAmount) || 0,
      totalAmount: Math.max(0, Math.round(Number(details.totalAmount) || 0)),
      depositDue: Number(details.depositDue) || 0,
      balanceAtProperty: Number(details.balanceAtProperty) || 0,
      promoCode: (details.promoCode || "").toUpperCase().slice(0, 24),
      extras: (details.extras || []).slice(0, 10),
      guestName: String(details.guestName || "").trim().slice(0, 100),
      guestEmail: String(details.guestEmail || "").trim().toLowerCase().slice(0, 120),
      guestPhone: String(details.guestPhone || "").trim().slice(0, 40),
      notes: String(details.notes || "").trim().slice(0, 500),
      adminNotes: "",
      bookingType: isTempHold ? "temp_hold" : "confirmed",
      paymentStatus: "unpaid",
      holdHours,
      holdExpiresAtIso,
      holdExtendedCount: 0,
      holdExtendedHoursTotal: 0,
      status: isTempHold ? "pending_hold" : "confirmed",
      savedToCloud: false,
      createdAtIso: new Date().toISOString(),
    };
    setLocalBookings((prev) => {
      const next = [localEntry, ...prev].slice(0, 100);
      writeStorage(LOCAL_BOOKINGS_KEY, next);
      return next;
    });
    return localEntry;
  }, []);

  const lookupBooking = useCallback(
    async (hotelSlug, confirmationCode, guestEmail) => {
      const res = await fetch(
        `/api/hotels/${encodeURIComponent(hotelSlug)}/bookings/lookup`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ confirmationCode, guestEmail }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.booking) {
        return data.booking;
      }
      const code = String(confirmationCode || "").trim().toUpperCase();
      const email = String(guestEmail || "").trim().toLowerCase();
      const localMatch = localBookings.find(
        (b) =>
          b.hotelSlug === hotelSlug &&
          b.confirmationCode === code &&
          (b.guestEmail || "").toLowerCase() === email,
      );
      if (localMatch) return localMatch;
      throw new Error(
        data.error || "No reservation matched that confirmation code and email.",
      );
    },
    [localBookings],
  );

  const guestCancelBooking = useCallback(
    async (hotelSlug, confirmationCode, guestEmail) => {
      const res = await fetch(
        `/api/hotels/${encodeURIComponent(hotelSlug)}/bookings/cancel`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ confirmationCode, guestEmail }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Unable to cancel reservation.");
      }
      setLocalBookings((prev) => {
        const next = prev.map((b) =>
          b.confirmationCode === data.booking.confirmationCode
            ? { ...b, status: "cancelled", holdExpiresAtIso: null }
            : b,
        );
        writeStorage(LOCAL_BOOKINGS_KEY, next);
        return next;
      });
      return data.booking;
    },
    [],
  );

  const loadBookingsForHotel = useCallback(
    async (hotel) => {
      const now = Date.now();
      const localForHotel = localBookings
        .filter((b) => b.hotelSlug === hotel.slug)
        .map((b) => {
          if (
            b.status === "pending_hold" &&
            b.holdExpiresAtIso &&
            new Date(b.holdExpiresAtIso).getTime() <= now
          ) {
            return { ...b, status: "expired" };
          }
          return b;
        });

      const buildLocalSummary = (list) => {
        const active = list.filter(
          (b) => b.status !== "cancelled" && b.status !== "expired",
        );
        const revenue = active.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);
        const paidRevenue = active
          .filter((b) => b.paymentStatus === "paid" || b.paymentStatus === "deposit_paid")
          .reduce(
            (s, b) =>
              s +
              (b.paymentStatus === "paid"
                ? Number(b.totalAmount) || 0
                : Number(b.depositDue) || 0),
            0,
          );
        const vatCollected = active.reduce((s, b) => s + (Number(b.vatAmount) || 0), 0);
        const totalNights = active.reduce((s, b) => s + (Number(b.nights) || 1), 0);
        return {
          bookings: list,
          analytics: {
            totalBookings: list.length,
            activeCount: active.length,
            pendingHoldCount: list.filter((b) => b.status === "pending_hold").length,
            expiredCount: list.filter((b) => b.status === "expired").length,
            cancelledCount: list.filter((b) => b.status === "cancelled").length,
            revenue,
            paidRevenue,
            vatCollected,
            adr: totalNights > 0 ? Math.round(revenue / totalNights) : 0,
            avgNights: active.length ? Number((totalNights / active.length).toFixed(1)) : 0,
          },
          auditLogs: [],
        };
      };

      if (!user?.uid || hotel.isCloud === false) {
        return buildLocalSummary(localForHotel);
      }

      const res = await authFetch(
        `/api/studio/hotels/${encodeURIComponent(hotel.slug)}/bookings`,
        { method: "GET" },
      );
      if (!res.ok) {
        return buildLocalSummary(localForHotel);
      }
      return await res.json();
    },
    [user, localBookings],
  );

  const updateBookingDetails = useCallback(
    async (hotel, booking, patch) => {
      let updatedBooking = { ...booking, ...patch };
      if (booking.savedToCloud && user?.uid) {
        const res = await authFetch(
          `/api/studio/hotels/${encodeURIComponent(hotel.slug)}/bookings/${booking.id}`,
          {
            method: "PATCH",
            body: JSON.stringify(patch),
          },
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Unable to update booking.");
        }
        updatedBooking = data.booking;
      }
      setLocalBookings((prev) => {
        const next = prev.map((b) =>
          b.confirmationCode === booking.confirmationCode
            ? { ...b, ...updatedBooking }
            : b,
        );
        writeStorage(LOCAL_BOOKINGS_KEY, next);
        return next;
      });
      return updatedBooking;
    },
    [user],
  );

  const changeBookingStatus = useCallback(
    async (hotel, booking, nextStatus) => {
      return updateBookingDetails(hotel, booking, { status: nextStatus });
    },
    [updateBookingDetails],
  );

  const extendBookingHold = useCallback(
    async (hotel, booking, addHours, reason = "") => {
      if (booking.savedToCloud && user?.uid) {
        const res = await authFetch(
          `/api/studio/hotels/${encodeURIComponent(hotel.slug)}/bookings/${booking.id}/extend`,
          {
            method: "POST",
            body: JSON.stringify({ addHours, reason }),
          },
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Unable to extend temporary hold.");
        }
        setLocalBookings((prev) => {
          const next = prev.map((b) =>
            b.confirmationCode === booking.confirmationCode ? data.booking : b,
          );
          writeStorage(LOCAL_BOOKINGS_KEY, next);
          return next;
        });
        return data.booking;
      }

      // Local fallback extension
      const nextExp = computeExtendedHold(
        booking.holdExpiresAtIso || booking.holdExpiresAt,
        addHours,
      );
      const updated = {
        ...booking,
        status: "pending_hold",
        bookingType: "temp_hold",
        holdExpiresAtIso: nextExp.toISOString(),
        holdExtendedCount: (booking.holdExtendedCount || 0) + 1,
        holdExtendedHoursTotal:
          (booking.holdExtendedHoursTotal || 0) + Math.max(1, Number(addHours) || 6),
      };
      setLocalBookings((prev) => {
        const next = prev.map((b) =>
          b.confirmationCode === booking.confirmationCode ? updated : b,
        );
        writeStorage(LOCAL_BOOKINGS_KEY, next);
        return next;
      });
      return updated;
    },
    [user],
  );

  const sweepExpiredHolds = useCallback(
    async (hotel) => {
      if (hotel.isCloud !== false && user?.uid) {
        const res = await authFetch(
          `/api/studio/hotels/${encodeURIComponent(hotel.slug)}/bookings/sweep`,
          { method: "POST" },
        );
        if (res.ok) return await res.json();
      }
      return { expiredCount: 0 };
    },
    [user],
  );

  // =========================================================================
  // Multi-Tenant Hospitality Accounting & ERP (Cloud SQL + Local Preview)
  // =========================================================================
  const getLocalErpStore = useCallback((hotel, fiscalYear = 2026) => {
    const key = `${LOCAL_ACCOUNTING_PREFIX}${hotel.slug}.${fiscalYear}`;
    const existing = readStorage(key, null);
    if (existing && Array.isArray(existing.accounts) && existing.accounts.length > 0) {
      return existing;
    }
    const seeded = buildSeedAccountingBundle(hotel, fiscalYear);
    writeStorage(key, seeded);
    return seeded;
  }, []);

  const saveLocalErpStore = useCallback((hotel, fiscalYear, bundle) => {
    const key = `${LOCAL_ACCOUNTING_PREFIX}${hotel.slug}.${fiscalYear}`;
    writeStorage(key, bundle);
    return bundle;
  }, []);

  const loadAccounting = useCallback(
    async (hotel, fiscalYear = 2026) => {
      if (user?.uid && hotel.isCloud !== false) {
        try {
          const res = await authFetch(
            `/api/studio/hotels/${encodeURIComponent(hotel.slug)}/accounting?year=${fiscalYear}`,
            { method: "GET" },
          );
          if (res.ok) {
            const data = await res.json();
            return { ...data, storage: "cloud" };
          }
        } catch (err) {
          console.warn("Accounting cloud fetch fallback:", err);
        }
      }
      const local = getLocalErpStore(hotel, fiscalYear);
      return { ...local, storage: "local" };
    },
    [user, getLocalErpStore],
  );

  const saveAccountingSettings = useCallback(
    async (hotel, settingsPatch, fiscalYear = 2026) => {
      if (user?.uid && hotel.isCloud !== false) {
        const res = await authFetch(
          `/api/studio/hotels/${encodeURIComponent(hotel.slug)}/accounting/settings`,
          { method: "PUT", body: JSON.stringify(settingsPatch) },
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Unable to save accounting settings.");
        return data.settings;
      }
      const store = getLocalErpStore(hotel, fiscalYear);
      const next = sanitizeAccountingSettings({ ...store.settings, ...settingsPatch });
      saveLocalErpStore(hotel, fiscalYear, { ...store, settings: next });
      return next;
    },
    [user, getLocalErpStore, saveLocalErpStore],
  );

  const addLedgerAccount = useCallback(
    async (hotel, accountInput, fiscalYear = 2026) => {
      if (user?.uid && hotel.isCloud !== false) {
        const res = await authFetch(
          `/api/studio/hotels/${encodeURIComponent(hotel.slug)}/accounting/accounts`,
          { method: "POST", body: JSON.stringify(accountInput) },
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Unable to add ledger account.");
        return data.account;
      }
      const store = getLocalErpStore(hotel, fiscalYear);
      const code = String(accountInput.code || "").trim();
      if (!/^[0-9]{4,6}$/.test(code)) {
        throw new Error("Account code must be 4–6 digits.");
      }
      if (store.accounts.some((a) => a.code === code)) {
        throw new Error(`Account code ${code} already exists.`);
      }
      const nextAcc = {
        id: Date.now(),
        code,
        name: String(accountInput.name || "").trim(),
        nameAr: String(accountInput.nameAr || accountInput.name || "").trim(),
        category: accountInput.category || "expense",
        subType: accountInput.subType || "general",
        department: accountInput.department || "admin",
        isSystem: false,
        isActive: true,
      };
      const accounts = [...store.accounts, nextAcc].sort((a, b) =>
        a.code.localeCompare(b.code),
      );
      saveLocalErpStore(hotel, fiscalYear, { ...store, accounts });
      return nextAcc;
    },
    [user, getLocalErpStore, saveLocalErpStore],
  );

  const recordTransaction = useCallback(
    async (hotel, input, fiscalYear = 2026) => {
      if (user?.uid && hotel.isCloud !== false) {
        const res = await authFetch(
          `/api/studio/hotels/${encodeURIComponent(hotel.slug)}/accounting/transactions`,
          { method: "POST", body: JSON.stringify(input) },
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Unable to save financial transaction.");
        return data.transaction;
      }
      const store = getLocalErpStore(hotel, fiscalYear);
      const lockCheck = isDateInLockedPeriod(
        input.txDate,
        store.settings,
        store.periods,
      );
      if (lockCheck.locked) {
        throw new Error(lockCheck.reason || "Fiscal period is closed.");
      }
      const subtotal = Math.max(0, Math.round(Number(input.subtotal) || 0));
      const vatPct = Math.max(0, Math.min(30, Number(input.vatPct ?? hotel.vatPct ?? 15)));
      const vatAmount = Math.round((subtotal * vatPct) / 100);
      const totalAmount = subtotal + vatAmount;
      const kind = input.kind === "income" ? "income" : "expense";
      const threshold = Number(store.settings?.expenseApprovalThreshold || 0);
      let status = input.status || (kind === "income" ? "paid" : "paid");
      if (
        kind === "expense" &&
        threshold > 0 &&
        totalAmount > threshold &&
        status === "paid"
      ) {
        status = "pending_approval";
      }

      const id = Date.now();
      const txNumber = `${kind === "income" ? "INC" : "EXP"}-${fiscalYear}-${String(
        store.transactions.length + 1,
      ).padStart(4, "0")}`;

      let journalEntryId = null;
      const nextJournals = [...store.journalEntries];
      if (status === "paid" || status === "approved") {
        const lines = buildTransactionJournalLines({
          kind,
          accountCode: input.accountCode,
          paymentAccountCode: input.paymentAccountCode || "1010",
          department: input.department || "admin",
          subtotal,
          vatAmount,
          totalAmount,
          description: input.description,
        });
        const jeId = id + 1;
        journalEntryId = jeId;
        nextJournals.unshift({
          id: jeId,
          entryNumber: `JE-${fiscalYear}-${String(nextJournals.length + 1).padStart(4, "0")}`,
          entryDate: input.txDate,
          fiscalYear: Number(input.txDate.slice(0, 4)) || fiscalYear,
          sourceType: kind,
          sourceId: txNumber,
          reference: input.reference || txNumber,
          description: `${input.counterparty} — ${input.description}`,
          descriptionAr: `${input.counterparty} — ${input.description}`,
          status: "posted",
          lines,
          totalDebit: totalAmount,
          totalCredit: totalAmount,
          createdByEmail: user?.email || "controller@hotelbooking.app",
        });
      }

      const nextTx = {
        id,
        txNumber,
        kind,
        txDate: input.txDate,
        dueDate: input.dueDate || input.txDate,
        fiscalYear: Number(input.txDate.slice(0, 4)) || fiscalYear,
        accountCode: input.accountCode,
        paymentAccountCode: input.paymentAccountCode || "1010",
        department: input.department || "admin",
        counterparty: String(input.counterparty || "").trim(),
        description: String(input.description || "").trim(),
        reference: String(input.reference || "").trim(),
        currency: hotel.currency || "SAR",
        subtotal,
        vatPct,
        vatAmount,
        totalAmount,
        paymentMethod: input.paymentMethod || "bank_transfer",
        status,
        reconciled: false,
        journalEntryId,
        notes: String(input.notes || "").trim(),
      };
      saveLocalErpStore(hotel, fiscalYear, {
        ...store,
        transactions: [nextTx, ...store.transactions],
        journalEntries: nextJournals,
      });
      return nextTx;
    },
    [user, getLocalErpStore, saveLocalErpStore],
  );

  const updateTransaction = useCallback(
    async (hotel, txId, patch, fiscalYear = 2026) => {
      if (user?.uid && hotel.isCloud !== false) {
        const res = await authFetch(
          `/api/studio/hotels/${encodeURIComponent(hotel.slug)}/accounting/transactions/${txId}`,
          { method: "PATCH", body: JSON.stringify(patch) },
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Unable to update transaction.");
        return data.transaction;
      }
      const store = getLocalErpStore(hotel, fiscalYear);
      const target = store.transactions.find((t) => t.id === txId);
      if (!target) throw new Error("Transaction not found.");
      const nextStatus = patch.status || target.status;
      let journalEntryId = target.journalEntryId || null;
      let nextJournals = [...store.journalEntries];

      if (nextStatus === "voided" && journalEntryId) {
        nextJournals = nextJournals.map((j) =>
          j.id === journalEntryId ? { ...j, status: "voided" } : j,
        );
      } else if ((nextStatus === "approved" || nextStatus === "paid") && !journalEntryId) {
        const lines = buildTransactionJournalLines({
          kind: target.kind,
          accountCode: target.accountCode,
          paymentAccountCode: target.paymentAccountCode || "1010",
          department: target.department || "admin",
          subtotal: target.subtotal,
          vatAmount: target.vatAmount,
          totalAmount: target.totalAmount,
          description: target.description,
        });
        const jeId = Date.now();
        journalEntryId = jeId;
        nextJournals.unshift({
          id: jeId,
          entryNumber: `JE-${fiscalYear}-${String(nextJournals.length + 1).padStart(4, "0")}`,
          entryDate: target.txDate,
          fiscalYear: target.fiscalYear,
          sourceType: target.kind,
          sourceId: target.txNumber,
          reference: target.reference || target.txNumber,
          description: `${target.counterparty} — ${target.description}`,
          descriptionAr: `${target.counterparty} — ${target.description}`,
          status: "posted",
          lines,
          totalDebit: target.totalAmount,
          totalCredit: target.totalAmount,
          createdByEmail: user?.email || "controller@hotelbooking.app",
        });
      }

      const updatedTx = {
        ...target,
        ...patch,
        status: nextStatus,
        journalEntryId,
      };
      const nextTxs = store.transactions.map((t) => (t.id === txId ? updatedTx : t));
      saveLocalErpStore(hotel, fiscalYear, {
        ...store,
        transactions: nextTxs,
        journalEntries: nextJournals,
      });
      return updatedTx;
    },
    [user, getLocalErpStore, saveLocalErpStore],
  );

  const postManualJournal = useCallback(
    async (hotel, input, fiscalYear = 2026) => {
      if (user?.uid && hotel.isCloud !== false) {
        const res = await authFetch(
          `/api/studio/hotels/${encodeURIComponent(hotel.slug)}/accounting/journals`,
          { method: "POST", body: JSON.stringify(input) },
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Unable to post journal entry.");
        return data.entry;
      }
      const store = getLocalErpStore(hotel, fiscalYear);
      const lockCheck = isDateInLockedPeriod(
        input.entryDate,
        store.settings,
        store.periods,
      );
      if (lockCheck.locked) {
        throw new Error(lockCheck.reason || "Fiscal period is closed.");
      }
      const check = validateJournalLines(input.lines || []);
      if (!check.valid) throw new Error(check.error || "Journal entry is out of balance.");
      const entry = {
        id: Date.now(),
        entryNumber: `JE-${fiscalYear}-${String(store.journalEntries.length + 1).padStart(4, "0")}`,
        entryDate: input.entryDate,
        fiscalYear: Number(input.entryDate.slice(0, 4)) || fiscalYear,
        sourceType: "manual",
        sourceId: "manual",
        reference: String(input.reference || "").trim(),
        description: String(input.description || "").trim(),
        descriptionAr: String(input.descriptionAr || input.description || "").trim(),
        status: "posted",
        lines: check.cleanLines,
        totalDebit: check.totalDebit,
        totalCredit: check.totalCredit,
        createdByEmail: user?.email || "controller@hotelbooking.app",
      };
      saveLocalErpStore(hotel, fiscalYear, {
        ...store,
        journalEntries: [entry, ...store.journalEntries],
      });
      return entry;
    },
    [user, getLocalErpStore, saveLocalErpStore],
  );

  const voidJournal = useCallback(
    async (hotel, journalId, fiscalYear = 2026) => {
      if (user?.uid && hotel.isCloud !== false) {
        const res = await authFetch(
          `/api/studio/hotels/${encodeURIComponent(hotel.slug)}/accounting/journals/${journalId}/void`,
          { method: "POST" },
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Unable to void journal entry.");
        return data.entry;
      }
      const store = getLocalErpStore(hotel, fiscalYear);
      const nextJournals = store.journalEntries.map((j) =>
        j.id === journalId ? { ...j, status: "voided" } : j,
      );
      saveLocalErpStore(hotel, fiscalYear, {
        ...store,
        journalEntries: nextJournals,
      });
      return nextJournals.find((j) => j.id === journalId);
    },
    [user, getLocalErpStore, saveLocalErpStore],
  );

  const saveAnnualBudgets = useCallback(
    async (hotel, fiscalYear, items) => {
      if (user?.uid && hotel.isCloud !== false) {
        const res = await authFetch(
          `/api/studio/hotels/${encodeURIComponent(hotel.slug)}/accounting/budgets`,
          { method: "PUT", body: JSON.stringify({ fiscalYear, items }) },
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Unable to save annual budgets.");
        return data.budgets;
      }
      const store = getLocalErpStore(hotel, fiscalYear);
      const normalized = (items || []).map((item, idx) => {
        const plan =
          Array.isArray(item.monthlyPlan) && item.monthlyPlan.length === 12
            ? item.monthlyPlan.map((n) => Math.max(0, Math.round(Number(n) || 0)))
            : distributeAnnualBudget(Number(item.annualTarget) || 0, "even");
        return {
          id: item.id || idx + 1,
          fiscalYear,
          accountCode: item.accountCode,
          department: item.department || "admin",
          kind: item.kind === "revenue" ? "revenue" : "expense",
          annualTarget: plan.reduce((s, n) => s + n, 0),
          monthlyPlan: plan,
          notes: item.notes || "",
        };
      });
      saveLocalErpStore(hotel, fiscalYear, { ...store, budgets: normalized });
      return normalized;
    },
    [user, getLocalErpStore, saveLocalErpStore],
  );

  const toggleFiscalPeriod = useCallback(
    async (hotel, fiscalYear, month, status) => {
      if (user?.uid && hotel.isCloud !== false) {
        const res = await authFetch(
          `/api/studio/hotels/${encodeURIComponent(hotel.slug)}/accounting/periods/toggle`,
          { method: "POST", body: JSON.stringify({ fiscalYear, month, status }) },
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Unable to toggle fiscal period.");
        return data.period;
      }
      const store = getLocalErpStore(hotel, fiscalYear);
      const nextPeriods = store.periods.map((p) =>
        p.month === month
          ? {
              ...p,
              status,
              closedAt: status === "closed" ? new Date().toISOString() : null,
            }
          : p,
      );
      saveLocalErpStore(hotel, fiscalYear, { ...store, periods: nextPeriods });
      return nextPeriods.find((p) => p.month === month);
    },
    [user, getLocalErpStore, saveLocalErpStore],
  );

  const syncHotelBookingsToLedger = useCallback(
    async (hotel, fiscalYear = 2026) => {
      if (user?.uid && hotel.isCloud !== false) {
        const res = await authFetch(
          `/api/studio/hotels/${encodeURIComponent(hotel.slug)}/accounting/sync-bookings`,
          { method: "POST" },
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Unable to sync bookings to ledger.");
        return data;
      }
      const store = getLocalErpStore(hotel, fiscalYear);
      const existingRefs = new Set(
        store.journalEntries.map((j) => j.reference).filter(Boolean),
      );
      const candidates = localBookings.filter(
        (b) =>
          b.hotelSlug === hotel.slug &&
          b.status !== "cancelled" &&
          b.status !== "expired" &&
          !existingRefs.has(b.confirmationCode),
      );
      let synced = 0;
      const nextJournals = [...store.journalEntries];
      const nextTxs = [...store.transactions];
      for (const b of candidates) {
        const lines = buildBookingJournalLines({
          confirmationCode: b.confirmationCode,
          roomSubtotal: b.roomSubtotal,
          extrasSubtotal: b.extrasSubtotal,
          discountAmount: b.discountAmount,
          serviceFeeAmount: b.serviceFeeAmount,
          vatAmount: b.vatAmount,
          totalAmount: b.totalAmount,
          paymentStatus: b.paymentStatus,
        });
        const total = Math.max(0, Math.round(Number(b.totalAmount) || 0));
        if (total <= 0) continue;
        const jeId = Date.now() + synced;
        const txDate = String(b.checkIn || `${fiscalYear}-06-15`).slice(0, 10);
        nextJournals.unshift({
          id: jeId,
          entryNumber: `JE-${fiscalYear}-${String(nextJournals.length + 1).padStart(4, "0")}`,
          entryDate: txDate,
          fiscalYear: Number(txDate.slice(0, 4)) || fiscalYear,
          sourceType: "booking_auto",
          sourceId: String(b.id || b.confirmationCode),
          reference: b.confirmationCode,
          description: `Booking ${b.confirmationCode} — ${b.guestName} (${b.roomName})`,
          descriptionAr: `حجز ${b.confirmationCode} — ${b.guestName} (${b.roomName})`,
          status: "posted",
          lines,
          totalDebit: total,
          totalCredit: total,
          createdByEmail: "system@hotelbooking.app",
        });
        nextTxs.unshift({
          id: jeId + 1000,
          txNumber: `INC-${fiscalYear}-${String(nextTxs.length + 1).padStart(4, "0")}`,
          kind: "income",
          txDate,
          dueDate: txDate,
          fiscalYear: Number(txDate.slice(0, 4)) || fiscalYear,
          accountCode: "4000",
          paymentAccountCode: b.paymentStatus === "paid" ? "1010" : "1100",
          department: "rooms",
          counterparty: b.guestName || "Hotel Guest",
          description: `Stay ${b.roomName} (${b.checkIn} → ${b.checkOut})`,
          reference: b.confirmationCode,
          currency: b.currency || hotel.currency || "SAR",
          subtotal: Math.max(0, total - (Number(b.vatAmount) || 0)),
          vatPct: Number(b.vatPct) || 0,
          vatAmount: Number(b.vatAmount) || 0,
          totalAmount: total,
          paymentMethod: "card",
          status: b.paymentStatus === "paid" ? "paid" : "approved",
          reconciled: false,
          journalEntryId: jeId,
          bookingId: b.id || null,
        });
        synced++;
      }
      if (synced > 0) {
        saveLocalErpStore(hotel, fiscalYear, {
          ...store,
          transactions: nextTxs,
          journalEntries: nextJournals,
        });
      }
      return { syncedCount: synced };
    },
    [user, localBookings, getLocalErpStore, saveLocalErpStore],
  );

  const value = useMemo(
    () => ({
      user,
      authReady,
      authNotice,
      signIn,
      signOut,
      hotels,
      loadingHotels,
      saveHotel,
      removeHotel,
      checkAvailability,
      createBooking,
      lookupBooking,
      guestCancelBooking,
      loadBookingsForHotel,
      changeBookingStatus,
      updateBookingDetails,
      extendBookingHold,
      sweepExpiredHolds,
      loadAccounting,
      saveAccountingSettings,
      addLedgerAccount,
      recordTransaction,
      updateTransaction,
      postManualJournal,
      voidJournal,
      saveAnnualBudgets,
      toggleFiscalPeriod,
      syncHotelBookingsToLedger,
      localBookings,
      refreshHotels,
      platformAppearance,
      setPlatformAppearance,
      displayCurrency,
      setDisplayCurrency,
    }),
    [
      user,
      authReady,
      authNotice,
      signIn,
      signOut,
      hotels,
      loadingHotels,
      saveHotel,
      removeHotel,
      checkAvailability,
      createBooking,
      lookupBooking,
      guestCancelBooking,
      loadBookingsForHotel,
      changeBookingStatus,
      updateBookingDetails,
      extendBookingHold,
      sweepExpiredHolds,
      loadAccounting,
      saveAccountingSettings,
      addLedgerAccount,
      recordTransaction,
      updateTransaction,
      postManualJournal,
      voidJournal,
      saveAnnualBudgets,
      toggleFiscalPeriod,
      syncHotelBookingsToLedger,
      localBookings,
      refreshHotels,
      platformAppearance,
      setPlatformAppearance,
      displayCurrency,
      setDisplayCurrency,
    ],
  );

  const themeCtrl = useMemo(
    () => ({
      appearance: platformAppearance,
      setAppearance: setPlatformAppearance,
    }),
    [platformAppearance, setPlatformAppearance],
  );

  return (
    <PlatformCtx.Provider value={value}>
      <ThemeControlCtx.Provider value={themeCtrl}>
        {children}
      </ThemeControlCtx.Provider>
    </PlatformCtx.Provider>
  );
}

export function usePlatform() {
  return useContext(PlatformCtx);
}

export function useThemeControl() {
  return useContext(ThemeControlCtx);
}

export function HotelScopeProvider({ hotel, children }) {
  const platform = usePlatform();
  const defaultAppearance = hotel?.theme?.appearance || "light";
  const [guestOverride, setGuestOverride] = useState(null);

  useEffect(() => {
    setGuestOverride(null);
  }, [hotel?.slug, defaultAppearance]);

  const effectiveAppearance =
    hotel?.theme?.allowGuestThemeSwitch !== false && guestOverride
      ? guestOverride
      : defaultAppearance;

  useEffect(() => {
    applyBrandTheme(hotel?.theme || PLATFORM_DEFAULT_THEME, {
      overrideAppearance: effectiveAppearance,
      backdropPhotoId: hotel?.heroPhotoId || "cover",
    });
    return () =>
      applyBrandTheme(PLATFORM_DEFAULT_THEME, {
        overrideAppearance: platform?.platformAppearance || "light",
        backdropPhotoId: "cover",
      });
  }, [hotel, effectiveAppearance, platform?.platformAppearance]);

  const themeCtrl = useMemo(
    () => ({
      appearance: effectiveAppearance,
      setAppearance: (mode) => {
        if (hotel?.theme?.allowGuestThemeSwitch === false) return;
        setGuestOverride(mode);
      },
    }),
    [effectiveAppearance, hotel?.theme?.allowGuestThemeSwitch],
  );

  return (
    <ActiveHotelCtx.Provider value={hotel}>
      <ThemeControlCtx.Provider value={themeCtrl}>
        {children}
      </ThemeControlCtx.Provider>
    </ActiveHotelCtx.Provider>
  );
}

export function useActiveHotel() {
  const ctx = useContext(ActiveHotelCtx);
  const platform = usePlatform();
  return ctx || platform?.hotels?.[0] || normalizeHotel(BUILT_IN_HOTELS[0]);
}
