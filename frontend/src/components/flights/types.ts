export interface AirportSummary {
  _id: string;
  iataCode: string;
  name: string;
  timezone: string;
  cityId: { name?: string; cityId?: string } | string;
}

export interface FlightCabinSummary {
  id: string;
  cabinClass: string;
  price: number;
  seatsRemaining: number;
  freeBags: number;
  maxBagWeightKg: number;
}

export interface FlightSummary {
  id: string;
  airline?: { id: string; name: string; code: string };
  flightNumber: string;
  status: "scheduled" | "cancelled" | "departed";
  departureAirport: AirportSummary;
  arrivalAirport: AirportSummary;
  departureTimeUtc: string;
  arrivalTimeUtc: string;
  departureTimeLocal: string;
  arrivalTimeLocal: string;
  durationMinutes: number;
  cabins: FlightCabinSummary[];
}

export interface FlightSearchValues {
  from?: string;
  to?: string;
  departDate?: string;
  returnDate?: string;
  adults?: number;
  children?: number;
  infants?: number;
  cabinClass?: string;
}
