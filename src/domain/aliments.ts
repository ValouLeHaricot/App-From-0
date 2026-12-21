/** Ordre d'affichage : favoris, puis mes aliments, puis les noms les plus courts. */
export function trierAliments<T extends { id: string; nom: string }>(rows: T[], mes: Map<string, boolean>): (T & { favori: boolean })[] {
  const rang = (id: string) => (mes.get(id) ? 2 : mes.has(id) ? 1 : 0);
  return rows
    .map((r) => ({ ...r, favori: mes.get(r.id) === true }))
    .sort((a, b) => rang(b.id) - rang(a.id) || a.nom.length - b.nom.length || a.nom.localeCompare(b.nom));
}

/** Catégories de la base (dans l'ordre d'affichage). */
export const CATEGORIES = ['Fruits', 'Légumes', 'Féculents', 'Pains et céréales', 'Viandes', 'Charcuterie', 'Poissons et fruits de mer', 'Œufs', 'Produits laitiers', 'Boissons végétales et soja', 'Matières grasses', 'Fruits à coque et graines', 'Sucré', 'Sauces et condiments', 'Boissons', 'Plats'] as const;
