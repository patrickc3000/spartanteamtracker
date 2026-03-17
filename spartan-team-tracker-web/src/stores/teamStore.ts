// Team state management using Zustand
import { create } from 'zustand';
import { Team, TeamMember } from '../types';

interface TeamState {
  teams: Team[];
  currentTeam: Team | null;
  currentTeamMembers: TeamMember[];
  loading: boolean;
  error: string | null;

  // Actions
  setTeams: (teams: Team[]) => void;
  setCurrentTeam: (team: Team | null) => void;
  setCurrentTeamMembers: (members: TeamMember[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  addTeam: (team: Team) => void;
  removeTeam: (teamId: string) => void;
  reset: () => void;
}

const initialState = {
  teams: [],
  currentTeam: null,
  currentTeamMembers: [],
  loading: false,
  error: null,
};

export const useTeamStore = create<TeamState>((set) => ({
  ...initialState,

  setTeams: (teams) => set({ teams, error: null }),

  setCurrentTeam: (team) => set({ currentTeam: team, error: null }),

  setCurrentTeamMembers: (members) => set({ currentTeamMembers: members }),

  setLoading: (loading) => set({ loading }),

  setError: (error) => set({ error, loading: false }),

  addTeam: (team) =>
    set((state) => ({
      teams: [...state.teams, team],
      error: null,
    })),

  removeTeam: (teamId) =>
    set((state) => ({
      teams: state.teams.filter((t) => t.id !== teamId),
      currentTeam: state.currentTeam?.id === teamId ? null : state.currentTeam,
      error: null,
    })),

  reset: () => set(initialState),
}));
