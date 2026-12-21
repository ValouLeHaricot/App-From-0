/** Fiche produit Open Food Facts → aliment pour 100 g (null si introuvable ou sans énergie). */
export interface AlimentOff { nom: string; marque: string | null; code: string; kcal: number; proteines: number; glucides: number; lipides: number; }

const borne = (x: unknown, max: number) => {
  const n = Number(x);
  return Number.isFinite(n) && n > 0 ? Math.min(Math.round(n * 10) / 10, max) : 0;
};

export function depuisOff(j: unknown, code: string): AlimentOff | null {
  const o = j as { status?: number; product?: Record<string, unknown> };
  const p = o?.status === 1 ? o.product : undefined;
  if (!p) return null;
  const nom = String(p.product_name_fr || p.product_name || '').trim().slice(0, 200);
  const n = (p.nutriments ?? {}) as Record<string, unknown>;
  const kcalBrut = n['energy-kcal_100g'] ?? (n.energy_100g != null ? Number(n.energy_100g) / 4.184 : undefined);
  if (!nom || kcalBrut == null || !Number.isFinite(Number(kcalBrut))) return null;
  const marque = String(p.brands ?? '').split(',')[0].trim().slice(0, 100) || null;
  return { nom, marque, code, kcal: borne(kcalBrut, 950), proteines: borne(n.proteins_100g, 100), glucides: borne(n.carbohydrates_100g, 100), lipides: borne(n.fat_100g, 100) };
}
