/**
 * Demo data for the TravelMate showcase (Member 1).
 * Adds fictional airlines + ~4 months of scheduled flights, 24 hotels with rooms and photos,
 * traveller accounts, published stories with comments and likes, hotel reviews and public itineraries.
 *
 * Run from backend/:
 *   npm run seed:demo            -> adds the demo data (skips if it already exists)
 *   npm run seed:demo -- --reset -> removes the demo data first, then adds it again
 *
 * Only data created by this script is touched (demo airline codes, demo hotel names and
 * accounts on the demo email domain). Demo travellers can sign in with DEMO_PASSWORD.
 */
import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { DateTime } from 'luxon';
import mongoose, { Types } from 'mongoose';
import { BCRYPT_SALT_ROUNDS } from '../modules/users/users.constants';
import {
  DEMO_AIRLINES,
  DEMO_EMAIL_DOMAIN,
  DEMO_HOTELS,
  DEMO_ITINERARIES,
  DEMO_PASSWORD,
  DEMO_POSTS,
  DEMO_ROUTES,
  DEMO_USERS,
  REVIEW_TEXTS,
  ROOM_TEMPLATES,
  hotelPhotos,
  unsplash,
} from './demo-data';

const FLIGHT_DAYS = 120;
const now = new Date();

type Doc = Record<string, unknown> & { _id: Types.ObjectId };

/** Small deterministic random generator so prices look natural but stay the same on every run. */
function seededRandom(seed: number) {
  let value = seed;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

function bookingReference(): string {
  return randomBytes(6).toString('hex').toUpperCase();
}

function demoEmail(key: string): string {
  return `${key}@${DEMO_EMAIL_DOMAIN}`;
}

function photo(url: string) {
  return { id: new Types.ObjectId().toString(), url };
}

async function removeDemoData(db: mongoose.mongo.Db) {
  const users = await db
    .collection('users')
    .find({ email: { $regex: `@${DEMO_EMAIL_DOMAIN.replace(/\./g, '\\.')}$` } })
    .toArray();
  const userIds = users.map((user) => user._id);

  const airlines = await db
    .collection('airlines')
    .find({ code: { $in: DEMO_AIRLINES.map((airline) => airline.code) } })
    .toArray();
  const airlineIds = airlines.map((airline) => airline._id);

  const hotels = await db
    .collection('hotels')
    .find({ name: { $in: DEMO_HOTELS.map((hotel) => hotel.name) } })
    .toArray();
  const hotelIds = hotels.map((hotel) => hotel._id);

  const posts = await db
    .collection('posts')
    .find({ authorId: { $in: userIds } })
    .toArray();
  const postIds = posts.map((post) => post._id);

  await db.collection('likes').deleteMany({
    $or: [{ postId: { $in: postIds } }, { userId: { $in: userIds } }],
  });
  await db.collection('comments').deleteMany({
    $or: [{ postId: { $in: postIds } }, { authorId: { $in: userIds } }],
  });
  await db.collection('posts').deleteMany({ _id: { $in: postIds } });
  await db.collection('reviews').deleteMany({ hotelId: { $in: hotelIds } });
  await db
    .collection('hotelbookings')
    .deleteMany({ userId: { $in: userIds }, hotelId: { $in: hotelIds } });
  await db.collection('itineraries').deleteMany({ ownerId: { $in: userIds } });
  await db.collection('rooms').deleteMany({ hotelId: { $in: hotelIds } });
  await db.collection('hotels').deleteMany({ _id: { $in: hotelIds } });
  await db.collection('flights').deleteMany({ airlineId: { $in: airlineIds } });
  await db.collection('airlines').deleteMany({ _id: { $in: airlineIds } });
  await db.collection('users').deleteMany({ _id: { $in: userIds } });

  console.log(
    `Removed demo data: ${users.length} users, ${airlines.length} airlines, ${hotels.length} hotels, ${posts.length} posts`,
  );
}

async function seedUsers(db: mongoose.mongo.Db) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_SALT_ROUNDS);
  const users = DEMO_USERS.map((user) => ({
    _id: new Types.ObjectId(),
    name: user.name,
    email: demoEmail(user.key),
    passwordHash,
    preferredCurrency: user.currency,
    role: 'user',
    status: 'active',
    termsAcceptedAt: now,
    mustChangePassword: false,
    failedLoginAttempts: 0,
    lockUntil: null,
    createdAt: DateTime.fromJSDate(now).minus({ days: 90 }).toJSDate(),
    updatedAt: now,
  }));
  await db.collection('users').insertMany(users);

  const byKey = new Map<string, Types.ObjectId>();
  DEMO_USERS.forEach((user, index) => byKey.set(user.key, users[index]._id));
  return byKey;
}

