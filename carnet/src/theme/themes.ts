export type ThemeName = 'dark' | 'sun' | 'night';

export interface Theme {
  name: ThemeName;
  label: string;
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textDim: string;
  accent: string;
  onAccent: string;
  catchBg: string;
  onCatch: string;
  warn: string;
  danger: string;
  ok: string;
  statusBar: 'light' | 'dark';
  /** Multiplicateur de taille de police (plein soleil = plus gros). */
  fontScale: number;
  borderWidth: number;
  /** Opacité appliquée aux photos (nuit = atténuées). */
  photoOpacity: number;
}

export const THEMES: Record<ThemeName, Theme> = {
  dark: {
    name: 'dark',
    label: 'Sombre',
    bg: '#0B0F14',
    surface: '#151C24',
    surfaceAlt: '#1E2833',
    border: '#2A3642',
    text: '#E8EEF4',
    textDim: '#93A1AF',
    accent: '#38C6A8',
    onAccent: '#04130F',
    catchBg: '#38C6A8',
    onCatch: '#04130F',
    warn: '#F2B43A',
    danger: '#F2665A',
    ok: '#5BD17A',
    statusBar: 'light',
    fontScale: 1,
    borderWidth: 1,
    photoOpacity: 1,
  },
  // Contraste AAA (≥ 7:1), bordures épaisses, police +15 %.
  sun: {
    name: 'sun',
    label: 'Plein soleil',
    bg: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceAlt: '#F0F0F0',
    border: '#000000',
    text: '#000000',
    textDim: '#2B2B2B',
    accent: '#003D99',
    onAccent: '#FFFFFF',
    catchBg: '#000000',
    onCatch: '#FFFFFF',
    warn: '#7A4A00',
    danger: '#A30000',
    ok: '#005C1F',
    statusBar: 'dark',
    fontScale: 1.15,
    borderWidth: 3,
    photoOpacity: 1,
  },
  // Uniquement du rouge sur noir : préserve la vision nocturne.
  night: {
    name: 'night',
    label: 'Nuit rouge',
    bg: '#000000',
    surface: '#120000',
    surfaceAlt: '#1F0000',
    border: '#4D0000',
    text: '#FF3B30',
    textDim: '#A31F18',
    accent: '#D91A10',
    onAccent: '#000000',
    catchBg: '#8C0A05',
    onCatch: '#FF5A50',
    warn: '#FF3B30',
    danger: '#FF3B30',
    ok: '#FF3B30',
    statusBar: 'light',
    fontScale: 1,
    borderWidth: 1,
    photoOpacity: 0.35,
  },
};

/** Taille minimale des cibles tactiles (pt). */
export const TOUCH = 56;
export const TOUCH_LARGE = 68;
