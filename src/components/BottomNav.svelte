<script lang="ts">
  let { current }: { current: string } = $props();
  const tabs = [
    { href: '#/', name: 'accueil', label: 'Accueil', icon: '⌂' },
    { href: '#/seances', name: 'seances', label: 'Séances', icon: '☰' },
    { href: '#/demarrer', name: 'demarrer', label: 'Démarrer', icon: '▶', main: true },
    { href: '#/alimentation', name: 'alimentation', label: 'Alimentation', icon: '🍽' },
    { href: '#/suivi', name: 'suivi', label: 'Mon suivi', icon: '◉' },
  ];
  const groups: Record<string, string> = {
    seance: 'seances', programme: 'seances', exercice: 'seances',
    'seance-en-cours': 'demarrer', 'exo-en-cours': 'demarrer', 'fin-seance': 'demarrer', course: 'demarrer',
    poids: 'suivi', mensurations: 'suivi', regles: 'suivi', reglages: 'suivi', import: 'suivi', 'seance-faite': 'suivi',
    membres: 'accueil',
  };
  let active = $derived(groups[current] ?? current);
</script>

<nav aria-label="Menu principal">
  {#each tabs as t}
    <a href={t.href} class={{ on: active === t.name, main: t.main }} aria-current={active === t.name ? 'page' : undefined}>
      <span class="ic">{t.icon}</span><span class="lb">{t.label}</span>
    </a>
  {/each}
</nav>

<style>
  nav { position: fixed; left: 0; right: 0; bottom: 0; display: flex; justify-content: space-around; align-items: center;
    background: var(--surface); border-top: 1px solid var(--border); padding: 6px 4px calc(env(safe-area-inset-bottom) + 6px); z-index: 10; }
  a { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px; text-decoration: none; color: var(--muted); font-size: 11px; }
  a.on { color: var(--accent); }
  .ic { font-size: 20px; line-height: 1; }
  a.main .ic { background: var(--accent); color: var(--accent-text); width: 48px; height: 48px; border-radius: 16px; display: grid; place-items: center; font-size: 20px; margin-top: -18px; box-shadow: 0 4px 12px rgba(0,0,0,.15); }
</style>