async function seedAirlinesAndFlights(db: mongoose.mongo.Db) {
  const airlines = DEMO_AIRLINES.map((airline) => ({
    _id: new Types.ObjectId(),
    name: airline.name,
    code: airline.code,
    logoUrl: null,
    isActive: true,
    baggagePolicy: {
      extraBagPrice: airline.extraBagPrice,
      maxExtraBagsPerPassenger: airline.maxExtraBags,
    },
    cancellationTiers: airline.tiers,
    createdAt: now,
    updatedAt: now,
  }));
  await db.collection('airlines').insertMany(airlines);
  const airlineByCode = new Map(
    airlines.map((airline) => [airline.code, airline._id]),
  );

  const airports = await db.collection('airports').find().toArray();
  const airportByCode = new Map(
    airports.map((airport) => [airport.iataCode as string, airport]),
  );

  const random = seededRandom(42);
  const flights: Doc[] = [];
  const firstDay = DateTime.fromJSDate(now).startOf('day').plus({ days: 1 });

  for (const route of DEMO_ROUTES) {
    const directions = [
      { from: route.from, to: route.to, number: route.number },
      { from: route.to, to: route.from, number: route.number + 1 },
    ];

    for (const direction of directions) {
      const departureAirport = airportByCode.get(direction.from);
      const arrivalAirport = airportByCode.get(direction.to);
      if (!departureAirport || !arrivalAirport) {
        throw new Error(
          `Missing airport ${direction.from} or ${direction.to}. Run npm run seed:reference first.`,
        );
      }

      route.times.forEach((time, timeIndex) => {
        const flightNumber = `${route.airline}${direction.number + timeIndex * 2}`;
        const [hour, minute] = time.split(':').map(Number);

        for (let day = 0; day < FLIGHT_DAYS; day += 1) {
          const departureLocal = firstDay
            .plus({ days: day })
            .setZone(departureAirport.timezone as string, {
              keepLocalTime: true,
            })
            .set({ hour, minute });
          const departure = departureLocal.toUTC().toJSDate();
          const arrival = departureLocal
            .plus({ minutes: route.durationMinutes })
            .toUTC()
            .toJSDate();

          const weekend = [5, 7].includes(departureLocal.weekday) ? 1.15 : 1;
          const variation = 0.9 + random() * 0.2;
          const economyPrice = Math.round(
            route.economyPrice * weekend * variation,
          );

          flights.push({
            _id: new Types.ObjectId(),
            airlineId: airlineByCode.get(route.airline),
            flightNumber,
            departureAirportId: departureAirport._id,
            arrivalAirportId: arrivalAirport._id,
            departureTime: departure,
            arrivalTime: arrival,
            status: 'scheduled',
            cabins: [
              {
                _id: new Types.ObjectId(),
                cabinClass: 'economy',
                price: economyPrice,
                totalSeats: 150,
                availableSeats: 150,
                heldSeats: 0,
                bookedSeats: 0,
                freeBags: 1,
                maxBagWeightKg: 23,
              },
              {
                _id: new Types.ObjectId(),
                cabinClass: 'business',
                price: Math.round(economyPrice * 3.2),
                totalSeats: 24,
                availableSeats: 24,
                heldSeats: 0,
                bookedSeats: 0,
                freeBags: 2,
                maxBagWeightKg: 32,
              },
            ],
            createdAt: now,
            updatedAt: now,
          });
        }
      });
    }
  }

  await db.collection('flights').insertMany(flights);
  return flights.length;
}

