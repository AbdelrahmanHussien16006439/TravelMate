import type { Paginated } from "@/types/api";

export interface HotelBookingRoom {
  roomId: string;
  roomName: string;
  adults: number;
  children: number[];
  guests: number;
  pricePerNight: number;
}

export interface BookingReview {
  id: string;
  author: { id: string; name: string };
  rating: number;
  text: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HotelBookingSummary {
  id: string;
  bookingReference: string | null;
  hotelId: string;
  hotel: { id: string; name: string | null; address?: string | null; stars?: number | null };
  rooms: HotelBookingRoom[];
  checkIn: string;
  checkOut: string;
  nights: number;
  totalPrice: number;
  status: string;
  createdAt: string;
}

export interface HotelBookingDetail extends Omit<HotelBookingSummary, "id"> {
  _id: string;
  payment: { id: string; amount: number; currency: string; status: string; createdAt: string } | null;
  refund: { id: string; amount: number; refundPercent: number; status: string; createdAt: string } | null;
  review: BookingReview | null;
}

export type HotelBookingPage = Paginated<HotelBookingSummary>;

export interface RefundPreview {
  bookingId: string;
  bookingReference: string | null;
  totalPrice: number;
  currency: string;
  refundPercent: number;
  refundAmount: number;
  daysRemaining: number;
}

export interface ModeratorReservation {
  id: string;
  bookingReference: string | null;
  guest: { id: string; name: string };
  rooms: Array<{ roomName: string; adults: number; children: number[]; guests: number }>;
  checkIn: string;
  checkOut: string;
  status: string;
  totalPrice: number;
  createdAt: string;
}

export interface AdminBooking {
  id: string;
  type: "flight" | "hotel";
  bookingReference: string | null;
  user: { id: string; name: string };
  provider: { id: string; name: string };
  dates: { checkIn: string; checkOut: string } | Array<{ flightNumber: string | null; departureTime: string | null; arrivalTime: string | null }>;
  amount: number;
  status: string;
  createdAt: string;
}

export type AdminBookingPage = Paginated<AdminBooking>;
