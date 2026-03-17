// Formatting utility functions
import { METERS_PER_MILE, METERS_PER_KM } from './constants';

/**
 * Format distance in meters to readable string
 * @param meters Distance in meters
 * @param units 'imperial' or 'metric'
 * @returns Formatted string (e.g., "2.5 mi" or "4.0 km")
 */
export const formatDistance = (meters: number, units: 'imperial' | 'metric' = 'imperial'): string => {
  if (units === 'imperial') {
    const miles = meters / METERS_PER_MILE;
    return `${miles.toFixed(2)} mi`;
  } else {
    const km = meters / METERS_PER_KM;
    return `${km.toFixed(2)} km`;
  }
};

/**
 * Format pace in min/mile or min/km
 * @param pace Pace in minutes per mile/km
 * @param units 'imperial' or 'metric'
 * @returns Formatted string (e.g., "8:30 /mi")
 */
export const formatPace = (pace: number, units: 'imperial' | 'metric' = 'imperial'): string => {
  if (!isFinite(pace) || pace <= 0) {
    return '--:-- /mi';
  }

  const minutes = Math.floor(pace);
  const seconds = Math.round((pace - minutes) * 60);
  const unit = units === 'imperial' ? '/mi' : '/km';

  return `${minutes}:${seconds.toString().padStart(2, '0')} ${unit}`;
};

/**
 * Format time duration in seconds to readable string
 * @param seconds Duration in seconds
 * @returns Formatted string (e.g., "1h 23m" or "45m 30s")
 */
export const formatDuration = (seconds: number): string => {
  if (seconds < 0) return '0s';

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  } else {
    return `${secs}s`;
  }
};

/**
 * Format time to HH:MM AM/PM
 * @param date Date object
 * @returns Formatted string (e.g., "8:30 AM")
 */
export const formatTime = (date: Date): string => {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

/**
 * Format date to readable string
 * @param date Date object
 * @returns Formatted string (e.g., "Mar 10, 2026")
 */
export const formatDate = (date: Date): string => {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

/**
 * Format date and time together
 * @param date Date object
 * @returns Formatted string (e.g., "Mar 10, 2026 at 8:30 AM")
 */
export const formatDateTime = (date: Date): string => {
  return `${formatDate(date)} at ${formatTime(date)}`;
};

/**
 * Format speed from m/s to mph or km/h
 * @param metersPerSecond Speed in m/s
 * @param units 'imperial' or 'metric'
 * @returns Formatted string (e.g., "12.5 mph")
 */
export const formatSpeed = (
  metersPerSecond: number,
  units: 'imperial' | 'metric' = 'imperial'
): string => {
  if (units === 'imperial') {
    const mph = metersPerSecond * 2.23694;
    return `${mph.toFixed(1)} mph`;
  } else {
    const kmh = metersPerSecond * 3.6;
    return `${kmh.toFixed(1)} km/h`;
  }
};

/**
 * Generate a random invite code
 * @param length Length of code
 * @param chars Characters to use
 * @returns Random code string
 */
export const generateInviteCode = (length: number = 6, chars: string = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'): string => {
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};