async function seedHotels(db: mongoose.mongo.Db) {
  const cities = await db.collection('cities').find().toArray();
  const cityByName = new Map(cities.map((city) => [city.name as string, city]));

  const availableFrom = DateTime.fromJSDate(now)
    .startOf('day')
    .minus({ days: 120 })
    .toJSDate();
  const availableUntil = DateTime.fromJSDate(now)
    .startOf('day')
    .plus({ days: 365 })
    .toJSDate();

  const hotels: Doc[] = [];
  const rooms: Doc[] = [];

  DEMO_HOTELS.forEach((hotel, index) => {
    const city = cityByName.get(hotel.city);
    if (!city)
      throw new Error(
        `Missing city ${hotel.city}. Run npm run seed:reference first.`,
      );

    const hotelId = new Types.ObjectId();
    const luxury = hotel.stars >= 5;
    hotels.push({
      _id: hotelId,
      name: hotel.name,
      address: hotel.address,
      cityId: city._id,
      countryId: city.countryId,
      description: hotel.description,
      photos: hotelPhotos(index, hotel.city).map(photo),
      stars: hotel.stars,
      amenities: hotel.amenities,
      isActive: true,
      checkInTime: luxury ? '15:00' : '14:00',
      checkOutTime: luxury ? '12:00' : '11:00',
      cancellationTiers: luxury
        ? [
            { daysBefore: 14, refundPercent: 100 },
            { daysBefore: 3, refundPercent: 50 },
            { daysBefore: 0, refundPercent: 0 },
          ]
        : [
            { daysBefore: 7, refundPercent: 100 },
            { daysBefore: 1, refundPercent: 50 },
            { daysBefore: 0, refundPercent: 0 },
          ],
      averageRating: 0,
      ratingsCount: 0,
      createdAt: now,
      updatedAt: now,
    });

    // Budget hotels skip the suite.
    const templates =
      hotel.stars <= 3 ? ROOM_TEMPLATES.slice(0, 3) : ROOM_TEMPLATES;
    templates.forEach((template, roomIndex) => {
      rooms.push({
        _id: new Types.ObjectId(),
        hotelId,
        name: `${template.name} ${roomIndex + 1}0${(index % 9) + 1}`,
        type: template.type,
        beds: template.beds,
        maxOccupancy: template.maxOccupancy,
        pricePerNight: Math.round(hotel.basePrice * template.priceFactor),
        availabilityRanges: [
          {
            _id: new Types.ObjectId(),
            startDate: availableFrom,
            endDate: availableUntil,
          },
        ],
        blockedRanges: [],
        isActive: true,
        everReserved: false,
        createdAt: now,
        updatedAt: now,
      });
    });
  });

  await db.collection('hotels').insertMany(hotels);
  await db.collection('rooms').insertMany(rooms);
  return { hotels, rooms };
}

/** Past, completed stays so each hotel can show real reviews (a review needs a completed booking). */
/** One moderator for a demo airline and one for a demo hotel, so both moderator dashboards can be shown. */
async function seedModerators(db: mongoose.mongo.Db, hotels: Doc[]) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_SALT_ROUNDS);
  const airline = await db.collection('airlines').findOne({ code: 'NW' });
  const hotel = hotels.find((item) => item.name === 'Nile Pearl Hotel');
  if (!airline || !hotel) throw new Error('Demo airline or hotel missing');
  const base = {
    passwordHash,
    preferredCurrency: 'USD',
    status: 'active',
    mustChangePassword: false,
    failedLoginAttempts: 0,
    lockUntil: null,
    createdAt: now,
    updatedAt: now,
  };
  await db.collection('users').insertMany([
    {
      ...base,
      _id: new Types.ObjectId(),
      name: 'Nile Wings Operations',
      email: demoEmail('nilewings'),
      role: 'airline_moderator',
      providerType: 'airline',
      providerId: airline._id,
    },
    {
      ...base,
      _id: new Types.ObjectId(),
      name: 'Nile Pearl Front Office',
      email: demoEmail('nilepearl'),
      role: 'hotel_moderator',
      providerType: 'hotel',
      providerId: hotel._id,
    },
  ]);
}

