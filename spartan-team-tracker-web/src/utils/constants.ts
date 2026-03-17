// App-wide constants

// Location tracking
export const LOCATION_UPDATE_INTERVAL = 10000; // 10 seconds
export const LOCATION_ACCURACY_THRESHOLD = 50; // meters
export const LOCATION_MIN_DISTANCE = 5; // meters - minimum distance to update marker

// Race distances (in meters)
export const RACE_DISTANCES = {
  sprint: 5000, // ~3-5 miles
  super: 12000, // ~8-10 miles
  beast: 19000, // ~12-14 miles
  ultra: 50000, // ~30+ miles
};

// Geofencing
export const DEFAULT_CHECKPOINT_RADIUS = 50; // meters

// Metrics calculation
export const PACE_SMOOTHING_POINTS = 10; // Number of GPS points for moving average
export const METRICS_UPDATE_INTERVAL = 30000; // 30 seconds
export const MIN_HUMAN_PACE = 4.0; // min/mile - faster than this is filtered as outlier
export const MAX_HUMAN_PACE = 20.0; // min/mile - slower than this is walking/resting

// Unit conversions
export const METERS_PER_MILE = 1609.34;
export const METERS_PER_KM = 1000;
export const SECONDS_PER_MINUTE = 60;
export const MILLISECONDS_PER_SECOND = 1000;

// Firebase
export const FIRESTORE_CACHE_SIZE_UNLIMITED = -1;

// Team
export const INVITE_CODE_LENGTH = 6;
export const INVITE_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Exclude confusing chars

// UI
export const MAP_DEFAULT_ZOOM = 15;
export const MAP_PADDING = 50;

// Battery optimization
export const BACKGROUND_LOCATION_ACCURACY = {
  high: 'high',
  balanced: 'balanced',
  low: 'low',
} as const;
