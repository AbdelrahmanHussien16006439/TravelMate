/**
 * Demo content for the TravelMate showcase (Member 1).
 * Everything here is fictional: hotel names, airlines, people and stories are made up.
 * Photos come from Unsplash's CDN (free Unsplash License), the same source the home page uses.
 * Used by demo.seed.ts — run `npm run seed:demo` from backend/.
 */

export const DEMO_EMAIL_DOMAIN = 'demo.travelmate.com';
export const DEMO_PASSWORD = 'TravelDemo2026';

export const unsplash = (id: string, width = 1200) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=75`;

/** Resort and pool shots, used for the warm-weather cities (Cairo, Dubai, Riyadh). */
const RESORT = [
  '1566073771259-6a8506099945',
  '1551882547-ff40c63fe5fa',
  '1542314831-068cd1dbfeeb',
  '1520250497591-112f2f40a3f4',
  '1571896349842-33c89424de2d',
  '1564501049412-61c2a3083791',
  '1455587734955-081b22074882',
  '1540541338287-41700207dee6',
  '1606046604972-77cc76aee944',
  '1571003123894-1f0594d2b5d9',
  '1596436889106-be35e843f974',
  '1615460549969-36fa19521a4f',
];

/** Lobby and entrance shots that suit any city hotel. */
const LOBBY = ['1517840901100-8179e982acb7', '1621293954908-907159247fc8'];

/** Hotel room interiors. */
const ROOMS = [
  '1582719478250-c89cae4dc85b',
  '1590490360182-c33d57733427',
  '1611892440504-42a792e24d32',
  '1631049307264-da0ec9d70304',
  '1618773928121-c32242e63f39',
  '1578683010236-d716f9a3f461',
  '1595576508898-0ad5c879a061',
  '1505693416388-ac5ce068fe85',
  '1522771739844-6a9f6d5f14af',
  '1560448204-e02f11c3d0e2',
  '1502672260266-1c1ef2d93688',
  '1571508601891-ca5e7a713859',
  '1615874959474-d609969a20ed',
  '1629140727571-9b5c6f6267b4',
  '1559599238-308793637427',
  '1590073242678-70ee3fc28e8e',
  '1611048267451-e6ed903d4a38',
  '1592229505726-ca121723b8ef',
  '1621293954908-907159247fc8',
  '1596394516093-501ba68a0ba6',
];

const BATHROOM = '1584622650111-993a426fbf0a';

const WARM_CITIES = ['Cairo', 'Dubai', 'Riyadh'];

/**
 * Five photos per hotel. Warm-weather hotels lead with a pool or outside shot;
 * city hotels lead with a room, then a view of the city and the lobby. Every hotel ends with a bathroom.
 */
export function hotelPhotos(index: number, city: string): string[] {
  const room = ROOMS[index % ROOMS.length];
  const secondRoom = ROOMS[(index + 9) % ROOMS.length];
  const view = CITY_VIEWS[city][index % CITY_VIEWS[city].length];
  const ids = WARM_CITIES.includes(city)
    ? [RESORT[index % RESORT.length], view, room, secondRoom, BATHROOM]
    : [room, view, LOBBY[index % LOBBY.length], secondRoom, BATHROOM];
  return ids.map((id) => unsplash(id));
}

/** Landmark and travel photos used in stories and itineraries. */
export const PHOTOS = {
  pyramids: '1503177119275-0aa32b3a9368',
  sphinx: '1568322445389-f64ac2515020',
  camels: '1539768942893-daf53e448371',
  cairoMosques: '1572252009286-268acec5ca0a',
  burjAlArab: '1518684079-3c830dcef090',
  burjAlArabSea: '1546412414-e1885259563a',
  dubaiSkyline: '1512453979798-5ea266f8880c',
  bigBen: '1505761671935-60b3a7427bad',
  westminster: '1486299267070-83823f5448dd',
  thames: '1513635269975-59663e0ac1ad',
  nySunset: '1485871981521-5b1fd3805eee',
  nyAerial: '1534430480872-3498386e7856',
  brooklynBridge: '1522083165195-3424ed129620',
  brooklyn: '1496588152823-86ff7695e68f',
  eiffel: '1431274172761-fca41d930114',
  eiffelSunset: '1502602898657-3e91760cbb34',
  parisBridge: '1499856871958-5b9627545d1a',
  tokyoNeon: '1540959733332-eab4deabeeaf',
  tokyoStreet: '1503899036084-c55cdd92da26',
  tokyoTower: '1513407030348-c983a97b98d8',
  riyadh: '1694018359679-49465b4c0d61',
  frankfurt: '1626447637943-4c9d412fa8cf',
  oldTown: '1467269204594-9661b134dd2b',
  dinner: '1414235077428-338989a2e8c0',
  food: '1504674900247-0877df9cc836',
  backpacker: '1503220317375-aaad61436b1b',
  planning: '1488646953014-85cb44e25828',
  roadTrip: '1469854523086-cc02fe5d8800',
  beach: '1507525428034-b723cf961d3e',
  map: '1516546453174-5e1098a4b4af',
};

/** City views shown in each hotel's gallery. */
const CITY_VIEWS: Record<string, string[]> = {
  Cairo: [PHOTOS.pyramids, PHOTOS.cairoMosques, PHOTOS.camels],
  Dubai: [PHOTOS.dubaiSkyline, PHOTOS.burjAlArab, PHOTOS.burjAlArabSea],
  London: [PHOTOS.thames, PHOTOS.westminster, PHOTOS.bigBen],
  'New York': [PHOTOS.nyAerial, PHOTOS.nySunset, PHOTOS.brooklynBridge],
  Paris: [PHOTOS.eiffelSunset, PHOTOS.parisBridge, PHOTOS.eiffel],
  Tokyo: [PHOTOS.tokyoTower, PHOTOS.tokyoNeon, PHOTOS.tokyoStreet],
  Riyadh: [PHOTOS.riyadh],
  Frankfurt: [PHOTOS.frankfurt, PHOTOS.oldTown],
};

export interface DemoUser {
  key: string;
  name: string;
  currency: string;
}

export const DEMO_USERS: DemoUser[] = [
  { key: 'salma', name: 'Salma Hassan', currency: 'EGP' },
  { key: 'omar', name: 'Omar Khaled', currency: 'USD' },
  { key: 'emma', name: 'Emma Clarke', currency: 'GBP' },
  { key: 'kenji', name: 'Kenji Sato', currency: 'JPY' },
  { key: 'layla', name: 'Layla Mansour', currency: 'AED' },
  { key: 'lucas', name: 'Lucas Martin', currency: 'EUR' },
];

export interface DemoAirline {
  code: string;
  name: string;
  extraBagPrice: number;
  maxExtraBags: number;
  tiers: Array<{ daysBefore: number; refundPercent: number }>;
}

export const DEMO_AIRLINES: DemoAirline[] = [
  {
    code: 'NW',
    name: 'Nile Wings',
    extraBagPrice: 30,
    maxExtraBags: 2,
    tiers: [
      { daysBefore: 30, refundPercent: 90 },
      { daysBefore: 7, refundPercent: 50 },
      { daysBefore: 0, refundPercent: 0 },
    ],
  },
  {
    code: 'GH',
    name: 'Gulf Horizon Airways',
    extraBagPrice: 45,
    maxExtraBags: 3,
    tiers: [
      { daysBefore: 21, refundPercent: 100 },
      { daysBefore: 3, refundPercent: 40 },
      { daysBefore: 0, refundPercent: 0 },
    ],
  },
  {
    code: 'AX',
    name: 'Atlantic Crown',
    extraBagPrice: 60,
    maxExtraBags: 2,
    tiers: [
      { daysBefore: 14, refundPercent: 80 },
      { daysBefore: 2, refundPercent: 25 },
      { daysBefore: 0, refundPercent: 0 },
    ],
  },
  {
    code: 'EX',
    name: 'EuroLink',
    extraBagPrice: 25,
    maxExtraBags: 2,
    tiers: [
      { daysBefore: 14, refundPercent: 75 },
      { daysBefore: 0, refundPercent: 0 },
    ],
  },
  {
    code: 'SZ',
    name: 'Sakura Air',
    extraBagPrice: 55,
    maxExtraBags: 2,
    tiers: [
      { daysBefore: 30, refundPercent: 100 },
      { daysBefore: 7, refundPercent: 50 },
      { daysBefore: 0, refundPercent: 10 },
    ],
  },
  {
    code: 'DF',
    name: 'Desert Falcon',
    extraBagPrice: 35,
    maxExtraBags: 3,
    tiers: [
      { daysBefore: 10, refundPercent: 85 },
      { daysBefore: 2, refundPercent: 30 },
      { daysBefore: 0, refundPercent: 0 },
    ],
  },
];

export interface DemoRoute {
  airline: string;
  number: number;
  from: string;
  to: string;
  /** Local departure times, one flight per time per day (each way). */
  times: string[];
  durationMinutes: number;
  economyPrice: number;
}

/** Each route also runs the other way (flight number + 1). */
export const DEMO_ROUTES: DemoRoute[] = [
  {
    airline: 'NW',
    number: 100,
    from: 'CAI',
    to: 'DXB',
    times: ['08:15', '19:40'],
    durationMinutes: 210,
    economyPrice: 215,
  },
  {
    airline: 'NW',
    number: 110,
    from: 'CAI',
    to: 'LHR',
    times: ['09:30'],
    durationMinutes: 310,
    economyPrice: 405,
  },
  {
    airline: 'NW',
    number: 120,
    from: 'CAI',
    to: 'CDG',
    times: ['10:05'],
    durationMinutes: 290,
    economyPrice: 385,
  },
  {
    airline: 'EX',
    number: 300,
    from: 'CAI',
    to: 'FRA',
    times: ['07:45'],
    durationMinutes: 270,
    economyPrice: 355,
  },
  {
    airline: 'DF',
    number: 500,
    from: 'CAI',
    to: 'RUH',
    times: ['13:20'],
    durationMinutes: 150,
    economyPrice: 175,
  },
  {
    airline: 'GH',
    number: 200,
    from: 'DXB',
    to: 'LHR',
    times: ['02:35', '14:10'],
    durationMinutes: 460,
    economyPrice: 520,
  },
  {
    airline: 'GH',
    number: 210,
    from: 'DXB',
    to: 'JFK',
    times: ['08:50'],
    durationMinutes: 850,
    economyPrice: 890,
  },
  {
    airline: 'GH',
    number: 220,
    from: 'DXB',
    to: 'HND',
    times: ['21:15'],
    durationMinutes: 575,
    economyPrice: 760,
  },
  {
    airline: 'DF',
    number: 510,
    from: 'DXB',
    to: 'RUH',
    times: ['11:00'],
    durationMinutes: 125,
    economyPrice: 150,
  },
  {
    airline: 'AX',
    number: 400,
    from: 'LHR',
    to: 'JFK',
    times: ['11:25', '17:05'],
    durationMinutes: 485,
    economyPrice: 560,
  },
  {
    airline: 'AX',
    number: 410,
    from: 'CDG',
    to: 'JFK',
    times: ['13:40'],
    durationMinutes: 505,
    economyPrice: 540,
  },
  {
    airline: 'EX',
    number: 310,
    from: 'LHR',
    to: 'CDG',
    times: ['07:10', '12:30', '18:45'],
    durationMinutes: 80,
    economyPrice: 115,
  },
  {
    airline: 'EX',
    number: 320,
    from: 'LHR',
    to: 'FRA',
    times: ['08:55', '16:20'],
    durationMinutes: 100,
    economyPrice: 130,
  },
  {
    airline: 'EX',
    number: 330,
    from: 'CDG',
    to: 'FRA',
    times: ['09:15'],
    durationMinutes: 75,
    economyPrice: 110,
  },
  {
    airline: 'SZ',
    number: 700,
    from: 'FRA',
    to: 'HND',
    times: ['13:05'],
    durationMinutes: 710,
    economyPrice: 820,
  },
  {
    airline: 'SZ',
    number: 710,
    from: 'LHR',
    to: 'HND',
    times: ['19:30'],
    durationMinutes: 840,
    economyPrice: 870,
  },
  {
    airline: 'SZ',
    number: 720,
    from: 'JFK',
    to: 'HND',
    times: ['12:45'],
    durationMinutes: 845,
    economyPrice: 950,
  },
  {
    airline: 'DF',
    number: 520,
    from: 'RUH',
    to: 'LHR',
    times: ['09:40'],
    durationMinutes: 415,
    economyPrice: 480,
  },
];

export interface DemoRoom {
  name: string;
  type: string;
  beds: number;
  maxOccupancy: number;
  /** Multiplied by the hotel's base price. */
  priceFactor: number;
}

export const ROOM_TEMPLATES: DemoRoom[] = [
  {
    name: 'Classic Double',
    type: 'Standard',
    beds: 1,
    maxOccupancy: 2,
    priceFactor: 1,
  },
  {
    name: 'Deluxe King',
    type: 'Deluxe',
    beds: 1,
    maxOccupancy: 2,
    priceFactor: 1.35,
  },
  {
    name: 'Family Room',
    type: 'Family',
    beds: 2,
    maxOccupancy: 4,
    priceFactor: 1.6,
  },
  {
    name: 'Panorama Suite',
    type: 'Suite',
    beds: 1,
    maxOccupancy: 3,
    priceFactor: 2.4,
  },
];

export interface DemoHotel {
  city: string;
  name: string;
  address: string;
  stars: number;
  basePrice: number;
  description: string;
  amenities: string[];
}

export const DEMO_HOTELS: DemoHotel[] = [
  {
    city: 'Cairo',
    name: 'Nile Pearl Hotel',
    address: '1089 Corniche El Nil, Garden City, Cairo',
    stars: 5,
    basePrice: 140,
    description:
      'A riverside landmark with floor-to-ceiling Nile views, a rooftop pool and three restaurants. Downtown, the Egyptian Museum and Zamalek are all a short taxi ride away.',
    amenities: [
      'Free Wi-Fi',
      'Outdoor pool',
      'Spa',
      'Fitness centre',
      'Airport shuttle',
      'Restaurant',
      'Room service',
    ],
  },
  {
    city: 'Cairo',
    name: 'Giza Pyramids View Inn',
    address: '14 Abou El Hool Street, Nazlet El Semman, Giza',
    stars: 4,
    basePrice: 85,
    description:
      'Wake up to the Great Pyramids from your balcony. A friendly, family-run hotel with a terrace breakfast, camel-ride bookings and the sound and light show next door.',
    amenities: [
      'Free Wi-Fi',
      'Rooftop terrace',
      'Breakfast included',
      'Tour desk',
      'Free parking',
    ],
  },
  {
    city: 'Cairo',
    name: 'Zamalek Garden Suites',
    address: '22 Taha Hussein Street, Zamalek, Cairo',
    stars: 4,
    basePrice: 95,
    description:
      'Quiet suites on leafy Zamalek island, steps from art galleries, cafés and the Cairo Tower. Every suite has a kitchenette and a small garden or balcony.',
    amenities: [
      'Free Wi-Fi',
      'Kitchenette',
      'Garden',
      'Laundry service',
      '24-hour front desk',
    ],
  },
  {
    city: 'Dubai',
    name: 'Marina Crescent Resort',
    address: 'King Salman bin Abdulaziz Al Saud Street, Dubai Marina',
    stars: 5,
    basePrice: 260,
    description:
      'A beachfront resort on the Marina with a private beach, infinity pool and sunset views of Ain Dubai. Dining ranges from Levantine grills to a sushi bar.',
    amenities: [
      'Private beach',
      'Infinity pool',
      'Spa',
      'Kids club',
      'Fitness centre',
      'Free Wi-Fi',
      'Valet parking',
    ],
  },
  {
    city: 'Dubai',
    name: 'Downtown Skyline Hotel',
    address: '45 Sheikh Mohammed bin Rashid Boulevard, Downtown Dubai',
    stars: 4,
    basePrice: 175,
    description:
      'Modern rooms looking straight at the Burj Khalifa, a five-minute walk from Dubai Mall and the fountain shows. The rooftop bar is a favourite for the evening light show.',
    amenities: [
      'Free Wi-Fi',
      'Rooftop pool',
      'Fitness centre',
      'Restaurant',
      'Metro nearby',
    ],
  },
  {
    city: 'Dubai',
    name: 'Deira Creek Boutique',
    address: '7 Baniyas Road, Deira, Dubai',
    stars: 3,
    basePrice: 90,
    description:
      'A small boutique hotel by Dubai Creek, close to the gold and spice souks and the abra water taxis. Great value for exploring old Dubai.',
    amenities: [
      'Free Wi-Fi',
      'Breakfast included',
      'Airport shuttle',
      '24-hour front desk',
    ],
  },
  {
    city: 'London',
    name: 'Thames Bridge Suites',
    address: '20 Belvedere Road, South Bank, London',
    stars: 5,
    basePrice: 290,
    description:
      'Elegant suites on the South Bank facing Westminster and the London Eye. Walk to the theatres, Borough Market and Tate Modern along the river.',
    amenities: [
      'Free Wi-Fi',
      'Spa',
      'Fitness centre',
      'Restaurant',
      'Bar',
      'Concierge',
    ],
  },
  {
    city: 'London',
    name: 'Kensington Park Hotel',
    address: "41 Queen's Gate Terrace, Kensington, London",
    stars: 4,
    basePrice: 190,
    description:
      'A Victorian townhouse hotel near Hyde Park and the museums of South Kensington. Afternoon tea is served daily in the conservatory.',
    amenities: ['Free Wi-Fi', 'Afternoon tea', 'Garden', 'Bar', 'Tube nearby'],
  },
  {
    city: 'London',
    name: 'Camden Lane Rooms',
    address: '88 Camden High Street, Camden, London',
    stars: 3,
    basePrice: 110,
    description:
      "Bright, compact rooms in the middle of Camden, next to the market, live music venues and Regent's Canal. Ideal for a budget city break.",
    amenities: [
      'Free Wi-Fi',
      'Shared lounge',
      'Tube nearby',
      '24-hour front desk',
    ],
  },
  {
    city: 'New York',
    name: 'Central Park Tower Hotel',
    address: '160 West 57th Street, Manhattan, New York',
    stars: 5,
    basePrice: 340,
    description:
      'High-floor rooms overlooking Central Park, two blocks from Carnegie Hall. Includes a full-service spa and a steakhouse on the lobby level.',
    amenities: [
      'Free Wi-Fi',
      'Spa',
      'Fitness centre',
      'Restaurant',
      'Concierge',
      'Valet parking',
    ],
  },
  {
    city: 'New York',
    name: 'Brooklyn Loft Hotel',
    address: '255 Water Street, DUMBO, Brooklyn, New York',
    stars: 4,
    basePrice: 210,
    description:
      'Converted warehouse lofts in DUMBO with exposed brick, huge windows and views of the Manhattan and Brooklyn bridges.',
    amenities: [
      'Free Wi-Fi',
      'Rooftop bar',
      'Bike rental',
      'Fitness centre',
      'Subway nearby',
    ],
  },
  {
    city: 'New York',
    name: 'Times Square Express',
    address: '312 West 46th Street, Midtown, New York',
    stars: 3,
    basePrice: 150,
    description:
      'Smart, efficient rooms a short walk from Times Square and the Broadway theatres. Grab-and-go breakfast and a 24-hour lobby café.',
    amenities: [
      'Free Wi-Fi',
      'Breakfast included',
      '24-hour front desk',
      'Subway nearby',
    ],
  },
  {
    city: 'Paris',
    name: 'Le Grand Opéra Palace',
    address: '12 Boulevard des Capucines, 9th arrondissement, Paris',
    stars: 5,
    basePrice: 310,
    description:
      'A Belle Époque palace beside the Palais Garnier with gilded salons, a Michelin-starred restaurant and a quiet courtyard spa.',
    amenities: [
      'Free Wi-Fi',
      'Spa',
      'Restaurant',
      'Bar',
      'Concierge',
      'Room service',
    ],
  },
  {
    city: 'Paris',
    name: 'Hôtel Rive Gauche',
    address: '35 Rue Jacob, Saint-Germain-des-Prés, Paris',
    stars: 4,
    basePrice: 195,
    description:
      'A charming Left Bank hotel among bookshops and cafés, a short walk to the Seine, the Louvre and the Luxembourg Gardens.',
    amenities: ['Free Wi-Fi', 'Breakfast included', 'Bar', 'Metro nearby'],
  },
  {
    city: 'Paris',
    name: 'Montmartre Atelier Hotel',
    address: '8 Rue des Trois Frères, Montmartre, Paris',
    stars: 3,
    basePrice: 120,
    description:
      'Artist-themed rooms on the hill of Montmartre, a few minutes from Sacré-Cœur and the Place du Tertre painters.',
    amenities: [
      'Free Wi-Fi',
      'Breakfast included',
      'Shared terrace',
      'Metro nearby',
    ],
  },
  {
    city: 'Tokyo',
    name: 'Ginza Imperial Suites',
    address: '5-8-1 Ginza, Chūō City, Tokyo',
    stars: 5,
    basePrice: 300,
    description:
      "Spacious suites above Ginza's flagship stores, with a rooftop onsen-style spa and views towards Tokyo Tower.",
    amenities: [
      'Free Wi-Fi',
      'Spa',
      'Restaurant',
      'Fitness centre',
      'Concierge',
    ],
  },
  {
    city: 'Tokyo',
    name: 'Shinjuku Skyline Hotel',
    address: '3-2-1 Nishi-Shinjuku, Shinjuku City, Tokyo',
    stars: 4,
    basePrice: 170,
    description:
      'A high-rise hotel next to Shinjuku station with city views to Mount Fuji on clear days. Izakaya alleys and the night lights are right outside.',
    amenities: [
      'Free Wi-Fi',
      'Restaurant',
      'Bar',
      'Laundry service',
      'Train station nearby',
    ],
  },
  {
    city: 'Tokyo',
    name: 'Asakusa Garden Ryokan',
    address: '2-14-6 Asakusa, Taitō City, Tokyo',
    stars: 3,
    basePrice: 105,
    description:
      'A modern ryokan with tatami rooms and a small garden, a short walk from Sensō-ji temple and the Sumida river.',
    amenities: ['Free Wi-Fi', 'Japanese breakfast', 'Garden', 'Public bath'],
  },
  {
    city: 'Riyadh',
    name: 'Kingdom Oasis Hotel',
    address: 'King Fahd Road, Al Olaya, Riyadh',
    stars: 5,
    basePrice: 230,
    description:
      'A business and leisure hotel in Al Olaya beside the Kingdom Centre, with an indoor pool, spa and an all-day Arabic and international buffet.',
    amenities: [
      'Free Wi-Fi',
      'Indoor pool',
      'Spa',
      'Fitness centre',
      'Restaurant',
      'Valet parking',
    ],
  },
  {
    city: 'Riyadh',
    name: 'Diriyah Heritage Lodge',
    address: 'At-Turaif District Road, Diriyah, Riyadh',
    stars: 4,
    basePrice: 160,
    description:
      'Mud-brick inspired architecture next to the UNESCO-listed At-Turaif district, with courtyard dining under the palms.',
    amenities: [
      'Free Wi-Fi',
      'Outdoor pool',
      'Restaurant',
      'Tour desk',
      'Free parking',
    ],
  },
  {
    city: 'Riyadh',
    name: 'Al Malaz Business Hotel',
    address: '33 Salahuddin Al Ayubi Road, Al Malaz, Riyadh',
    stars: 3,
    basePrice: 95,
    description:
      'Comfortable, practical rooms close to the National Museum and Riyadh Season venues, with a 24-hour coffee lounge.',
    amenities: [
      'Free Wi-Fi',
      'Breakfast included',
      'Meeting rooms',
      'Free parking',
    ],
  },
  {
    city: 'Frankfurt',
    name: 'Main River Grand Hotel',
    address: 'Untermainkai 17, Frankfurt am Main',
    stars: 5,
    basePrice: 240,
    description:
      'A grand hotel on the banks of the Main with skyline views, a wellness floor and a terrace restaurant serving Hessian classics.',
    amenities: [
      'Free Wi-Fi',
      'Spa',
      'Indoor pool',
      'Restaurant',
      'Bar',
      'Concierge',
    ],
  },
  {
    city: 'Frankfurt',
    name: 'Römerberg Altstadt Hotel',
    address: 'Römerberg 9, Altstadt, Frankfurt am Main',
    stars: 4,
    basePrice: 165,
    description:
      'Right on the old town square among the half-timbered houses, near the cathedral and the Christmas market.',
    amenities: ['Free Wi-Fi', 'Breakfast included', 'Bar', 'Tram nearby'],
  },
  {
    city: 'Frankfurt',
    name: 'Messe City Hotel',
    address: 'Ludwig-Erhard-Anlage 4, Westend, Frankfurt am Main',
    stars: 3,
    basePrice: 115,
    description:
      'A modern hotel opposite the trade fair grounds, ten minutes from the main station and the airport train.',
    amenities: [
      'Free Wi-Fi',
      'Fitness centre',
      'Meeting rooms',
      '24-hour front desk',
    ],
  },
];

/** Review texts by rating. The seed picks from these so every hotel gets a few reviews. */
export const REVIEW_TEXTS: Record<number, string[]> = {
  5: [
    'Absolutely loved it. Spotless room, very kind staff and the breakfast was excellent. We would stay here again in a heartbeat.',
    'Perfect location and a really comfortable bed. Check-in was quick and they even upgraded our room for our anniversary.',
    'One of the best hotels I have stayed in. The view from the room was stunning and the team helped us book every tour.',
    'Great value for the quality. Quiet room, strong Wi-Fi for work and a lovely pool to relax in after long days out.',
  ],
  4: [
    'Very good stay overall. The room was clean and modern; breakfast could have had more variety but the coffee was great.',
    'Friendly staff and an easy walk to the main sights. The room was a little small but had everything we needed.',
    'Comfortable and well run. Some street noise at night, but the earplugs they provide helped a lot.',
    'Nice hotel in a great area. The lift was slow at peak times, otherwise no complaints at all.',
  ],
  3: [
    'Decent for the price. The room was clean but the bathroom felt dated. Staff were helpful when we asked for extra towels.',
    'Good location, average room. Fine for a short city break if you plan to be out most of the day.',
  ],
};

export interface DemoPost {
  author: string;
  title: string;
  tags: string[];
  images: string[];
  daysAgo: number;
  body: string;
  comments: Array<{ author: string; text: string }>;
  likedBy: string[];
}

export const DEMO_POSTS: DemoPost[] = [
  {
    author: 'salma',
    title: 'A sunrise at the Pyramids of Giza (and how to beat the crowds)',
    tags: ['cairo', 'egypt', 'history', 'tips'],
    images: [PHOTOS.pyramids, PHOTOS.camels, PHOTOS.sphinx],
    daysAgo: 3,
    body: `I have lived in Cairo my whole life and I still get goosebumps when the Pyramids appear over the rooftops of Giza.

