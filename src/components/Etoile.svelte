<script lang="ts">
  let { actif, onbascule }: { actif: boolean; onbascule: () => void } = $props();
</script>

<button class={{ etoile: true, actif }} aria-label={actif ? 'Retirer des favoris' : 'Ajouter aux favoris'} aria-pressed={actif}
  onclick={(e) => { e.stopPropagation(); onbascule(); }}>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z"/></svg>
</button>

<style>
  button.etoile { width: 40px; box-shadow: none; color: inherit; height: 40px; padding: 0; flex: none; display: grid; place-items: center; border: none; background: transparent; }
  .etoile svg { width: 22px; height: 22px; fill: none; stroke: var(--muted); stroke-width: 1.8; stroke-linejoin: round; }
  .etoile.actif svg { fill: var(--accent); stroke: var(--accent); }
</style>
