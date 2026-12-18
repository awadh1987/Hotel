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
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
} from "firebase/firestore";
import {
  auth,
  db,
  OperationType,
  handleFirestoreError,
  signInWithGoogle,
  signOutUser,
} from "./firebase";
import {
  PLATFORM_DEFAULT_THEME,
  sanitizeHotelPayload,
  generateConfirmationCode,
  slugifyHotelName,
} from "./hotelEngine";
import { BUILT_IN_HOTELS, normalizeHotel } from "./hotelsCatalog";

const LOCAL_HOTELS_KEY = "hotelbooking.customHotels.v1";
const LOCAL_BOOKINGS_KEY = "hotelbooking.bookings.v1";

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
          <span className="label">Hotel Booking · Notice</span>
          <h1>Something went wrong</h1>
          <p>
            An unexpected interruption occurred while syncing data. Reload the
            page or return to the property directory.
          </p>
          <button
            type="button"
            className="label action solid"
            onClick={() => {
              this.setState({ error: null });
              window.location.href = "/";
            }}
          >
            Return to Hotel Booking
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const PlatformCtx = createContext(null);
const ActiveHotelCtx = createContext(null);

export function applyBrandTheme(theme = PLATFORM_DEFAULT_THEME) {
  const t = theme || PLATFORM_DEFAULT_THEME;
  const root = document.documentElement;
  root.style.setProperty("--paper", t.paper || PLATFORM_DEFAULT_THEME.paper);
  root.style.setProperty("--ink", t.ink || PLATFORM_DEFAULT_THEME.ink);
  root.style.setProperty("--sea", t.sea || PLATFORM_DEFAULT_THEME.sea);
  root.style.setProperty("--olive", t.olive || PLATFORM_DEFAULT_THEME.olive);
  root.style.setProperty(
    "--vermilion",
    t.vermilion || PLATFORM_DEFAULT_THEME.vermilion,
  );
  // Compute soft hairline from ink
  root.style.setProperty("--line", (t.ink || "#182226") + "26");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", t.paper || PLATFORM_DEFAULT_THEME.paper);
}