If you only have one morning, go early. The site opens at 7 am and the first hour is magical: soft light, cool air and almost no tour buses. Buy your ticket online, enter through the main gate and walk straight up to the Great Pyramid before heading to the panorama point for the classic photo of all nine pyramids.

The camel and horse rides are fun, but agree the price and the route before you get on. Finish at the Sphinx around 10 am, then escape the heat with a long breakfast of ful, ta'meya and fresh bread at one of the terrace cafés facing the plateau.

Tip: the new Grand Egyptian Museum is just ten minutes away by car, so you can easily combine both in one day.`,
    comments: [
      {
        author: 'emma',
        text: 'Saving this for March! Did you go inside the Great Pyramid? Is it worth the extra ticket?',
      },
      {
        author: 'salma',
        text: 'It is very narrow and hot inside, but if you are not claustrophobic it is an unforgettable experience.',
      },
      {
        author: 'lucas',
        text: "The breakfast tip is gold. Nothing beats ta'meya with that view.",
      },
    ],
    likedBy: ['emma', 'lucas', 'omar', 'layla', 'kenji'],
  },
  {
    author: 'emma',
    title: 'Three perfect days in London on a budget',
    tags: ['london', 'budget', 'city-break', 'museums'],
    images: [PHOTOS.westminster, PHOTOS.thames, PHOTOS.bigBen],
    daysAgo: 6,
    body: `London has a reputation for being expensive, but some of its best experiences are completely free.

