export type FlightStatus = "scheduled" | "cancelled" | "departed";

export interface AirportReference {
  _id: string;
  iataCode: string;
  name: string;
  timezone: string;
}

export interface ModeratorFlight {
  _id: string;
  flightNumber: string;
  departureAirportId: string | AirportReference;
  arrivalAirportId: string | AirportReference;
  departureTime: string;
  arrivalTime: string;
  status: FlightStatus;
}

export interface FlightCabin {
  id: string;
  cabinClass: string;
  price: number;
  seatsRemaining: number;
  freeBags: number;
  maxBagWeightKg: number;
}

export interface FlightDetails {
  id: string;
  airline?: { id: string; name: string; code: string };
  flightNumber: string;
  status: FlightStatus;
  departureAirport: AirportReference;
  arrivalAirport: AirportReference;
  departureTimeUtc: string;
  arrivalTimeUtc: string;
  departureTimeLocal: string;
  arrivalTimeLocal: string;
  durationMinutes: number;
  cabins: FlightCabin[];
}
