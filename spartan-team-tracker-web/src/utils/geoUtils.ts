// Geolocation utility functions
import { GeoLocation } from '../types';

/**
 * Calculate distance between two GPS coordinates using Haversine formula
 * @param point1 First GPS coordinate
 * @param point2 Second GPS coordinate
 * @returns Distance in meters
 */
export const calculateDistance = (point1: GeoLocation, point2: GeoLocation): number => {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (point1.lat * Math.PI) / 180;
  const φ2 = (point2.lat * Math.PI) / 180;
  const Δφ = ((point2.lat - point1.lat) * Math.PI) / 180;
  const Δλ = ((point2.lng - point1.lng) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
};

/**
 * Calculate total distance along a path of GPS points
 * @param points Array of GPS coordinates
 * @returns Total distance in meters
 */
export const calculateTotalDistance = (points: GeoLocation[]): number => {
  if (points.length < 2) return 0;

  let totalDistance = 0;
  for (let i = 1; i < points.length; i++) {
    totalDistance += calculateDistance(points[i - 1], points[i]);
  }

  return totalDistance;
};

/**
 * Check if a location is within a geofence radius
 * @param location GPS coordinate to check
 * @param center Center of geofence
 * @param radius Radius in meters
 * @returns true if location is within geofence
 */
export const isWithinGeofence = (
  location: GeoLocation,
  center: GeoLocation,
  radius: number
): boolean => {
  const distance = calculateDistance(location, center);
  return distance <= radius;
};

/**
 * Calculate center point (centroid) of multiple GPS coordinates
 * @param points Array of GPS coordinates
 * @returns Center point
 */
export const calculateCenter = (points: GeoLocation[]): GeoLocation => {
  if (points.length === 0) {
    return { lat: 0, lng: 0 };
  }

  let x = 0;
  let y = 0;
  let z = 0;

  for (const point of points) {
    const latitude = (point.lat * Math.PI) / 180;
    const longitude = (point.lng * Math.PI) / 180;

    x += Math.cos(latitude) * Math.cos(longitude);
    y += Math.cos(latitude) * Math.sin(longitude);
    z += Math.sin(latitude);
  }

  const total = points.length;
  x = x / total;
  y = y / total;
  z = z / total;

  const centralLongitude = Math.atan2(y, x);
  const centralSquareRoot = Math.sqrt(x * x + y * y);
  const centralLatitude = Math.atan2(z, centralSquareRoot);

  return {
    lat: (centralLatitude * 180) / Math.PI,
    lng: (centralLongitude * 180) / Math.PI,
  };
};

/**
 * Calculate bearing between two points
 * @param start Starting GPS coordinate
 * @param end Ending GPS coordinate
 * @returns Bearing in degrees (0-360)
 */
export const calculateBearing = (start: GeoLocation, end: GeoLocation): number => {
  const φ1 = (start.lat * Math.PI) / 180;
  const φ2 = (end.lat * Math.PI) / 180;
  const Δλ = ((end.lng - start.lng) * Math.PI) / 180;

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const θ = Math.atan2(y, x);

  return ((θ * 180) / Math.PI + 360) % 360; // Normalize to 0-360
};
