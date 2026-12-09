export interface AvailableHotelRoom {
  _id: string;
  name: string;
  type: string;
  beds: number;
  maxOccupancy: number;
  pricePerNight: number;
  totalStayPrice: number;
}

export interface HotelRoomSelection {
  roomId: string;
  adults: number;
  childrenAges: number[];
}

export interface HotelHold {
  id: string;
  hotelId: string;
  hotelName: string;
  rooms: Array<{
    roomId: string;
    roomName: string;
    adults: number;
    children: number[];
    pricePerNight: number;
  }>;
  checkIn: string;
  checkOut: string;
  nights: number;
  totalPrice: number;
  status: string;
  holdExpiresAt: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  policies: Record<string, unknown>;
}
