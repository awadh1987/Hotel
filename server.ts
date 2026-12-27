import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  optionalAuth,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  checkTenantAvailability,
  createIsolatedTenantBooking,
  deleteTenant,
  expireStaleTenantHolds,
  extendTenantBookingHold,
  getOrCreateUser,
  getTenantBookingsAndAnalytics,
  getTenantByCustomDomain,
  getTenantBySlug,
  guestCancelTenantBooking,
  listVisibleTenants,
  lookupTenantBooking,
  sweepTenantHoldsNow,
  updateTenantBookingAdmin,
  upsertTenant,
} from './src/db/tenantRepository.ts';
import {
  createTenantAccount,
  createTenantManualJournal,
  createTenantTransaction,
  getTenantAccountingBundle,
  syncBookingsToLedger,
  toggleTenantFiscalPeriod,
  updateTenantAccountingSettings,
  updateTenantTransaction,
  upsertTenantAnnualBudgets,
  voidTenantJournalEntry,
} from './src/db/accountingRepository.ts';
import { resolveHostToTenantRoute } from './src/hotelEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '4mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

function sendError(res: express.Response, error: unknown, fallback: string) {
  const status =
    (error as Error & { statusCode?: number })?.statusCode || 500;
  const message = error instanceof Error ? error.message : fallback;
  if (status >= 500) {
    console.error(fallback, error);
  }
  res.status(status).json({ error: message });
}

// ============================================================================
// PUBLIC & MULTI-TENANT HOTEL APIs
// ============================================================================

app.get('/api/hotels', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const domain = typeof req.query['domain'] === 'string' ? req.query['domain'] : '';
    if (domain) {
      const resolved = await getTenantByCustomDomain(domain);
      res.json({ hotel: resolved });
      return;
    }
    const hotels = await listVisibleTenants(req.user?.uid, req.user?.email);
    res.json({ hotels });
  } catch (error) {
    sendError(res, error, 'Failed to load hotels.');
  }
});

app.get('/api/resolve-host', async (req, res) => {
  try {
    const rawHost = String(req.query['host'] || req.headers.host || '');
    const hotels = await listVisibleTenants();
    const resolved = resolveHostToTenantRoute(rawHost, hotels);
    res.json({ resolved });
  } catch (error) {
    sendError(res, error, 'Failed to resolve tenant host.');
  }
});

app.get('/api/hotels/:slug', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const hotel = await getTenantBySlug(
      req.params.slug,
      req.user?.uid,
      req.user?.email,
    );
    if (!hotel) {
      res.status(404).json({ error: 'Hotel not found.' });
      return;
    }
    res.json({ hotel });
  } catch (error) {
    sendError(res, error, 'Failed to load hotel.');
  }
});

app.get('/api/hotels/:slug/availability', async (req, res) => {
  try {
    const checkIn = String(req.query['in'] || '');
    const checkOut = String(req.query['out'] || '');
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      res.status(400).json({ error: 'Valid check-in and check-out dates are required.' });
      return;
    }
    const result = await checkTenantAvailability(req.params.slug, checkIn, checkOut);
    if (!result) {
      res.status(404).json({ error: 'Hotel not found.' });
      return;
    }
    res.json(result);
  } catch (error) {
    sendError(res, error, 'Failed to check availability.');
  }
});

app.post('/api/hotels/:slug/bookings', optionalAuth, async (req: AuthRequest, res) => {
  try {
    if (req.user?.uid) {
      await getOrCreateUser(
        req.user.uid,
        req.user.email || '',
        req.user.name || '',
      );
    }
    const booking = await createIsolatedTenantBooking(req.params.slug, {
      ...req.body,
      guestUid: req.user?.uid || 'guest-direct',
    });
    res.status(201).json({ booking });
  } catch (error) {
    sendError(res, error, 'Failed to create reservation.');
  }
});

app.post('/api/hotels/:slug/bookings/lookup', async (req, res) => {
  try {
    const { confirmationCode, guestEmail } = req.body || {};
    const booking = await lookupTenantBooking(
      req.params.slug,
      confirmationCode,
      guestEmail,
    );
    if (!booking) {
      res.status(404).json({
        error: 'No reservation matched that confirmation code and email.',
      });
      return;
    }
    res.json({ booking });
  } catch (error) {
    sendError(res, error, 'Failed to look up reservation.');
  }
});

