export type BookingType = "flight" | "hotel";

export interface BookingPaymentStatus {
  status: string;
  bookingReference?: string;
  reference?: string;
}

export interface PaymentIntentResponse {
  paymentId: string;
  clientSecret: string;
}

export interface BookingPolicies {
  cancellationTiers?: Array<{ daysBefore: number; refundPercent: number }>;
  baggagePolicy?: {
    freeBags?: number;
    maxExtraBagsPerPassenger?: number;
    extraBagPrice?: number;
  };
  checkInTime?: string;
  checkOutTime?: string;
  [key: string]: unknown;
}
