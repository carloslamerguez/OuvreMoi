import { create } from 'zustand';

import type { ThemeName } from '@/theme/themes';

interface AppState {
  theme: ThemeName;
  currentSpeciesId: string | null;
  /** Incrémenté à chaque écriture : les écrans rechargent leurs listes. */
  dataVersion: number;
  setTheme: (t: ThemeName) => void;
  setCurrentSpecies: (id: string | null) => void;
  bump: () => void;
}

export const useApp = create<AppState>((set) => ({
  theme: 'dark',
  currentSpeciesId: 'pike',
  dataVersion: 0,
  setTheme: (theme) => set({ theme }),
  setCurrentSpecies: (currentSpeciesId) => set({ currentSpeciesId }),
  bump: () => set((s) => ({ dataVersion: s.dataVersion + 1 })),
}));