app.post('/api/hotels/:slug/bookings/cancel', async (req, res) => {
  try {
    const { confirmationCode, guestEmail } = req.body || {};
    const booking = await guestCancelTenantBooking(
      req.params.slug,
      confirmationCode,
      guestEmail,
    );
    res.json({ booking });
  } catch (error) {
    sendError(res, error, 'Failed to cancel reservation.');
  }
});

// ============================================================================
// AUTHENTICATED HOTELIER STUDIO & CONTROL PANEL APIs
// ============================================================================

app.post('/api/studio/hotels', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email || '';
    await getOrCreateUser(uid, email, req.user!.name || '');
    const hotel = await upsertTenant(req.body, uid, email);
    res.status(200).json({ hotel });
  } catch (error) {
    sendError(res, error, 'Failed to save hotel tenant.');
  }
});

app.delete(
  '/api/studio/hotels/:slug',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || '';
      const result = await deleteTenant(req.params.slug, uid, email);
      res.json(result);
    } catch (error) {
      sendError(res, error, 'Failed to delete hotel tenant.');
    }
  },
);

app.get(
  '/api/studio/hotels/:slug/bookings',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || '';
      await getOrCreateUser(uid, email, req.user!.name || '');
      const data = await getTenantBookingsAndAnalytics(
        req.params.slug,
        uid,
        email,
      );
      res.json(data);
    } catch (error) {
      sendError(res, error, 'Failed to load tenant bookings.');
    }
  },
);

app.post(
  '/api/studio/hotels/:slug/bookings/sweep',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || '';
      const result = await sweepTenantHoldsNow(req.params.slug, uid, email);
      res.json(result);
    } catch (error) {
      sendError(res, error, 'Failed to sweep expired holds.');
    }
  },
);

app.post(
  '/api/studio/hotels/:slug/bookings/:id/extend',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || '';
      const bookingId = Number(req.params.id);
      if (!Number.isInteger(bookingId) || bookingId <= 0) {
        res.status(400).json({ error: 'Invalid booking id.' });
        return;
      }
      const addHours = Number(req.body?.addHours ?? 6);
      const reason = String(req.body?.reason || '');
      const booking = await extendTenantBookingHold(
        req.params.slug,
        bookingId,
        addHours,
        reason,
        uid,
        email,
      );
      res.json({ booking });
    } catch (error) {
      sendError(res, error, 'Failed to extend temporary hold.');
    }
  },
);

app.patch(
  '/api/studio/hotels/:slug/bookings/:id',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || '';
      const bookingId = Number(req.params.id);
      if (!Number.isInteger(bookingId) || bookingId <= 0) {
        res.status(400).json({ error: 'Invalid booking id.' });
        return;
      }
      const patch = {
        ...(req.body?.status !== undefined ? { status: String(req.body.status) } : {}),
        ...(req.body?.paymentStatus !== undefined
          ? { paymentStatus: String(req.body.paymentStatus) }
          : {}),
        ...(req.body?.adminNotes !== undefined
          ? { adminNotes: String(req.body.adminNotes) }
          : {}),
      };
      const booking = await updateTenantBookingAdmin(
        req.params.slug,
        bookingId,
        patch,
        uid,
        email,
      );
      res.json({ booking });
    } catch (error) {
      sendError(res, error, 'Failed to update booking.');
    }
  },
);

// ============================================================================
// MULTI-TENANT HOSPITALITY ACCOUNTING & ERP APIs (STRICT TENANT AUTH)
// ============================================================================

app.get(
  '/api/studio/hotels/:slug/accounting',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || '';
      await getOrCreateUser(uid, email, req.user!.name || '');
      const year = req.query['year'] ? Number(req.query['year']) : undefined;
      const data = await getTenantAccountingBundle(
        req.params.slug,
        year,
        uid,
        email,
      );
      res.json(data);
    } catch (error) {
      sendError(res, error, 'Failed to load accounting workspace.');
    }
  },
);