Day one: start at Westminster, watch Big Ben from the bridge, then walk along the South Bank past the London Eye to Tate Modern (free). Lunch at Borough Market and cross the Thames at Tower Bridge at sunset.

Day two: the museums of South Kensington. The Natural History Museum, the V&A and the Science Museum are all free and right next to each other. Picnic in Hyde Park and walk up to Notting Hill for the colourful houses on Portobello Road.

Day three: Camden Market for street food, a canal walk along Regent's Canal to Little Venice, and an evening in Covent Garden.

Use a contactless card on the Tube. Daily fares are capped automatically, so you never pay more than a day pass.`,
    comments: [
      {
        author: 'omar',
        text: 'The contactless cap tip saved me so much last summer.',
      },
      {
        author: 'kenji',
        text: 'Is the Science Museum good for kids? Planning a family trip.',
      },
      {
        author: 'emma',
        text: 'Kenji, yes! The Wonderlab on the top floor is amazing for children.',
      },
    ],
    likedBy: ['omar', 'kenji', 'salma', 'lucas'],
  },
  {
    author: 'kenji',
    title:
      "Tokyo after dark: a first-timer's night walk through Shinjuku and Shibuya",
    tags: ['tokyo', 'japan', 'nightlife', 'food'],
    images: [PHOTOS.tokyoNeon, PHOTOS.tokyoStreet, PHOTOS.tokyoTower],
    daysAgo: 9,
    body: `When friends visit Tokyo for the first time I always take them on the same night walk.

