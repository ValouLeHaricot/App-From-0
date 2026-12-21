/** Préparation des photos et vidéos avant envoi (le stockage gratuit est limité à 1 Go). */
export const MAX_VIDEO_S = 15;
export const MAX_BYTES = 25 * 1024 * 1024;
const MAX_COTE = 1600;

export function checkVideo(duree_s: number, octets: number): string | null {
  if (duree_s > MAX_VIDEO_S + 0.5) return `Vidéo trop longue : ${MAX_VIDEO_S} secondes maximum.`;
  if (octets > MAX_BYTES) return 'Vidéo trop lourde : 25 Mo maximum.';
  return null;
}

export function fitSize(w: number, h: number): { w: number; h: number } {
  const k = Math.min(1, MAX_COTE / Math.max(w, h));
  return { w: Math.round(w * k), h: Math.round(h * k) };
}

function dureeVideo(f: File): Promise<number> {
  return new Promise((ok, ko) => {
    const v = document.createElement('video');
    const url = URL.createObjectURL(f);
    v.preload = 'metadata';
    v.onloadedmetadata = () => { URL.revokeObjectURL(url); ok(v.duration); };
    v.onerror = () => { URL.revokeObjectURL(url); ko(new Error('Vidéo illisible.')); };
    v.src = url;
  });
}

/** Photo recompressée en JPEG (environ 200 Ko). */
export async function compresser(f: File): Promise<Blob> {
  const img = await createImageBitmap(f);
  const { w, h } = fitSize(img.width, img.height);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d')!.drawImage(img, 0, 0, w, h);
  img.close();
  return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('Photo illisible.'))), 'image/jpeg', 0.78));
}

export async function prepareFile(f: File): Promise<{ blob: Blob; type: 'image' | 'video' } | { erreur: string }> {
  try {
    if (f.type.startsWith('image/')) return { blob: await compresser(f), type: 'image' };
    if (f.type.startsWith('video/')) {
      const e = checkVideo(await dureeVideo(f), f.size);
      return e ? { erreur: e } : { blob: f, type: 'video' };
    }
    return { erreur: 'Choisis une photo ou une vidéo.' };
  } catch (e) {
    return { erreur: e instanceof Error ? e.message : 'Fichier illisible.' };
  }
}
