// Les parties du mannequin qui correspondent à une mensuration.
import type { Zone } from './types';

const nombres = (p: string) => p.trim().split(/\s+/).map(Number);

export function centre(polys: string[]): { x: number; y: number } {
  let sx = 0, sy = 0, n = 0;
  for (const p of polys) { const v = nombres(p); for (let i = 0; i + 1 < v.length; i += 2) { sx += v[i]; sy += v[i + 1]; n++; } }
  return { x: Math.round((sx / n) * 10) / 10, y: Math.round((sy / n) * 10) / 10 };
}

/** Vue de face, le côté gauche de la personne est à droite de l'image. */
export function zoneMesure(face: 'avant' | 'arriere', zone: string, points: string): Zone | null {
  const gauche = centre([points]).x > 50;
  if (face === 'arriere') return zone === 'gluteal' ? 'fesses' : null;
  switch (zone) {
    case 'chest': return 'poitrine';
    case 'abs': case 'obliques': return 'taille';
    case 'front-deltoids': return 'epaules';
    case 'biceps': return gauche ? 'bras_g' : 'bras_d';
    case 'quadriceps': return gauche ? 'cuisse_g' : 'cuisse_d';
    default: return null;
  }
}