We start at Shinjuku's Omoide Yokocho, a tiny lane of smoky yakitori stalls with six seats each. Order a few skewers and a cold drink and you will be chatting with your neighbours in minutes. From there, walk through the neon of Kabukicho to the Godzilla head on the cinema rooftop.

Take the JR Yamanote line two stops to Shibuya and cross the famous scramble crossing at least twice: once on the street and once from the Shibuya Sky observation deck for the view from above.

Finish with a late bowl of ramen. Many shops use ticket machines: pay first, hand the ticket to the chef and enjoy.

Everything in this walk is safe late at night, and the trains run until around midnight.`,
    comments: [
      {
        author: 'layla',
        text: 'Omoide Yokocho was my favourite place in Tokyo! Such a great atmosphere.',
      },
      {
        author: 'emma',
        text: 'Adding the Shibuya Sky deck to my list, thank you.',
      },
    ],
    likedBy: ['layla', 'emma', 'salma', 'omar', 'lucas'],
  },
  {
    author: 'layla',
    title: 'Dubai beyond the malls: souks, abras and a desert sunset',
    tags: ['dubai', 'uae', 'culture', 'desert'],
    images: [PHOTOS.dubaiSkyline, PHOTOS.burjAlArab, PHOTOS.burjAlArabSea],
    daysAgo: 12,
    body: `Everyone knows the Burj Khalifa and the giant malls, but my favourite Dubai is the old one around the Creek.

