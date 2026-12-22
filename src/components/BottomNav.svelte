<script lang="ts">
  let { current, haut = false }: { current: string; haut?: boolean } = $props();
  // Icônes dessinées en SVG (traits), pour un rendu identique sur iPhone, Android et ordinateur.
  const ICONS: Record<string, string> = {
    accueil: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>',
    seances: '<path d="M6.5 8v8M3.5 10v4M17.5 8v8M20.5 10v4M6.5 12h11"/>',
    demarrer: '<path d="M8.5 6.5v11l9-5.5z" fill="currentColor"/>',
    alimentation: '<path d="M7 4v7a2 2 0 0 0 2 2v7M11 4v7a2 2 0 0 1-2 2M9 4v5M16.5 20V4c-2 1.5-3 4-3 7h3"/>',
    suivi: '<path d="M4 19V5M4 19h16M8 15l3.5-4 3 2.5L19 8"/>',
    'coach-accueil': '<path d="M4 5h7v7H4zM13 5h7v4h-7zM13 11h7v8h-7zM4 14h7v5H4z"/>',
    'coach-clients': '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M15.5 5.6a3 3 0 0 1 0 5.8M17.5 14a5 5 0 0 1 3 5"/>',
    'coach-agenda': '<rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    'coach-nutrition': '<path d="M7 4v7a2 2 0 0 0 2 2v7M11 4v7a2 2 0 0 1-2 2M9 4v5M16.5 20V4c-2 1.5-3 4-3 7h3"/>',
  };
  const tabs = [
    { href: '#/', name: 'accueil', label: 'Accueil' },
    { href: '#/seances', name: 'seances', label: 'Séances' },
    { href: '#/demarrer', name: 'demarrer', label: 'Démarrer', main: true },
    { href: '#/alimentation', name: 'alimentation', label: 'Alimentation' },
    { href: '#/suivi', name: 'suivi', label: 'Mon suivi' },
  ];
  const coachTabs = [
    { href: '#/coach', name: 'coach-accueil', label: 'Tableau' },
    { href: '#/coach/clients', name: 'coach-clients', label: 'Clients' },
    { href: '#/coach/agenda', name: 'coach-agenda', label: 'Agenda' },
    { href: '#/coach/nutrition', name: 'coach-nutrition', label: 'Nutrition' },
  ];
  const groups: Record<string, string> = {
    seance: 'seances', programme: 'seances', exercice: 'seances', exercices: 'seances',
    'seance-en-cours': 'demarrer', 'exo-en-cours': 'demarrer', 'fin-seance': 'demarrer', course: 'demarrer',
    poids: 'suivi', mensurations: 'suivi', regles: 'suivi', reglages: 'suivi', import: 'suivi', 'seance-faite': 'suivi',
    membres: 'accueil', membre: 'accueil', 'coach-client': 'coach-clients', notifications: 'accueil',
    'objectif-nutrition': 'suivi', 'ajout-aliment': 'alimentation',
    aliments: 'alimentation', recettes: 'alimentation', recette: 'alimentation', 'nouvelle-recette': 'alimentation', 'modifier-recette': 'alimentation',
  };
  let active = $derived(groups[current] ?? current);
  let liste = $derived(current.startsWith('coach') ? coachTabs : tabs);
</script>

<nav class={{ glass: true, haut }} aria-label="Menu principal">
  {#each liste as t (t.name)}
    <a href={t.href} class={{ on: active === t.name, main: 'main' in t && t.main }} aria-current={active === t.name ? 'page' : undefined}>
      <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">{@html ICONS[t.name]}</svg>
      <span class="lb">{t.label}</span>
    </a>
  {/each}
</nav>

<style>
  /* Bulle flottante semi-transparente, floutée derrière (effet « verre »). */
  nav { position: fixed; left: 12px; right: 12px; bottom: max(6px, calc(env(safe-area-inset-bottom) - 14px)); max-width: 496px; margin: 0 auto;
    display: flex; justify-content: space-around; align-items: center; padding: 8px 6px; z-index: 10; border-radius: 28px; }
  nav.haut { bottom: calc(max(8px, calc(env(safe-area-inset-bottom) - 6px)) + 48px); }
  a { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; text-decoration: none; color: var(--text); opacity: .78;
    font-size: 10.5px; padding: 4px 0; border-radius: 18px; }
  a.on { color: var(--accent); opacity: 1; font-weight: 600; }
  /* Le bouton Démarrer reste plein, jamais transparent. */
  a.main { opacity: 1; }
  a.on:not(.main) { background: color-mix(in srgb, var(--accent) 12%, transparent); }
  .ic { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
  a.main .ic { background: var(--accent2); color: var(--accent2-text); width: 46px; height: 46px; padding: 11px; border-radius: 50%;
    margin-top: -22px; box-shadow: 0 6px 16px color-mix(in srgb, var(--accent2) 45%, transparent); }
</style>
