// Race calculation utility functions
import { LocationUpdate, RaceMetrics, GeoLocation, Checkpoint } from '../types';
import { calculateDistance, calculateTotalDistance } from './geoUtils';
import {
  METERS_PER_MILE,
  PACE_SMOOTHING_POINTS,
  MIN_HUMAN_PACE,
  MAX_HUMAN_PACE,
  MILLISECONDS_PER_SECOND,
  SECONDS_PER_MINUTE,
} from './constants';

/**
 * Calculate current pace from recent location updates
 * Uses moving average to smooth GPS inaccuracies
 * @param locations Recent GPS points (at least 2)
 * @param units 'imperial' or 'metric'
 * @returns Pace in min/mile or min/km
 */
export const calculatePace = (
  locations: LocationUpdate[],
  units: 'imperial' | 'metric' = 'imperial'
): number => {
  if (locations.length < 2) return 0;

  // Use last N points for smoothing
  const recentPoints = locations.slice(-Math.min(PACE_SMOOTHING_POINTS, locations.length));

  if (recentPoints.length < 2) return 0;

  // Calculate distance and time
  const geoPoints = recentPoints.map(l => l.location);
  const distance = calculateTotalDistance(geoPoints);
  const timeMs = recentPoints[recentPoints.length - 1].timestamp.getTime() - recentPoints[0].timestamp.getTime();
  const timeMinutes = timeMs / (MILLISECONDS_PER_SECOND * SECONDS_PER_MINUTE);

  if (distance < 1 || timeMinutes <= 0) return 0;

  // Calculate pace (min per mile or km)
  const distanceUnit = units === 'imperial' ? METERS_PER_MILE : 1000;
  const pace = timeMinutes / (distance / distanceUnit);

  // Filter outliers (too fast or too slow)
  if (pace < MIN_HUMAN_PACE || pace > MAX_HUMAN_PACE) {
    return 0;
  }

  return pace;
};

/**
 * Calculate average pace over entire race
 * @param locations All GPS points from race
 * @param startTime Race start time
 * @param units 'imperial' or 'metric'
 * @returns Average pace in min/mile or min/km
 */
export const calculateAveragePace = (
  locations: LocationUpdate[],
  startTime: Date,
  units: 'imperial' | 'metric' = 'imperial'
): number => {
  if (locations.length < 2) return 0;

  const geoPoints = locations.map(l => l.location);
  const totalDistance = calculateTotalDistance(geoPoints);
  const timeMs = locations[locations.length - 1].timestamp.getTime() - startTime.getTime();
  const timeMinutes = timeMs / (MILLISECONDS_PER_SECOND * SECONDS_PER_MINUTE);

  if (totalDistance < 1 || timeMinutes <= 0) return 0;

  const distanceUnit = units === 'imperial' ? METERS_PER_MILE : 1000;
  return timeMinutes / (totalDistance / distanceUnit);
};

/**
 * Calculate projected finish time based on current pace
 * @param currentDistance Distance covered so far (meters)
 * @param totalDistance Total race distance (meters)
 * @param avgPace Average pace (min/mile or min/km)
 * @param units 'imperial' or 'metric'
 * @returns Projected finish Date
 */
export const calculateProjectedFinishTime = (
  currentDistance: number,
  totalDistance: number,
  avgPace: number,
  units: 'imperial' | 'metric' = 'imperial'
): Date => {
  const remainingDistance = totalDistance - currentDistance;
  if (remainingDistance <= 0 || avgPace <= 0) {
    return new Date();
  }

  const distanceUnit = units === 'imperial' ? METERS_PER_MILE : 1000;
  const remainingTime = (remainingDistance / distanceUnit) * avgPace; // minutes
  const remainingMs = remainingTime * SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND;

  return new Date(Date.now() + remainingMs);
};

/**
 * Calculate ETA to next checkpoint or transition
 * @param currentLocation Current GPS position
 * @param targetLocation Checkpoint/transition GPS position
 * @param avgPace Average pace (min/mile or min/km)
 * @param units 'imperial' or 'metric'
 * @returns ETA as Date
 */
export const calculateCheckpointETA = (
  currentLocation: GeoLocation,
  targetLocation: GeoLocation,
  avgPace: number,
  units: 'imperial' | 'metric' = 'imperial'
): Date => {
  const distance = calculateDistance(currentLocation, targetLocation);
  if (avgPace <= 0 || distance <= 0) {
    return new Date();
  }

  const distanceUnit = units === 'imperial' ? METERS_PER_MILE : 1000;
  const timeMinutes = (distance / distanceUnit) * avgPace;
  const timeMs = timeMinutes * SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND;

  return new Date(Date.now() + timeMs);
};

/**
 * Check if user has completed a checkpoint
 * @param currentLocation Current GPS position
 * @param checkpoint Checkpoint to check
 * @returns true if checkpoint is completed
 */
export const hasCompletedCheckpoint = (
  currentLocation: GeoLocation,
  checkpoint: Checkpoint
): boolean => {
  const distance = calculateDistance(currentLocation, checkpoint.location);
  return distance <= checkpoint.radius;
};

/**
 * Find next incomplete checkpoint
 * @param currentLocation Current GPS position
 * @param checkpoints All race checkpoints (ordered)
 * @param completedCheckpointIds IDs of completed checkpoints
 * @returns Next checkpoint or undefined
 */
export const findNextCheckpoint = (
  currentLocation: GeoLocation,
  checkpoints: Checkpoint[],
  completedCheckpointIds: string[]
): Checkpoint | undefined => {
  return checkpoints.find(cp => !completedCheckpointIds.includes(cp.id));
};

/**
 * Calculate split times for completed checkpoints
 * @param checkpoints All checkpoints
 * @param completedIds Completed checkpoint IDs with timestamps
 * @param startTime Race start time
 * @returns Map of checkpoint ID to split time
 */
export const calculateSplits = (
  checkpoints: Checkpoint[],
  completedIds: { id: string; timestamp: Date }[],
  startTime: Date
): Map<string, number> => {
  const splits = new Map<string, number>();

  for (const completed of completedIds) {
    const splitTime = (completed.timestamp.getTime() - startTime.getTime()) / (MILLISECONDS_PER_SECOND * SECONDS_PER_MINUTE);
    splits.set(completed.id, splitTime); // minutes
  }

  return splits;
};
