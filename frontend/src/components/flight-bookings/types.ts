import type { Paginated } from "@/types/api";

export interface FlightBookingListFlight {
  flightId: string;
  flightNumber: string;
  departureAirportId: string;
  arrivalAirportId: string;
  departureTime: string;
  arrivalTime: string;
  cabinClass: string;
  fare: number;
}

export interface FlightBookingListItem {
  id: string;
  bookingReference: string | null;
  flights: FlightBookingListFlight[];
  passengers: Array<{ fullName: string; type: string }>;
  cabin: string[];
  status: string;
}

export type FlightBookingPage = Paginated<FlightBookingListItem>;

export interface FlightBookingPassenger {
  fullName: string;
  type: string;
  dateOfBirth?: string | null;
  documentNumber: string;
  extraBags: number;
  extraBagsWeightKg: number;
}

export interface FlightBookingSegment {
  flightId: string;
  cabinId: string;
  cabinClass: string;
  fare: number;
}

export type FlightBookingFlightDetails = Omit<
  FlightBookingListFlight,
  "departureTime" | "arrivalTime"
> & {
  departureTime?: string | null;
  arrivalTime?: string | null;
};

export interface FlightBookingDetail {
  _id: string;
  bookingReference: string | null;
  status: string;
  totalPrice: number;
  baggageFee: number;
  seatsHeld: number;
  createdAt?: string | null;
  passengers: FlightBookingPassenger[];
  segments: FlightBookingSegment[];
  flights: FlightBookingFlightDetails[];
  payment: {
    id: string;
    amount: number;
    currency: string;
    status: string;
  } | null;
  refund: {
    id: string;
    amount: number;
    refundPercent: number;
    status: string;
  } | null;
}

export interface FlightRefundPreview {
  bookingId: string;
  totalPrice: number;
  currency: string;
  refundPercent: number;
  refundAmount: number;
  daysRemaining: number;
}

export interface FlightCabinAvailability {
  cabinId: string;
  cabinClass: string;
  seatsRemaining: number;
}

export interface ModeratorFlightBooking {
  bookingReference: string | null;
  passengerNames: string[];
  cabin: string | null;
  seats: number;
  status: string;
}

export interface ModeratorFlightBookingsPage extends Paginated<ModeratorFlightBooking> {
  seatsRemainingPerCabin: FlightCabinAvailability[];
}

export interface FlightPageDetails {
  id: string;
  flightNumber: string;
  departureAirport: { iataCode: string; timezone: string };
  arrivalAirport: { iataCode: string; timezone: string };
  departureTimeUtc: string;
  arrivalTimeUtc: string;
}
