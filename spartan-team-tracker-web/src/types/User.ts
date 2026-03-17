// User type definitions
export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  createdAt: Date;
  preferences: UserPreferences;
  stats: UserStats;
}

export interface UserPreferences {
  units: 'imperial' | 'metric';
  notifications: boolean;
  shareLocation: boolean;
}

export interface UserStats {
  totalRaces: number;
  totalDistance: number; // in meters
  bestPace: number; // min/mile
}

export interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}
