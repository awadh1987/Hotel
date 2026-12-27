import { and, desc, eq, gt, isNotNull, lt, lte, ne, notInArray, or } from 'drizzle-orm';
import { db } from './index.ts';
import {
  tenantAuditLogs,
  tenantBookings,
  tenants,
  users,
} from './schema.ts';
import { BUILT_IN_HOTELS, normalizeHotel } from '../hotelsCatalog.js';
import {
  canExtendBookingHold,
  computeExtendedHold,
  computeHoldExpiry,
  computeHotelStay,
  generateConfirmationCode,
  generateInvoiceNumber,
  sanitizeHotelPayload,
  slugifyHotelName,
  todayInTimezone,
  validateHotelDraft,
  type HotelRecord,
} from '../hotelEngine.ts';

const ADMIN_EMAILS = new Set(['awadh.a.1987@gmail.com']);

let seededOnce = false;

export function isPlatformAdmin(email?: string | null): boolean {
  return Boolean(email && ADMIN_EMAILS.has(email.toLowerCase()));
}

function hasStaffAdminEmail(
  rawTenant: typeof tenants.$inferSelect,
  email?: string | null,
): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  const list = Array.isArray(rawTenant.hotelAdminEmails)
    ? (rawTenant.hotelAdminEmails as string[])
    : [];
  return list.some((item) => String(item || '').trim().toLowerCase() === clean);
}

export function canManageTenant(
  rawTenant: typeof tenants.$inferSelect,
  actorUid?: string | null,
  actorEmail?: string | null,
): boolean {
  if (isPlatformAdmin(actorEmail)) return true;
  if (actorUid && rawTenant.ownerId === actorUid) return true;
  if (hasStaffAdminEmail(rawTenant, actorEmail)) return true;
  return false;
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName = '',
) {
  try {
    const role = isPlatformAdmin(email) ? 'admin' : 'hotelier';
    const result = await db
      .insert(users)
      .values({ uid, email, displayName, role })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, displayName, role, updatedAt: new Date() },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Unable to synchronize user account.', { cause: error });
  }
}

export async function ensureSeedTenants(): Promise<void> {
  if (seededOnce) return;
  try {
    const existing = await db.select().from(tenants);
    if (existing.length > 0) {
      // Backfill new showcase theme/landing/timer defaults for built-in hotels whose landingConfig is empty
      const bySlug = new Map(existing.map((r) => [r.slug, r]));
      for (const raw of BUILT_IN_HOTELS) {
        const current = bySlug.get(raw.slug);
        if (!current) {
          const clean = sanitizeHotelPayload(
            raw as unknown as HotelRecord,
            raw.ownerId,
          );
          await db
            .insert(tenants)
            .values({
              ...clean,
              isBuiltIn: true,
              isFlagshipPanorama: Boolean(raw.isFlagshipPanorama),
            })
            .onConflictDoNothing({ target: tenants.slug });
          continue;
        }
        const currentLanding = current.landingConfig as Record<string, unknown> | null;
        if (!currentLanding || Object.keys(currentLanding).length === 0) {
          const clean = sanitizeHotelPayload(
            raw as unknown as HotelRecord,
            current.ownerId,
          );
          await db
            .update(tenants)
            .set({
              theme: clean.theme,
              landingConfig: clean.landingConfig,
              tempHoldEnabled: clean.tempHoldEnabled,
              defaultHoldHours: clean.defaultHoldHours,
              maxHoldExtensions: clean.maxHoldExtensions,
              autoCancelExpiredHolds: clean.autoCancelExpiredHolds,
              updatedAt: new Date(),
            })
            .where(eq(tenants.id, current.id));
        }
      }
      seededOnce = true;
      return;
    }

    for (const raw of BUILT_IN_HOTELS) {
      const clean = sanitizeHotelPayload(
        raw as unknown as HotelRecord,
        raw.ownerId,
      );
      await db
        .insert(tenants)
        .values({
          ...clean,
          isBuiltIn: true,
          isFlagshipPanorama: Boolean(raw.isFlagshipPanorama),
        })
        .onConflictDoNothing({ target: tenants.slug });
    }
    seededOnce = true;
  } catch (error) {
    console.error('Seed tenants error:', error);
    throw new Error('Unable to initialize hotel catalog.', { cause: error });
  }
}