async function seedReviews(
  db: mongoose.mongo.Db,
  hotels: Doc[],
  rooms: Doc[],
  userByKey: Map<string, Types.ObjectId>,
) {
  const random = seededRandom(7);
  const userIds = [...userByKey.values()];
  const bookings: Doc[] = [];
  const reviews: Doc[] = [];

  hotels.forEach((hotel, hotelIndex) => {
    const hotelRooms = rooms.filter((room) =>
      (room.hotelId as Types.ObjectId).equals(hotel._id),
    );
    const reviewCount = 2 + (hotelIndex % 3);
    const stars = hotel.stars as number;

    for (let i = 0; i < reviewCount; i += 1) {
      const userId = userIds[(hotelIndex + i) % userIds.length];
      const room = hotelRooms[i % hotelRooms.length];
      const checkIn = DateTime.fromJSDate(now)
        .startOf('day')
        .minus({ days: 20 + hotelIndex * 3 + i * 9 });
      const nights = 2 + (i % 3);
      const pricePerNight = room.pricePerNight as number;
      const createdAt = checkIn.minus({ days: 21 }).toJSDate();
      const bookingId = new Types.ObjectId();

      bookings.push({
        _id: bookingId,
        userId,
        hotelId: hotel._id,
        rooms: [
          {
            _id: new Types.ObjectId(),
            roomId: room._id,
            roomName: room.name,
            pricePerNight,
            adults: 2,
            children: [],
          },
        ],
        checkIn: checkIn.toJSDate(),
        checkOut: checkIn.plus({ days: nights }).toJSDate(),
        nights,
        totalPrice: pricePerNight * nights,
        status: 'completed',
        bookingReference: bookingReference(),
        holdExpiresAt: DateTime.fromJSDate(createdAt)
          .plus({ minutes: 10 })
          .toJSDate(),
        policyAcceptance: { acceptedAt: createdAt, policySnapshot: {} },
        createdAt,
        updatedAt: checkIn.plus({ days: nights }).toJSDate(),
      });

      // Better hotels get slightly better reviews, but not always 5 stars.
      const roll = random();
      const rating =
        stars >= 5
          ? roll < 0.7
            ? 5
            : 4
          : stars === 4
            ? roll < 0.45
              ? 5
              : 4
            : roll < 0.5
              ? 4
              : 3;
      const texts = REVIEW_TEXTS[rating];
      reviews.push({
        _id: new Types.ObjectId(),
        userId,
        hotelId: hotel._id,
        hotelBookingId: bookingId,
        rating,
        text: texts[(hotelIndex + i) % texts.length],
        isHidden: false,
        createdAt: checkIn.plus({ days: nights + 1 }).toJSDate(),
        updatedAt: checkIn.plus({ days: nights + 1 }).toJSDate(),
      });
    }
  });

  await db.collection('hotelbookings').insertMany(bookings);
  await db.collection('reviews').insertMany(reviews);

  for (const hotel of hotels) {
    const hotelReviews = reviews.filter((review) =>
      (review.hotelId as Types.ObjectId).equals(hotel._id),
    );
    const total = hotelReviews.reduce(
      (sum, review) => sum + (review.rating as number),
      0,
    );
    await db.collection('hotels').updateOne(
      { _id: hotel._id },
      {
        $set: {
          averageRating: Math.round((total / hotelReviews.length) * 10) / 10,
          ratingsCount: hotelReviews.length,
        },
      },
    );
  }
  return reviews.length;
}

async function seedPosts(
  db: mongoose.mongo.Db,
  userByKey: Map<string, Types.ObjectId>,
) {
  const posts: Doc[] = [];
  const comments: Doc[] = [];
  const likes: Doc[] = [];

  for (const post of DEMO_POSTS) {
    const postId = new Types.ObjectId();
    const publishedAt = DateTime.fromJSDate(now).minus({
      days: post.daysAgo,
      hours: 3,
    });

    post.comments.forEach((comment, index) => {
      const createdAt = publishedAt.plus({ hours: 5 + index * 7 }).toJSDate();
      comments.push({
        _id: new Types.ObjectId(),
        postId,
        authorId: userByKey.get(comment.author),
        text: comment.text,
        isHidden: false,
        createdAt,
        updatedAt: createdAt,
      });
    });

    post.likedBy.forEach((key, index) => {
      const createdAt = publishedAt.plus({ hours: 2 + index * 4 }).toJSDate();
      likes.push({
        _id: new Types.ObjectId(),
        postId,
        userId: userByKey.get(key),
        createdAt,
        updatedAt: createdAt,
      });
    });

    posts.push({
      _id: postId,
      authorId: userByKey.get(post.author),
      title: post.title,
      body: post.body,
      status: 'published',
      tags: post.tags,
      images: post.images.map((id) => photo(unsplash(id))),
      likesCount: post.likedBy.length,
      commentsCount: post.comments.length,
      publishedAt: publishedAt.toJSDate(),
      isHidden: false,
      createdAt: publishedAt.minus({ hours: 1 }).toJSDate(),
      updatedAt: publishedAt.toJSDate(),
    });
  }

  await db.collection('posts').insertMany(posts);
  await db.collection('comments').insertMany(comments);
  await db.collection('likes').insertMany(likes);
  return posts.length;
}

