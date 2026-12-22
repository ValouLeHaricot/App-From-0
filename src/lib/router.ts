import { writable } from 'svelte/store';

export interface Route { name: string; params: Record<string, string>; }

const TABLE: [string, string][] = [
  ['', 'accueil'],
  ['seances', 'seances'],
  ['seances/:id', 'seance'],
  ['exercices', 'exercices'],
  ['exercices/:id', 'exercice'],
  ['programme', 'programme'],
  ['demarrer', 'demarrer'],
  ['en-cours', 'seance-en-cours'],
  ['en-cours/:exo', 'exo-en-cours'],
  ['fin-seance', 'fin-seance'],
  ['course', 'course'],
  ['activites', 'activites'],
  ['activite/:cle', 'activite'],
  ['alimentation', 'alimentation'],
  ['objectif', 'objectif-nutrition'],
  ['alimentation/objectif', 'objectif-nutrition'],
  ['alimentation/ajout/:moment/:jour', 'ajout-aliment'],
  ['alimentation/:jour', 'alimentation'],
  ['aliments', 'aliments'],
  ['recettes', 'recettes'],
  ['recettes/nouvelle', 'nouvelle-recette'],
  ['recettes/:id', 'recette'],
  ['recettes/:id/modifier', 'modifier-recette'],
  ['suivi', 'suivi'],
  ['poids', 'poids'],
  ['mensurations', 'mensurations'],
  ['regles', 'regles'],
  ['historique/:id', 'seance-faite'],
  ['membres', 'membres'],
  ['membre/:id', 'membre'],
  ['notifications', 'notifications'],
  ['reglages', 'reglages'],
  ['import', 'import'],
  ['coach', 'coach-agenda'],
  ['coach/agenda', 'coach-agenda'],
  ['coach/clients', 'coach-clients'],
  ['coach/client/:id', 'coach-client'],
  ['coach/client/:id/:onglet', 'coach-client'],
  ['coach/client/:id/seance/:tid', 'coach-seance'],
  ['coach/client/:id/:onglet/:jour', 'coach-client'],
  ['coach/client/:id/plat/:moment/:jour', 'coach-plat'],
  ['connexion', 'connexion'],
  ['inscription', 'inscription'],
  ['profil-initial', 'profil-initial'],
];

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').replace(/\/$/, '');
  const parts = path === '' ? [] : path.split('/');
  for (const [pattern, name] of TABLE) {
    const pp = pattern === '' ? [] : pattern.split('/');
    if (pp.length !== parts.length) continue;
    const params: Record<string, string> = {};
    let ok = true;
    for (let i = 0; i < pp.length; i++) {
      if (pp[i].startsWith(':')) params[pp[i].slice(1)] = decodeURIComponent(parts[i]);
      else if (pp[i] !== parts[i]) { ok = false; break; }
    }
    if (ok) return { name, params };
  }
  return { name: 'accueil', params: {} };
}

export const route = writable<Route>(parseRoute(typeof location !== 'undefined' ? location.hash : ''));

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => route.set(parseRoute(location.hash)));
}

export function navigate(path: string): void {
  const h = '#' + (path.startsWith('/') ? path : '/' + path);
  if (location.hash === h) route.set(parseRoute(h));
  else location.hash = h;
}
