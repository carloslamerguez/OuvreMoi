import { create } from 'zustand';

import type { ThemeName } from '@/theme/themes';

interface AppState {
  theme: ThemeName;
  currentSpeciesId: string | null;
  activeLureId: string | null;
  activeSessionId: string | null;
  /** Incrémenté à chaque écriture : les écrans rechargent leurs listes. */
  dataVersion: number;
  setTheme: (t: ThemeName) => void;
  setCurrentSpecies: (id: string | null) => void;
  setActiveLure: (id: string | null) => void;
  setActiveSession: (id: string | null) => void;
  bump: () => void;
}

export const useApp = create<AppState>((set) => ({
  theme: 'dark',
  currentSpeciesId: 'pike',
  activeLureId: null,
  activeSessionId: null,
  dataVersion: 0,
  setTheme: (theme) => set({ theme }),
  setCurrentSpecies: (currentSpeciesId) => set({ currentSpeciesId }),
  setActiveLure: (activeLureId) => set({ activeLureId }),
  setActiveSession: (activeSessionId) => set({ activeSessionId }),
  bump: () => set((s) => ({ dataVersion: s.dataVersion + 1 })),
}));