app.put(
  '/api/studio/hotels/:slug/accounting/settings',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const settings = await updateTenantAccountingSettings(
        req.params.slug,
        req.body || {},
        req.user!.uid,
        req.user!.email || '',
      );
      res.json({ settings });
    } catch (error) {
      sendError(res, error, 'Failed to update accounting policies.');
    }
  },
);

app.post(
  '/api/studio/hotels/:slug/accounting/accounts',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const account = await createTenantAccount(
        req.params.slug,
        req.body || {},
        req.user!.uid,
        req.user!.email || '',
      );
      res.status(201).json({ account });
    } catch (error) {
      sendError(res, error, 'Failed to create ledger account.');
    }
  },
);

app.post(
  '/api/studio/hotels/:slug/accounting/transactions',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const transaction = await createTenantTransaction(
        req.params.slug,
        req.body || {},
        req.user!.uid,
        req.user!.email || '',
      );
      res.status(201).json({ transaction });
    } catch (error) {
      sendError(res, error, 'Failed to record financial transaction.');
    }
  },
);

app.patch(
  '/api/studio/hotels/:slug/accounting/transactions/:id',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const txId = Number(req.params.id);
      if (!Number.isInteger(txId) || txId <= 0) {
        res.status(400).json({ error: 'Invalid transaction id.' });
        return;
      }
      const transaction = await updateTenantTransaction(
        req.params.slug,
        txId,
        req.body || {},
        req.user!.uid,
        req.user!.email || '',
      );
      res.json({ transaction });
    } catch (error) {
      sendError(res, error, 'Failed to update transaction.');
    }
  },
);

app.post(
  '/api/studio/hotels/:slug/accounting/journals',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const journal = await createTenantManualJournal(
        req.params.slug,
        req.body || {},
        req.user!.uid,
        req.user!.email || '',
      );
      res.status(201).json({ journal });
    } catch (error) {
      sendError(res, error, 'Failed to post journal entry.');
    }
  },
);

app.post(
  '/api/studio/hotels/:slug/accounting/journals/:id/void',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const jeId = Number(req.params.id);
      if (!Number.isInteger(jeId) || jeId <= 0) {
        res.status(400).json({ error: 'Invalid journal entry id.' });
        return;
      }
      const journal = await voidTenantJournalEntry(
        req.params.slug,
        jeId,
        req.user!.uid,
        req.user!.email || '',
      );
      res.json({ journal });
    } catch (error) {
      sendError(res, error, 'Failed to void journal entry.');
    }
  },
);

app.put(
  '/api/studio/hotels/:slug/accounting/budgets',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const result = await upsertTenantAnnualBudgets(
        req.params.slug,
        Number(req.body?.fiscalYear) || 2026,
        req.body?.items || [],
        req.user!.uid,
        req.user!.email || '',
      );
      res.json(result);
    } catch (error) {
      sendError(res, error, 'Failed to save annual budgets.');
    }
  },
);

app.post(
  '/api/studio/hotels/:slug/accounting/periods/toggle',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const period = await toggleTenantFiscalPeriod(
        req.params.slug,
        Number(req.body?.fiscalYear) || 2026,
        Number(req.body?.month) || 1,
        req.body?.status === 'closed' ? 'closed' : 'open',
        String(req.body?.notes || ''),
        req.user!.uid,
        req.user!.email || '',
      );
      res.json({ period });
    } catch (error) {
      sendError(res, error, 'Failed to update fiscal period status.');
    }
  },
);

app.post(
  '/api/studio/hotels/:slug/accounting/sync-bookings',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const result = await syncBookingsToLedger(
        req.params.slug,
        req.user!.uid,
        req.user!.email || '',
      );
      res.json(result);
    } catch (error) {
      sendError(res, error, 'Failed to sync bookings to ledger.');
    }
  },
);

// ============================================================================
// VITE MIDDLEWARE (DEV) / STATIC DIST (PROD)
// ============================================================================

async function startServer() {
  const PORT = Number(process.env['PORT']) || 3000;
  const isProd = process.env['NODE_ENV'] === 'production';

  // Background auto-expiration sweeper every 60s
  const sweepTimer = setInterval(() => {
    void expireStaleTenantHolds();
  }, 60_000);
  sweepTimer.unref?.();

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hotel Booking server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
