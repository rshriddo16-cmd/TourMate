
export interface Activity {
  time: string;
  title: string;
  description: string;
  location: string;
  estimatedCost: number;
  category: 'food' | 'transport' | 'sightseeing' | 'rest';
  imageUrl?: string; // High-quality context image
}

export interface DayPlan {
  day: number;
  activities: Activity[];
}

export interface HotelRecommendation {
  name: string;
  rating: number;
  pricePerNight: number;
  imageUrl?: string;
}

export interface RestaurantRecommendation {
  name: string;
  averagePricePerPerson: number;
  imageUrl?: string;
}

export interface TripItinerary {
  destination: string;
  duration: string;
  numberOfNights: number;
  totalEstimatedBudget: number;
  currency: string;
  coverImageUrl?: string; // AI Generated or curated hero image
  itinerary: DayPlan[];
  recommendations: {
    hotels: HotelRecommendation[];
    restaurants: RestaurantRecommendation[];
    travelTips: string[];
  };
}

export interface BudgetCategory {
  name: string;
  value: number;
  color: string;
}

export type ViewState = 'landing' | 'planning' | 'itinerary' | 'dashboard';
