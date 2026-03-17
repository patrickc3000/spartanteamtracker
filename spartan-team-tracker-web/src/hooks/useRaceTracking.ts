// Custom hook for race GPS tracking
import { useEffect } from 'react';
import { useAuthStore } from '../stores/authStore';
import { useLocationStore } from '../stores/locationStore';
import { useMetricsStore } from '../stores/metricsStore';
import { locationService } from '../services/LocationService';
import { Race } from '../types';

interface UseRaceTrackingOptions {
  raceId: string;
  race: Race;
  enabled: boolean; // Only track if race is active and user is participant
}

export const useRaceTracking = ({ raceId, race, enabled }: UseRaceTrackingOptions) => {
  const currentUser = useAuthStore((state) => state.user);
  const {
    trackingActive,
    setTrackingActive,
    participantLocations,
    participantPaths,
    setParticipantLocations,
    setParticipantPath,
    currentUserLocation,
    setError,
    clearLocations,
  } = useLocationStore();

  const currentUserMetrics = useMetricsStore((state) =>
    currentUser ? state.metrics.get(currentUser.uid) : undefined
  );

  // Subscribe to participant locations when enabled
  useEffect(() => {
    if (!enabled || !currentUser) return;

    const unsubscribe = locationService.subscribeToRaceLocations(raceId, (locations) => {
      setParticipantLocations(locations);
    });

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
      clearLocations();
    };
  }, [enabled, raceId, currentUser, setParticipantLocations, clearLocations]);

  // Subscribe to participant paths (breadcrumb trails) when enabled
  useEffect(() => {
    if (!enabled || !currentUser) return;

    // Subscribe to current user's path
    locationService.subscribeToParticipantPath(raceId, currentUser.uid, (path) => {
      setParticipantPath(currentUser.uid, path);
    });

    // Subscribe to other participants' paths
    participantLocations.forEach((_, userId) => {
      if (userId !== currentUser.uid) {
        locationService.subscribeToParticipantPath(raceId, userId, (path) => {
          setParticipantPath(userId, path);
        });
      }
    });

    return () => {
      // Cleanup path subscriptions
      locationService.unsubscribeFromParticipantPath(currentUser.uid);
      participantLocations.forEach((_, userId) => {
        locationService.unsubscribeFromParticipantPath(userId);
      });
    };
  }, [enabled, raceId, currentUser, participantLocations, setParticipantPath]);

  // Cleanup tracking on unmount
  useEffect(() => {
    return () => {
      if (trackingActive) {
        locationService.stopTracking();
      }
    };
  }, [trackingActive]);

  // Auto-stop tracking when race ends
  useEffect(() => {
    if (trackingActive && race.status !== 'active') {
      stopTracking();
    }
  }, [race.status, trackingActive]);

  const startTracking = async (): Promise<boolean> => {
    if (!currentUser) {
      setError('User not authenticated');
      return false;
    }

    try {
      setError(null);
      await locationService.startTracking(
        raceId,
        race,
        currentUser.uid,
        currentUser.displayName || currentUser.email || 'Unknown'
      );
      setTrackingActive(true);
      return true;
    } catch (error: any) {
      setError(error.message);
      setTrackingActive(false);
      return false;
    }
  };

  const stopTracking = async (): Promise<void> => {
    try {
      await locationService.stopTracking();
      setTrackingActive(false);
    } catch (error: any) {
      setError(error.message);
    }
  };

  return {
    trackingActive,
    startTracking,
    stopTracking,
    currentUserLocation,
    participantLocations,
    participantPaths,
    currentUserMetrics,
    error: useLocationStore((state) => state.error),
  };
};
