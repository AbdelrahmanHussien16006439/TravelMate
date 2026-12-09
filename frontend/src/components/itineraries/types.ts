export interface City { _id: string; name: string }
export interface ActivityImage { id: string; url: string }
export interface Activity { _id: string; name: string; description: string; time?: string; cost?: number; currency?: string; images: ActivityImage[] }
export interface ItineraryDay { _id: string; dayNumber: number; date: string; cityId: City | string; notes: string; activities: Activity[]; budgetEntries?: unknown[] }
export interface CityGroup { cityId: City | string; fromDay: number; toDay: number; dayCount: number; budgetSubtotal: Array<{ currency: string; amount: number }> }
export interface Itinerary { _id: string; title: string; countryIds: Array<{ _id: string; name: string } | string>; startDate: string; isPublic: boolean; days: ItineraryDay[]; cityGroups: CityGroup[] }
