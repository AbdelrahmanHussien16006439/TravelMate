/**
 * Final-evaluation seed (Member 1). Creates every row of the course "Seed List" relative to the
 * evaluation date D, using the official reference datasets (their original IDs).
 *
 * Run from backend/ with the backend AND `stripe listen` running (confirmed bookings are made
 * through the real API with real Stripe test payments):
 *   npm run seed:eval -- --date 2026-12-17          -> remove old evaluation (and demo) data, seed everything
 *   npm run seed:eval -- --date 2026-12-17 --reset  -> same; use after the evaluation to restore the data
 *   npm run seed:eval -- --remove                   -> only remove the evaluation data
 *   npm run seed:eval:reapply                       -> re-create the time-sensitive rows (lock, hold, session)
 *   npm run seed:eval:reapply -- --lock | --hold | --session   -> only one of them
 *
 * Luxor is not in the official datasets, so the Cairo <-> Luxor rows use Cairo <-> Dubai.
 * Every account uses EVAL_PASSWORD. A summary is written to EVAL_SUMMARY_FILE.
 */
import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { mkdirSync, writeFileSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';
import { DateTime } from 'luxon';
import mongoose, { Types } from 'mongoose';
import Stripe from 'stripe';
import { BCRYPT_SALT_ROUNDS } from '../modules/users/users.constants';
import { DEMO_AIRLINES, DEMO_EMAIL_DOMAIN, DEMO_HOTELS } from './demo-data';
import {
  EXTRA_AIRLINE_CODES,
  EXTRA_HOTEL_NAMES,
  seedExtras,
} from './eval-extras';

/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return, @typescript-eslint/restrict-template-expressions, @typescript-eslint/no-unnecessary-type-assertion */
type Doc = Record<string, any>;
type Db = mongoose.mongo.Db;

const API = process.env.EVAL_API_URL ?? 'http://localhost:4000/api';
const DOMAIN = 'eval.travelmate.com';
export const EVAL_PASSWORD = 'TravelEval2026!';
const EVAL_SUMMARY_FILE =
  process.env.EVAL_SUMMARY_FILE ??
  join(
    homedir(),
    'OneDrive',
    'Desktop',
    'TravelMate eval files',
    'seed-summary.txt',
  );
const AIRLINE_CODES = ['PH', 'RS', 'SW', 'SPX', ...EXTRA_AIRLINE_CODES]; // SPX = AL3, created live
const HOTEL_NAMES = [
  'Nile Grand Hotel Cairo',
  'Zamalek Garden Inn',
  'Dubai Creek Hotel',
  'Karnak Palace Hotel',
  ...EXTRA_HOTEL_NAMES,
];
const TIERS = [
  { daysBefore: 7, refundPercent: 100 },
  { daysBefore: 3, refundPercent: 50 },
  { daysBefore: 1, refundPercent: 20 },
];
const img = (name: string) => ({
  id: new Types.ObjectId().toString(),
  url: `/eval/${name}`,
});
const email = (key: string) => `${key}@${DOMAIN}`;
const ref = () => randomBytes(6).toString('hex').toUpperCase();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

const now = new Date();
const D = DateTime.fromISO(
  arg('--date') ?? DateTime.now().setZone('Africa/Cairo').toISODate()!,
  { zone: 'utc' },
).startOf('day');
if (!D.isValid) throw new Error('Use --date YYYY-MM-DD');
const day = (n: number) => D.plus({ days: n }); // UTC midnight of D+n
const iso = (n: number) => day(n).toISODate()!;

const USERS = [
  { key: 'u1', name: 'Mariam Adel' },
  { key: 'u2', name: 'Youssef Nabil' },
  { key: 'u3', name: 'Karim Fawzy' },
  { key: 'u4', name: 'Nour Hassan' },
  { key: 'u5', name: 'Hana Samir' },
  { key: 'u6', name: 'Omar Tarek' },
  { key: 'u7', name: 'Laila Mostafa' },
  ...[
    'Ahmed Saleh',
    'Salma Ibrahim',
    'Mostafa Kamal',
    'Dina Raafat',
    'Tarek Hosny',
    'Rana Wagdy',
    'Sherif Lotfy',
    'Mai Ezzat',
    'Hossam Nagy',
    'Yara Sobhy',
  ].map((name, i) => ({ key: `r${String(i + 1).padStart(2, '0')}`, name })),
];

/* ------------------------------------------------------------------ removal */

async function removeSet(
  db: Db,
  emailRegex: RegExp,
  airlineCodes: string[],
  hotelNames: string[],
  label: string,
) {
  const ids = async (col: string, filter: Doc) =>
    (await db.collection(col).find(filter).project({ _id: 1 }).toArray()).map(
      (d) => d._id,
    );
  const userIds = await ids('users', { email: { $regex: emailRegex } });
  const airlineIds = await ids('airlines', { code: { $in: airlineCodes } });
  const hotelIds = await ids('hotels', { name: { $in: hotelNames } });
  const flightIds = await ids('flights', { airlineId: { $in: airlineIds } });
  const fbIds = await ids('flightbookings', {
    $or: [
      { userId: { $in: userIds } },
      { airlineId: { $in: airlineIds } },
      { 'segments.flightId': { $in: flightIds } },
    ],
  });
  const hbIds = await ids('hotelbookings', {
    $or: [{ userId: { $in: userIds } }, { hotelId: { $in: hotelIds } }],
  });
  const bookingIds = [...fbIds, ...hbIds];
  const postIds = await ids('posts', { authorId: { $in: userIds } });
  const commentIds = await ids('comments', {
    $or: [{ postId: { $in: postIds } }, { authorId: { $in: userIds } }],
  });
  const reviewIds = await ids('reviews', {
    $or: [{ hotelId: { $in: hotelIds } }, { userId: { $in: userIds } }],
  });
  const itineraryIds = await ids('itineraries', { ownerId: { $in: userIds } });
  const targets = [...postIds, ...commentIds, ...reviewIds, ...itineraryIds];

  const del = async (col: string, filter: Doc) =>
    (await db.collection(col).deleteMany(filter)).deletedCount;
  const counts: Doc = {
    payments: await del('payments', {
      $or: [{ bookingId: { $in: bookingIds } }, { userId: { $in: userIds } }],
    }),
    refunds: await del('refunds', { bookingId: { $in: bookingIds } }),
    roomnights: await del('roomnights', {
      $or: [{ hotelId: { $in: hotelIds } }, { hotelBookingId: { $in: hbIds } }],
    }),
    flightbookings: await del('flightbookings', { _id: { $in: fbIds } }),
    hotelbookings: await del('hotelbookings', { _id: { $in: hbIds } }),
    reports: await del('reports', {
      $or: [{ reporterId: { $in: userIds } }, { targetId: { $in: targets } }],
    }),
    reviews: await del('reviews', { _id: { $in: reviewIds } }),
    likes: await del('likes', {
      $or: [{ postId: { $in: postIds } }, { userId: { $in: userIds } }],
    }),
    comments: await del('comments', { _id: { $in: commentIds } }),
    posts: await del('posts', { _id: { $in: postIds } }),
    itineraries: await del('itineraries', { _id: { $in: itineraryIds } }),
    notifications: await del('notifications', { userId: { $in: userIds } }),
    sessions: await del('sessions', { userId: { $in: userIds } }),
    rooms: await del('rooms', { hotelId: { $in: hotelIds } }),
    hotels: await del('hotels', { _id: { $in: hotelIds } }),
    flights: await del('flights', { _id: { $in: flightIds } }),
    airlines: await del('airlines', { _id: { $in: airlineIds } }),
    users: await del('users', { _id: { $in: userIds } }),
  };
  const summary = Object.entries(counts)
    .filter(([, n]) => n)
    .map(([k, n]) => `${n} ${k}`)
    .join(', ');
  console.log(`Removed ${label}: ${summary || 'nothing'}`);
}

const removeEval = (db: Db) =>
  removeSet(
    db,
    new RegExp(`@${DOMAIN.replace(/\./g, '\\.')}$`),
    AIRLINE_CODES,
    HOTEL_NAMES,
    'evaluation data',
  );
const removeDemo = (db: Db) =>
  removeSet(
    db,
    new RegExp(`@${DEMO_EMAIL_DOMAIN.replace(/\./g, '\\.')}$`),
    DEMO_AIRLINES.map((a) => a.code),
    DEMO_HOTELS.map((h) => h.name),
    'demo data',
  );

/* ------------------------------------------------------------------ API helpers */

class Client {
  cookies = new Map<string, string>();
  constructor(public label: string) {}
  async call(
    method: string,
    path: string,
    body?: unknown,
    okStatuses = [200, 201],
  ) {
    const res = await fetch(`${API}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; '),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    for (const c of res.headers.getSetCookie()) {
      const [pair] = c.split(';');
      const [k, ...v] = pair.split('=');
      this.cookies.set(k.trim(), v.join('='));
    }
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!okStatuses.includes(res.status)) {
      throw new Error(
        `${this.label} ${method} ${path} -> ${res.status}: ${JSON.stringify(data?.message ?? data)}`,
      );
    }
    return data;
  }
  static async login(mail: string, password = EVAL_PASSWORD) {
    const c = new Client(mail);
    await c.call('POST', '/auth/login', { email: mail, password });
    return c;
  }
}
const idOf = (d: Doc) =>
  String(d.id ?? d._id ?? d.booking?.id ?? d.booking?._id);

async function waitFor(
  check: () => Promise<boolean>,
  what: string,
  seconds = 40,
) {
  for (let i = 0; i < seconds; i++) {
    if (await check()) return;
    await sleep(1000);
  }
  throw new Error(
    `Timed out waiting for ${what} (is "stripe listen" running?)`,
  );
}

const passenger = (name: string, dob = '1995-04-12', bags = 0) => ({
  fullName: name,
  dateOfBirth: dob,
  documentNumber: `A${Math.floor(10000000 + Math.random() * 89999999)}`,
  extraBags: bags,
  extraBagsWeightKg: bags ? 23 : 0,
});

async function bookFlight(
  db: Db,
  c: Client,
  flight: Doc,
  cabin: string,
  passengers: Doc[],
  pay = true,
) {
  const cabinId = flight.cabins
    .find((x: Doc) => x.cabinClass === cabin)
    ._id.toString();
  const hold = await c.call('POST', '/flight-bookings/hold', {
    outbound: { flightId: flight._id.toString(), cabinId },
    passengers,
  });
  const id = idOf(hold);
  await c.call('POST', `/bookings/flight/${id}/accept-policies`, {
    accepted: true,
  });
  await c.call('POST', '/payments', {
    bookingType: 'flight',
    bookingId: id,
    ...(pay ? { testPaymentMethod: 'pm_card_visa' } : {}),
  });
  if (pay) {
    await waitFor(
      async () =>
        (
          await db
            .collection('flightbookings')
            .findOne({ _id: new Types.ObjectId(id) })
        )?.status === 'confirmed',
      `flight booking ${id} to confirm`,
    );
  }
  return db
    .collection('flightbookings')
    .findOne({ _id: new Types.ObjectId(id) }) as Promise<Doc>;
}

async function bookHotel(
  db: Db,
  c: Client,
  hotel: Doc,
  room: Doc,
  from: number,
  to: number,
  pay = true,
) {
  const hold = await c.call('POST', '/hotel-bookings', {
    hotelId: hotel._id.toString(),
    checkIn: iso(from),
    checkOut: iso(to),
    rooms: [{ roomId: room._id.toString(), adults: 2, childrenAges: [] }],
  });
  const id = idOf(hold);
  await c.call('POST', `/bookings/hotel/${id}/accept-policies`, {
    accepted: true,
  });
  await c.call('POST', '/payments', {
    bookingType: 'hotel',
    bookingId: id,
    ...(pay ? { testPaymentMethod: 'pm_card_visa' } : {}),
  });
  if (pay) {
    await waitFor(
      async () =>
        (
          await db
            .collection('hotelbookings')
            .findOne({ _id: new Types.ObjectId(id) })
        )?.status === 'confirmed',
      `hotel booking ${id} to confirm`,
    );
  }
  return db
    .collection('hotelbookings')
    .findOne({ _id: new Types.ObjectId(id) }) as Promise<Doc>;
}

/** Expire a pending hold the way the app does: move its expiry into the past and let the minute cron release it. */
async function expireHold(
  db: Db,
  col: 'flightbookings' | 'hotelbookings',
  booking: Doc,
) {
  const past = DateTime.fromJSDate(now).minus({ minutes: 25 }).toJSDate();
  await db.collection(col).updateOne(
    { _id: booking._id },
    {
      $set: {
        holdExpiresAt: past,
        createdAt: DateTime.fromJSDate(past).minus({ minutes: 10 }).toJSDate(),
      },
    },
  );
  if (col === 'hotelbookings')
    await db
      .collection('roomnights')
      .updateMany(
        { hotelBookingId: booking._id },
        { $set: { holdExpiresAt: past } },
      );
  await waitFor(
    async () =>
      (await db.collection(col).findOne({ _id: booking._id }))?.status ===
      'expired',
    `${col} hold to expire (cron)`,
    90,
  );
}

/* ------------------------------------------------------------------ main seed */

async function seed(db: Db, stripe: Stripe) {
  const out: string[] = [];
  const log = (s: string) => {
    console.log(s);
    out.push(s);
  };

  // Reference data (official, original IDs)
  const cities = await db.collection('cities').find().toArray();
  const countries = await db.collection('countries').find().toArray();
  const airports = await db.collection('airports').find().toArray();
  const city = (name: string) => cities.find((c) => c.name === name)!;
  const country = (code: string) => countries.find((c) => c.code === code)!;
  const airport = (code: string) => airports.find((a) => a.iataCode === code)!;
  if (!city('Cairo') || !airport('CAI') || !airport('DXB'))
    throw new Error('Run npm run seed:reference first');

  /* Accounts */
  const passwordHash = await bcrypt.hash(EVAL_PASSWORD, BCRYPT_SALT_ROUNDS);
  const base = (created: number) => ({
    passwordHash,
    preferredCurrency: 'EGP',
    status: 'active',
    termsAcceptedAt: now,
    mustChangePassword: false,
    failedLoginAttempts: 0,
    lockUntil: null,
    createdAt: DateTime.fromJSDate(now).minus({ days: created }).toJSDate(),
    updatedAt: now,
  });
  const users: Doc[] = USERS.map((u, i) => ({
    _id: new Types.ObjectId(),
    ...base(120 - i),
    name: u.name,
    email: email(u.key),
    role: 'user',
  }));
  await db.collection('users').insertMany(users);
  const U = (key: string) => users.find((u) => u.email === email(key))!;

  /* Airlines (AL1, AL2, AL4) */
  const airline = (
    name: string,
    code: string,
    logo: string,
    bag: number,
    maxBags: number,
  ) => ({
    _id: new Types.ObjectId(),
    name,
    code,
    logoUrl: `/eval/${logo}`,
    isActive: true,
    baggagePolicy: { extraBagPrice: bag, maxExtraBagsPerPassenger: maxBags },
    cancellationTiers: TIERS,
    createdAt: now,
    updatedAt: now,
  });
  const AL1 = airline('Pharaoh Airways', 'PH', 'eval-logo-ph.png', 200, 2);
  const AL2 = airline('Red Sea Air', 'RS', 'eval-logo-rs.png', 250, 2);
  const AL4 = airline('Sahara Wings', 'SW', 'eval-logo-sw.png', 200, 1);
  await db.collection('airlines').insertMany([AL1, AL2, AL4]);

  /* Flights */
  const cabin = (
    cabinClass: string,
    price: number,
    total: number,
    available = total,
    freeBags = 1,
    kg = 23,
  ) => ({
    _id: new Types.ObjectId(),
    cabinClass,
    price,
    totalSeats: total,
    availableSeats: available,
    heldSeats: 0,
    bookedSeats: total - available,
    freeBags,
    maxBagWeightKg: kg,
  });
  const flight = (
    al: Doc,
    number: string,
    from: string,
    to: string,
    offset: number,
    time: string,
    minutes: number,
    cabins?: Doc[],
    status = 'scheduled',
  ) => {
    const dep = DateTime.fromISO(`${iso(offset)}T${time}`, {
      zone: airport(from).timezone,
    });
    return {
      _id: new Types.ObjectId(),
      airlineId: al._id,
      flightNumber: number,
      departureAirportId: airport(from)._id,
      arrivalAirportId: airport(to)._id,
      departureTime: dep.toUTC().toJSDate(),
      arrivalTime: dep.plus({ minutes }).toUTC().toJSDate(),
      status,
      cabins: cabins ?? [
        cabin('economy', 1000, 30),
        cabin('business', 2000, 8, 8, 2, 32),
      ],
      createdAt: now,
      updatedAt: now,
    };
  };
  const F: Record<string, Doc> = {
    F1: flight(AL1, 'PH101', 'CAI', 'DXB', 5, '09:00', 225),
    F2: flight(AL1, 'PH102', 'DXB', 'CAI', 9, '14:00', 240),
    F3: flight(AL1, 'PH201', 'CAI', 'LHR', 12, '10:30', 300, [
      cabin('economy', 1000, 1),
      cabin('business', 2000, 4, 4, 2, 32),
    ]),
    F4: flight(AL1, 'PH301', 'CAI', 'CDG', 5, '08:00', 290),
    F5: flight(AL1, 'PH401', 'CAI', 'FRA', 10, '11:15', 255),
    F6: flight(
      AL1,
      'PH501',
      'CAI',
      'RUH',
      -10,
      '07:45',
      150,
      undefined,
      'departed',
    ),
    F7: flight(AL1, 'PH701', 'CAI', 'JFK', 14, '13:00', 690),
    F8: flight(AL2, 'RS801', 'RUH', 'DXB', 6, '16:20', 105),
    F9: flight(AL4, 'SW901', 'CAI', 'RUH', 7, '06:30', 150),
    F10: flight(AL2, 'RS110', 'RUH', 'CAI', 5, '09:40', 150),
    F11: flight(AL2, 'RS111', 'CAI', 'RUH', 8, '18:10', 150),
  };
  await db.collection('flights').insertMany(Object.values(F));

  /* Hotels and rooms */
  const hotel = (
    name: string,
    cityName: string,
    address: string,
    stars: number,
    photos: string[],
    description: string,
  ) => ({
    _id: new Types.ObjectId(),
    name,
    address,
    cityId: city(cityName)._id,
    countryId: city(cityName).countryId,
    description,
    photos: photos.map(img),
    stars,
    amenities: [
      'Free Wi-Fi',
      'Pool',
      'Gym',
      'Breakfast included',
      'Airport shuttle',
      'Spa',
    ],
    isActive: true,
    checkInTime: '14:00',
    checkOutTime: '12:00',
    cancellationTiers: TIERS,
    averageRating: 0,
    ratingsCount: 0,
    createdAt: now,
    updatedAt: now,
  });
  const H1 = hotel(
    'Nile Grand Hotel Cairo',
    'Cairo',
    '1113 Corniche El Nil, Garden City, Cairo',
    5,
    ['eval-photo-1.jpg', 'eval-photo-2.jpg', 'eval-photo-3.jpg'],
    'Riverside hotel on the Nile with views of Cairo Tower, a rooftop pool and a short drive to the Egyptian Museum.',
  );
  const H2 = hotel(
    'Zamalek Garden Inn',
    'Cairo',
    '16 Abu El Feda Street, Zamalek, Cairo',
    3,
    ['eval-photo-4.jpg'],
    'Quiet boutique inn on Zamalek island, close to cafés and the Cairo Opera House.',
  );
  const H4 = hotel(
    'Dubai Creek Hotel',
    'Dubai',
    'Baniyas Road, Deira, Dubai',
    4,
    ['eval-photo-5.jpg', 'eval-photo-12.jpg'],
    'Creek-side hotel next to the abra stations, the Gold Souk and the Spice Souk.',
  );
  H2.amenities = ['Free Wi-Fi', 'Breakfast included'];
  await db.collection('hotels').insertMany([H1, H2, H4]);

  const range = (from: number, to: number) => ({
    _id: new Types.ObjectId(),
    startDate: day(from).toJSDate(),
    endDate: day(to).toJSDate(),
  });
  const room = (h: Doc, name: string, price: number, extra: Doc = {}) => ({
    _id: new Types.ObjectId(),
    hotelId: h._id,
    name,
    type: price >= 2000 ? 'Suite' : 'Double',
    beds: 1,
    maxOccupancy: 2,
    pricePerNight: price,
    availabilityRanges: [range(1, 30)],
    blockedRanges: [],
    isActive: true,
    everReserved: false,
    createdAt: now,
    updatedAt: now,
    ...extra,
  });
  const R: Record<string, Doc> = {
    R1: room(H1, 'Room 101', 1000),
    R2: room(H1, 'Room 102', 1500),
    R3: room(H1, 'Room 103', 1200),
    R4: room(H1, 'Room 104', 1100),
    R5: room(H1, 'Room 105', 1000, { blockedRanges: [range(5, 8)] }),
    R6: room(H1, 'Room 106', 2000),
    R7: room(H1, 'Room 107', 2000, { everReserved: true }),
    R8: room(H1, 'Room 108', 900),
  };
  const H2rooms = [
    room(H2, 'Garden Room 1', 800),
    room(H2, 'Garden Room 2', 800),
  ];
  const H4rooms = [
    room(H4, 'Creek View 201', 1300),
    room(H4, 'Creek View 202', 1300),
  ];
  await db
    .collection('rooms')
    .insertMany([...Object.values(R), ...H2rooms, ...H4rooms]);

  /* Moderators */
  const mods = [
    { key: 'm1', name: 'Pharaoh Airways Ops', type: 'airline', p: AL1 },
    { key: 'm2', name: 'Red Sea Air Ops', type: 'airline', p: AL2 },
    { key: 'm3', name: 'Nile Grand Front Office', type: 'hotel', p: H1 },
    { key: 'm4', name: 'Zamalek Garden Front Desk', type: 'hotel', p: H2 },
    { key: 'm5', name: 'Sahara Wings Ops', type: 'airline', p: AL4 },
  ];
  await db.collection('users').insertMany(
    mods.map((m) => ({
      _id: new Types.ObjectId(),
      ...base(100),
      name: m.name,
      email: email(m.key),
      role: `${m.type}_moderator`,
      providerType: m.type,
      providerId: m.p._id,
    })),
  );

  /* Past data with real Stripe PaymentIntents (FB6, HB1, RV1 stays).
     PIs are created first; the payment rows are inserted afterwards so the webhook ignores them. */
  const paidIntent = async (amount: number, description: string) =>
    stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'egp',
      description,
      payment_method: 'pm_card_visa',
      confirm: true,
      automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
      metadata: { source: 'evaluation-seed' },
    });

  const pastFlightBooking = { _id: new Types.ObjectId() };
  const fb6Intent = await paidIntent(1000, 'FB6 past flight PH501');
  const hb1 = { _id: new Types.ObjectId() };
  const hb1Intent = await paidIntent(2000 * 3, 'HB1 completed stay Room 107');
  const reviewers = [
    'u5',
    'r01',
    'r02',
    'r03',
    'r04',
    'r05',
    'r06',
    'r07',
    'r08',
    'r09',
    'r10',
  ];
  const reviewRooms = [R.R2, R.R3, R.R1, R.R4, R.R8];
  const stays: Doc[] = [];
  for (const [i, key] of reviewers.entries()) {
    const r = reviewRooms[i % reviewRooms.length];
    const nights = 2 + (i % 3);
    const intent = await paidIntent(
      r.pricePerNight * nights,
      `RV1 stay ${key}`,
    );
    stays.push({
      key,
      room: r,
      nights,
      intent,
      checkIn: day(-15 - i * 6),
      bookingId: new Types.ObjectId(),
    });
  }
  await sleep(4000);

  const payment = (
    userId: Types.ObjectId,
    type: string,
    bookingId: Types.ObjectId,
    intent: Stripe.PaymentIntent,
    at: Date,
  ) => ({
    _id: new Types.ObjectId(),
    userId,
    bookingType: type,
    bookingId,
    stripePaymentIntentId: intent.id,
    amount: intent.amount / 100,
    currency: 'EGP',
    status: 'succeeded',
    createdAt: at,
    updatedAt: at,
  });
  const f6 = F.F6;
  const fb6At = DateTime.fromJSDate(f6.departureTime)
    .minus({ days: 20 })
    .toJSDate();
  const fb6Pay = payment(
    U('u1')._id,
    'flight',
    pastFlightBooking._id,
    fb6Intent,
    fb6At,
  );
  const f6Cabin = f6.cabins[0];
  await db
    .collection('flights')
    .updateOne(
      { _id: f6._id, 'cabins._id': f6Cabin._id },
      { $inc: { 'cabins.$.availableSeats': -1, 'cabins.$.bookedSeats': 1 } },
    );
  await db.collection('flightbookings').insertOne({
    _id: pastFlightBooking._id,
    userId: U('u1')._id,
    airlineId: AL1._id,
    tripType: 'one_way',
    segments: [
      {
        _id: new Types.ObjectId(),
        flightId: f6._id,
        cabinId: f6Cabin._id,
        cabinClass: 'economy',
        fare: 1000,
      },
    ],
    passengers: [
      {
        _id: new Types.ObjectId(),
        type: 'adult',
        ...passenger('Mariam Adel', '1996-02-03'),
        documentNumber: 'A12345678',
      },
    ],
    seatsHeld: 1,
    baggageFee: 0,
    totalPrice: 1000,
    status: 'completed',
    bookingReference: `FL${ref()}`,
    holdExpiresAt: DateTime.fromJSDate(fb6At).plus({ minutes: 10 }).toJSDate(),
    policyAcceptance: {
      acceptedAt: fb6At,
      policySnapshot: { cancellationTiers: TIERS },
    },
    paymentId: fb6Pay._id,
    refundId: null,
    cancelledBy: null,
    createdAt: fb6At,
    updatedAt: f6.arrivalTime,
  });

  const hotelBookingDoc = (
    id: Types.ObjectId,
    userId: Types.ObjectId,
    r: Doc,
    checkIn: DateTime,
    nights: number,
    pay: Doc,
  ) => ({
    _id: id,
    userId,
    hotelId: H1._id,
    rooms: [
      {
        _id: new Types.ObjectId(),
        roomId: r._id,
        roomName: r.name,
        pricePerNight: r.pricePerNight,
        adults: 2,
        children: [],
      },
    ],
    checkIn: checkIn.toJSDate(),
    checkOut: checkIn.plus({ days: nights }).toJSDate(),
    nights,
    totalPrice: r.pricePerNight * nights,
    status: 'completed',
    bookingReference: ref(),
    holdExpiresAt: DateTime.fromJSDate(pay.createdAt)
      .plus({ minutes: 10 })
      .toJSDate(),
    policyAcceptance: {
      acceptedAt: pay.createdAt,
      policySnapshot: {
        cancellationTiers: TIERS,
        checkInTime: '14:00',
        checkOutTime: '12:00',
      },
    },
    paymentId: pay._id,
    refundId: null,
    cancelledBy: null,
    createdAt: pay.createdAt,
    updatedAt: checkIn.plus({ days: nights }).toJSDate(),
  });
  const hb1In = day(-6);
  const hb1Pay = payment(
    U('u1')._id,
    'hotel',
    hb1._id,
    hb1Intent,
    hb1In.minus({ days: 14 }).toJSDate(),
  );
  const stayPays = stays.map((s) =>
    payment(
      U(s.key)._id,
      'hotel',
      s.bookingId,
      s.intent,
      s.checkIn.minus({ days: 10 }).toJSDate(),
    ),
  );
  await db.collection('payments').insertMany([fb6Pay, hb1Pay, ...stayPays]);
  await db
    .collection('hotelbookings')
    .insertMany([
      hotelBookingDoc(hb1._id, U('u1')._id, R.R7, hb1In, 3, hb1Pay),
      ...stays.map((s, i) =>
        hotelBookingDoc(
          s.bookingId,
          U(s.key)._id,
          s.room,
          s.checkIn,
          s.nights,
          stayPays[i],
        ),
      ),
    ]);
  await db
    .collection('rooms')
    .updateMany(
      { _id: { $in: reviewRooms.map((r) => r._id) } },
      { $set: { everReserved: true } },
    );

  const reviewTexts = [
    [
      5,
      'Wonderful stay. The Nile view from the room was unforgettable and breakfast was excellent.',
    ],
    [
      4,
      'Great location in Garden City and very helpful staff. The pool area gets busy in the afternoon.',
    ],
    [5, 'Spotless rooms, quick check-in and the rooftop at sunset is a must.'],
    [
      3,
      'Good hotel but the room faced the street and was a bit noisy at night.',
    ],
    [4, 'Comfortable beds and a good gym. Airport shuttle was on time.'],
    [5, 'Best service we had in Cairo. They arranged a felucca ride for us.'],
    [
      2,
      'Air conditioning in our room stopped twice. Staff fixed it but it took a while.',
    ],
    [4, 'Nice spa and friendly team. Breakfast could have more variety.'],
    [5, 'Perfect for a first visit to Cairo. Museum and downtown are close.'],
    [3, 'Fine for a short stay. Wi-Fi was slow in the evening.'],
    [4, 'Clean, calm and well located. Would come back.'],
  ] as const;
  const reviews = stays.map((s, i) => {
    const at = s.checkIn.plus({ days: s.nights + 1, hours: 10 + i }).toJSDate();
    return {
      _id: new Types.ObjectId(),
      userId: U(s.key)._id,
      hotelId: H1._id,
      hotelBookingId: s.bookingId,
      rating: reviewTexts[i][0],
      text: reviewTexts[i][1],
      isHidden: false,
      createdAt: at,
      updatedAt: at,
    };
  });
  await db.collection('reviews').insertMany(reviews);
  const avg =
    Math.round(
      (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length) * 10,
    ) / 10;
  await db
    .collection('hotels')
    .updateOne(
      { _id: H1._id },
      { $set: { averageRating: avg, ratingsCount: reviews.length } },
    );

  /* Blog: posts, comments, likes */
  const posts: Doc[] = [];
  const comments: Doc[] = [];
  const likes: Doc[] = [];
  const post = (
    authorKey: string,
    title: string,
    body: string,
    tags: string[],
    images: string[],
    daysAgo: number,
    status = 'published',
  ) => {
    const at = DateTime.fromJSDate(now)
      .minus({ days: daysAgo, hours: 2 })
      .toJSDate();
    const p = {
      _id: new Types.ObjectId(),
      authorId: U(authorKey)._id,
      title,
      body,
      status,
      tags,
      images: images.map(img),
      likesCount: 0,
      commentsCount: 0,
      publishedAt: status === 'published' ? at : null,
      isHidden: false,
      createdAt: at,
      updatedAt: at,
    };
    posts.push(p);
    return p;
  };
  const comment = (p: Doc, key: string, text: string, hoursAfter = 3) => {
    const at = DateTime.fromJSDate(p.createdAt)
      .plus({ hours: hoursAfter })
      .toJSDate();
    const c = {
      _id: new Types.ObjectId(),
      postId: p._id,
      authorId: U(key)._id,
      text,
      isHidden: false,
      createdAt: at,
      updatedAt: at,
    };
    comments.push(c);
    p.commentsCount += 1;
    return c;
  };
  const like = (p: Doc, key: string) => {
    likes.push({
      _id: new Types.ObjectId(),
      postId: p._id,
      userId: U(key)._id,
      createdAt: p.createdAt,
      updatedAt: p.createdAt,
    });
    p.likesCount += 1;
  };

  const P1 = post(
    'u1',
    'Packing list for a winter week in Cairo',
    'Draft: layers for cool evenings, a scarf for mosques, comfortable shoes for Giza and Saqqara...',
    ['egypt', 'packing'],
    ['eval-photo-6.jpg'],
    1,
    'draft',
  );
  const P2 = post(
    'u1',
    'Five days along the Nile: Cairo highlights',
    'From the Pyramids of Giza at sunrise to a felucca on the Nile at sunset, here is how I spent five days in Cairo, with costs and tips for every stop.',
    ['egypt', 'nile'],
    ['eval-photo-6.jpg', 'eval-photo-8.jpg'],
    6,
  );
  const P3 = post(
    'u2',
    'A first-timer guide to Khan el-Khalili',
    'How to haggle politely, where to drink mint tea and which lanes hide the best lamp workshops.',
    ['egypt', 'markets'],
    ['eval-photo-7.jpg'],
    9,
  );
  const C1 = comment(
    P2,
    'u2',
    'Great tips! The felucca at sunset is on my list now.',
  );
  comment(P2, 'u5', 'Did you book the Giza sunrise tour in advance?', 5);
  const C2 = comment(
    P2,
    'r01',
    'This post is just an ad, nobody pays these prices.',
    8,
  );
  const C3 = comment(
    P3,
    'r02',
    'Visit before 11am, it gets very crowded after lunch.',
    4,
  );
  like(P2, 'u2'); // L1
  like(P3, 'u1');

  // P4-P14: 11 "Luxor" posts by different users with distinct likes+comments scores (P13 and P14 tie)
  const luxorAuthors = [
    'r01',
    'r02',
    'r03',
    'r04',
    'r05',
    'r06',
    'r07',
    'r08',
    'r09',
    'r10',
    'u6',
  ];
  const scores = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 5];
  const likers = [
    'u1',
    'u2',
    'u5',
    'u6',
    'u7',
    'r01',
    'r02',
    'r03',
    'r04',
    'r05',
    'r06',
    'r07',
    'r08',
    'r09',
    'r10',
  ];
  const luxorTitles = [
    'Sunrise balloon ride over Luxor',
    'Karnak Temple in one morning',
    'Valley of the Kings: which tombs to pick',
    'Luxor on a budget',
    'Crossing to the West Bank of Luxor by ferry',
    'Luxor Temple at night',
    'Two days in Luxor with kids',
    'Cycling around Luxor',
    'Where to eat in Luxor',
    'Luxor to Aswan by Nile cruise',
    'Luxor photography spots',
  ];
  const luxorPosts = luxorAuthors.map((key, i) => {
    const p = post(
      key,
      luxorTitles[i],
      `Notes from my trip to Luxor: ${luxorTitles[i].toLowerCase()}. Practical tips, timings and what I would do differently next time in Luxor.`,
      ['luxor', 'egypt'],
      [`eval-photo-${(i % 6) + 6}.jpg`],
      12 + i * 2,
    );
    const commentsWanted = i === 10 ? 1 : (i % 3) + 1;
    const likesWanted = scores[i] - commentsWanted;
    likers
      .filter((k) => k !== key)
      .slice(0, likesWanted)
      .forEach((k) => like(p, k));
    for (let c = 0; c < commentsWanted; c++)
      comment(
        p,
        likers.filter((k) => k !== key)[(c + 3) % 14],
        'Thanks, very useful for planning my Luxor trip!',
        2 + c,
      );
    return p;
  });
  const P15 = post(
    'u5',
    'Cairo in 48 hours',
    'A quick weekend plan: Egyptian Museum, Islamic Cairo and dinner by the Nile.',
    ['cairo', 'egypt'],
    ['eval-photo-11.jpg'],
    20,
  );
  post(
    'u6',
    'Desert safari tips',
    'What to wear, what to bring and how to choose an operator for a desert safari.',
    ['desert'],
    ['eval-photo-10.jpg'],
    25,
  );
  await db.collection('posts').insertMany(posts);
  await db.collection('comments').insertMany(comments);
  await db.collection('likes').insertMany(likes);

  /* Itineraries */
  const EG = country('EG')._id;
  const AE = country('AE')._id;
  const cairo = city('Cairo')._id;
  const dubai = city('Dubai')._id;
  const activity = (
    name: string,
    cost?: number,
    currency = 'EGP',
    image?: string,
    time = '10:00',
  ) => ({
    _id: new Types.ObjectId(),
    name,
    description: `${name}.`,
    time,
    ...(cost !== undefined ? { cost, currency } : {}),
    images: image ? [img(image)] : [],
  });
  const budget = (
    category: string,
    amount: number,
    currency = 'EGP',
    note?: string,
  ) => ({
    _id: new Types.ObjectId(),
    category,
    amount,
    currency,
    ...(note ? { note } : {}),
  });
  const dayOf = (
    cityId: Types.ObjectId,
    notes: string,
    activities: Doc[] = [],
    budgetEntries: Doc[] = [],
  ) => ({
    _id: new Types.ObjectId(),
    cityId,
    notes,
    activities,
    budgetEntries,
  });
  const itinerary = (
    ownerKey: string,
    title: string,
    countryIds: Types.ObjectId[],
    start: number,
    isPublic: boolean,
    days: Doc[],
    transportCosts: Doc[] = [],
    extra: Doc = {},
  ) => ({
    _id: new Types.ObjectId(),
    ownerId: U(ownerKey)._id,
    title,
    countryIds,
    startDate: day(start).toJSDate(),
    isPublic,
    isHidden: false,
    days,
    transportCosts,
    createdAt: now,
    updatedAt: now,
    ...extra,
  });

  const I1 = itinerary(
    'u1',
    'Egypt and Dubai: four-day plan',
    [EG, AE],
    5,
    false,
    [
      dayOf(cairo, 'Arrive and explore downtown Cairo.', [
        activity('Egyptian Museum visit', undefined, 'EGP', undefined, '11:00'),
      ]),
      dayOf(cairo, 'Pyramids day, start early to avoid the heat.', [
        activity(
          'Giza Pyramids and Sphinx',
          undefined,
          'EGP',
          undefined,
          '08:00',
        ),
      ]),
      dayOf(dubai, 'Fly to Dubai in the morning, evening by the creek.', [
        activity(
          'Abra ride across Dubai Creek',
          undefined,
          'EGP',
          undefined,
          '18:00',
        ),
      ]),
      dayOf(dubai, 'Souks and the observation deck.', [
        activity(
          'Burj Khalifa Observation Deck',
          undefined,
          'EGP',
          undefined,
          '17:00',
        ),
      ]),
    ],
  );
  const i2Days = [
    dayOf(
      cairo,
      'Old Cairo and the Coptic quarter.',
      [activity('Old Cairo walking tour', 300, 'EGP', 'eval-photo-11.jpg')],
      [budget('food', 400), budget('accommodation', 1500)],
    ),
    dayOf(
      cairo,
      'Pyramids and a Nile felucca at sunset.',
      [
        activity('Giza Pyramids and Sphinx', 700, 'EGP', 'eval-photo-6.jpg'),
        activity(
          'Felucca on the Nile',
          250,
          'EGP',
          'eval-photo-8.jpg',
          '17:30',
        ),
      ],
      [budget('food', 450), budget('in-city transport', 200)],
    ),
    dayOf(
      cairo,
      'Khan el-Khalili and Al-Muizz Street.',
      [activity('Khan el-Khalili bazaar', 0, 'EGP', 'eval-photo-7.jpg')],
      [budget('food', 350)],
    ),
    dayOf(
      dubai,
      'Fly to Dubai, evening at the creek.',
      [
        activity(
          'Abra ride across Dubai Creek',
          50,
          'EGP',
          'eval-photo-12.jpg',
          '19:00',
        ),
      ],
      [budget('accommodation', 2600)],
    ),
    dayOf(
      dubai,
      'Desert safari.',
      [activity('Desert safari', 2500, 'EGP', 'eval-photo-10.jpg', '15:00')],
      [budget('food', 600)],
    ),
  ];
  const I2 = itinerary(
    'u1',
    'Nile and desert: Cairo to Dubai in 5 days',
    [EG, AE],
    10,
    true,
    i2Days,
    [
      {
        _id: new Types.ObjectId(),
        mode: 'flight',
        fromCityId: cairo,
        toCityId: dubai,
        amount: 4500,
        currency: 'EGP',
        dayId: i2Days[3]._id,
      },
    ],
  );
  const i3Days = () =>
    Array.from({ length: 60 }, (_, i) =>
      dayOf(
        i < 30 ? cairo : dubai,
        `Day ${i + 1}: ${i < 30 ? 'Cairo' : 'Dubai'} at a slow pace.`,
      ),
    );
  const I3 = itinerary(
    'u1',
    'Sixty slow days: Cairo and Dubai',
    [EG, AE],
    30,
    true,
    i3Days(),
  );
  const I3c = itinerary(
    'u2',
    'Sixty slow days: Cairo and Dubai',
    [EG, AE],
    30,
    false,
    i3Days(),
    [],
    { clonedFromId: I3._id, originalAuthorId: U('u1')._id },
  );
  const i4Days = [
    dayOf(
      cairo,
      'Budget day in Cairo.',
      [activity('Giza Pyramids and Sphinx', 700, 'EGP')],
      [
        budget('food', 500),
        budget('accommodation', 2000),
        budget('in-city transport', 300),
      ],
    ),
    dayOf(dubai, 'Travel day.'),
  ];
  const I4 = itinerary(
    'u1',
    'Budget check (EGP)',
    [EG, AE],
    15,
    false,
    i4Days,
    [
      {
        _id: new Types.ObjectId(),
        mode: 'flight',
        fromCityId: cairo,
        toCityId: dubai,
        amount: 1000,
        currency: 'EGP',
        dayId: i4Days[1]._id,
      },
    ],
  );
  const I5 = itinerary('u1', 'Mixed currencies test', [EG], 18, false, [
    dayOf(
      cairo,
      'Food in EGP, a tour priced in USD.',
      [activity('Private Egyptologist tour', 50, 'USD')],
      [budget('food', 1000)],
    ),
  ]);
  const I6 = itinerary('u5', 'Weekend in Cairo', [EG], 21, true, [
    dayOf(cairo, 'Museum and Islamic Cairo.', [
      activity('Egyptian Museum visit', 550, 'EGP', 'eval-photo-9.jpg'),
    ]),
    dayOf(cairo, 'Pyramids and dinner by the Nile.', [
      activity('Giza Pyramids and Sphinx', 700, 'EGP', 'eval-photo-6.jpg'),
    ]),
  ]);
  const I7 = itinerary('u2', 'Dubai stopover', [AE], 24, true, [
    dayOf(dubai, 'Creek, souks and the observation deck.', [
      activity(
        'Burj Khalifa Observation Deck',
        900,
        'EGP',
        'eval-photo-12.jpg',
      ),
    ]),
  ]);
  await db
    .collection('itineraries')
    .insertMany([I1, I2, I3, I3c, I4, I5, I6, I7]);

  /* Reports (REP1-REP4) by different users; P6 and C3 stay unreported (MOD1) */
  const P5 = luxorPosts[1];
  const P6 = luxorPosts[2];
  const reportedReview = reviews[6];
  const report = (
    key: string,
    targetType: string,
    targetId: Types.ObjectId,
    reason: string,
    hoursAgo: number,
  ) => {
    const at = DateTime.fromJSDate(now).minus({ hours: hoursAgo }).toJSDate();
    return {
      _id: new Types.ObjectId(),
      reporterId: U(key)._id,
      targetType,
      targetId,
      reason,
      status: 'open',
      resolvedBy: null,
      resolvedAt: null,
      createdAt: at,
      updatedAt: at,
    };
  };
  await db
    .collection('reports')
    .insertMany([
      report('r04', 'post', P5._id, 'Contains a misleading price claim', 30),
      report('r05', 'comment', C2._id, 'Rude and spam-like comment', 20),
      report(
        'r07',
        'review',
        reportedReview._id,
        'Review mentions a different hotel',
        12,
      ),
      report('r08', 'itinerary', I7._id, 'Copied content from another site', 6),
    ]);

  /* ---------------- API phase: real holds, policies and Stripe payments ---------------- */
  const c1 = await Client.login(email('u1'));
  const c2 = await Client.login(email('u2'));
  const c6 = await Client.login(email('u6'));
  const c7 = await Client.login(email('u7'));

  const FB1 = await bookFlight(db, c1, F.F4, 'economy', [
    passenger('Mariam Adel', '1996-02-03'),
  ]);
  const FB3 = await bookFlight(db, c2, F.F4, 'economy', [
    passenger('Youssef Nabil', '1994-07-21'),
  ]);
  const FB4 = await bookFlight(db, c6, F.F9, 'economy', [
    passenger('Omar Tarek', '1990-11-30'),
  ]);
  const FB5 = await bookFlight(db, c2, F.F5, 'economy', [
    passenger('Youssef Nabil', '1994-07-21'),
  ]);
  const FB2 = await bookFlight(db, c1, F.F2, 'economy', [
    passenger('Mariam Adel', '1996-02-03'),
  ]);
  await c1.call('POST', `/flight-bookings/${FB2._id}/cancel`, {
    confirm: true,
  });
  const HB2 = await bookHotel(db, c1, H1, R.R1, 20, 22);
  const HB4 = await bookHotel(db, c2, H1, R.R8, 5, 6);
  const HB5 = await bookHotel(db, c2, H1, R.R4, 6, 7);
  const HB6 = await bookHotel(db, c1, H1, R.R2, 25, 26);
  await c1.call('POST', `/hotel-bookings/${HB6._id}/cancel`, { confirm: true });
  await waitFor(
    async () =>
      (await db.collection('refunds').countDocuments({
        bookingId: { $in: [FB2._id, HB6._id] },
        status: 'refunded',
      })) === 2,
    'refunds to complete',
    60,
  );

  // Schedule change on F4 by its moderator -> notification for U1 and U2 (NOT1)
  const m1 = await Client.login(email('m1'));
  const f4Dep = DateTime.fromJSDate(F.F4.departureTime)
    .setZone('Africa/Cairo')
    .plus({ minutes: 15 });
  const f4Arr = DateTime.fromJSDate(F.F4.arrivalTime)
    .setZone('Europe/Paris')
    .plus({ minutes: 15 });
  await m1.call('PATCH', `/flights/${F.F4._id}`, {
    departureTime: f4Dep.toFormat("yyyy-MM-dd'T'HH:mm:ss"),
    arrivalTime: f4Arr.toFormat("yyyy-MM-dd'T'HH:mm:ss"),
  });

  // Expired holds: FB7 (U2, PaymentIntent created then cancelled by expiry) and HB3
  const FB7 = await bookFlight(
    db,
    c2,
    F.F1,
    'economy',
    [passenger('Youssef Nabil', '1994-07-21')],
    false,
  );
  const HB3 = await bookHotel(db, c7, H2, H2rooms[0], 12, 13, false);
  await expireHold(db, 'flightbookings', FB7);
  await expireHold(db, 'hotelbookings', HB3);

  // Admin actions for the audit log (LOG1) and U3 suspension
  let adminNote = 'admin actions done through the API';
  try {
    const admin = await Client.login(
      process.env.ADMIN_EMAIL ?? '',
      process.env.ADMIN_PASSWORD ?? '',
    );
    await admin.call('PATCH', `/admin/accounts/${U('u3')._id}/suspend`, {
      reason: 'Repeated abusive messages to hosts',
    });
    await admin.call('PATCH', `/admin/accounts/${U('r10')._id}/suspend`, {
      reason: 'Suspicious payment activity',
    });
    await admin.call('PATCH', `/admin/accounts/${U('r10')._id}/reactivate`, {});
  } catch (error) {
    adminNote = `admin login failed (${(error as Error).message}); U3 suspended directly`;
    await db
      .collection('users')
      .updateOne({ _id: U('u3')._id }, { $set: { status: 'suspended' } });
  }

  /* Extra browsing data (more flights, hotels, stories, trip ideas) that avoids every Seed List row */
  let extrasNote = 'extras skipped (--no-extras)';
  if (!process.argv.includes('--no-extras')) {
    const reservedRouteDates = new Set(
      Object.values(F).map((fl) => {
        const from = airports.find((a) => a._id.equals(fl.departureAirportId))!;
        const to = airports.find((a) => a._id.equals(fl.arrivalAirportId))!;
        const date = DateTime.fromJSDate(fl.departureTime)
          .setZone(from.timezone)
          .toISODate();
        return `${from.iataCode}-${to.iataCode}-${date}`;
      }),
    );
    const n = await seedExtras(db, {
      D,
      reservedRouteDates,
      authors: users.filter((u) => /^r\d+@/.test(u.email)),
    });
    extrasNote = `extras: ${n.flights} flights (Atlas Connect AC, Nimbus Air NB), ${n.hotels} hotels / ${n.rooms} rooms outside Cairo and Dubai, ${n.posts} stories, ${n.itineraries} trip ideas`;
  }

  /* Time-sensitive rows */
  await reapply(db, ['--lock', '--hold']);

  /* Summary for the team / TA */
  const f = (k: string) => F[k];
  const local = (d: Date, tz: string) =>
    DateTime.fromJSDate(d).setZone(tz).toFormat('yyyy-MM-dd HH:mm');
  const utc = (d: Date) =>
    DateTime.fromJSDate(d).toUTC().toFormat("yyyy-MM-dd HH:mm 'UTC'");
  const f7 = f('F7');
  log(
    `EVALUATION SEED  D = ${iso(0)}  (all amounts EGP, password for every account: ${EVAL_PASSWORD})`,
  );
  log(extrasNote);
  log('');
  log('ACCOUNTS');
  log(
    `  A1 admin                   ${process.env.ADMIN_EMAIL}  (password: ADMIN_PASSWORD in backend/.env) - ${adminNote}`,
  );
  [
    ['u1', 'U1 traveler (main)'],
    ['u2', 'U2 traveler (second)'],
    ['u3', 'U3 suspended'],
    ['u4', 'U4 locked (re-apply before slot)'],
    ['u5', 'U5 disposable'],
    ['u6', 'U6 for suspension'],
    ['u7', 'U7 for admin reset'],
    ['m1', 'M1 airline mod - Pharaoh Airways (AL1)'],
    ['m2', 'M2 airline mod - Red Sea Air (AL2)'],
    ['m3', 'M3 hotel mod - Nile Grand (H1)'],
    ['m4', 'M4 hotel mod - Zamalek Garden (H2)'],
    ['m5', 'M5 airline mod - Sahara Wings (AL4)'],
  ].forEach(([k, l]) => log(`  ${l.padEnd(42)} ${email(k)}`));
  log(`  Reviewers/authors r01-r10   r01@${DOMAIN} ... r10@${DOMAIN}`);
  log(
    `  NOT seeded (use live): new moderator newmod@${DOMAIN} / TempPass2026!, registration newuser@${DOMAIN}, AL3 "Sphinx Air" code SPX, H3 "Karnak Palace Hotel"`,
  );
  log('');
  log('FLIGHTS (local time at departure airport)');
  for (const [k, fl] of Object.entries(F)) {
    const from = airports.find((a) => a._id.equals(fl.departureAirportId))!;
    const to = airports.find((a) => a._id.equals(fl.arrivalAirportId))!;
    const fresh = await db.collection('flights').findOne({ _id: fl._id });
    log(
      `  ${k.padEnd(4)} ${fl.flightNumber}  ${from.iataCode}->${to.iataCode}  ${local(fresh!.departureTime, from.timezone)}  ${fresh!.status}  id ${fl._id}`,
    );
  }
  log(
    `  F7 time zones: departs ${local(f7.departureTime, 'Africa/Cairo')} Cairo = ${utc(f7.departureTime)}; arrives ${local(f7.arrivalTime, 'America/New_York')} New York = ${utc(f7.arrivalTime)}`,
  );
  log(
    `  EMPTY search: HND (Tokyo) -> FRA (Frankfurt) on ${iso(5)} has no flights`,
  );
  log('');
  log('BOOKINGS');
  const refOf = async (col: string, d: Doc) =>
    (await db.collection(col).findOne({ _id: d._id }))!;
  for (const [k, b] of Object.entries({ FB1, FB2, FB3, FB4, FB5, FB7 })) {
    const x = await refOf('flightbookings', b);
    log(
      `  ${k.padEnd(4)} ${String(x.bookingReference ?? '-').padEnd(16)} ${x.status.padEnd(10)} total ${x.totalPrice}  id ${x._id}`,
    );
  }
  log(`  FB6  past booking on PH501 (completed)  id ${pastFlightBooking._id}`);
  for (const [k, b] of Object.entries({ HB2, HB3, HB4, HB5, HB6 })) {
    const x = await refOf('hotelbookings', b);
    log(
      `  ${k.padEnd(4)} ${String(x.bookingReference ?? '-').padEnd(16)} ${x.status.padEnd(10)} ${x.rooms[0].roomName} ${x.checkIn.toISOString().slice(0, 10)}..${x.checkOut.toISOString().slice(0, 10)} total ${x.totalPrice}  id ${x._id}`,
    );
  }
  log(`  HB1  completed stay Room 107 (no review yet)  id ${hb1._id}`);
  log('');
  log('HOTELS');
  log(
    `  H1 Nile Grand Hotel Cairo  id ${H1._id}  rating ${avg} from ${reviews.length} reviews`,
  );
  for (const [k, r] of Object.entries(R))
    log(`    ${k} ${r.name}  ${r.pricePerNight}/night  id ${r._id}`);
  log(`  H2 Zamalek Garden Inn  id ${H2._id}  (no reviews, 2 rooms at 800)`);
  log(`  H4 Dubai Creek Hotel (replaces the Luxor hotel)  id ${H4._id}`);
  log('');
  log('ITINERARIES');
  for (const [k, it] of Object.entries({ I1, I2, I3, I3c, I4, I5, I6, I7 }))
    log(
      `  ${k.padEnd(4)} ${it.title.padEnd(44)} ${it.isPublic ? 'public ' : 'private'}  id ${it._id}`,
    );
  log('');
  log('BLOG');
  log(
    `  P1 draft ${P1._id} | P2 ${P2._id} | P3 ${P3._id} | P5 (reported) ${P5._id} | P6 (MOD1) ${P6._id} | P15 ${P15._id}`,
  );
  log(
    `  C1 ${C1._id} | C2 (reported) ${C2._id} | C3 (MOD1) ${C3._id} | search "Luxor": 11 posts, P13/P14 tie at score 5`,
  );
  log('');
  log(
    'TIME-SENSITIVE: run "npm run seed:eval:reapply" right before the slot (U4 lock 15 min, F5 hold 10 min, U2 inactive session).',
  );
  mkdirSync(join(EVAL_SUMMARY_FILE, '..'), { recursive: true });
  writeFileSync(EVAL_SUMMARY_FILE, out.join('\n'));
  console.log(`\nSummary written to ${EVAL_SUMMARY_FILE}`);
}

/* ------------------------------------------------------------------ re-apply time-sensitive rows */

async function reapply(db: Db, flags: string[]) {
  const all = !flags.some((f) => ['--lock', '--hold', '--session'].includes(f));
  const userByKey = async (key: string) =>
    (await db.collection('users').findOne({ email: email(key) }))!;

  if (all || flags.includes('--lock')) {
    const u4 = await userByKey('u4');
    await db
      .collection('users')
      .updateOne(
        { _id: u4._id },
        { $set: { failedLoginAttempts: 0, lockUntil: null } },
      );
    for (let i = 0; i < 5; i++)
      await new Client('u4').call(
        'POST',
        '/auth/login',
        { email: email('u4'), password: 'WrongPassword1!' },
        [400, 401, 403, 423, 429],
      );
    const fresh = (await db.collection('users').findOne({ _id: u4._id }))!;
    if (!fresh.lockUntil || fresh.lockUntil < new Date()) {
      await db.collection('users').updateOne(
        { _id: u4._id },
        {
          $set: {
            failedLoginAttempts: 5,
            lockUntil: DateTime.now().plus({ minutes: 15 }).toJSDate(),
          },
        },
      );
    }
    const lock = (await db.collection('users').findOne({ _id: u4._id }))!
      .lockUntil as Date;
    console.log(
      `U4 locked until ${DateTime.fromJSDate(lock).setZone('Africa/Cairo').toFormat('HH:mm')} (Cairo time)`,
    );
  }

  if (all || flags.includes('--hold')) {
    const airline = await db.collection('airlines').findOne({ code: 'PH' });
    const f5 = await db
      .collection('flights')
      .findOne({ airlineId: airline!._id, flightNumber: 'PH401' });
    const c1 = await Client.login(email('u1'));
    const cabinId = f5!.cabins
      .find((x: Doc) => x.cabinClass === 'economy')
      ._id.toString();
    const hold = await c1.call('POST', '/flight-bookings/hold', {
      outbound: { flightId: f5!._id.toString(), cabinId },
      passengers: [passenger('Mariam Adel', '1996-02-03')],
    });
    console.log(
      `HOLD-F5 pending hold ${idOf(hold)} on PH401, expires in 10 minutes`,
    );
  }

  if (all || flags.includes('--session')) {
    const u2 = await userByKey('u2');
    const latest = await db
      .collection('sessions')
      .find({ userId: u2._id, revokedAt: null })
      .sort({ _id: -1 })
      .limit(1)
      .toArray();
    if (!latest.length) {
      console.log(
        'S1: no U2 session found. Log in as U2 in a separate (private) browser window first, then run this again with --session.',
      );
    } else {
      await db.collection('sessions').updateOne(
        { _id: latest[0]._id },
        {
          $set: {
            lastActivityAt: DateTime.now().minus({ minutes: 31 }).toJSDate(),
          },
        },
      );
      console.log(
        'S1: the newest U2 session now looks inactive for 31 minutes. Refresh that browser window: it must ask U2 to log in again.',
      );
    }
  }
}

/* ------------------------------------------------------------------ entry */

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set in backend/.env');
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  if (!db) throw new Error('No database connection');
  try {
    if (process.argv.includes('--reapply'))
      return await reapply(db, process.argv);
    await removeEval(db);
    if (process.argv.includes('--remove')) return;
    if (!process.argv.includes('--keep-demo')) await removeDemo(db);
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error('STRIPE_SECRET_KEY is not set in backend/.env');
    await seed(db, new Stripe(key));
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