Take a wooden abra across the water for one dirham and get lost in the gold and spice souks of Deira. The smell of saffron, frankincense and dried lemons is unforgettable. Bargaining is expected, so smile and start at about half of the first price.

In Al Fahidi, the restored wind-tower houses hide small galleries and the excellent Arabian Tea House.

In the afternoon, book a desert safari with dune driving, sandboarding and a sunset over the red dunes, followed by a barbecue dinner under the stars.

End your trip with a walk along Jumeirah beach for the classic view of the Burj Al Arab at golden hour.`,
    comments: [
      {
        author: 'omar',
        text: 'One dirham for the abra is the best value ride in the world.',
      },
      {
        author: 'salma',
        text: 'The Arabian Tea House is lovely, their saffron tea is the best.',
      },
    ],
    likedBy: ['omar', 'salma', 'kenji'],
  },
  {
    author: 'lucas',
    title: 'Paris like a local: my favourite neighbourhood walk',
    tags: ['paris', 'france', 'walking', 'food'],
    images: [PHOTOS.eiffelSunset, PHOTOS.parisBridge, PHOTOS.eiffel],
    daysAgo: 15,
    body: `I grew up in Paris, and this is the walk I give every friend who visits.

Start with a croissant in Saint-Germain-des-Prés, then browse the bouquinistes (green book stalls) along the Seine. Cross Pont des Arts to the Louvre courtyard and continue through the Tuileries gardens.

