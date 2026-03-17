// Authentication state management with Zustand
import { create } from 'zustand';
import { User, AuthState } from '../types';

interface AuthStore extends AuthState {
  // Actions
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  logout: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  // Initial state
  user: null,
  loading: true,
  error: null,

  // Actions
  setUser: (user) => set({ user, loading: false, error: null }),

  setLoading: (loading) => set({ loading }),

  setError: (error) => set({ error, loading: false }),

  clearError: () => set({ error: null }),

  logout: () => set({ user: null, error: null }),
}));
