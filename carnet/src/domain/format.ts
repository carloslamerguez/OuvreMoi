/** Formatage français, 24 h, métrique. Pas de dépendance à Intl (comportement identique partout). */

const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

const pad = (n: number) => String(n).padStart(2, '0');

export function formatTime(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDay(d: Date, now: Date = new Date()): string {
  const key = (x: Date) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (key(d) === key(now)) return "Aujourd'hui";
  if (key(d) === key(yesterday)) return 'Hier';
  const base = `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  const label = base.charAt(0).toUpperCase() + base.slice(1);
  return d.getFullYear() === now.getFullYear() ? label : `${label} ${d.getFullYear()}`;
}

/** Clé de regroupement par jour local (AAAA-MM-JJ). */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatLength(cm: number | null): string {
  if (cm == null) return '—';
  return `${Number.isInteger(cm) ? cm : cm.toFixed(1).replace('.', ',')} cm`;
}

export function formatWeight(g: number | null): string {
  if (g == null) return '—';
  if (g < 1000) return `${Math.round(g)} g`;
  return `${(g / 1000).toFixed(g % 1000 === 0 ? 0 : 1).replace('.', ',')} kg`;
}

export function formatDepth(m: number | null): string {
  if (m == null) return '—';
  return `${String(m).replace('.', ',')} m`;
}

/** Nom de fichier horodaté : carnet-20261202-1432.json */
export function fileStamp(d: Date): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}
