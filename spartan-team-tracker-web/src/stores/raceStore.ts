// Race state management using Zustand
import { create } from 'zustand';
import { Race } from '../types';

interface RaceState {
  races: Race[];
  currentRace: Race | null;
  loading: boolean;
  error: string | null;

  // Actions
  setRaces: (races: Race[]) => void;
  setCurrentRace: (race: Race | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  addRace: (race: Race) => void;
  updateRace: (raceId: string, updates: Partial<Race>) => void;
  removeRace: (raceId: string) => void;
  reset: () => void;
}

const initialState = {
  races: [],
  currentRace: null,
  loading: false,
  error: null,
};

export const useRaceStore = create<RaceState>((set) => ({
  ...initialState,

  setRaces: (races) => set({ races, error: null }),

  setCurrentRace: (race) => set({ currentRace: race, error: null }),

  setLoading: (loading) => set({ loading }),

  setError: (error) => set({ error, loading: false }),

  addRace: (race) =>
    set((state) => ({
      races: [race, ...state.races],
      error: null,
    })),

  updateRace: (raceId, updates) =>
    set((state) => ({
      races: state.races.map((r) =>
        r.id === raceId ? { ...r, ...updates } : r
      ),
      currentRace:
        state.currentRace?.id === raceId
          ? { ...state.currentRace, ...updates }
          : state.currentRace,
      error: null,
    })),

  removeRace: (raceId) =>
    set((state) => ({
      races: state.races.filter((r) => r.id !== raceId),
      currentRace: state.currentRace?.id === raceId ? null : state.currentRace,
      error: null,
    })),

  reset: () => set(initialState),
}));
