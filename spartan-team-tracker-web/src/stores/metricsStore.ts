// Race metrics state management with Zustand
import { create } from 'zustand';
import { RaceMetrics } from '../types';

interface MetricsStore {
  // State
  metrics: Map<string, RaceMetrics>;

  // Actions
  setMetrics: (userId: string, metrics: RaceMetrics) => void;
  getMetrics: (userId: string) => RaceMetrics | undefined;
  clearMetrics: () => void;
}

export const useMetricsStore = create<MetricsStore>((set, get) => ({
  // Initial state
  metrics: new Map(),

  // Actions
  setMetrics: (userId, metrics) =>
    set((state) => {
      const newMetrics = new Map(state.metrics);
      newMetrics.set(userId, metrics);
      return { metrics: newMetrics };
    }),

  getMetrics: (userId) => {
    return get().metrics.get(userId);
  },

  clearMetrics: () =>
    set({ metrics: new Map() }),
}));
