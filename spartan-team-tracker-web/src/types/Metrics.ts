// Metrics type definitions
export interface RaceMetrics {
  userId: string;
  timestamp: Date;

  // Distance
  totalDistance: number; // meters traveled

  // Pace
  currentPace: number; // min/mile or min/km
  avgPace: number; // min/mile or min/km
  lastMilePace: number; // min/mile or min/km

  // Projections
  projectedFinishTime: Date;
  estimatedTimeRemaining: number; // seconds

  // Ultra-specific
  nextTransitionETA?: Date;
  transitionNumber?: number;

  // Checkpoint progress
  lastCheckpoint?: string;
  checkpointsCompleted: string[];

  // Optional metrics
  elevation?: number; // meters
  elevationGain?: number; // meters
  heartRate?: number; // bpm (if available from wearable)
}

export interface MetricsState {
  [userId: string]: RaceMetrics;
}