function mapTenantRow(
  row: typeof tenants.$inferSelect,
  includePrivate = false,
) {
  return normalizeHotel({
    id: row.id,
    tenantKey: row.tenantKey,
    dbSchemaName: row.dbSchemaName,
    isolationTier: row.isolationTier,
    isolatedLanding: row.isolatedLanding,
    customDomain: row.customDomain,
    customDomainVerified: row.customDomainVerified,
    defaultLang: row.defaultLang,
    slug: row.slug,
    ownerId: row.ownerId,
    name: row.name,
    nameAr: row.nameAr,
    tagline: row.tagline,
    taglineAr: row.taglineAr,
    location: row.location,
    locationAr: row.locationAr,
    region: row.region,
    regionAr: row.regionAr,
    story: row.story,
    storyAr: row.storyAr,
    founded: row.founded,
    receiptPrefix: row.receiptPrefix,
    currency: row.currency,
    timezone: row.timezone,
    contactEmail: row.contactEmail,
    contactPhone: row.contactPhone,
    whatsappNumber: row.whatsappNumber,
    checkInTime: row.checkInTime,
    checkOutTime: row.checkOutTime,
    weekendSurchargePct: row.weekendSurchargePct,
    peakSurchargePct: row.peakSurchargePct,
    vatPct: row.vatPct,
    serviceFeePct: row.serviceFeePct,
    depositPct: row.depositPct,
    freeCancellationHours: row.freeCancellationHours,
    tempHoldEnabled: row.tempHoldEnabled,
    defaultHoldHours: row.defaultHoldHours,
    maxHoldExtensions: row.maxHoldExtensions,
    autoCancelExpiredHolds: row.autoCancelExpiredHolds,
    landingConfig: row.landingConfig,
    hotelAdminEmails: includePrivate ? row.hotelAdminEmails : [],
    theme: row.theme,
    heroPhotoId: row.heroPhotoId,
    rooms: row.rooms,
    experiences: row.experiences,
    offers: row.offers,
    promoCodes: row.promoCodes,
    blackoutDates: row.blackoutDates,
    faq: row.faq,
    published: row.published,
    isBuiltIn: row.isBuiltIn,
    isFlagshipPanorama: row.isFlagshipPanorama,
    isCloud: true,
  });
}

function serializeBooking(
  row: typeof tenantBookings.$inferSelect,
  includeAdminFields = false,
) {
  const base = {
    ...row,
    savedToCloud: true,
    createdAtIso: row.createdAt.toISOString(),
    holdExpiresAtIso: row.holdExpiresAt ? row.holdExpiresAt.toISOString() : null,
  };
  if (!includeAdminFields) {
    const { adminNotes: _omit, ...publicCopy } = base;
    return publicCopy;
  }
  return base;
}

export async function expireStaleTenantHolds(
  tenantId?: number,
  tenantKey?: string,
): Promise<number> {
  try {
    const now = new Date();
    const conditions = [
      eq(tenantBookings.status, 'pending_hold'),
      isNotNull(tenantBookings.holdExpiresAt),
      lte(tenantBookings.holdExpiresAt, now),
    ];

    if (tenantId && tenantKey) {
      const [tenantRow] = await db
        .select({ autoCancelExpiredHolds: tenants.autoCancelExpiredHolds })
        .from(tenants)
        .where(and(eq(tenants.id, tenantId), eq(tenants.tenantKey, tenantKey)))
        .limit(1);
      if (tenantRow && !tenantRow.autoCancelExpiredHolds) {
        return 0;
      }
      conditions.push(eq(tenantBookings.tenantId, tenantId));
      conditions.push(eq(tenantBookings.tenantKey, tenantKey));
    }

    const expiredRows = await db
      .update(tenantBookings)
      .set({
        status: 'expired',
        updatedAt: now,
      })
      .where(and(...conditions))
      .returning({
        id: tenantBookings.id,
        tenantId: tenantBookings.tenantId,
        tenantKey: tenantBookings.tenantKey,
        confirmationCode: tenantBookings.confirmationCode,
      });

    if (expiredRows.length > 0) {
      await db.insert(tenantAuditLogs).values(
        expiredRows.map((row) => ({
          tenantId: row.tenantId,
          tenantKey: row.tenantKey,
          action: 'BOOKING_HOLD_EXPIRED',
          actorUid: 'system-auto-timer',
          summary: `Temporary hold ${row.confirmationCode} expired automatically and released room dates.`,
        })),
      );
    }

    return expiredRows.length;
  } catch (error) {
    console.error('expireStaleTenantHolds failed:', error);
    return 0;
  }
}

export async function listVisibleTenants(
  viewerUid?: string,
  viewerEmail?: string,
) {
  await ensureSeedTenants();
  try {
    const admin = isPlatformAdmin(viewerEmail);
    const rows = admin
      ? await db.select().from(tenants).orderBy(tenants.id)
      : viewerUid
        ? await db
            .select()
            .from(tenants)
            .where(or(eq(tenants.published, true), eq(tenants.ownerId, viewerUid)))
            .orderBy(tenants.id)
        : await db
            .select()
            .from(tenants)
            .where(eq(tenants.published, true))
            .orderBy(tenants.id);
    return rows.map((row) =>
      mapTenantRow(
        row,
        canManageTenant(row, viewerUid, viewerEmail) ||
          (Boolean(viewerUid) && row.isBuiltIn),
      ),
    );
  } catch (error) {
    console.error('listVisibleTenants failed:', error);
    throw new Error('Unable to load hotel properties.', { cause: error });
  }
}

