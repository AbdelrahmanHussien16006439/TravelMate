/**
 * Extra browsing data for the evaluation seed: more flights, hotels, stories and trip ideas so search,
 * filters, sorting and pagination have something to work with. It deliberately stays clear of the
 * Seed List rows:
 *  - flights belong to two extra airlines with no moderator, never use HND<->FRA (the EMPTY route)
 *    and never share a route and date with F1-F11;
 *  - hotels are only in London, Paris, Tokyo, New York, Riyadh and Frankfurt (not Cairo or Dubai);
 *  - stories and trip ideas never mention Luxor or the Nile and never use the egypt/nile/luxor tags.
 * Skip it with --no-extras.
 */
import { DateTime } from 'luxon';
import mongoose, { Types } from 'mongoose';

/* eslint-disable @typescript-eslint/no-unsafe-assignment */
type Doc = Record<string, any>;
type Db = mongoose.mongo.Db;

export const EXTRA_AIRLINE_CODES = ['AC', 'NB'];
const CITY_HOTELS: Record<string, Array<[string, string, number, number]>> = {
  // [name, address, stars, base price per night in EGP]
  London: [
    ['Thames Bridge Hotel', '12 Southwark Street, London', 4, 6200],
    ['Kensington Park Rooms', '45 Kensington Gardens Square, London', 3, 4300],
    ['Camden Lofts', '8 Jamestown Road, Camden, London', 2, 2900],
  ],
  Paris: [
    ['Hotel Rive Gauche', '21 Rue Jacob, Paris', 4, 5800],
    ['Montmartre Studio Hotel', '7 Rue Lepic, Paris', 3, 3900],
    ['Le Marais Residence', '30 Rue des Archives, Paris', 5, 9500],
  ],
  Tokyo: [
    ['Shinjuku Skyline Hotel', '2-7 Nishi-Shinjuku, Tokyo', 4, 5400],
    ['Asakusa Ryokan House', '1-15 Asakusa, Taito, Tokyo', 3, 3600],
    ['Ginza Business Inn', '4-3 Ginza, Chuo, Tokyo', 2, 2700],
  ],
  'New York': [
    ['Hudson Yards Suites', '500 W 33rd Street, New York', 5, 11000],
    ['Brooklyn Bridge Inn', '60 Water Street, Brooklyn, New York', 3, 5200],
    ['Midtown Central Hotel', '151 W 48th Street, New York', 4, 7400],
  ],
  Riyadh: [
    ['Olaya Towers Hotel', 'Olaya Street, Riyadh', 5, 7800],
    ['Diriyah Heritage Lodge', 'At-Turaif District, Diriyah, Riyadh', 4, 5600],
    ['King Fahd Road Suites', 'King Fahd Road, Al Olaya, Riyadh', 3, 3300],
  ],
  Frankfurt: [
    ['Main River Hotel', 'Untermainkai 20, Frankfurt', 4, 4900],
    ['Romerberg Altstadt Inn', 'Markt 14, Frankfurt', 3, 3500],
    ['Messe Business Hotel', 'Ludwig-Erhard-Anlage 2, Frankfurt', 2, 2600],
  ],
};
export const EXTRA_HOTEL_NAMES = Object.values(CITY_HOTELS)
  .flat()
  .map((h) => h[0]);

