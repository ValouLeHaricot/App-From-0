/** Supersets : des exercices enchaînés sans repos, le repos ne vient qu'après le tour complet. */
type Lien = { lie?: boolean };

/** Regroupe les exercices : `lie` = en superset avec le suivant. Rend les index de chaque groupe. */
export function groupes(exos: Lien[]): number[][] {
  const g: number[][] = [];
  exos.forEach((e, i) => {
    if (i > 0 && exos[i - 1].lie) g[g.length - 1].push(i);
    else g.push([i]);
  });
  return g;
}

export function groupeDe(exos: Lien[], i: number): number[] {
  return groupes(exos).find((g) => g.includes(i)) ?? [i];
}

/**
 * Après une série validée sur l'exercice `i` : quel exercice du superset faire ensuite, et faut-il lancer le repos ?
 * `faites` et `total` : nombre de séries faites et prévues par exercice.
 */
export function apresSerie(exos: Lien[], i: number, faites: number[], total: number[]): { suivant: number | null; repos: boolean } {
  const g = groupeDe(exos, i);
  if (g.length < 2) return { suivant: null, repos: true };
  const p = g.indexOf(i);
  for (let k = 1; k <= g.length; k++) {
    const q = g[(p + k) % g.length];
    if (q === i && k === g.length && faites[q] >= total[q]) break;
    if (faites[q] < total[q]) return { suivant: q, repos: p + k >= g.length };
  }
  return { suivant: null, repos: true };
}
