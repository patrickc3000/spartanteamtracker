// Location tracking service using Browser Geolocation API and Firebase
import {
  doc,
  setDoc,
  addDoc,
  getDoc,
  updateDoc,
  collection,
  onSnapshot,
  query,
  orderBy,
  limit,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { LocationUpdate, UserLocation, Race, RaceMetrics, GeoLocation } from '../types';
import { useLocationStore } from '../stores/locationStore';
import { useMetricsStore } from '../stores/metricsStore';
import {
  calculatePace,
  calculateAveragePace,
  calculateProjectedFinishTime,
} from '../utils/raceCalculations';
import {
  calculateTotalDistance,
  calculateDistance,
} from '../utils/geoUtils';
import {
  LOCATION_UPDATE_INTERVAL,
  LOCATION_ACCURACY_THRESHOLD,
  METRICS_UPDATE_INTERVAL,
} from '../utils/constants';

class LocationService {
  private watchId: number | null = null;
  private locationUnsubscribe: Unsubscribe | null = null;
  private pathUnsubscribes: Map<string, Unsubscribe> = new Map();
  private metricsInterval: NodeJS.Timeout | null = null;
  private locationHistory: LocationUpdate[] = [];
  private currentRaceId: string | null = null;
  private currentUserId: string | null = null;
  private currentUserDisplayName: string | null = null;
  private currentRace: Race | null = null;

  /**
   * Start tracking user location for a race
   * @param raceId Race ID to track for
   * @param race Race object with details
   * @param userId Current user ID
   * @param displayName User's display name
   */
  async startTracking(raceId: string, race: Race, userId: string, displayName: string): Promise<void> {
    // Check if geolocation is available
    if (!('geolocation' in navigator)) {
      throw new Error('Geolocation is not supported by your browser');
    }

    // Check permission
    try {
      const permission = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
      if (permission.state === 'denied') {
        throw new Error('Location permission denied. Please enable location access in your browser settings.');
      }
    } catch (err) {
      // Some browsers don't support permissions.query for geolocation
      // Continue and let watchPosition handle permission
    }

    this.currentRaceId = raceId;
    this.currentUserId = userId;
    this.currentUserDisplayName = displayName;
    this.currentRace = race;
    this.locationHistory = [];

    // Start watching position
    this.watchId = navigator.geolocation.watchPosition(
      (position) => this.handleLocationUpdate(position),
      (error) => this.handleLocationError(error),
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 5000,
      }
    );

    // Start metrics calculation interval
    this.metricsInterval = setInterval(() => {
      this.calculateAndUpdateMetrics();
    }, METRICS_UPDATE_INTERVAL);

    console.log('GPS tracking started for race:', raceId);
  }

  /**
   * Stop tracking user location
   */
  async stopTracking(): Promise<void> {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }

    if (this.metricsInterval) {
      clearInterval(this.metricsInterval);
      this.metricsInterval = null;
    }

    this.locationHistory = [];
    this.currentRaceId = null;
    this.currentUserId = null;
    this.currentUserDisplayName = null;
    this.currentRace = null;

    console.log('GPS tracking stopped');
  }

  /**
   * Handle location update from geolocation API
   */
  private async handleLocationUpdate(position: GeolocationPosition): Promise<void> {
    // Filter by accuracy threshold
    if (position.coords.accuracy > LOCATION_ACCURACY_THRESHOLD) {
      console.warn('Location accuracy too low:', position.coords.accuracy, 'm');
      return;
    }

    if (!this.currentRaceId || !this.currentUserId) {
      console.error('No active race or user for location update');
      return;
    }

    const locationUpdate: LocationUpdate = {
      id: `${this.currentUserId}-${Date.now()}`,
      userId: this.currentUserId,
      location: {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      },
      accuracy: position.coords.accuracy,
      altitude: position.coords.altitude ?? undefined,
      speed: position.coords.speed ?? undefined,
      heading: position.coords.heading ?? undefined,
      timestamp: new Date(position.timestamp),
      batteryLevel: await this.getBatteryLevel(),
    };

    // Check for GPS drift (unrealistic speed)
    if (this.locationHistory.length > 0) {
      const lastLocation = this.locationHistory[this.locationHistory.length - 1];
      const timeDelta = (locationUpdate.timestamp.getTime() - lastLocation.timestamp.getTime()) / 1000; // seconds

      if (timeDelta > 0) {
        const distanceDelta = calculateDistance(lastLocation.location, locationUpdate.location);
        const speed = distanceDelta / timeDelta; // m/s

        // Filter unrealistic speeds (> 15 m/s = 33 mph = 54 km/h)
        if (speed > 15) {
          console.warn('GPS spike detected, discarding update. Speed:', speed, 'm/s');
          return;
        }
      }
    }

    // Store in history for metrics (keep last 100 points)
    this.locationHistory.push(locationUpdate);
    if (this.locationHistory.length > 100) {
      this.locationHistory.shift();
    }

    // Check for checkpoint completions
    await this.checkCheckpoints(locationUpdate);

    // Update Firestore
    await this.updateLocation(locationUpdate);

    // Update local store
    useLocationStore.getState().setCurrentLocation(locationUpdate);
  }

  /**
   * Handle geolocation errors
   */
  private handleLocationError(error: GeolocationPositionError): void {
    let errorMessage = 'Location error: ';

    switch (error.code) {
      case error.PERMISSION_DENIED:
        errorMessage += 'Permission denied. Please enable location access.';
        break;
      case error.POSITION_UNAVAILABLE:
        errorMessage += 'Position unavailable. Check your GPS signal.';
        break;
      case error.TIMEOUT:
        errorMessage += 'Request timeout. Retrying...';
        break;
      default:
        errorMessage += error.message;
    }

    console.error(errorMessage);
    useLocationStore.getState().setError(errorMessage);

    // For timeout errors, don't stop tracking - it will retry
    if (error.code !== error.TIMEOUT) {
      // For other errors, stop tracking after showing error
      this.stopTracking();
      useLocationStore.getState().setTrackingActive(false);
    }
  }

  /**
   * Check if user has entered any checkpoint radius
   */
  private async checkCheckpoints(location: LocationUpdate): Promise<void> {
    if (!this.currentRace || !this.currentRaceId || !this.currentUserId) return;
    if (this.currentRace.checkpoints.length === 0) return;

    try {
      // Get current checkpoint completions from Firestore
      const metricsRef = doc(db, 'races', this.currentRaceId, 'metrics', this.currentUserId);
      const metricsDoc = await getDoc(metricsRef);
      const completedCheckpoints: string[] = metricsDoc.data()?.checkpointsCompleted || [];

      // Check each checkpoint
      for (const checkpoint of this.currentRace.checkpoints) {
        // Skip if already completed
        if (completedCheckpoints.includes(checkpoint.id)) continue;

        // Calculate distance from checkpoint
        const distance = calculateDistance(location.location, checkpoint.location);

        // Check if within radius
        if (distance <= checkpoint.radius) {
          console.log(`🎯 Checkpoint reached: ${checkpoint.name}`);

          // Add to completed checkpoints
          completedCheckpoints.push(checkpoint.id);

          // Update Firestore with new completion
          await updateDoc(metricsRef, {
            checkpointsCompleted: completedCheckpoints,
            [`checkpointTimes.${checkpoint.id}`]: Timestamp.now(),
          });

          // Show notification (optional - could add browser notification API)
          console.log(`✅ ${checkpoint.name} completed at ${new Date().toLocaleTimeString()}`);
        }
      }
    } catch (error: any) {
      console.error('Failed to check checkpoints:', error);
    }
  }

  /**
   * Update location in Firestore
   */
  private async updateLocation(location: LocationUpdate): Promise<void> {
    if (!this.currentRaceId || !this.currentUserId) return;

    try {
      // Update current location
      const docRef = doc(db, 'races', this.currentRaceId, 'locations', this.currentUserId);
      await setDoc(docRef, {
        userId: location.userId,
        displayName: this.currentUserDisplayName || 'Unknown',
        location: location.location,
        accuracy: location.accuracy,
        speed: location.speed ?? null,
        heading: location.heading ?? null,
        altitude: location.altitude ?? null,
        batteryLevel: location.batteryLevel ?? null,
        timestamp: Timestamp.fromDate(location.timestamp),
        lastUpdate: Timestamp.now(),
      });

      // Add to path history for breadcrumb trail
      const pathRef = collection(db, 'races', this.currentRaceId, 'paths', this.currentUserId, 'points');
      await addDoc(pathRef, {
        location: location.location,
        timestamp: Timestamp.fromDate(location.timestamp),
      });
    } catch (error: any) {
      console.error('Failed to update location in Firestore:', error);
      useLocationStore.getState().setError('Failed to sync location');
    }
  }

  /**
   * Subscribe to race locations for all participants
   */
  subscribeToRaceLocations(
    raceId: string,
    callback: (locations: Map<string, UserLocation>) => void
  ): Unsubscribe | null {
    try {
      const locationsRef = collection(db, 'races', raceId, 'locations');

      this.locationUnsubscribe = onSnapshot(
        locationsRef,
        (snapshot) => {
          const locations = new Map<string, UserLocation>();

          snapshot.forEach((doc) => {
            const data = doc.data();
            locations.set(doc.id, {
              userId: data.userId,
              displayName: data.displayName || 'Unknown',
              location: data.location,
              accuracy: data.accuracy,
              speed: data.speed ?? undefined,
              heading: data.heading ?? undefined,
              timestamp: data.timestamp.toDate(),
              lastUpdate: data.lastUpdate.toDate(),
            });
          });

          callback(locations);
        },
        (error) => {
          console.error('Error subscribing to race locations:', error);
          useLocationStore.getState().setError('Failed to sync participant locations');
        }
      );

      return this.locationUnsubscribe;
    } catch (error: any) {
      console.error('Failed to subscribe to race locations:', error);
      return null;
    }
  }

  /**
   * Subscribe to a participant's path history (breadcrumb trail)
   */
  subscribeToParticipantPath(
    raceId: string,
    userId: string,
    callback: (path: GeoLocation[]) => void
  ): Unsubscribe | null {
    try {
      const pathRef = collection(db, 'races', raceId, 'paths', userId, 'points');
      const pathQuery = query(pathRef, orderBy('timestamp', 'asc'), limit(500));

      const unsubscribe = onSnapshot(
        pathQuery,
        (snapshot) => {
          const path: GeoLocation[] = [];
          snapshot.forEach((doc) => {
            const data = doc.data();
            path.push(data.location);
          });
          callback(path);
        },
        (error) => {
          console.error(`Error subscribing to path for user ${userId}:`, error);
        }
      );

      this.pathUnsubscribes.set(userId, unsubscribe);
      return unsubscribe;
    } catch (error: any) {
      console.error('Failed to subscribe to participant path:', error);
      return null;
    }
  }

  /**
   * Unsubscribe from a participant's path
   */
  unsubscribeFromParticipantPath(userId: string): void {
    const unsubscribe = this.pathUnsubscribes.get(userId);
    if (unsubscribe) {
      unsubscribe();
      this.pathUnsubscribes.delete(userId);
    }
  }

  /**
   * Calculate and update race metrics
   */
  private async calculateAndUpdateMetrics(): Promise<void> {
    if (!this.currentRaceId || !this.currentUserId || !this.currentRace) return;
    if (this.locationHistory.length < 2) return;

    try {
      const geoPoints = this.locationHistory.map((l) => l.location);
      const totalDistance = calculateTotalDistance(geoPoints);

      // Find participant's start time
      const participant = this.currentRace.participants.find(
        (p) => p.userId === this.currentUserId
      );
      const startTime = participant?.startTime || this.currentRace.startTime;

      const currentPace = calculatePace(this.locationHistory, 'imperial');
      const avgPace = calculateAveragePace(this.locationHistory, startTime, 'imperial');

      const projectedFinishTime = calculateProjectedFinishTime(
        totalDistance,
        this.currentRace.distance,
        avgPace,
        'imperial'
      );

      const estimatedTimeRemaining = Math.max(
        0,
        (projectedFinishTime.getTime() - Date.now()) / 1000
      );

      // Get checkpoint completions from Firestore
      const metricsRef = doc(db, 'races', this.currentRaceId, 'metrics', this.currentUserId);
      const metricsDoc = await getDoc(metricsRef);
      const checkpointsCompleted: string[] = metricsDoc.data()?.checkpointsCompleted || [];

      const metrics: RaceMetrics = {
        userId: this.currentUserId,
        timestamp: new Date(),
        totalDistance,
        currentPace,
        avgPace,
        lastMilePace: currentPace, // Simplified - use current pace
        projectedFinishTime,
        estimatedTimeRemaining,
        checkpointsCompleted,
      };

      // Update Firestore (merge to preserve checkpoints)
      await setDoc(metricsRef, {
        ...metrics,
        timestamp: Timestamp.fromDate(metrics.timestamp),
        projectedFinishTime: Timestamp.fromDate(metrics.projectedFinishTime),
      }, { merge: true });

      // Update local store
      useMetricsStore.getState().setMetrics(this.currentUserId, metrics);
    } catch (error: any) {
      console.error('Failed to calculate metrics:', error);
    }
  }

  /**
   * Get battery level if available
   */
  private async getBatteryLevel(): Promise<number | undefined> {
    try {
      if ('getBattery' in navigator) {
        const battery = await (navigator as any).getBattery();
        return battery.level * 100;
      }
    } catch (error) {
      // Battery API not supported
    }
    return undefined;
  }

  /**
   * Cleanup all listeners and watchers
   */
  cleanup(): void {
    this.stopTracking();

    if (this.locationUnsubscribe) {
      this.locationUnsubscribe();
      this.locationUnsubscribe = null;
    }

    // Cleanup all path subscriptions
    this.pathUnsubscribes.forEach((unsubscribe) => unsubscribe());
    this.pathUnsubscribes.clear();
  }
}

export const locationService = new LocationService();
