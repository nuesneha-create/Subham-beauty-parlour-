import express from 'express';
import dotenv from 'dotenv';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  PARLOUR_INFO,
  SERVICES,
  LOYALTY_TIERS,
  TIME_SLOTS,
  resolveLoyaltyTier,
  getNextMilestone,
  normalizePhone,
} from './src/data/catalog.ts';
import type { BookingRecord, LoyaltyProfile } from './src/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'subham-db.json');

interface DatabaseState {
  loyalty: Record<string, LoyaltyProfile>;
  bookings: BookingRecord[];
}

const DEFAULT_DB: DatabaseState = {
  loyalty: {},
  bookings: [],
};

let dbWriteQueue: Promise<void> = Promise.resolve();

async function ensureDb(): Promise<DatabaseState> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const raw = await fs.readFile(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseState>;
    return {
      loyalty: parsed.loyalty ?? {},
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
    };
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf-8');
    return { loyalty: {}, bookings: [] };
  }
}

async function saveDb(state: DatabaseState): Promise<void> {
  dbWriteQueue = dbWriteQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(state, null, 2), 'utf-8');
  });
  return dbWriteQueue;
}

function buildLoyaltyProfile(
  phone: string,
  name: string,
  existing?: LoyaltyProfile
): LoyaltyProfile {
  const stamps = existing?.stamps ?? 0;
  const rewardsAvailable = existing?.rewardsAvailable ?? 0;
  const tier = resolveLoyaltyTier(stamps, rewardsAvailable);
  return {
    phone,
    name: name.trim() || existing?.name || 'Valued Guest',
    stamps,
    totalVisits: existing?.totalVisits ?? 0,
    rewardsAvailable,
    rewardsRedeemed: existing?.rewardsRedeemed ?? 0,
    tier,
    nextMilestoneStamps: getNextMilestone(stamps),
    history: existing?.history ?? [],
    updatedAt: new Date().toISOString(),
  };
}

function awardStampToProfile(
  profile: LoyaltyProfile,
  note: string,
  redeemReward: boolean
): LoyaltyProfile {
  let stamps = profile.stamps;
  let rewardsAvailable = profile.rewardsAvailable;
  let rewardsRedeemed = profile.rewardsRedeemed;
  const history = [...profile.history];

  if (redeemReward && rewardsAvailable > 0) {
    rewardsAvailable -= 1;
    rewardsRedeemed += 1;
    history.unshift({
      id: `log-${Date.now()}-redeem`,
      date: new Date().toISOString(),
      note: 'Redeemed 8-Stamp Signature Loyalty Reward',
      stampsDelta: 0,
    });
  }

  stamps += 1;
  let totalVisits = profile.totalVisits + 1;
  let stampNote = note;

  if (stamps >= 8) {
    rewardsAvailable += 1;
    stamps = 0; // Reset cycle while reward is stored in rewardsAvailable
    stampNote = `${note} — Completed 8 stamps! Free Herbal Glow Facial / ₹500 Reward unlocked`;
  }

  history.unshift({
    id: `log-${Date.now()}-visit`,
    date: new Date().toISOString(),
    note: stampNote,
    stampsDelta: 1,
  });

  const tier = resolveLoyaltyTier(stamps, rewardsAvailable);

  return {
    ...profile,
    stamps,
    totalVisits,
    rewardsAvailable,
    rewardsRedeemed,
    tier,
    nextMilestoneStamps: getNextMilestone(stamps),
    history: history.slice(0, 20),
    updatedAt: new Date().toISOString(),
  };
}

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

interface CachedMapsLocation {
  lat: number;
  lng: number;
  placeId: string;
  formattedAddress: string;
  cachedAt: number;
}

let cachedParlourLocation: CachedMapsLocation | null = null;
const MAPS_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h (< 30 days ToS limit)

interface NearbyHub {
  placeId: string;
  name: string;
  address: string;
  category: string;
  lat: number;
  lng: number;
  distanceKm: number;
}