// Approximate airport coordinates, used for flight duration and price
const COORDS: Record<string, [number, number]> = {
  CAI: [30.12, 31.41],
  DXB: [25.25, 55.36],
  LHR: [51.47, -0.45],
  JFK: [40.64, -73.78],
  CDG: [49.01, 2.55],
  HND: [35.55, 139.78],
  RUH: [24.96, 46.7],
  FRA: [50.04, 8.56],
};
const km = (a: string, b: string) => {
  const [la1, lo1] = COORDS[a].map((x) => (x * Math.PI) / 180);
  const [la2, lo2] = COORDS[b].map((x) => (x * Math.PI) / 180);
  const h =
    Math.sin((la2 - la1) / 2) ** 2 +
    Math.cos(la1) * Math.cos(la2) * Math.sin((lo2 - lo1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};
const round10 = (n: number) => Math.round(n / 10) * 10;
const TIERS = [
  { daysBefore: 14, refundPercent: 100 },
  { daysBefore: 5, refundPercent: 60 },
  { daysBefore: 1, refundPercent: 25 },
];

export async function seedExtras(
  db: Db,
  opts: { D: DateTime; reservedRouteDates: Set<string>; authors: Doc[] },
) {
  const now = new Date();
  const { D, reservedRouteDates, authors } = opts;
  const iso = (n: number) => D.plus({ days: n }).toISODate()!;
  const airports = await db.collection('airports').find().toArray();
  const cities = await db.collection('cities').find().toArray();
  const countries = await db.collection('countries').find().toArray();
  const ap = (code: string) => airports.find((a) => a.iataCode === code)!;
  const city = (name: string) => cities.find((c) => c.name === name)!;
  const country = (code: string) => countries.find((c) => c.code === code)!;
  const img = (name: string) => ({
    id: new Types.ObjectId().toString(),
    url: `/eval/${name}`,
  });

  /* Airlines */
  const airlines = [
    { name: 'Atlas Connect', code: 'AC', logo: 'eval-logo-ac.png', bag: 300 },
    { name: 'Nimbus Air', code: 'NB', logo: 'eval-logo-nb.png', bag: 350 },
  ].map((a) => ({
    _id: new Types.ObjectId(),
    name: a.name,
    code: a.code,
    logoUrl: `/eval/${a.logo}`,
    isActive: true,
    baggagePolicy: { extraBagPrice: a.bag, maxExtraBagsPerPassenger: 3 },
    cancellationTiers: TIERS,
    createdAt: now,
    updatedAt: now,
  }));
  await db.collection('airlines').insertMany(airlines);

  /* Flights: every route except HND<->FRA, roughly every third day for 30 days, two airlines */
  const codes = Object.keys(COORDS);
  const flights: Doc[] = [];
  let pairIndex = 0;
  for (const from of codes) {
    for (const to of codes) {
      if (
        from === to ||
        (from === 'HND' && to === 'FRA') ||
        (from === 'FRA' && to === 'HND')
      )
        continue;
      pairIndex++;
      const dist = km(from, to);
      const minutes = Math.round((dist / 820) * 60 + 35);
      const eco = round10(900 + dist * 0.85);
      for (let n = 1; n <= 30; n++) {
        if ((n + pairIndex) % 3 !== 0) continue;
        if (reservedRouteDates.has(`${from}-${to}-${iso(n)}`)) continue;
        const al = airlines[(n + pairIndex) % 2];
        const time = ['06:40', '09:15', '13:30', '17:05', '21:50'][
          (n + pairIndex) % 5
        ];
        const dep = DateTime.fromISO(`${iso(n)}T${time}`, {
          zone: ap(from).timezone,
        });
        const cabin = (
          cabinClass: string,
          price: number,
          seats: number,
          freeBags: number,
          kg: number,
        ) => {
          const booked =
            (n * 7 + pairIndex) % Math.max(1, Math.floor(seats / 3));
          return {
            _id: new Types.ObjectId(),
            cabinClass,
            price: round10(price),
            totalSeats: seats,
            availableSeats: seats - booked,
            heldSeats: 0,
            bookedSeats: booked,
            freeBags,
            maxBagWeightKg: kg,
          };
        };
        const cabins = [
          cabin('economy', eco, 120, 1, 23),
          cabin('premium_economy', eco * 1.6, 24, 2, 23),
          cabin('business', eco * 3, 16, 2, 32),
          ...(dist > 4000 ? [cabin('first', eco * 5.5, 6, 3, 32)] : []),
        ];
        flights.push({
          _id: new Types.ObjectId(),
          airlineId: al._id,
          flightNumber: `${al.code}${100 + pairIndex}`,
          departureAirportId: ap(from)._id,
          arrivalAirportId: ap(to)._id,
          departureTime: dep.toUTC().toJSDate(),
          arrivalTime: dep.plus({ minutes }).toUTC().toJSDate(),
          status: 'scheduled',
          cabins,
          createdAt: now,
          updatedAt: now,
        });
      }
    }
  }
  await db.collection('flights').insertMany(flights);

  /* Hotels and rooms (never in Cairo or Dubai) */
  const amenitySets = [
    [
      'Free Wi-Fi',
      'Breakfast included',
      'Gym',
      'Spa',
      'Pool',
      'Airport shuttle',
    ],
    ['Free Wi-Fi', 'Breakfast included', 'Restaurant', 'Bar'],
    ['Free Wi-Fi', 'Kitchenette', 'Laundry'],
  ];
  const hotels: Doc[] = [];
  const rooms: Doc[] = [];
  let h = 0;
  for (const [cityName, list] of Object.entries(CITY_HOTELS)) {
    for (const [name, address, stars, base] of list) {
      const c = city(cityName);
      const hotel = {
        _id: new Types.ObjectId(),
        name,
        address,
        cityId: c._id,
        countryId: c.countryId,
        description: `${name} is a ${stars}-star stay in ${cityName}, close to public transport, restaurants and the main sights.`,
        photos: [1, 2, 3, 4]
          .map((i) => img(`eval-photo-${((h + i) % 4) + 1}.jpg`))
          .slice(0, 2 + (h % 3)),
        stars,
        amenities: amenitySets[(5 - stars + 3) % 3],
        isActive: true,
        checkInTime: '15:00',
        checkOutTime: '11:00',
        cancellationTiers: TIERS,
        averageRating: 0,
        ratingsCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      hotels.push(hotel);
      const range = {
        _id: new Types.ObjectId(),
        startDate: D.plus({ days: 1 }).toJSDate(),
        endDate: D.plus({ days: 60 }).toJSDate(),
      };
      [
        ['Standard Double', 'Double', 1, 2, 1],
        ['Twin Room', 'Twin', 2, 2, 1.1],
        ['Family Suite', 'Suite', 3, 4, 1.8],
      ].forEach(([roomName, type, beds, occ, factor]) =>
        rooms.push({
          _id: new Types.ObjectId(),
          hotelId: hotel._id,
          name: roomName,
          type,
          beds,
          maxOccupancy: occ,
          pricePerNight: round10(base * (factor as number)),
          availabilityRanges: [range],
          blockedRanges: [],
          isActive: true,
          everReserved: false,
          createdAt: now,
          updatedAt: now,
        }),
      );
      h++;
    }
  }
  await db.collection('hotels').insertMany(hotels);
  await db.collection('rooms').insertMany(rooms);

  /* Stories */
  const stories: Array<[string, string, string[]]> = [
    [
      'Three days in London on a budget',
      'Oyster card tips, free museums and the best cheap eats around Borough Market.',
      ['london', 'budget'],
    ],
    [
      'Paris museums you can skip the queue for',
      'How to book timed entry for the Louvre and Orsay, and which smaller museums are worth it.',
      ['paris', 'museums'],
    ],
    [
      'First time in Tokyo: what I wish I knew',
      'IC cards, convenience stores, quiet trains and how to read a ramen ticket machine.',
      ['tokyo', 'tips'],
    ],
    [
      'New York with kids in December',
      'Rockefeller Center, the Natural History Museum and where to warm up between walks.',
      ['newyork', 'family'],
    ],
    [
      'Riyadh weekend: old and new',
      'Diriyah at sunset, Boulevard City at night and the National Museum in the morning.',
      ['riyadh', 'culture'],
    ],
    [
      'Frankfurt Christmas market guide',
      'Romerberg stalls, apple wine and the best day trips along the Main.',
      ['frankfurt', 'christmas'],
    ],
    [
      'Street food crawl in Shinjuku',
      'Omoide Yokocho, gyoza bars and late-night tempura.',
      ['tokyo', 'food'],
    ],
    [
      'A rainy day in London',
      'Covered markets, galleries and afternoon tea spots that do not need a booking.',
      ['london', 'tips'],
    ],
    [
      'Cycling the Seine on a Sunday',
      'Car-free roads, picnic spots and where to return a Velib bike.',
      ['paris', 'outdoors'],
    ],
    [
      'Brooklyn in one day',
      'DUMBO views, Prospect Park and pizza that is worth the line.',
      ['newyork', 'food'],
    ],
    [
      'Business trip survival kit',
      'Packing light, airport lounges and staying productive between meetings.',
      ['business', 'tips'],
    ],
    [
      'How I plan a trip budget',
      'Splitting costs into transport, stay, food and activities and tracking them per day.',
      ['budget', 'planning'],
    ],
    [
      'Day trip from Frankfurt to Heidelberg',
      'Castle, old bridge and the philosophers walk, all by regional train.',
      ['frankfurt', 'daytrip'],
    ],
    [
      'Tokyo to Kyoto by Shinkansen',
      'Which seats to pick for Mount Fuji views and how the JR pass works.',
      ['tokyo', 'trains'],
    ],
    [
      'Desert camping near Riyadh',
      'Edge of the World hike, what to pack and how to pick a guide.',
      ['riyadh', 'outdoors'],
    ],
    [
      'Paris for coffee lovers',
      'Specialty cafes in the Marais and Canal Saint-Martin.',
      ['paris', 'food'],
    ],
    [
      'Hidden gardens of London',
      'Kyoto Garden, Phoenix Garden and the Barbican Conservatory.',
      ['london', 'outdoors'],
    ],
    [
      'Broadway on a student budget',
      'Lottery tickets, rush seats and the TKTS booth.',
      ['newyork', 'budget'],
    ],
    [
      'Packing for winter city breaks',
      'Layers, waterproof shoes and the one bag I always take.',
      ['packing', 'tips'],
    ],
    [
      'Travel insurance explained simply',
      'What is usually covered, what is not and how to claim.',
      ['planning', 'tips'],
    ],
  ];
  const posts: Doc[] = [];
  const likes: Doc[] = [];
  const comments: Doc[] = [];
  stories.forEach(([title, body, tags], i) => {
    const author = authors[i % authors.length];
    const at = DateTime.fromJSDate(now)
      .minus({ days: 3 + i * 3, hours: i })
      .toJSDate();
    const post = {
      _id: new Types.ObjectId(),
      authorId: author._id,
      title,
      body: `${body} ${body}`,
      status: 'published',
      tags,
      images: i % 2 === 0 ? [img(`eval-photo-${(i % 4) + 1}.jpg`)] : [],
      likesCount: 0,
      commentsCount: 0,
      publishedAt: at,
      isHidden: false,
      createdAt: at,
      updatedAt: at,
    };
    const likers = authors.filter((a) => a !== author).slice(0, i % 7);
    likers.forEach((l) =>
      likes.push({
        _id: new Types.ObjectId(),
        postId: post._id,
        userId: l._id,
        createdAt: at,
        updatedAt: at,
      }),
    );
    post.likesCount = likers.length;
    if (i % 3 === 0) {
      const c = authors[(i + 1) % authors.length];
      comments.push({
        _id: new Types.ObjectId(),
        postId: post._id,
        authorId: c._id,
        text: 'Saved this for my next trip, thank you!',
        isHidden: false,
        createdAt: at,
        updatedAt: at,
      });
      post.commentsCount = 1;
    }
    posts.push(post);
  });
  await db.collection('posts').insertMany(posts);
  if (likes.length) await db.collection('likes').insertMany(likes);
  if (comments.length) await db.collection('comments').insertMany(comments);

  /* Trip ideas (public itineraries) */
  const plans: Array<[string, string, string, string[]]> = [
    [
      'Classic London in 4 days',
      'GB',
      'London',
      ['British Museum', 'Tower of London', 'West End show', 'Greenwich'],
    ],
    [
      'Paris for first-timers',
      'FR',
      'Paris',
      ['Eiffel Tower', 'Louvre', 'Montmartre walk'],
    ],
    [
      'Tokyo food and culture week',
      'JP',
      'Tokyo',
      [
        'Tsukiji outer market',
        'Senso-ji',
        'Shibuya crossing',
        'teamLab',
        'Day trip to Nikko',
      ],
    ],
    [
      'New York city break',
      'US',
      'New York',
      ['Central Park bike ride', 'Statue of Liberty ferry', 'MoMA'],
    ],
    ['Riyadh heritage weekend', 'SA', 'Riyadh', ['Diriyah', 'National Museum']],
    [
      'Frankfurt and the Rhine',
      'DE',
      'Frankfurt',
      ['Romerberg', 'Rhine valley cruise', 'Stadel Museum'],
    ],
    [
      'London and Paris by train',
      'GB',
      'London',
      ['Camden Market', 'Eurostar to Paris', 'Seine river cruise'],
    ],
    [
      'Tokyo on a budget',
      'JP',
      'Tokyo',
      ['Meiji Shrine', 'Ueno Park', 'Akihabara'],
    ],
  ];
  const itineraries = plans.map(([title, cc, cityName, acts], i) => {
    const cId = city(cityName)._id;
    const days = acts.map((a, d) => ({
      _id: new Types.ObjectId(),
      cityId:
        title.includes('Paris by train') && d === 2 ? city('Paris')._id : cId,
      notes: `Day ${d + 1}: ${a}.`,
      activities: [
        {
          _id: new Types.ObjectId(),
          name: a,
          description: `${a}.`,
          time: ['09:30', '11:00', '14:00', '16:30', '19:00'][d % 5],
          cost: round10(300 + ((i + d) % 5) * 250),
          currency: d % 3 === 2 ? 'USD' : 'EGP',
          images: [],
        },
      ],
      budgetEntries: [
        {
          _id: new Types.ObjectId(),
          category: 'food',
          amount: round10(600 + d * 50),
          currency: 'EGP',
        },
        {
          _id: new Types.ObjectId(),
          category: 'accommodation',
          amount: round10(3500 + i * 300),
          currency: 'EGP',
        },
      ],
    }));
    const countryIds = title.includes('Paris by train')
      ? [country('GB')._id, country('FR')._id]
      : [country(cc)._id];
    return {
      _id: new Types.ObjectId(),
      ownerId: authors[(i + 3) % authors.length]._id,
      title,
      countryIds,
      startDate: D.plus({ days: 20 + i * 4 }).toJSDate(),
      isPublic: true,
      isHidden: false,
      days,
      transportCosts: [],
      createdAt: DateTime.fromJSDate(now)
        .minus({ days: 5 + i })
        .toJSDate(),
      updatedAt: now,
    };
  });
  await db.collection('itineraries').insertMany(itineraries);

  return {
    flights: flights.length,
    hotels: hotels.length,
    rooms: rooms.length,
    posts: posts.length,
    itineraries: itineraries.length,
  };
}
