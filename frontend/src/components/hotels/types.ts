export interface HotelReference {
  _id?: string;
  name?: string;
  code?: string;
}

export interface HotelPhoto {
  id: string;
  url: string;
}

export interface HotelSearchResult {
  _id: string;
  id?: string;
  name: string;
  address: string;
  cityId: HotelReference | string;
  countryId: HotelReference | string;
  photos?: HotelPhoto[];
  stars: number;
  averageRating?: number;
  ratingsCount?: number;
  cheapestRoomPrice: number;
  availableRoomCount: number;
}

export interface HotelSearchValues {
  cityId?: string;
  countryId?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  rooms?: number;
}