For lunch, head to the Marais. Rue des Rosiers has the best falafel in the city, and Place des Vosges is the perfect spot to eat it.

In the late afternoon, take metro line 6. It runs above ground and gives you a free view of the Eiffel Tower. Get off at Bir-Hakeim and walk to the Trocadéro for sunset, when the tower sparkles on the hour.

Buy a carnet of metro tickets or use a contactless card to keep transport cheap.`,
    comments: [
      {
        author: 'emma',
        text: 'Metro line 6 for the Eiffel view is such a good tip!',
      },
      {
        author: 'layla',
        text: 'Doing this exact walk next month. Merci Lucas!',
      },
    ],
    likedBy: ['emma', 'layla', 'salma', 'kenji'],
  },
  {
    author: 'omar',
    title: 'New York in winter: is it worth the cold?',
    tags: ['new-york', 'usa', 'winter', 'city-break'],
    images: [PHOTOS.nySunset, PHOTOS.brooklynBridge, PHOTOS.nyAerial],
    daysAgo: 19,
    body: `Short answer: absolutely, as long as you pack a proper coat.

December in New York means the Rockefeller Center tree, ice skating in Central Park and holiday windows on Fifth Avenue. Hotel prices drop sharply in January and February, and the museums are much quieter.

Walk across the Brooklyn Bridge early in the morning for clear views of Manhattan, then warm up with coffee and a bagel in DUMBO. Spend an afternoon at the Met or MoMA, and catch the sunset from the Top of the Rock, which has the best view of the Empire State Building.

The subway runs 24 hours and is the easiest way to get around. Tap your card or phone at the gate.

Pro tip: book a Broadway show through the TKTS booth on the same day for big discounts.`,
    comments: [
      {
        author: 'kenji',
        text: 'Top of the Rock at sunset was the highlight of my trip.',
      },
      {
        author: 'lucas',
        text: 'How cold did it get? I am thinking about February.',
      },
      {
        author: 'omar',
        text: 'Around -5°C on the worst days, but mostly sunny. Totally fine with layers.',
      },
    ],
    likedBy: ['kenji', 'lucas', 'emma', 'layla', 'salma'],
  },
  {
    author: 'salma',
    title: 'A weekend in Riyadh: heritage, food and Boulevard nights',
    tags: ['riyadh', 'saudi-arabia', 'culture', 'weekend'],
    images: [PHOTOS.riyadh, PHOTOS.dinner],
    daysAgo: 23,
    body: `Riyadh surprised me. It is a modern capital that takes its history very seriously.

Spend your first morning at the National Museum, one of the best in the region, then visit the Masmak Fortress where the story of modern Saudi Arabia begins.

In the late afternoon drive out to Diriyah. The At-Turaif district is a UNESCO World Heritage Site of restored mud-brick palaces, and the Bujairi Terrace next to it is full of excellent restaurants.

At night, Riyadh comes alive. Boulevard City has concerts, food trucks and light shows during Riyadh Season, and the Kingdom Centre Sky Bridge gives you a full view of the city lights.

