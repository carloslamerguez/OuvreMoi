/** Soleil et lune, calculés localement (suncalc). Aucun réseau. */
import * as SunCalc from 'suncalc';

export type Light = 'night' | 'dawn' | 'day' | 'dusk';
export const LIGHT_LABELS: Record<Light, string> = { night: 'Nuit', dawn: 'Aube', day: 'Jour', dusk: 'Crépuscule' };

export type MoonPhaseName =
  | 'new' | 'waxing_crescent' | 'first_quarter' | 'waxing_gibbous'
  | 'full' | 'waning_gibbous' | 'last_quarter' | 'waning_crescent';

export const MOON_LABELS: Record<MoonPhaseName, string> = {
  new: 'Nouvelle lune',
  waxing_crescent: 'Premier croissant',
  first_quarter: 'Premier quartier',
  waxing_gibbous: 'Gibbeuse croissante',
  full: 'Pleine lune',
  waning_gibbous: 'Gibbeuse décroissante',
  last_quarter: 'Dernier quartier',
  waning_crescent: 'Dernier croissant',
};

export const MOON_EMOJI: Record<MoonPhaseName, string> = {
  new: '🌑', waxing_crescent: '🌒', first_quarter: '🌓', waxing_gibbous: '🌔',
  full: '🌕', waning_gibbous: '🌖', last_quarter: '🌗', waning_crescent: '🌘',
};

const DEG = 180 / Math.PI;
/** Aube/crépuscule = soleil entre −6° (crépuscule civil) et +6° (« golden hour »). */
export const TWILIGHT_DEG = 6;

/** suncalc : phase 0 = nouvelle lune, 0,5 = pleine lune. */
export function moonPhaseName(phase: number): MoonPhaseName {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.03 || p >= 0.97) return 'new';
  if (p < 0.22) return 'waxing_crescent';
  if (p < 0.28) return 'first_quarter';
  if (p < 0.47) return 'waxing_gibbous';
  if (p < 0.53) return 'full';
  if (p < 0.72) return 'waning_gibbous';
  if (p < 0.78) return 'last_quarter';
  return 'waning_crescent';
}

export function classifyLight(sunAltDeg: number, beforeSolarNoon: boolean): Light {
  if (sunAltDeg < -TWILIGHT_DEG) return 'night';
  if (sunAltDeg <= TWILIGHT_DEG) return beforeSolarNoon ? 'dawn' : 'dusk';
  return 'day';
}

const ms = (d: Date | undefined): number | null => (d && !Number.isNaN(d.getTime()) ? d.getTime() : null);

export interface AstroSnapshot {
  sunrise: number | null;
  sunset: number | null;
  civilDawn: number | null;
  civilDusk: number | null;
  nauticalDawn: number | null;
  nauticalDusk: number | null;
  sunAltDeg: number;
  light: Light;
  moonPhase: number;
  moonPhaseName: MoonPhaseName;
  moonIllum: number;
  moonAltDeg: number;
}

export function astroAt(at: Date, lat: number, lon: number): AstroSnapshot {
  const times = SunCalc.getTimes(at, lat, lon);
  const sunAltDeg = SunCalc.getPosition(at, lat, lon).altitude * DEG;
  const noon = ms(times.solarNoon) ?? at.getTime();
  const illum = SunCalc.getMoonIllumination(at);
  return {
    sunrise: ms(times.sunrise),
    sunset: ms(times.sunset),
    civilDawn: ms(times.dawn),
    civilDusk: ms(times.dusk),
    nauticalDawn: ms(times.nauticalDawn),
    nauticalDusk: ms(times.nauticalDusk),
    sunAltDeg,
    light: classifyLight(sunAltDeg, at.getTime() < noon),
    moonPhase: illum.phase,
    moonPhaseName: moonPhaseName(illum.phase),
    moonIllum: illum.fraction,
    moonAltDeg: SunCalc.getMoonPosition(at, lat, lon).altitude * DEG,
  };
}
