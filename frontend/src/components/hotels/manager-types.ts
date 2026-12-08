import type { HotelReference, HotelPhoto } from "./types";

export interface HotelProfile {
  _id: string;
  name: string;
  address: string;
  cityId: HotelReference | string;
  countryId: HotelReference | string;
  description: string;
  photos: HotelPhoto[];
  stars: number;
  amenities: string[];
  isActive: boolean;
  checkInTime?: string;
  checkOutTime?: string;
  cancellationTiers: Array<{ daysBefore: number; refundPercent: number }>;
  averageRating: number;
  ratingsCount: number;
}

export interface HotelRoom {
  _id: string;
  hotelId: string;
  name: string;
  type: string;
  beds: number;
  maxOccupancy: number;
  pricePerNight: number;
  isActive: boolean;
  everReserved: boolean;
  availabilityRanges: DateRange[];
  blockedRanges: DateRange[];
}

export interface DateRange {
  startDate: string;
  endDate: string;
}

export interface CalendarRoom {
  roomId: string;
  roomName: string;
  dates: Array<{
    date: string;
    status: "Available" | "Booked" | "Blocked";
    bookingReference?: string | null;
    reservationId?: string;
  }>;
}