Dress modestly, carry water, and try the kabsa and fresh dates wherever you go.`,
    comments: [
      {
        author: 'layla',
        text: 'Bujairi Terrace at night is beautiful. Great post!',
      },
    ],
    likedBy: ['layla', 'omar', 'lucas'],
  },
  {
    author: 'lucas',
    title: 'Frankfurt in December: Christmas markets and apple wine',
    tags: ['frankfurt', 'germany', 'christmas', 'food'],
    images: [PHOTOS.oldTown, PHOTOS.frankfurt],
    daysAgo: 27,
    body: `Frankfurt is often just a layover, but in December it deserves at least two days.

The Christmas market on the Römerberg is one of the oldest in Germany. Wooden stalls fill the square in front of the half-timbered houses, and you can warm up with Glühwein in a souvenir mug.

Cross the Eiserner Steg bridge to Sachsenhausen and try Apfelwein (apple wine) with a plate of Grüne Soße in a traditional tavern.

The Main Tower observation deck has the best view of the skyline that gave the city its nickname, "Mainhattan".

The airport train takes only 12 minutes to the main station, so it is easy to add a stopover to any trip through Frankfurt.`,
    comments: [
      {
        author: 'emma',
        text: 'I had a 10-hour layover there once. Wish I had read this first!',
      },
      {
        author: 'kenji',
        text: 'Apple wine is an acquired taste but I loved it.',
      },
    ],
    likedBy: ['emma', 'kenji', 'salma'],
  },
  {
    author: 'emma',
    title: 'How I plan a trip with a real budget (and stick to it)',
    tags: ['planning', 'budget', 'tips'],
    images: [PHOTOS.planning, PHOTOS.map],
    daysAgo: 31,
    body: `Every trip I plan starts with the same spreadsheet habit, which I now do in TravelMate's itinerary planner.

1. Pick the cities and dates first, then check flights. Flights are usually the biggest cost and the least flexible.
2. Add accommodation for each night. I aim for 40% of my total budget.
3. Give every day a food budget. Street food days balance out the nicer dinners.
4. Add transport between cities. Trains and buses add up quickly, so I always put them in up front.
5. Keep 10% as a buffer for things you cannot plan.

The best part is seeing the total in my own currency while I plan, so there are no surprises when I get home.`,
    comments: [
      {
        author: 'lucas',
        text: 'The 10% buffer rule has saved me more than once.',
      },
      {
        author: 'omar',
        text: 'Great structure, I am copying this for my next trip.',
      },
    ],
    likedBy: ['lucas', 'omar', 'layla', 'kenji', 'salma'],
  },
  {
    author: 'kenji',
    title: 'What to eat in Cairo: a street food guide from a Tokyo foodie',
    tags: ['cairo', 'food', 'street-food'],
    images: [PHOTOS.food, PHOTOS.cairoMosques],
    daysAgo: 36,
    body: `I travel for food, and Cairo is one of the most exciting food cities I have visited.

Start with koshari, Egypt's national dish: rice, lentils, pasta and chickpeas topped with crispy onions and a spicy tomato sauce. The famous shops downtown serve it in under a minute.

For breakfast, try ful medames and ta'meya (Egyptian falafel made with fava beans) in fresh baladi bread. In the evening, look for hawawshi, spiced meat baked inside bread, and finish with a plate of basbousa or a glass of fresh sugarcane juice.

Walk through Islamic Cairo and Khan el-Khalili for the best atmosphere, and have mint tea at a historic coffee house.

Everything is cheap, fresh and full of flavour. My stomach was happy for the whole week.`,
    comments: [
      { author: 'salma', text: 'As a Cairene, I approve this list 100%!' },
      {
        author: 'layla',
        text: 'Sugarcane juice in the summer is the best thing ever.',
      },
    ],
    likedBy: ['salma', 'layla', 'emma'],
  },
  {
    author: 'layla',
    title: 'Packing light for a two-week trip: my carry-on only list',
    tags: ['packing', 'tips', 'carry-on'],
    images: [PHOTOS.backpacker, PHOTOS.roadTrip],
    daysAgo: 41,
    body: `I travelled for two weeks through three countries with only a carry-on, and I will never go back.

My list:
- 5 tops and 2 bottoms that all match each other
- 1 warm layer and 1 light rain jacket
- 1 pair of comfortable walking shoes (worn on the plane) and sandals
- A small toiletry bag with solid shampoo to avoid liquid limits
- A universal adapter and a power bank

Do laundry once a week; most hotels offer it cheaply. Roll your clothes instead of folding them, and use packing cubes to keep everything tidy.

Without a checked bag you skip the baggage fees, move faster through airports and never lose your luggage.`,
    comments: [{ author: 'emma', text: 'Solid shampoo is a game changer!' }],
    likedBy: ['emma', 'kenji', 'omar', 'lucas'],
  },
  {
    author: 'omar',
    title: 'Beach days and island hopping: my favourite turquoise water',
    tags: ['beach', 'islands', 'summer'],
    images: [PHOTOS.beach, PHOTOS.backpacker],
    daysAgo: 46,
    body: `After a long winter I always plan one trip that is only about the sea.

My rule for a perfect beach holiday: stay somewhere with a short walk to the water, rent snorkelling gear on the first day, and take at least one boat trip to a quieter bay.

Go early in the morning when the water is calm and clear, rest in the shade during the hottest hours and go back out for the sunset.

Reef-safe sunscreen, a reusable water bottle and a light shirt for the boat are all you really need.

