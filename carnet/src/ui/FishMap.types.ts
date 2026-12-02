export interface FishMapProps {
  spots: { id: string; name: string; lat: number; lon: number }[];
  catches: { id: string; lat: number; lon: number; label: string; sub: string; color: string }[];
  track?: { lat: number; lon: number }[];
  onLongPress?: (lat: number, lon: number) => void;
  onSpotPress?: (id: string) => void;
  onCatchPress?: (id: string) => void;
  /** Hauteur fixe (mini-carte) ; sinon plein écran. */
  height?: number;
}