export async function getTenantBySlug(
  slug: string,
  viewerUid?: string,
  viewerEmail?: string,
) {
  await ensureSeedTenants();
  const cleanSlug = slugifyHotelName(slug);
  if (!cleanSlug) return null;
  try {
    const rows = await db
      .select()
      .from(tenants)
      .where(eq(tenants.slug, cleanSlug))
      .limit(1);
    if (!rows[0]) return null;
    const includePrivate =
      canManageTenant(rows[0], viewerUid, viewerEmail) ||
      (Boolean(viewerUid) && rows[0].isBuiltIn);
    return mapTenantRow(rows[0], includePrivate);
  } catch (error) {
    console.error('getTenantBySlug failed:', error);
    throw new Error('Unable to load hotel property.', { cause: error });
  }
}

export async function getTenantByCustomDomain(domain: string) {
  await ensureSeedTenants();
  const clean = String(domain || '').trim().toLowerCase();
  if (!clean) return null;
  try {
    const rows = await db
      .select()
      .from(tenants)
      .where(eq(tenants.customDomain, clean))
      .limit(1);
    return rows[0] ? mapTenantRow(rows[0], false) : null;
  } catch (error) {
    console.error('getTenantByCustomDomain failed:', error);
    throw new Error('Unable to resolve custom domain.', { cause: error });
  }
}

async function resolveTenantRecordRaw(slug: string) {
  await ensureSeedTenants();
  const cleanSlug = slugifyHotelName(slug);
  if (!cleanSlug) return null;
  const rows = await db
    .select()
    .from(tenants)
    .where(eq(tenants.slug, cleanSlug))
    .limit(1);
  return rows[0] || null;
}