Where should I go next? Leave me your favourite beach in the comments!`,
    comments: [
      {
        author: 'layla',
        text: 'You should try the Red Sea coast, the snorkelling is incredible.',
      },
      { author: 'salma', text: 'Dahab! Every time.' },
    ],
    likedBy: ['layla', 'salma', 'lucas'],
  },
];

export interface DemoItinerary {
  owner: string;
  title: string;
  startDaysFromNow: number;
  countries: string[];
  days: Array<{
    city: string;
    notes: string;
    activities: Array<{
      name: string;
      description: string;
      time: string;
      cost: number;
      image?: string;
    }>;
    budget: Array<{
      category: 'food' | 'accommodation' | 'in-city transport' | 'activities';
      amount: number;
      note: string;
    }>;
  }>;
}

export const DEMO_ITINERARIES: DemoItinerary[] = [
  {
    owner: 'salma',
    title: 'Cairo and Giza in 3 days',
    startDaysFromNow: 40,
    countries: ['Egypt'],
    days: [
      {
        city: 'Cairo',
        notes: 'Pyramids day. Start early to avoid the heat and the crowds.',
        activities: [
          {
            name: 'Pyramids of Giza',
            description:
              'Walk around the Great Pyramid and the panorama point.',
            time: '07:00',
            cost: 30,
            image: PHOTOS.pyramids,
          },
          {
            name: 'Great Sphinx',
            description: 'Visit the Sphinx and the Valley Temple.',
            time: '10:00',
            cost: 0,
            image: PHOTOS.sphinx,
          },
          {
            name: 'Grand Egyptian Museum',
            description: 'See the Tutankhamun galleries.',
            time: '14:00',
            cost: 25,
          },
        ],
        budget: [
          {
            category: 'accommodation',
            amount: 95,
            note: 'Hotel near the Pyramids',
          },
          { category: 'food', amount: 25, note: 'Breakfast and dinner' },
          { category: 'in-city transport', amount: 12, note: 'Ride-hailing' },
        ],
      },
      {
        city: 'Cairo',
        notes: 'Islamic Cairo and the bazaar.',
        activities: [
          {
            name: 'Citadel of Saladin',
            description: 'Mosque of Muhammad Ali and city views.',
            time: '09:30',
            cost: 15,
            image: PHOTOS.cairoMosques,
          },
          {
            name: 'Khan el-Khalili',
            description: 'Shopping and mint tea at El Fishawy café.',
            time: '16:00',
            cost: 20,
          },
        ],
        budget: [
          { category: 'accommodation', amount: 95, note: 'Same hotel' },
          { category: 'food', amount: 30, note: 'Koshari lunch and dinner' },
          { category: 'activities', amount: 35, note: 'Entry tickets' },
        ],
      },
      {
        city: 'Cairo',
        notes: 'Relaxed last day by the Nile.',
        activities: [
          {
            name: 'Felucca on the Nile',
            description: 'One-hour sail at sunset.',
            time: '17:00',
            cost: 15,
          },
        ],
        budget: [
          { category: 'food', amount: 35, note: 'Farewell dinner' },
          {
            category: 'in-city transport',
            amount: 15,
            note: 'Airport transfer',
          },
        ],
      },
    ],
  },
  {
    owner: 'lucas',
    title: 'A long weekend in Paris',
    startDaysFromNow: 55,
    countries: ['France'],
    days: [
      {
        city: 'Paris',
        notes: 'Classic sights.',
        activities: [
          {
            name: 'Eiffel Tower',
            description: 'Summit tickets booked online.',
            time: '10:00',
            cost: 35,
            image: PHOTOS.eiffel,
          },
          {
            name: 'Seine river cruise',
            description: "One-hour cruise from Pont de l'Alma.",
            time: '18:30',
            cost: 17,
            image: PHOTOS.parisBridge,
          },
        ],
        budget: [
          { category: 'accommodation', amount: 195, note: 'Left Bank hotel' },
          { category: 'food', amount: 60, note: 'Bistro dinner' },
        ],
      },
      {
        city: 'Paris',
        notes: 'Museums and the Marais.',
        activities: [
          {
            name: 'Louvre Museum',
            description: 'Morning slot, see the Mona Lisa first.',
            time: '09:00',
            cost: 22,
          },
          {
            name: 'Le Marais walk',
            description: 'Falafel on Rue des Rosiers and Place des Vosges.',
            time: '13:30',
            cost: 12,
          },
        ],
        budget: [
          { category: 'accommodation', amount: 195, note: 'Same hotel' },
          { category: 'food', amount: 45, note: 'Lunch and dinner' },
          { category: 'in-city transport', amount: 16, note: 'Metro tickets' },
        ],
      },
      {
        city: 'Paris',
        notes: 'Montmartre and goodbye.',
        activities: [
          {
            name: 'Sacré-Cœur',
            description: 'View over Paris and the painters of Place du Tertre.',
            time: '10:00',
            cost: 0,
            image: PHOTOS.eiffelSunset,
          },
        ],
        budget: [{ category: 'food', amount: 30, note: 'Crêpes and coffee' }],
      },
    ],
  },
  {
    owner: 'kenji',
    title: 'Two days of Tokyo food and culture',
    startDaysFromNow: 70,
    countries: ['Japan'],
    days: [
      {
        city: 'Tokyo',
        notes: 'Old Tokyo in Asakusa.',
        activities: [
          {
            name: 'Sensō-ji temple',
            description: 'Walk through Nakamise street to the temple.',
            time: '08:30',
            cost: 0,
          },
          {
            name: 'Tokyo Skytree',
            description: 'Sunset from the observation deck.',
            time: '17:00',
            cost: 25,
            image: PHOTOS.tokyoTower,
          },
        ],
        budget: [
          { category: 'accommodation', amount: 105, note: 'Ryokan in Asakusa' },
          { category: 'food', amount: 35, note: 'Tempura and ramen' },
        ],
      },
      {
        city: 'Tokyo',
        notes: 'Shinjuku and Shibuya at night.',
        activities: [
          {
            name: 'Omoide Yokocho',
            description: 'Yakitori in the tiny lanes.',
            time: '19:00',
            cost: 30,
            image: PHOTOS.tokyoStreet,
          },
          {
            name: 'Shibuya Sky',
            description: 'Scramble crossing from above.',
            time: '21:00',
            cost: 20,
            image: PHOTOS.tokyoNeon,
          },
        ],
        budget: [
          { category: 'accommodation', amount: 105, note: 'Same ryokan' },
          { category: 'food', amount: 40, note: 'Izakaya dinner' },
          {
            category: 'in-city transport',
            amount: 10,
            note: 'Suica card top-up',
          },
        ],
      },
    ],
  },
];