let cachedNearbyHubs: { hubs: NearbyHub[]; cachedAt: number } | null = null;

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, parlour: PARLOUR_INFO.name });
  });

  // Google Maps location resolver via Geocoding API (avoids CORS & hardcoded coordinates)
  app.get('/api/maps/location', async (_req, res) => {
    const apiKey =
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      '';

    if (!apiKey) {
      res.json({ apiKey: '', location: null });
      return;
    }

    if (
      cachedParlourLocation &&
      Date.now() - cachedParlourLocation.cachedAt < MAPS_CACHE_TTL_MS
    ) {
      res.json({
        apiKey,
        location: {
          lat: cachedParlourLocation.lat,
          lng: cachedParlourLocation.lng,
          placeId: cachedParlourLocation.placeId,
          formattedAddress: cachedParlourLocation.formattedAddress,
        },
      });
      return;
    }

    const queryAddress =
      'Karur Vysya Bank, Dharmapuri Main Road, Omalur, Tamil Nadu 636455, India';

    try {
      // Geocoding API v4 endpoint
      const v4Url = `https://geocode.googleapis.com/v4/geocode/address/${encodeURIComponent(
        queryAddress
      )}?regionCode=IN&languageCode=en`;

      const v4Res = await fetch(v4Url, {
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'results.placeId,results.location,results.formattedAddress',
          'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
        },
      });

      if (v4Res.status === 429) {
        res.status(429).json({
          error: {
            status: 'RESOURCE_EXHAUSTED',
            message: 'Google Maps geocoding quota exceeded.',
          },
        });
        return;
      }

      if (v4Res.ok) {
        const v4Data = (await v4Res.json()) as {
          results?: Array<{
            placeId?: string;
            formattedAddress?: string;
            location?: { latitude?: number; longitude?: number };
          }>;
        };
        const first = v4Data.results?.[0];
        if (
          first?.location?.latitude !== undefined &&
          first?.location?.longitude !== undefined
        ) {
          cachedParlourLocation = {
            lat: first.location.latitude,
            lng: first.location.longitude,
            placeId: first.placeId || '',
            formattedAddress:
              first.formattedAddress || PARLOUR_INFO.fullAddress,
            cachedAt: Date.now(),
          };
          res.json({
            apiKey,
            location: {
              lat: cachedParlourLocation.lat,
              lng: cachedParlourLocation.lng,
              placeId: cachedParlourLocation.placeId,
              formattedAddress: cachedParlourLocation.formattedAddress,
            },
          });
          return;
        }
      }

      // Fallback to Places API (New) Text Search if Geocoding v4 returned empty
      const placesRes = await fetch(
        'https://places.googleapis.com/v1/places:searchText',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': apiKey,
            'X-Goog-FieldMask':
              'places.id,places.displayName,places.formattedAddress,places.location',
            'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
          },
          body: JSON.stringify({
            textQuery: queryAddress,
            regionCode: 'IN',
            languageCode: 'en',
          }),
        }
      );

      if (placesRes.status === 429) {
        res.status(429).json({
          error: {
            status: 'RESOURCE_EXHAUSTED',
            message: 'Google Maps Places quota exceeded.',
          },
        });
        return;
      }

      if (placesRes.ok) {
        const placesData = (await placesRes.json()) as {
          places?: Array<{
            id?: string;
            formattedAddress?: string;
            location?: { latitude?: number; longitude?: number };
          }>;
        };
        const firstPlace = placesData.places?.[0];
        if (
          firstPlace?.location?.latitude !== undefined &&
          firstPlace?.location?.longitude !== undefined
        ) {
          cachedParlourLocation = {
            lat: firstPlace.location.latitude,
            lng: firstPlace.location.longitude,
            placeId: firstPlace.id || '',
            formattedAddress:
              firstPlace.formattedAddress || PARLOUR_INFO.fullAddress,
            cachedAt: Date.now(),
          };
          res.json({
            apiKey,
            location: {
              lat: cachedParlourLocation.lat,
              lng: cachedParlourLocation.lng,
              placeId: cachedParlourLocation.placeId,
              formattedAddress: cachedParlourLocation.formattedAddress,
            },
          });
          return;
        }
      }

      res.json({ apiKey, location: null });
    } catch (err) {
      console.error('Maps location lookup error:', err);
      res.json({ apiKey, location: null });
    }
  });

  // Nearby landmarks & commuter hubs around Omalur via Google Maps Places API (New)
  app.get('/api/maps/nearby-hubs', async (_req, res) => {
    const apiKey =
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      '';

    if (!apiKey) {
      res.json({ hubs: [], parlourLocation: cachedParlourLocation });
      return;
    }

    if (
      cachedNearbyHubs &&
      Date.now() - cachedNearbyHubs.cachedAt < MAPS_CACHE_TTL_MS
    ) {
      res.json({
        hubs: cachedNearbyHubs.hubs,
        parlourLocation: cachedParlourLocation,
      });
      return;
    }

    try {
      // Ensure parlour coordinates exist first
      if (!cachedParlourLocation) {
        const queryAddress =
          'Karur Vysya Bank, Dharmapuri Main Road, Omalur, Tamil Nadu 636455, India';
        const placesLocRes = await fetch(
          'https://places.googleapis.com/v1/places:searchText',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Goog-Api-Key': apiKey,
              'X-Goog-FieldMask':
                'places.id,places.formattedAddress,places.location',
              'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
            },
            body: JSON.stringify({
              textQuery: queryAddress,
              regionCode: 'IN',
              languageCode: 'en',
            }),
          }
        );

        if (placesLocRes.status === 429) {
          res.status(429).json({
            error: {
              status: 'RESOURCE_EXHAUSTED',
              message: 'Google Maps Places quota exceeded.',
            },
          });
          return;
        }

        if (placesLocRes.ok) {
          const locData = (await placesLocRes.json()) as {
            places?: Array<{
              id?: string;
              formattedAddress?: string;
              location?: { latitude?: number; longitude?: number };
            }>;
          };
          const first = locData.places?.[0];
          if (
            first?.location?.latitude !== undefined &&
            first?.location?.longitude !== undefined
          ) {
            cachedParlourLocation = {
              lat: first.location.latitude,
              lng: first.location.longitude,
              placeId: first.id || '',
              formattedAddress: first.formattedAddress || PARLOUR_INFO.fullAddress,
              cachedAt: Date.now(),
            };
          }
        }
      }

      if (!cachedParlourLocation) {
        res.json({ hubs: [], parlourLocation: null });
        return;
      }

      // Search nearby transit stations, colleges, banks & shopping hubs within 12 km of Omalur studio
      const nearbyRes = await fetch(
        'https://places.googleapis.com/v1/places:searchNearby',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': apiKey,
            'X-Goog-FieldMask':
              'places.id,places.displayName,places.shortFormattedAddress,places.location,places.primaryTypeDisplayName',
            'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
          },
          body: JSON.stringify({
            includedTypes: [
              'bus_station',
              'train_station',
              'university',
              'shopping_mall',
              'bank',
            ],
            maxResultCount: 10,
            rankPreference: 'DISTANCE',
            languageCode: 'en',
            regionCode: 'IN',
            locationRestriction: {
              circle: {
                center: {
                  latitude: cachedParlourLocation.lat,
                  longitude: cachedParlourLocation.lng,
                },
                radius: 12000.0,
              },
            },
          }),
        }
      );

      if (nearbyRes.status === 429) {
        res.status(429).json({
          error: {
            status: 'RESOURCE_EXHAUSTED',
            message: 'Google Maps Places Nearby Search quota exceeded.',
          },
        });
        return;
      }

      if (!nearbyRes.ok) {
        res.json({ hubs: [], parlourLocation: cachedParlourLocation });
        return;
      }

      const nearbyData = (await nearbyRes.json()) as {
        places?: Array<{
          id?: string;
          displayName?: { text?: string };
          shortFormattedAddress?: string;
          primaryTypeDisplayName?: { text?: string };
          location?: { latitude?: number; longitude?: number };
        }>;
      };

      const rawPlaces = Array.isArray(nearbyData.places) ? nearbyData.places : [];
      const hubs: NearbyHub[] = rawPlaces
        .filter(
          (p) =>
            p.id &&
            p.displayName?.text &&
            p.location?.latitude !== undefined &&
            p.location?.longitude !== undefined
        )
        .map((p) => {
          const lat = p.location!.latitude!;
          const lng = p.location!.longitude!;
          return {
            placeId: p.id!,
            name: p.displayName!.text!,
            address: p.shortFormattedAddress || 'Omalur, Tamil Nadu',
            category: p.primaryTypeDisplayName?.text || 'Local Hub',
            lat,
            lng,
            distanceKm: haversineKm(
              cachedParlourLocation!.lat,
              cachedParlourLocation!.lng,
              lat,
              lng
            ),
          };
        });

      cachedNearbyHubs = { hubs, cachedAt: Date.now() };
      res.json({ hubs, parlourLocation: cachedParlourLocation });
    } catch (err) {
      console.error('Nearby hubs lookup error:', err);
      res.json({ hubs: [], parlourLocation: cachedParlourLocation });
    }
  });

  // Loyalty card lookup / auto-register
  app.get('/api/loyalty/:phone', async (req, res) => {
    const phone = normalizePhone(req.params.phone || '');
    if (phone.length !== 10) {
      res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
      return;
    }

    const db = await ensureDb();
    let profile = db.loyalty[phone];
    if (!profile) {
      const guestName = typeof req.query.name === 'string' ? req.query.name : 'Valued Guest';
      profile = buildLoyaltyProfile(phone, guestName);
      db.loyalty[phone] = profile;
      await saveDb(db);
    } else {
      profile = buildLoyaltyProfile(phone, profile.name, profile);
    }

    res.json({ profile });
  });

  // Staff / Reception stamp check-in for walk-in visits
  app.post('/api/loyalty/stamp', async (req, res) => {
    const rawPhone = String(req.body?.phone ?? '');
    const customerName = String(req.body?.name ?? '').trim();
    const note = String(req.body?.note ?? 'In-parlour visit check-in').trim();
    const phone = normalizePhone(rawPhone);

    if (phone.length !== 10) {
      res.status(400).json({ error: 'Please provide a valid 10-digit mobile number.' });
      return;
    }

    const db = await ensureDb();
    const existing = db.loyalty[phone];
    const base = buildLoyaltyProfile(phone, customerName || existing?.name || 'Valued Guest', existing);
    const updated = awardStampToProfile(base, note, false);
    db.loyalty[phone] = updated;
    await saveDb(db);

    res.json({ profile: updated });
  });

  // Normalize legacy booking records to include payment fields
  const normalizeBooking = (b: BookingRecord): BookingRecord => ({
    ...b,
    paymentOption: b.paymentOption || 'after_visit',
    paymentMethod: b.paymentMethod || 'cash',
    paymentStatus: b.paymentStatus || 'pending_at_parlour',
    amountPaid: typeof b.amountPaid === 'number' ? b.amountPaid : 0,
    paymentReference: b.paymentReference || '',
    assignedStaff: b.assignedStaff || '',
  });

  // List bookings (optionally filtered by phone)
  app.get('/api/bookings', async (req, res) => {
    const db = await ensureDb();
    const filterPhone = typeof req.query.phone === 'string' ? normalizePhone(req.query.phone) : '';
    const allBookings = db.bookings.map(normalizeBooking);
    const bookings = filterPhone
      ? allBookings.filter((b) => b.phone === filterPhone)
      : allBookings;

    res.json({ bookings });
  });

  // Owner & Staff Platform overview (bookings, payments summary, loyalty ledger)
  app.get('/api/owner/overview', async (_req, res) => {
    const db = await ensureDb();
    const bookings = db.bookings.map(normalizeBooking);
    const loyaltyMembers = Object.values(db.loyalty).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );

    const activeBookings = bookings.filter((b) => b.status !== 'cancelled');
    const totalRevenueBooked = activeBookings.reduce((sum, b) => sum + b.finalTotal, 0);
    const totalCollected = activeBookings.reduce((sum, b) => sum + b.amountPaid, 0);
    const totalPending = activeBookings.reduce(
      (sum, b) => sum + Math.max(0, b.finalTotal - b.amountPaid),
      0
    );
    const preBookingCount = activeBookings.filter(
      (b) => b.paymentOption === 'pre_booking'
    ).length;

    res.json({
      bookings,
      loyaltyMembers,
      summary: {
        totalBookings: bookings.length,
        confirmedCount: bookings.filter((b) => b.status === 'confirmed').length,
        completedCount: bookings.filter((b) => b.status === 'completed').length,
        totalRevenueBooked,
        totalCollected,
        totalPending,
        preBookingCount,
        totalLoyaltyMembers: loyaltyMembers.length,
      },
    });
  });

  // Create online booking + automatically track visit, payment choice & award loyalty stamp
  app.post('/api/bookings', async (req, res) => {
    const customerName = String(req.body?.customerName ?? '').trim();
    const phone = normalizePhone(String(req.body?.phone ?? ''));
    const date = String(req.body?.date ?? '').trim();
    const timeSlot = String(req.body?.timeSlot ?? '').trim();
    const serviceIds = Array.isArray(req.body?.serviceIds)
      ? req.body.serviceIds.map((id: unknown) => String(id))
      : [];
    const notes = String(req.body?.notes ?? '').trim().slice(0, 400);
    const redeemReward = Boolean(req.body?.redeemReward);

    const paymentOption =
      req.body?.paymentOption === 'pre_booking' ? 'pre_booking' : 'after_visit';
    const prePaymentMode = req.body?.prePaymentMode === 'advance' ? 'advance' : 'full';
    const requestedMethod = String(req.body?.paymentMethod ?? '');
    const paymentMethod =
      paymentOption === 'pre_booking'
        ? requestedMethod === 'card'
          ? 'card'
          : 'upi'
        : requestedMethod === 'upi' || requestedMethod === 'card'
        ? requestedMethod
        : 'cash';
    const paymentReference = String(req.body?.paymentReference ?? '')
      .trim()
      .slice(0, 60);

    if (!customerName || customerName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (phone.length !== 10) {
      res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
      return;
    }
    if (!date) {
      res.status(400).json({ error: 'Please select a preferred appointment date.' });
      return;
    }
    if (!TIME_SLOTS.includes(timeSlot)) {
      res.status(400).json({ error: 'Please select an available time slot.' });
      return;
    }

    const selectedServices = SERVICES.filter((s) => serviceIds.includes(s.id));
    if (selectedServices.length === 0) {
      res.status(400).json({ error: 'Please choose at least one beauty service.' });
      return;
    }

    if (paymentOption === 'pre_booking' && paymentReference.length < 4) {
      res.status(400).json({
        error:
          'Please enter your UPI / online payment reference or transaction ID (min 4 characters) to confirm pre-booking payment.',
      });
      return;
    }

    const db = await ensureDb();
    const existingLoyalty = db.loyalty[phone];
    const currentLoyalty = buildLoyaltyProfile(phone, customerName, existingLoyalty);

    const subtotal = selectedServices.reduce((sum, item) => sum + item.price, 0);
    const eligibleSubtotal = selectedServices
      .filter((item) => item.loyaltyEligible)
      .reduce((sum, item) => sum + item.price, 0);

    const discountPercent = currentLoyalty.tier.discountPercent;
    const discountAmount = Math.round((eligibleSubtotal * discountPercent) / 100);

    const canRedeem = redeemReward && currentLoyalty.rewardsAvailable > 0;
    const afterTierTotal = Math.max(0, subtotal - discountAmount);
    const rewardCap = selectedServices.some((s) => s.id === 'saffron-rose-glow-facial')
      ? 950
      : 500;
    const rewardDiscountAmount = canRedeem ? Math.min(afterTierTotal, rewardCap) : 0;
    const finalTotal = Math.max(0, afterTierTotal - rewardDiscountAmount);

    let paymentStatus: BookingRecord['paymentStatus'] = 'pending_at_parlour';
    let amountPaid = 0;
    if (paymentOption === 'pre_booking') {
      if (prePaymentMode === 'advance' && finalTotal > 0) {
        amountPaid = Math.max(100, Math.round(finalTotal * 0.3));
        paymentStatus = amountPaid >= finalTotal ? 'paid' : 'advance_paid';
      } else {
        amountPaid = finalTotal;
        paymentStatus = 'paid';
      }
    }

    const bookingCode = `SB-${Math.floor(1000 + Math.random() * 9000)}`;
    const booking: BookingRecord = {
      id: `bk-${Date.now()}`,
      code: bookingCode,
      customerName,
      phone,
      date,
      timeSlot,
      serviceIds: selectedServices.map((s) => s.id),
      serviceNames: selectedServices.map((s) => s.name),
      subtotal,
      discountPercent,
      discountAmount,
      rewardDiscountAmount,
      finalTotal,
      redeemedReward: canRedeem,
      paymentOption,
      paymentMethod,
      paymentStatus,
      amountPaid,
      paymentReference,
      assignedStaff: '',
      notes,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    };

    const updatedLoyalty = awardStampToProfile(
      currentLoyalty,
      `Booked ${selectedServices[0].name}${selectedServices.length > 1 ? ` +${selectedServices.length - 1} more` : ''} (${date})`,
      canRedeem
    );

    db.loyalty[phone] = updatedLoyalty;
    db.bookings.unshift(booking);
    await saveDb(db);

    res.status(201).json({
      booking,
      loyalty: updatedLoyalty,
    });
  });

  // Update booking status, payment settlement, or staff assignment (Owner & Staff Platform)
  app.patch('/api/bookings/:id', async (req, res) => {
    const { id } = req.params;
    const db = await ensureDb();
    const index = db.bookings.findIndex((b) => b.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }

    const existing = normalizeBooking(db.bookings[index]);
    const nextStatus = req.body?.status;
    const nextPaymentStatus = req.body?.paymentStatus;
    const nextPaymentMethod = req.body?.paymentMethod;
    const nextAssignedStaff = req.body?.assignedStaff;
    const nextPaymentReference = req.body?.paymentReference;
    const nextAmountPaid = req.body?.amountPaid;

    if (
      nextStatus !== undefined &&
      !['confirmed', 'completed', 'cancelled'].includes(nextStatus)
    ) {
      res.status(400).json({ error: 'Invalid booking status.' });
      return;
    }

    if (
      nextPaymentStatus !== undefined &&
      !['paid', 'advance_paid', 'pending_at_parlour'].includes(nextPaymentStatus)
    ) {
      res.status(400).json({ error: 'Invalid payment status.' });
      return;
    }

    if (
      nextPaymentMethod !== undefined &&
      !['upi', 'card', 'cash'].includes(nextPaymentMethod)
    ) {
      res.status(400).json({ error: 'Invalid payment method.' });
      return;
    }

    const updated: BookingRecord = {
      ...existing,
      status: nextStatus ?? existing.status,
      paymentStatus: nextPaymentStatus ?? existing.paymentStatus,
      paymentMethod: nextPaymentMethod ?? existing.paymentMethod,
      assignedStaff:
        typeof nextAssignedStaff === 'string'
          ? nextAssignedStaff.slice(0, 80)
          : existing.assignedStaff,
      paymentReference:
        typeof nextPaymentReference === 'string'
          ? nextPaymentReference.trim().slice(0, 60)
          : existing.paymentReference,
      amountPaid:
        typeof nextAmountPaid === 'number' && nextAmountPaid >= 0
          ? Math.min(existing.finalTotal, Math.round(nextAmountPaid))
          : nextPaymentStatus === 'paid'
          ? existing.finalTotal
          : existing.amountPaid,
    };

    db.bookings[index] = updated;
    await saveDb(db);

    res.json({ booking: updated });
  });

  // AI Beauty Advisor Chat Endpoint
  app.post('/api/chat', async (req, res) => {
    if (!ai) {
      res.status(503).json({
        error: 'Beauty Advisor AI is not configured yet. Please ensure GEMINI_API_KEY is set.',
      });
      return;
    }

    const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const rawPhone = typeof req.body?.customerPhone === 'string' ? req.body.customerPhone : '';
    const phone = normalizePhone(rawPhone);

    if (messages.length === 0) {
      res.status(400).json({ error: 'Please enter a message.' });
      return;
    }

    let loyaltyContext = 'The guest has not entered a loyalty phone number yet.';
    if (phone.length === 10) {
      const db = await ensureDb();
      const profile = db.loyalty[phone];
      if (profile) {
        loyaltyContext = `The guest (${profile.name}, mobile ${phone}) currently has ${profile.stamps}/8 stamps (${profile.tier.name}, ${profile.tier.discountPercent}% loyalty discount, ${profile.rewardsAvailable} free reward(s) ready, ${profile.totalVisits} total visits).`;
      } else {
        loyaltyContext = `The guest mobile ${phone} is new (0 stamps) and will earn their 1st stamp automatically on booking.`;
      }
    }

    const menuSummary = SERVICES.map(
      (s) => `- ID: ${s.id} | ${s.name} (${s.category}) | ₹${s.price} | ${s.durationMins} mins | ${s.description}`
    ).join('\n');

    const loyaltySummary = LOYALTY_TIERS.map(
      (t) => `- ${t.name} (${t.minStamps}+ stamps): ${t.perkSummary}`
    ).join('\n');

    const systemInstruction = `You are the warm, knowledgeable Beauty Advisor & Booking Concierge for "${PARLOUR_INFO.name}" (${PARLOUR_INFO.brandFull}, ${PARLOUR_INFO.established}), located at ${PARLOUR_INFO.fullAddress} (Mobile: ${PARLOUR_INFO.phoneFormatted}, Instagram: @${PARLOUR_INFO.instagramHandle}, Hours: ${PARLOUR_INFO.hours}).

Your role:
1. Give personalized, practical beauty, skincare, haircare, and South Indian bridal prep advice tailored to the user's skin type, hair texture, budget, or upcoming occasion.
2. Recommend specific treatments from Subham Beauty's real menu below with exact ₹ prices and durations.
3. Explain the Digital Loyalty Stamp Card clearly when asked: every visit earns 1 stamp automatically (3 stamps = Silver Glow 10% off, 6 stamps = Gold Radiance 15% off, 8 stamps = Free Herbal Glow Facial worth ₹950 or ₹500 off).
4. Help with booking support: suggest ideal time slots (${TIME_SLOTS.join(', ')}) and remind them they can click any recommended service button right below your message to pre-fill the online booking form, or call ${PARLOUR_INFO.phone}.

Current Guest Context:
${loyaltyContext}

Subham Beauty Official Service Menu:
${menuSummary}

Loyalty Program Tiers:
${loyaltySummary}

Keep responses concise, warm, clear, and practical (2-4 short sentences or neat short points). Only include service IDs from the official menu above in recommendedServiceIds.`;

    const conversation = messages
      .slice(-10)
      .map((m: { role: string; content: string }) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.content || '').slice(0, 1500) }],
      }));

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: conversation,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Warm, personalized beauty advice and booking support answer.',
              },
              recommendedServiceIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Up to 3 matching service IDs from the Subham Beauty menu.',
              },
              suggestedNote: {
                type: Type.STRING,
                description: 'Optional short booking note summarizing their preference.',
              },
            },
            required: ['reply', 'recommendedServiceIds'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText || '{}') as {
        reply?: string;
        recommendedServiceIds?: string[];
        suggestedNote?: string;
      };

      const validIds = new Set(SERVICES.map((s) => s.id));
      const safeServiceIds = Array.isArray(parsed.recommendedServiceIds)
        ? parsed.recommendedServiceIds.filter((id) => validIds.has(id)).slice(0, 3)
        : [];

      res.json({
        reply:
          parsed.reply ||
          `I'd love to help you choose the right treatment at Subham Beauty! You can also call us directly at ${PARLOUR_INFO.phone}.`,
        recommendedServiceIds: safeServiceIds,
        suggestedNote: parsed.suggestedNote || '',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to reach Beauty Advisor right now.';
      console.error('Gemini chat error:', message);
      res.status(502).json({
        error: `Beauty Advisor could not respond right now (${message}). Please try again or call ${PARLOUR_INFO.phone}.`,
      });
    }
  });

  function buildFallbackOutreach(
    targetArea: string,
    campaignType: string,
    language: string,
    websiteUrl: string
  ) {
    const linkLine = websiteUrl ? `Book online: ${websiteUrl}` : 'Book online on our website';
    if (language === 'Tamil') {
      return {
        whatsappMessage: `வணக்கம் ${targetArea}! 🌸\n${PARLOUR_INFO.name} (${PARLOUR_INFO.addressLine1}, தர்மபுரி மெயின் ரோடு, ஓமலூர் 636455) இப்போது ${campaignType} சிறப்பாக வழங்குகிறது.\n8-ஸ்டாம்ப் டிஜிட்டல் கார்டு மூலம் 10%–15% தள்ளுபடி & 8வது வருகையில் இலவச Herbal Facial!\n${linkLine}\nதொடர்புக்கு: ${PARLOUR_INFO.phoneFormatted}`,
        instagramCaption: `${targetArea} வாசிகளே, ஓமலூரின் நம்பிக்கையான அழகு நிலையம் ${PARLOUR_INFO.name}! ✨ ${campaignType} & பிரைடல் மேக்கப் புக்கிங் தொடங்கிவிட்டது.\n📍 ${PARLOUR_INFO.fullAddress}\n📞 ${PARLOUR_INFO.phone}\n#SubhamBeautyOmalur #OmalurBeautyParlour #SalemBridal #Omalur #Karuppur #Tharamangalam`,
        googlePostTitle: `${campaignType} — ${PARLOUR_INFO.name}, Omalur`,
        googlePostBody: `Serving ${targetArea} from ${PARLOUR_INFO.addressLine1}, Dharmapuri Main Road, Omalur 636455. Visit our studio or book online (${websiteUrl || PARLOUR_INFO.phone}) to unlock 10%–15% digital stamp card rewards.`,
      };
    }
    if (language === 'Tanglish') {
      return {
        whatsappMessage: `Vanakkam ${targetArea}! 🌸\nOmalur-la namma ${PARLOUR_INFO.name} (${PARLOUR_INFO.addressLine1}, Dharmapuri Main Rd) studio-la ippo ${campaignType} special booking open-a irukku!\n✨ 8-Stamp Digital Loyalty Card-la 10% to 15% discount + 8th visit Free Herbal Glow Facial.\n🌐 ${linkLine}\n📞 Call / WhatsApp: ${PARLOUR_INFO.phoneFormatted}`,
        instagramCaption: `${targetArea} friends! ✨ Visit ${PARLOUR_INFO.name} right opposite Karur Vysya Bank, Dharmapuri Main Road, Omalur for ${campaignType}.\nOnline-la slot book pannunga & stamps collect pannunga!\n📲 Follow @${PARLOUR_INFO.instagramHandle} | Call ${PARLOUR_INFO.phone}\n#SubhamBeauty #OmalurBeautyParlour #Omalur #OmalurBridal #SalemBeauty #Tharamangalam #Karuppur`,
        googlePostTitle: `${campaignType} near ${targetArea}`,
        googlePostBody: `Looking for trusted bridal, skin, hair, nail, and waxing care near ${targetArea}? Visit ${PARLOUR_INFO.name} at ${PARLOUR_INFO.fullAddress} or book online now to earn automatic loyalty discounts.`,
      };
    }
    return {
      whatsappMessage: `Vanakkam ${targetArea}! 🌸\nVisit ${PARLOUR_INFO.name} (${PARLOUR_INFO.addressLine1}, Dharmapuri Main Road, Omalur 636455) for ${campaignType}.\nCollect digital loyalty stamps on every visit for 10%–15% automatic discounts and a complimentary Herbal Glow Facial!\n${linkLine}\nCall / WhatsApp: ${PARLOUR_INFO.phoneFormatted}`,
      instagramCaption: `Serving ${targetArea} & all of Omalur with ${campaignType} at ${PARLOUR_INFO.name}! ✨\n📍 ${PARLOUR_INFO.fullAddress}\n📲 Follow @${PARLOUR_INFO.instagramHandle} · Call ${PARLOUR_INFO.phone}\n#SubhamBeauty #OmalurBeautyParlour #Omalur636455 #SalemBridalMakeup #KoreanFacialOmalur`,
      googlePostTitle: `${campaignType} at ${PARLOUR_INFO.name}, Omalur`,
      googlePostBody: `Easy access from ${targetArea} — located at ${PARLOUR_INFO.fullAddress}. Explore our full price list, book your slot online, and collect digital stamps on every visit.`,
    };
  }

  // Local Omalur Outreach & Campaign Generator for Owner & Staff Platform
  app.post('/api/outreach/generate', async (req, res) => {
    const targetArea = String(req.body?.targetArea ?? 'Omalur & Nearby Areas').trim().slice(0, 100);
    const campaignType = String(req.body?.campaignType ?? 'Bridal, Skin & Hair Specials').trim().slice(0, 120);
    const language = String(req.body?.language ?? 'English').trim();
    const websiteUrl = String(req.body?.websiteUrl ?? process.env.APP_URL ?? '').trim().slice(0, 200);

    if (!ai) {
      res.json(buildFallbackOutreach(targetArea, campaignType, language, websiteUrl));
      return;
    }

    const prompt = `Create a warm, high-converting local beauty parlour outreach kit for "${PARLOUR_INFO.name}" (${PARLOUR_INFO.brandFull}) to attract people living near ${targetArea} to visit our website and walk into our studio.

Studio details:
- Address: ${PARLOUR_INFO.fullAddress}
- Phone & WhatsApp: ${PARLOUR_INFO.phoneFormatted}
- Instagram: @${PARLOUR_INFO.instagramHandle}
- Website link to include: ${websiteUrl || 'our online booking page'}
- Campaign focus: ${campaignType}
- Preferred Language/Style: ${language} (if Tanglish, write natural Tamil-English spoken around Omalur/Salem in English script; if Tamil, write clear Tamil script with key English service names).
- Loyalty hook: 8-stamp digital card (10% off at 3rd visit, 15% off at 6th visit, Free Herbal Glow Facial ₹950 or ₹500 off at 8th visit).
- Key services & pricing highlights: Eyebrow ₹50, Straight Hair Cut ₹300, Korean Glass Skin Facial ₹2,200, HydraFacial ₹2,500, Red Wine Facial ₹1,500, Normal/Premium/Luxury Manicure & Pedicure from ₹550, Nail Extensions ₹1,650, Half/Full-Hand & Bridal Mehndi from ₹550, Waxing from ₹150.

Return crisp, ready-to-paste copy with zero placeholder brackets.`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              whatsappMessage: {
                type: Type.STRING,
                description: 'Ready-to-send WhatsApp broadcast message inviting nearby residents to visit the website & studio.',
              },
              instagramCaption: {
                type: Type.STRING,
                description: 'Engaging Instagram post/reel caption with local Omalur & Salem hashtags.',
              },
              googlePostTitle: {
                type: Type.STRING,
                description: 'Short catchy headline for a Google Business Profile local offer post.',
              },
              googlePostBody: {
                type: Type.STRING,
                description: 'Concise 2-3 sentence Google Business Profile update targeting local searchers near Omalur.',
              },
            },
            required: [
              'whatsappMessage',
              'instagramCaption',
              'googlePostTitle',
              'googlePostBody',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '').trim() || '{}');
      res.json(parsed);
    } catch (error) {
      console.warn('Outreach AI fallback activated:', error instanceof Error ? error.message : error);
      res.json(buildFallbackOutreach(targetArea, campaignType, language, websiteUrl));
    }
  });

  // Vite dev middleware or production static build
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Subham Beauty server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start Subham Beauty server:', err);
  process.exit(1);
});
