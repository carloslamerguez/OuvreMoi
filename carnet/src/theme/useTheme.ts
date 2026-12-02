import { useApp } from '@/state/app';

import { THEMES, type Theme } from './themes';

export function useTheme(): Theme {
  const name = useApp((s) => s.theme);
  return THEMES[name];
}
