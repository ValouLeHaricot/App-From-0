<script lang="ts">
  // Anneau qui se remplit selon valeur / cible (déborde en couleur d'alerte au-delà).
  let { valeur, cible, taille = 72, epaisseur = 8, couleur = 'var(--accent)', children }:
    { valeur: number; cible: number; taille?: number; epaisseur?: number; couleur?: string; children?: import('svelte').Snippet } = $props();
  let r = $derived((taille - epaisseur) / 2);
  let tour = $derived(2 * Math.PI * r);
  let part = $derived(cible > 0 ? Math.min(valeur / cible, 1) : 0);
  let trop = $derived(cible > 0 && valeur > cible * 1.05);
</script>

<span class="anneau" style={`width:${taille}px;height:${taille}px`}>
  <svg viewBox={`0 0 ${taille} ${taille}`} aria-hidden="true">
    <circle cx={taille / 2} cy={taille / 2} {r} stroke-width={epaisseur} class="fond" />
    <circle cx={taille / 2} cy={taille / 2} {r} stroke-width={epaisseur} class="plein"
      stroke={trop ? 'var(--danger, #ff5a5a)' : couleur} stroke-dasharray={`${tour * part} ${tour}`} />
  </svg>
  <span class="centre">{@render children?.()}</span>
</span>

<style>
  .anneau { position: relative; display: inline-grid; place-items: center; flex: none; }
  svg { position: absolute; inset: 0; transform: rotate(-90deg); }
  circle { fill: none; stroke-linecap: round; }
  .fond { stroke: var(--surface-2); }
  .plein { transition: stroke-dasharray .4s ease; }
  .centre { position: relative; display: flex; flex-direction: column; align-items: center; text-align: center; line-height: 1.1; }
</style>
