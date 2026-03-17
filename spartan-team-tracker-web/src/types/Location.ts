// Location type definitions
import { GeoLocation } from './Race';

export interface LocationUpdate {
  id: string;
  userId: string;
  location: GeoLocation;
  accuracy: number; // meters
  altitude?: number; // meters
  speed?: number; // m/s
  heading?: number; // degrees
  timestamp: Date;
  batteryLevel?: number; // 0-100
}

export interface UserLocation {
  userId: string;
  displayName: string;
  location: GeoLocation;
  accuracy: number;
  speed?: number;
  heading?: number;
  timestamp: Date;
  lastUpdate: Date;
}