async function seedItineraries(
  db: mongoose.mongo.Db,
  userByKey: Map<string, Types.ObjectId>,
) {
  const cities = await db.collection('cities').find().toArray();
  const countries = await db.collection('countries').find().toArray();
  const cityByName = new Map(
    cities.map((city) => [city.name as string, city._id]),
  );
  const countryByName = new Map(
    countries.map((country) => [country.name as string, country._id]),
  );

  const itineraries = DEMO_ITINERARIES.map((itinerary) => ({
    _id: new Types.ObjectId(),
    ownerId: userByKey.get(itinerary.owner),
    title: itinerary.title,
    countryIds: itinerary.countries.map((name) => {
      const id = countryByName.get(name);
      if (!id) throw new Error(`Missing country ${name}`);
      return id;
    }),
    startDate: DateTime.fromJSDate(now)
      .startOf('day')
      .plus({ days: itinerary.startDaysFromNow })
      .toJSDate(),
    isPublic: true,
    isHidden: false,
    days: itinerary.days.map((day) => ({
      _id: new Types.ObjectId(),
      cityId: cityByName.get(day.city),
      notes: day.notes,
      activities: day.activities.map((activity) => ({
        _id: new Types.ObjectId(),
        name: activity.name,
        description: activity.description,
        time: activity.time,
        cost: activity.cost,
        currency: 'USD',
        images: activity.image ? [photo(unsplash(activity.image))] : [],
      })),
      budgetEntries: day.budget.map((entry) => ({
        _id: new Types.ObjectId(),
        category: entry.category,
        amount: entry.amount,
        currency: 'USD',
        note: entry.note,
      })),
    })),
    transportCosts: [],
    createdAt: now,
    updatedAt: now,
  }));

  await db.collection('itineraries').insertMany(itineraries);
  return itineraries.length;
}

async function seedDemo() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set in backend/.env');

  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  if (!db) throw new Error('Could not open the database connection');

  try {
    if (process.argv.includes('--reset')) {
      await removeDemoData(db);
    } else {
      const existing = await db
        .collection('airlines')
        .countDocuments({ code: DEMO_AIRLINES[0].code });
      if (existing > 0) {
        console.log(
          'Demo data already exists. Use "npm run seed:demo -- --reset" to recreate it.',
        );
        return;
      }
    }

    const userByKey = await seedUsers(db);
    const flightCount = await seedAirlinesAndFlights(db);
    const { hotels, rooms } = await seedHotels(db);
    await seedModerators(db, hotels);
    const reviewCount = await seedReviews(db, hotels, rooms, userByKey);
    const postCount = await seedPosts(db, userByKey);
    const itineraryCount = await seedItineraries(db, userByKey);

    console.log(
      [
        `Demo data added:`,
        `  ${userByKey.size} traveller accounts (password: ${DEMO_PASSWORD})`,
        `  moderators: ${demoEmail('nilewings')} (Nile Wings), ${demoEmail('nilepearl')} (Nile Pearl Hotel)`,
        `  ${DEMO_AIRLINES.length} airlines, ${flightCount} scheduled flights (next ${FLIGHT_DAYS} days)`,
        `  ${hotels.length} hotels, ${rooms.length} rooms`,
        `  ${reviewCount} hotel reviews`,
        `  ${postCount} published stories`,
        `  ${itineraryCount} public itineraries`,
      ].join('\n'),
    );
  } finally {
    await mongoose.disconnect();
  }
}

seedDemo().catch((error) => {
  console.error(error);
  process.exit(1);
});
