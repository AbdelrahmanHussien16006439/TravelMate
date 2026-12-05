export interface CancellationTier {
  daysBefore: number;
  refundPercent: number;
}

export interface AirlineProfile {
  _id: string;
  name: string;
  code: string;
  logoUrl: string | null;
  isActive: boolean;
  baggagePolicy: {
    extraBagPrice: number;
    maxExtraBagsPerPassenger: number;
  };
  cancellationTiers: CancellationTier[];
}
