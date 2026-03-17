// Location state management with Zustand
import { create } from 'zustand';
import { LocationUpdate, UserLocation, GeoLocation } from '../types';

interface LocationStore {
  // State
  currentUserLocation: LocationUpdate | null;
  participantLocations: Map<string, UserLocation>;
  participantPaths: Map<string, GeoLocation[]>;
  trackingActive: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  setCurrentLocation: (location: LocationUpdate | null) => void;
  setParticipantLocations: (locations: Map<string, UserLocation>) => void;
  setParticipantPath: (userId: string, path: GeoLocation[]) => void;
  setTrackingActive: (active: boolean) => void;
  updateParticipantLocation: (userId: string, location: UserLocation) => void;
  clearLocations: () => void;
  setError: (error: string | null) => void;
  setLoading: (loading: boolean) => void;
}

export const useLocationStore = create<LocationStore>((set) => ({
  // Initial state
  currentUserLocation: null,
  participantLocations: new Map(),
  participantPaths: new Map(),
  trackingActive: false,
  isLoading: false,
  error: null,

  // Actions
  setCurrentLocation: (location) =>
    set({ currentUserLocation: location }),

  setParticipantLocations: (locations) =>
    set({ participantLocations: locations }),

  setParticipantPath: (userId, path) =>
    set((state) => {
      const newPaths = new Map(state.participantPaths);
      newPaths.set(userId, path);
      return { participantPaths: newPaths };
    }),

  setTrackingActive: (active) =>
    set({ trackingActive: active, error: active ? null : undefined }),

  updateParticipantLocation: (userId, location) =>
    set((state) => {
      const newLocations = new Map(state.participantLocations);
      newLocations.set(userId, location);
      return { participantLocations: newLocations };
    }),

  clearLocations: () =>
    set({
      currentUserLocation: null,
      participantLocations: new Map(),
      participantPaths: new Map(),
      error: null,
    }),

  setError: (error) =>
    set({ error, isLoading: false }),

  setLoading: (loading) =>
    set({ isLoading: loading }),
}));
