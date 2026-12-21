import { it, expect } from 'vitest';
import { groupes, apresSerie } from '../../src/domain/superset';

// lie = « en superset avec l'exercice suivant »
const exos = [{ lie: false }, { lie: true }, { lie: true }, { lie: false }, { lie: false }];

it('groupes : les exercices liés forment un superset', () => {
  expect(groupes(exos)).toEqual([[0], [1, 2, 3], [4]]);
  expect(groupes([{}, {}])).toEqual([[0], [1]]);
  // Le dernier exercice ne peut pas être lié à « rien ».
  expect(groupes([{ lie: false }, { lie: true }])).toEqual([[0], [1]]);
});

it('apresSerie : on enchaîne le superset, repos seulement après le tour', () => {
  const total = [3, 3, 3, 3, 3];
  // Série 1 de B (index 1) faite : on passe à C sans repos.
  expect(apresSerie(exos, 1, [0, 1, 0, 0, 0], total)).toEqual({ suivant: 2, repos: false });
  expect(apresSerie(exos, 2, [0, 1, 1, 0, 0], total)).toEqual({ suivant: 3, repos: false });
  // Fin du tour (D) : repos, puis retour à B.
  expect(apresSerie(exos, 3, [0, 1, 1, 1, 0], total)).toEqual({ suivant: 1, repos: true });
  // C est terminé : on le saute.
  expect(apresSerie(exos, 1, [0, 3, 3, 2, 0], total)).toEqual({ suivant: 3, repos: false });
  // Tout le superset est fini : repos normal, pas de suivant.
  expect(apresSerie(exos, 3, [0, 3, 3, 3, 0], total)).toEqual({ suivant: null, repos: true });
  // Exercice seul : comportement habituel.
  expect(apresSerie(exos, 0, [1, 0, 0, 0, 0], total)).toEqual({ suivant: null, repos: true });
});
