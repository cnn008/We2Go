export interface Destination {
  id: number;
  name: string;
  location: string;
  rating: number;
  reviews: number;
  pricePerNight: number;
  imageUrl: string;
  tags: string[];
}

export interface TravelPlanRequest {
  destination: string;
  duration: string;
  budget: string; // 'low' | 'medium' | 'high'
  travelers: string;
  interests: string;
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
    uri: string;
    title: string;
    placeId?: string;
  };
}

export interface AIResponse {
  text: string;
  groundingChunks: GroundingChunk[];
}

export enum ViewState {
  HOME = 'HOME',
  PLANNER = 'PLANNER',
  DETAILS = 'DETAILS',
  REVIEW = 'REVIEW',
  USER = 'USER',
  FORUM = 'FORUM',
  MESSAGE = 'MESSAGE'
}
