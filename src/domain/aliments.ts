/** Ordre d'affichage : favoris, puis mes aliments, puis les noms les plus courts. */
export function trierAliments<T extends { id: string; nom: string }>(rows: T[], mes: Map<string, boolean>): (T & { favori: boolean })[] {
  const rang = (id: string) => (mes.get(id) ? 2 : mes.has(id) ? 1 : 0);
  return rows
    .map((r) => ({ ...r, favori: mes.get(r.id) === true }))
    .sort((a, b) => rang(b.id) - rang(a.id) || a.nom.length - b.nom.length || a.nom.localeCompare(b.nom));
}