export function PlatformProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudHotels, setCloudHotels] = useState([]);
  const [localHotels, setLocalHotels] = useState(() =>
    readStorage(LOCAL_HOTELS_KEY, []),
  );
  const [localBookings, setLocalBookings] = useState(() =>
    readStorage(LOCAL_BOOKINGS_KEY, []),
  );
  const [loadingHotels, setLoadingHotels] = useState(true);
  const [authNotice, setAuthNotice] = useState("");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshCloudHotels = useCallback(async (currentUser) => {
    setLoadingHotels(true);
    try {
      const merged = new Map();
      // 1. Fetch publicly published cloud hotels
      try {
        const pubQuery = query(
          collection(db, "hotels"),
          where("published", "==", true),
          limit(40),
        );
        const snap = await getDocs(pubQuery);
        snap.forEach((docSnap) => {
          merged.set(docSnap.id, {
            ...docSnap.data(),
            slug: docSnap.id,
            isCloud: true,
          });
        });
      } catch (err) {
        console.warn("Published hotels query skipped:", err?.message || err);
      }

      // 2. If signed in, also fetch the hotelier's own draft/published hotels
      if (currentUser?.uid) {
        try {
          const ownQuery = query(
            collection(db, "hotels"),
            where("ownerId", "==", currentUser.uid),
            limit(40),
          );
          const ownSnap = await getDocs(ownQuery);
          ownSnap.forEach((docSnap) => {
            merged.set(docSnap.id, {
              ...docSnap.data(),
              slug: docSnap.id,
              isCloud: true,
            });
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, "hotels");
        }
      }

      setCloudHotels(Array.from(merged.values()));
    } catch (err) {
      console.error("Failed loading cloud hotels:", err);
    } finally {
      setLoadingHotels(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    void refreshCloudHotels(user);
  }, [authReady, user, refreshCloudHotels]);

  // Merge Built-In -> Local Drafts -> Cloud Firestore (Cloud wins on slug collision; local wins over built-in for live preview edits)
  const hotels = useMemo(() => {
    const map = new Map();
    for (const h of BUILT_IN_HOTELS) {
      map.set(h.slug, normalizeHotel(h));
    }
    for (const h of localHotels) {
      const norm = normalizeHotel({ ...h, isBuiltIn: false });
      map.set(norm.slug, norm);
    }
    for (const h of cloudHotels) {
      const norm = normalizeHotel({ ...h, isBuiltIn: false, isCloud: true });
      map.set(norm.slug, norm);
    }
    return Array.from(map.values());
  }, [cloudHotels, localHotels]);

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
      const useCloud =
        mode === "cloud" || (mode === "auto" && Boolean(user?.uid));

      if (useCloud && user?.uid) {
        const existingCloud = cloudHotels.find((h) => h.slug === slug);
        const path = "hotels/" + slug;
        try {
          if (existingCloud && existingCloud.ownerId === user.uid) {
            const payload = sanitizeHotelPayload(draft, user.uid, {
              createdAt: existingCloud.createdAt || serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            // Preserve original createdAt cleanly on update
            const { createdAt: _c, ownerId: _o, slug: _s, ...updatable } = payload;
            await updateDoc(doc(db, "hotels", slug), {
              ...updatable,
              updatedAt: serverTimestamp(),
            });
          } else {
            const payload = sanitizeHotelPayload(draft, user.uid, {
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            await setDoc(doc(db, "hotels", slug), payload);
          }
          await refreshCloudHotels(user);
          return { ok: true, slug, storage: "cloud" };
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }

      // Local browser workspace persistence for immediate unauthenticated setup & preview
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
    [user, cloudHotels, refreshCloudHotels],
  );

  const removeHotel = useCallback(
    async (hotel) => {
      if (hotel.isCloud && user?.uid && hotel.ownerId === user.uid) {
        const path = "hotels/" + hotel.slug;
        try {
          await deleteDoc(doc(db, "hotels", hotel.slug));
          await refreshCloudHotels(user);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      setLocalHotels((prev) => {
        const next = prev.filter((x) => x.slug !== hotel.slug);
        writeStorage(LOCAL_HOTELS_KEY, next);
        return next;
      });
    },
    [user, refreshCloudHotels],
  );

  const createBooking = useCallback(
    async (hotel, details) => {
      const confirmationCode = generateConfirmationCode(hotel.receiptPrefix);
      const bookingId =
        "bk-" +
        Date.now().toString(36) +
        "-" +
        Math.random().toString(36).slice(2, 7);

      const cleanRecord = {
        id: bookingId,
        hotelId: hotel.slug,
        hotelName: hotel.name,
        hotelOwnerId: hotel.ownerId || "built-in",
        guestUid: user?.uid || "guest-preview",
        confirmationCode,
        roomSlug: details.roomSlug,
        roomName: details.roomName,
        checkIn: details.checkIn,
        checkOut: details.checkOut,
        nights: Number(details.nights) || 1,
        adults: Number(details.adults) || 2,
        children: Number(details.children) || 0,
        currency: hotel.currency,
        totalAmount: Math.max(0, Math.round(Number(details.totalAmount) || 0)),
        promoCode: (details.promoCode || "").toUpperCase().slice(0, 24),
        extras: (details.extras || []).slice(0, 10),
        guestName: String(details.guestName || "").trim().slice(0, 100),
        guestEmail: String(details.guestEmail || "").trim().slice(0, 120),
        guestPhone: String(details.guestPhone || "").trim().slice(0, 40),
        notes: String(details.notes || "").trim().slice(0, 500),
        status: "confirmed",
      };

      // Write to Cloud Firestore when guest is signed in AND hotel is persisted in Firestore
      let savedToCloud = false;
      if (user?.uid && hotel.isCloud) {
        const path = `hotels/${hotel.slug}/bookings/${bookingId}`;
        try {
          const { id: _id, hotelName: _hn, ...firestoreFields } = cleanRecord;
          await setDoc(doc(db, "hotels", hotel.slug, "bookings", bookingId), {
            ...firestoreFields,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          savedToCloud = true;
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }

      const localEntry = {
        ...cleanRecord,
        savedToCloud,
        createdAtIso: new Date().toISOString(),
      };
      setLocalBookings((prev) => {
        const next = [localEntry, ...prev].slice(0, 100);
        writeStorage(LOCAL_BOOKINGS_KEY, next);
        return next;
      });
      return localEntry;
    },
    [user],
  );

  const loadBookingsForHotel = useCallback(
    async (hotel) => {
      const localForHotel = localBookings.filter((b) => b.hotelId === hotel.slug);
      if (!user?.uid || !hotel.isCloud) {
        return localForHotel;
      }
      const path = `hotels/${hotel.slug}/bookings`;
      try {
        const isOwner = hotel.ownerId === user.uid;
        const q = query(
          collection(db, "hotels", hotel.slug, "bookings"),
          where(isOwner ? "hotelOwnerId" : "guestUid", "==", user.uid),
          limit(50),
        );
        const snap = await getDocs(q);
        const cloudList = [];
        snap.forEach((d) => {
          const data = d.data();
          cloudList.push({
            id: d.id,
            ...data,
            savedToCloud: true,
            createdAtIso:
              data.createdAt?.toDate?.()?.toISOString?.() ||
              new Date().toISOString(),
          });
        });
        // Merge by confirmationCode (cloud authoritative)
        const byCode = new Map();
        for (const item of localForHotel) byCode.set(item.confirmationCode, item);
        for (const item of cloudList) byCode.set(item.confirmationCode, item);
        return Array.from(byCode.values()).sort((a, b) =>
          (b.createdAtIso || "").localeCompare(a.createdAtIso || ""),
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    },
    [user, localBookings],
  );

  const changeBookingStatus = useCallback(
    async (hotel, booking, nextStatus) => {
      if (booking.savedToCloud && user?.uid && hotel.isCloud) {
        const path = `hotels/${hotel.slug}/bookings/${booking.id}`;
        try {
          await updateDoc(doc(db, "hotels", hotel.slug, "bookings", booking.id), {
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
      setLocalBookings((prev) => {
        const next = prev.map((b) =>
          b.id === booking.id ? { ...b, status: nextStatus } : b,
        );
        writeStorage(LOCAL_BOOKINGS_KEY, next);
        return next;
      });
    },
    [user],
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
      createBooking,
      loadBookingsForHotel,
      changeBookingStatus,
      localBookings,
      refreshCloudHotels: () => refreshCloudHotels(user),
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
      createBooking,
      loadBookingsForHotel,
      changeBookingStatus,
      localBookings,
      refreshCloudHotels,
    ],
  );

  return <PlatformCtx.Provider value={value}>{children}</PlatformCtx.Provider>;
}

export function usePlatform() {
  return useContext(PlatformCtx);
}

export function HotelScopeProvider({ hotel, children }) {
  useEffect(() => {
    applyBrandTheme(hotel?.theme || PLATFORM_DEFAULT_THEME);
    return () => applyBrandTheme(PLATFORM_DEFAULT_THEME);
  }, [hotel]);

  return (
    <ActiveHotelCtx.Provider value={hotel}>{children}</ActiveHotelCtx.Provider>
  );
}

export function useActiveHotel() {
  const ctx = useContext(ActiveHotelCtx);
  const platform = usePlatform();
  return ctx || platform?.hotels?.[0] || normalizeHotel(BUILT_IN_HOTELS[0]);
}
