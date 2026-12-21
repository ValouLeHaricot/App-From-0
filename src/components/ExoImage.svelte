<script lang="ts">
  // Image de l'exercice (base libre free-exercise-db), ou l'initiale si pas d'image / image indisponible.
  let { src, nom, big = false }: { src: string | null; nom: string; big?: boolean } = $props();
  let rate = $state(false);
</script>

{#if src && !rate}
  <img class={{ img: true, big }} {src} alt={big ? nom : ''} loading="lazy" onerror={() => (rate = true)} />
{:else}
  <span class={{ img: true, vide: true, big }} aria-hidden="true">{nom.slice(0, 1).toUpperCase()}</span>
{/if}

<style>
  .img { width: 48px; height: 48px; flex: none; border-radius: 12px; object-fit: cover; background: var(--surface-2); }
  .vide { display: grid; place-items: center; color: var(--muted); font-weight: 600; }
  .big { width: 100%; height: auto; max-height: 260px; aspect-ratio: 4 / 3; border-radius: 16px; }
  .vide.big { font-size: 48px; }
</style>