export async function upsertTenant(
  draft: HotelRecord,
  actorUid: string,
  actorEmail: string,
) {
  await ensureSeedTenants();
  const errors = validateHotelDraft(draft);
  if (errors.length > 0) {
    const err = new Error(errors.join(' '));
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const slug = slugifyHotelName(draft.slug || draft.name);
  const existing = await resolveTenantRecordRaw(slug);

  if (existing && !canManageTenant(existing, actorUid, actorEmail)) {
    const err = new Error('Forbidden: You do not have admin permission for this hotel tenant.');
    (err as Error & { statusCode?: number }).statusCode = 403;
    throw err;
  }

  const clean = sanitizeHotelPayload(
    draft,
    existing ? existing.ownerId : actorUid,
  );

  try {
    const saved = await db.transaction(async (tx) => {
      if (existing) {
        const [updated] = await tx
          .update(tenants)
          .set({
            ...clean,
            ownerId: existing.ownerId,
            tenantKey: existing.tenantKey,
            dbSchemaName: existing.dbSchemaName,
            isBuiltIn: existing.isBuiltIn,
            isFlagshipPanorama: existing.isFlagshipPanorama,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(tenants.id, existing.id),
              eq(tenants.tenantKey, existing.tenantKey),
            ),
          )
          .returning();

        await tx.insert(tenantAuditLogs).values({
          tenantId: updated.id,
          tenantKey: updated.tenantKey,
          action: 'TENANT_UPDATED',
          actorUid,
          summary: `Updated workspace (${updated.dbSchemaName}, theme=${(updated.theme as { appearance?: string })?.appearance || 'light'}, hold=${updated.defaultHoldHours}h, VAT=${updated.vatPct}%)`,
        });
        return updated;
      } else {
        const [inserted] = await tx
          .insert(tenants)
          .values({
            ...clean,
            ownerId: actorUid,
            isBuiltIn: false,
            isFlagshipPanorama: false,
          })
          .returning();

        await tx.insert(tenantAuditLogs).values({
          tenantId: inserted.id,
          tenantKey: inserted.tenantKey,
          action: 'TENANT_PROVISIONED',
          actorUid,
          summary: `Provisioned isolated PostgreSQL partition ${inserted.dbSchemaName} (${inserted.tenantKey})`,
        });
        return inserted;
      }
    });

    return mapTenantRow(saved, true);
  } catch (error) {
    console.error('upsertTenant failed:', error);
    throw new Error('Failed to save hotel configuration.', { cause: error });
  }
}

export async function deleteTenant(
  slug: string,
  actorUid: string,
  actorEmail: string,
) {
  const existing = await resolveTenantRecordRaw(slug);
  if (!existing) {
    const err = new Error('Hotel tenant not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }
  const admin = isPlatformAdmin(actorEmail);
  if (existing.isBuiltIn && !admin) {
    const err = new Error('Built-in showcase properties cannot be removed.');
    (err as Error & { statusCode?: number }).statusCode = 403;
    throw err;
  }
  if (existing.ownerId !== actorUid && !admin) {
    const err = new Error('Forbidden: You do not own this hotel tenant.');
    (err as Error & { statusCode?: number }).statusCode = 403;
    throw err;
  }
  try {
    await db
      .delete(tenants)
      .where(
        and(eq(tenants.id, existing.id), eq(tenants.tenantKey, existing.tenantKey)),
      );
    return { deleted: true, slug: existing.slug };
  } catch (error) {
    console.error('deleteTenant failed:', error);
    throw new Error('Unable to remove hotel tenant.', { cause: error });
  }
}

export async function checkTenantAvailability(
  slug: string,
  checkIn: string,
  checkOut: string,
) {
  const tenant = await resolveTenantRecordRaw(slug);
  if (!tenant) return null;

  try {
    await expireStaleTenantHolds(tenant.id, tenant.tenantKey);

    // Strictly scoped to this tenantId + tenantKey; cancelled and expired holds release dates
    const overlapping = await db
      .select({
        roomSlug: tenantBookings.roomSlug,
        checkIn: tenantBookings.checkIn,
        checkOut: tenantBookings.checkOut,
      })
      .from(tenantBookings)
      .where(
        and(
          eq(tenantBookings.tenantId, tenant.id),
          eq(tenantBookings.tenantKey, tenant.tenantKey),
          notInArray(tenantBookings.status, ['cancelled', 'expired']),
          lt(tenantBookings.checkIn, checkOut),
          gt(tenantBookings.checkOut, checkIn),
        ),
      );

    const unavailableRooms = Array.from(
      new Set(overlapping.map((b) => b.roomSlug)),
    );

    return {
      tenantKey: tenant.tenantKey,
      dbSchemaName: tenant.dbSchemaName,
      unavailableRooms,
      blackoutDates: (tenant.blackoutDates as string[]) || [],
    };
  } catch (error) {
    console.error('checkTenantAvailability failed:', error);
    throw new Error('Unable to check live room availability.', { cause: error });
  }
}

export interface CreateBookingInput {
  roomSlug: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  offerId?: string;
  promoCode?: string;
  extras?: string[];
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  notes?: string;
  bookingType?: 'confirmed' | 'temp_hold';
  lang?: 'ar' | 'en';
  guestUid?: string;
}

export async function createIsolatedTenantBooking(
  slug: string,
  input: CreateBookingInput,
) {
  const rawTenant = await resolveTenantRecordRaw(slug);
  if (!rawTenant) {
    const err = new Error('Hotel property not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }

  await expireStaleTenantHolds(rawTenant.id, rawTenant.tenantKey);

  const hotel = mapTenantRow(rawTenant, false);
  const guestName = String(input.guestName || '').trim().slice(0, 100);
  const guestEmail = String(input.guestEmail || '').trim().toLowerCase().slice(0, 120);
  const guestPhone = String(input.guestPhone || '').trim().slice(0, 40);
  const notes = String(input.notes || '').trim().slice(0, 500);

  if (!guestName || !guestEmail || !guestEmail.includes('@')) {
    const err = new Error('Valid guest name and email are required.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const wantsTempHold = input.bookingType === 'temp_hold';
  if (wantsTempHold && !rawTenant.tempHoldEnabled) {
    const err = new Error('Temporary booking holds are currently disabled for this property.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const params = new URLSearchParams();
  params.set('in', String(input.checkIn || ''));
  params.set('out', String(input.checkOut || ''));
  params.set('adults', String(Number(input.adults) || 2));
  params.set('kids', String(Number(input.children) || 0));
  params.set('room', String(input.roomSlug || ''));
  if (input.offerId) params.set('offer', String(input.offerId));
  if (input.promoCode) params.set('promo', String(input.promoCode));
  for (const x of input.extras || []) params.append('add', String(x));

  const stay = computeHotelStay(
    hotel,
    params,
    todayInTimezone(hotel.timezone || 'UTC'),
  );

  if (stay.blackoutHit) {
    const err = new Error(
      `Selected dates include a closed property date (${stay.blackoutHit}).`,
    );
    (err as Error & { statusCode?: number }).statusCode = 409;
    throw err;
  }

  if (!stay.ready || !stay.room || !stay.start || !stay.end) {
    const err = new Error('Selected stay dates, guests, or room are not valid.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const confirmationCode = generateConfirmationCode(hotel.receiptPrefix);
  const invoiceNumber = generateInvoiceNumber(hotel.receiptPrefix);

  const isTempHold = wantsTempHold && rawTenant.tempHoldEnabled;
  const holdHours = isTempHold
    ? Math.max(1, Math.min(168, Number(rawTenant.defaultHoldHours) || 24))
    : 0;
  const holdExpiresAt = isTempHold ? computeHoldExpiry(holdHours) : null;

  try {
    const created = await db.transaction(async (tx) => {
      // Transactional double-booking check strictly inside this tenant partition
      const conflicts = await tx
        .select({ id: tenantBookings.id })
        .from(tenantBookings)
        .where(
          and(
            eq(tenantBookings.tenantId, rawTenant.id),
            eq(tenantBookings.tenantKey, rawTenant.tenantKey),
            eq(tenantBookings.roomSlug, stay.room!.slug),
            notInArray(tenantBookings.status, ['cancelled', 'expired']),
            lt(tenantBookings.checkIn, stay.end!),
            gt(tenantBookings.checkOut, stay.start!),
          ),
        )
        .limit(1);

      if (conflicts.length > 0) {
        const err = new Error(
          'This room is already reserved or on temporary hold for one or more selected dates. Please choose different dates or another suite.',
        );
        (err as Error & { statusCode?: number }).statusCode = 409;
        throw err;
      }

      const [row] = await tx
        .insert(tenantBookings)
        .values({
          tenantId: rawTenant.id,
          tenantKey: rawTenant.tenantKey,
          hotelSlug: rawTenant.slug,
          confirmationCode,
          invoiceNumber,
          guestUid: input.guestUid || 'guest-direct',
          roomSlug: stay.room!.slug,
          roomName: stay.room!.name,
          checkIn: stay.start!,
          checkOut: stay.end!,
          nights: stay.length,
          adults: stay.adults,
          children: stay.kids,
          currency: hotel.currency,
          roomSubtotal: stay.room!.base,
          extrasSubtotal: stay.extrasTotal,
          discountAmount: stay.room!.discount,
          vatPct: stay.vatPct,
          vatAmount: stay.vatAmount,
          serviceFeePct: stay.serviceFeePct,
          serviceFeeAmount: stay.serviceFeeAmount,
          totalAmount: stay.total,
          depositDue: stay.depositDue,
          balanceAtProperty: stay.balanceAtProperty,
          promoCode: stay.promo?.code || '',
          extras: stay.selected.map((x) => x.id),
          guestName,
          guestEmail,
          guestPhone,
          notes,
          adminNotes: '',
          bookingType: isTempHold ? 'temp_hold' : 'confirmed',
          paymentStatus: 'unpaid',
          holdHours,
          holdExpiresAt,
          holdExtendedCount: 0,
          holdExtendedHoursTotal: 0,
          status: isTempHold ? 'pending_hold' : 'confirmed',
          lang: input.lang === 'en' ? 'en' : 'ar',
        })
        .returning();

      await tx.insert(tenantAuditLogs).values({
        tenantId: rawTenant.id,
        tenantKey: rawTenant.tenantKey,
        action: isTempHold ? 'BOOKING_TEMP_HOLD_CREATED' : 'BOOKING_CREATED',
        actorUid: input.guestUid || 'guest-direct',
        summary: isTempHold
          ? `Temp hold ${confirmationCode} (${holdHours}h timer, ${stay.room!.slug}, ${stay.start} → ${stay.end})`
          : `Reservation ${confirmationCode} (${stay.room!.slug}, ${stay.start} → ${stay.end})`,
      });

      return row;
    });

    return serializeBooking(created, false);
  } catch (error) {
    if ((error as Error & { statusCode?: number }).statusCode) {
      throw error;
    }
    console.error('createIsolatedTenantBooking failed:', error);
    throw new Error('Unable to record reservation. Please try again.', {
      cause: error,
    });
  }
}

export async function lookupTenantBooking(
  slug: string,
  confirmationCode: string,
  guestEmail: string,
) {
  const rawTenant = await resolveTenantRecordRaw(slug);
  if (!rawTenant) return null;

  await expireStaleTenantHolds(rawTenant.id, rawTenant.tenantKey);

  const cleanCode = String(confirmationCode || '').trim().toUpperCase();
  const cleanEmail = String(guestEmail || '').trim().toLowerCase();
  if (!cleanCode || !cleanEmail) return null;

  try {
    const rows = await db
      .select()
      .from(tenantBookings)
      .where(
        and(
          eq(tenantBookings.tenantId, rawTenant.id),
          eq(tenantBookings.tenantKey, rawTenant.tenantKey),
          eq(tenantBookings.confirmationCode, cleanCode),
          eq(tenantBookings.guestEmail, cleanEmail),
        ),
      )
      .limit(1);
    if (!rows[0]) return null;
    return serializeBooking(rows[0], false);
  } catch (error) {
    console.error('lookupTenantBooking failed:', error);
    throw new Error('Unable to look up reservation.', { cause: error });
  }
}

export async function guestCancelTenantBooking(
  slug: string,
  confirmationCode: string,
  guestEmail: string,
) {
  const rawTenant = await resolveTenantRecordRaw(slug);
  if (!rawTenant) {
    const err = new Error('Hotel not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }

  await expireStaleTenantHolds(rawTenant.id, rawTenant.tenantKey);

  const cleanCode = String(confirmationCode || '').trim().toUpperCase();
  const cleanEmail = String(guestEmail || '').trim().toLowerCase();

  try {
    const [existing] = await db
      .select()
      .from(tenantBookings)
      .where(
        and(
          eq(tenantBookings.tenantId, rawTenant.id),
          eq(tenantBookings.tenantKey, rawTenant.tenantKey),
          eq(tenantBookings.confirmationCode, cleanCode),
          eq(tenantBookings.guestEmail, cleanEmail),
        ),
      )
      .limit(1);

    if (!existing) {
      const err = new Error('Reservation not found for this code and email.');
      (err as Error & { statusCode?: number }).statusCode = 404;
      throw err;
    }

    if (
      existing.status === 'cancelled' ||
      existing.status === 'completed' ||
      existing.status === 'expired'
    ) {
      return serializeBooking(existing, false);
    }

    const [updated] = await db
      .update(tenantBookings)
      .set({ status: 'cancelled', holdExpiresAt: null, updatedAt: new Date() })
      .where(
        and(
          eq(tenantBookings.id, existing.id),
          eq(tenantBookings.tenantId, rawTenant.id),
        ),
      )
      .returning();

    await db.insert(tenantAuditLogs).values({
      tenantId: rawTenant.id,
      tenantKey: rawTenant.tenantKey,
      action: 'BOOKING_GUEST_CANCELLED',
      actorUid: 'guest-self-service',
      summary: `Guest cancelled ${updated.confirmationCode}`,
    });

    return serializeBooking(updated, false);
  } catch (error) {
    if ((error as Error & { statusCode?: number }).statusCode) throw error;
    console.error('guestCancelTenantBooking failed:', error);
    throw new Error('Unable to cancel reservation.', { cause: error });
  }
}

export async function getTenantBookingsAndAnalytics(
  slug: string,
  actorUid: string,
  actorEmail: string,
) {
  const rawTenant = await resolveTenantRecordRaw(slug);
  if (!rawTenant) {
    const err = new Error('Hotel tenant not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }

  await expireStaleTenantHolds(rawTenant.id, rawTenant.tenantKey);

  const canManage =
    canManageTenant(rawTenant, actorUid, actorEmail) || rawTenant.isBuiltIn;

  try {
    const rows = canManage
      ? await db
          .select()
          .from(tenantBookings)
          .where(
            and(
              eq(tenantBookings.tenantId, rawTenant.id),
              eq(tenantBookings.tenantKey, rawTenant.tenantKey),
            ),
          )
          .orderBy(desc(tenantBookings.createdAt))
          .limit(150)
      : await db
          .select()
          .from(tenantBookings)
          .where(
            and(
              eq(tenantBookings.tenantId, rawTenant.id),
              eq(tenantBookings.tenantKey, rawTenant.tenantKey),
              eq(tenantBookings.guestUid, actorUid),
            ),
          )
          .orderBy(desc(tenantBookings.createdAt))
          .limit(50);

    const logs = canManage
      ? await db
          .select()
          .from(tenantAuditLogs)
          .where(
            and(
              eq(tenantAuditLogs.tenantId, rawTenant.id),
              eq(tenantAuditLogs.tenantKey, rawTenant.tenantKey),
            ),
          )
          .orderBy(desc(tenantAuditLogs.createdAt))
          .limit(30)
      : [];

    const active = rows.filter(
      (b) => b.status !== 'cancelled' && b.status !== 'expired',
    );
    const pendingHoldCount = rows.filter((b) => b.status === 'pending_hold').length;
    const expiredCount = rows.filter((b) => b.status === 'expired').length;
    const cancelledCount = rows.filter((b) => b.status === 'cancelled').length;
    const revenue = active.reduce((s, b) => s + (b.totalAmount || 0), 0);
    const paidRevenue = active
      .filter((b) => b.paymentStatus === 'paid' || b.paymentStatus === 'deposit_paid')
      .reduce(
        (s, b) =>
          s +
          (b.paymentStatus === 'paid'
            ? b.totalAmount || 0
            : b.depositDue || 0),
        0,
      );
    const vatCollected = active.reduce((s, b) => s + (b.vatAmount || 0), 0);
    const totalNights = active.reduce((s, b) => s + (b.nights || 1), 0);
    const adr = totalNights > 0 ? Math.round(revenue / totalNights) : 0;

    return {
      tenantKey: rawTenant.tenantKey,
      dbSchemaName: rawTenant.dbSchemaName,
      canManage,
      bookings: rows.map((r) => serializeBooking(r, canManage)),
      analytics: {
        totalBookings: rows.length,
        activeCount: active.length,
        pendingHoldCount,
        expiredCount,
        cancelledCount,
        revenue,
        paidRevenue,
        vatCollected,
        adr,
        avgNights: active.length
          ? Number((totalNights / active.length).toFixed(1))
          : 0,
      },
      auditLogs: logs.map((l) => ({
        ...l,
        createdAtIso: l.createdAt.toISOString(),
      })),
    };
  } catch (error) {
    console.error('getTenantBookingsAndAnalytics failed:', error);
    throw new Error('Unable to load tenant bookings.', { cause: error });
  }
}

export async function extendTenantBookingHold(
  slug: string,
  bookingId: number,
  addHours: number,
  reason: string,
  actorUid: string,
  actorEmail: string,
) {
  const rawTenant = await resolveTenantRecordRaw(slug);
  if (!rawTenant) {
    const err = new Error('Hotel tenant not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }

  const authorized =
    canManageTenant(rawTenant, actorUid, actorEmail) || rawTenant.isBuiltIn;
  if (!authorized) {
    const err = new Error('Forbidden: Only authorized hotel admins can extend temporary holds.');
    (err as Error & { statusCode?: number }).statusCode = 403;
    throw err;
  }

  const safeHours = Math.max(1, Math.min(168, Math.round(Number(addHours) || 6)));
  const cleanReason = String(reason || '').trim().slice(0, 200);

  try {
    const updated = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(tenantBookings)
        .where(
          and(
            eq(tenantBookings.id, bookingId),
            eq(tenantBookings.tenantId, rawTenant.id),
            eq(tenantBookings.tenantKey, rawTenant.tenantKey),
          ),
        )
        .limit(1);

      if (!existing) {
        const err = new Error('Reservation not found in this tenant partition.');
        (err as Error & { statusCode?: number }).statusCode = 404;
        throw err;
      }

      const check = canExtendBookingHold({
        status: existing.status,
        bookingType: existing.bookingType,
        holdExtendedCount: existing.holdExtendedCount,
        maxHoldExtensions: rawTenant.maxHoldExtensions,
      });

      if (!check.allowed) {
        const err = new Error(check.reason || 'This reservation cannot be extended.');
        (err as Error & { statusCode?: number }).statusCode = 400;
        throw err;
      }

      // If reviving an expired hold, verify room dates are still free
      if (existing.status === 'expired') {
        const conflicts = await tx
          .select({ id: tenantBookings.id })
          .from(tenantBookings)
          .where(
            and(
              eq(tenantBookings.tenantId, rawTenant.id),
              eq(tenantBookings.tenantKey, rawTenant.tenantKey),
              eq(tenantBookings.roomSlug, existing.roomSlug),
              ne(tenantBookings.id, existing.id),
              notInArray(tenantBookings.status, ['cancelled', 'expired']),
              lt(tenantBookings.checkIn, existing.checkOut),
              gt(tenantBookings.checkOut, existing.checkIn),
            ),
          )
          .limit(1);
        if (conflicts.length > 0) {
          const err = new Error(
            'Cannot revive expired hold because another guest has already reserved these dates.',
          );
          (err as Error & { statusCode?: number }).statusCode = 409;
          throw err;
        }
      }

      const nextExpiry = computeExtendedHold(existing.holdExpiresAt, safeHours);
      const nextNotes = cleanReason
        ? `${existing.adminNotes ? `${existing.adminNotes}\n` : ''}[+${safeHours}h by ${actorEmail || actorUid}] ${cleanReason}`.slice(
            0,
            600,
          )
        : existing.adminNotes;

      const [saved] = await tx
        .update(tenantBookings)
        .set({
          status: 'pending_hold',
          bookingType: 'temp_hold',
          holdExpiresAt: nextExpiry,
          holdExtendedCount: (existing.holdExtendedCount || 0) + 1,
          holdExtendedHoursTotal:
            (existing.holdExtendedHoursTotal || 0) + safeHours,
          adminNotes: nextNotes,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(tenantBookings.id, existing.id),
            eq(tenantBookings.tenantId, rawTenant.id),
          ),
        )
        .returning();

      await tx.insert(tenantAuditLogs).values({
        tenantId: rawTenant.id,
        tenantKey: rawTenant.tenantKey,
        action: 'BOOKING_HOLD_EXTENDED',
        actorUid,
        summary: `Extended ${saved.confirmationCode} by +${safeHours}h (ext #${saved.holdExtendedCount}, until ${nextExpiry.toISOString()})${cleanReason ? ` — ${cleanReason}` : ''}`,
      });

      return saved;
    });

    return serializeBooking(updated, true);
  } catch (error) {
    if ((error as Error & { statusCode?: number }).statusCode) throw error;
    console.error('extendTenantBookingHold failed:', error);
    throw new Error('Unable to extend temporary booking hold.', { cause: error });
  }
}

export interface AdminBookingUpdatePatch {
  status?: string;
  paymentStatus?: string;
  adminNotes?: string;
}

export async function updateTenantBookingAdmin(
  slug: string,
  bookingId: number,
  patch: AdminBookingUpdatePatch,
  actorUid: string,
  actorEmail: string,
) {
  const allowedStatuses = new Set([
    'pending_hold',
    'confirmed',
    'checked_in',
    'completed',
    'cancelled',
    'expired',
  ]);
  const allowedPayments = new Set(['unpaid', 'deposit_paid', 'paid', 'refunded']);

  if (patch.status !== undefined && !allowedStatuses.has(patch.status)) {
    const err = new Error('Invalid booking status.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }
  if (
    patch.paymentStatus !== undefined &&
    !allowedPayments.has(patch.paymentStatus)
  ) {
    const err = new Error('Invalid payment status.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const rawTenant = await resolveTenantRecordRaw(slug);
  if (!rawTenant) {
    const err = new Error('Hotel tenant not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }

  const authorized =
    canManageTenant(rawTenant, actorUid, actorEmail) || rawTenant.isBuiltIn;
  if (!authorized) {
    const err = new Error('Forbidden: Cannot manage bookings for another tenant.');
    (err as Error & { statusCode?: number }).statusCode = 403;
    throw err;
  }

  try {
    const updated = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(tenantBookings)
        .where(
          and(
            eq(tenantBookings.id, bookingId),
            eq(tenantBookings.tenantId, rawTenant.id),
            eq(tenantBookings.tenantKey, rawTenant.tenantKey),
          ),
        )
        .limit(1);

      if (!existing) {
        const err = new Error('Reservation not found in this tenant partition.');
        (err as Error & { statusCode?: number }).statusCode = 404;
        throw err;
      }

      const nextStatus = patch.status ?? existing.status;

      // If reactivating a cancelled/expired booking, verify room is not double-booked
      if (
        (existing.status === 'cancelled' || existing.status === 'expired') &&
        nextStatus !== 'cancelled' &&
        nextStatus !== 'expired'
      ) {
        const conflicts = await tx
          .select({ id: tenantBookings.id })
          .from(tenantBookings)
          .where(
            and(
              eq(tenantBookings.tenantId, rawTenant.id),
              eq(tenantBookings.tenantKey, rawTenant.tenantKey),
              eq(tenantBookings.roomSlug, existing.roomSlug),
              ne(tenantBookings.id, existing.id),
              notInArray(tenantBookings.status, ['cancelled', 'expired']),
              lt(tenantBookings.checkIn, existing.checkOut),
              gt(tenantBookings.checkOut, existing.checkIn),
            ),
          )
          .limit(1);

        if (conflicts.length > 0) {
          const err = new Error(
            'Cannot reactivate booking: room is already reserved on overlapping dates.',
          );
          (err as Error & { statusCode?: number }).statusCode = 409;
          throw err;
        }
      }

      const updateValues: Partial<typeof tenantBookings.$inferInsert> = {
        updatedAt: new Date(),
      };

      if (patch.status !== undefined) {
        updateValues.status = patch.status;
        if (
          patch.status === 'confirmed' ||
          patch.status === 'checked_in' ||
          patch.status === 'completed'
        ) {
          updateValues.holdExpiresAt = null;
          updateValues.bookingType = 'confirmed';
        } else if (patch.status === 'cancelled') {
          updateValues.holdExpiresAt = null;
        } else if (patch.status === 'pending_hold' && !existing.holdExpiresAt) {
          const hrs = Math.max(1, Number(rawTenant.defaultHoldHours) || 24);
          updateValues.holdHours = hrs;
          updateValues.holdExpiresAt = computeHoldExpiry(hrs);
          updateValues.bookingType = 'temp_hold';
        }
      }

      if (patch.paymentStatus !== undefined) {
        updateValues.paymentStatus = patch.paymentStatus;
      }

      if (patch.adminNotes !== undefined) {
        updateValues.adminNotes = String(patch.adminNotes || '').trim().slice(0, 600);
      }

      const [saved] = await tx
        .update(tenantBookings)
        .set(updateValues)
        .where(
          and(
            eq(tenantBookings.id, existing.id),
            eq(tenantBookings.tenantId, rawTenant.id),
          ),
        )
        .returning();

      const changes: string[] = [];
      if (patch.status !== undefined && patch.status !== existing.status) {
        changes.push(`status=${patch.status}`);
      }
      if (
        patch.paymentStatus !== undefined &&
        patch.paymentStatus !== existing.paymentStatus
      ) {
        changes.push(`payment=${patch.paymentStatus}`);
      }
      if (patch.adminNotes !== undefined && patch.adminNotes !== existing.adminNotes) {
        changes.push('notes updated');
      }

      if (changes.length > 0) {
        await tx.insert(tenantAuditLogs).values({
          tenantId: rawTenant.id,
          tenantKey: rawTenant.tenantKey,
          action: 'BOOKING_UPDATED_ADMIN',
          actorUid,
          summary: `${saved.confirmationCode}: ${changes.join(', ')}`,
        });
      }

      return saved;
    });

    return serializeBooking(updated, true);
  } catch (error) {
    if ((error as Error & { statusCode?: number }).statusCode) throw error;
    console.error('updateTenantBookingAdmin failed:', error);
    throw new Error('Unable to update reservation details.', { cause: error });
  }
}

export async function updateTenantBookingStatus(
  slug: string,
  bookingId: number,
  nextStatus: string,
  actorUid: string,
  actorEmail: string,
) {
  return updateTenantBookingAdmin(
    slug,
    bookingId,
    { status: nextStatus },
    actorUid,
    actorEmail,
  );
}

export async function sweepTenantHoldsNow(
  slug: string,
  actorUid: string,
  actorEmail: string,
) {
  const rawTenant = await resolveTenantRecordRaw(slug);
  if (!rawTenant) {
    const err = new Error('Hotel tenant not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }
  const authorized =
    canManageTenant(rawTenant, actorUid, actorEmail) || rawTenant.isBuiltIn;
  if (!authorized) {
    const err = new Error('Forbidden: Cannot run hold cleanup for another tenant.');
    (err as Error & { statusCode?: number }).statusCode = 403;
    throw err;
  }
  const expiredCount = await expireStaleTenantHolds(
    rawTenant.id,
    rawTenant.tenantKey,
  );
  return { expiredCount };
}
