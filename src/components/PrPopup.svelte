<script lang="ts">
  // Pop-up de félicitations quand un record tombe. Se ferme seul après 2,5 s, ou au toucher (n'importe où).
  import { untrack } from 'svelte';
  let { labels, onclose }: { labels: string[]; onclose: () => void } = $props();
  const CONFETTIS = ['🎉', '✨', '💪', '🔥', '🏆', '⭐', '🎊', '💥', '🎉', '✨', '⭐', '🔥'];

  // Lancé une seule fois : l'écran de séance se rafraîchit chaque seconde, ce qui ne doit pas relancer le minuteur.
  $effect(() => {
    const t = setTimeout(() => untrack(() => onclose()), 2500);
    navigator.vibrate?.([60, 40, 120]);
    return () => clearTimeout(t);
  });
</script>

<button class="voile" onclick={onclose} aria-label="Fermer"></button>
<button class="pr" onclick={onclose} aria-live="assertive">
  <span class="confettis" aria-hidden="true">
    {#each CONFETTIS as c, i}<span style={`--i:${i}`}>{c}</span>{/each}
  </span>
  <span class="trophee" aria-hidden="true">🏆</span>
  <strong class="titre">Nouveau PR !</strong>
  {#each labels as l}<span class="l">{l}</span>{/each}
  <span class="muted small">Bravo, continue comme ça</span>
</button>

<style>
  .pr { position: fixed; left: 50%; top: 38%; transform: translate(-50%, -50%); z-index: 40; width: min(320px, 86vw);
    display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 26px 18px 20px; border-radius: 26px;
    background: var(--surface); color: var(--text); border: 2px solid var(--accent2); font-weight: normal;
    box-shadow: 0 20px 60px rgba(0, 0, 0, .5); animation: pop .45s cubic-bezier(.2, 1.6, .4, 1); }
  .voile { position: fixed; inset: 0; z-index: 39; background: rgba(0, 0, 0, .35); border-radius: 0; padding: 0; }
  .trophee { font-size: 54px; line-height: 1; }
  .titre { font-family: 'Barlow Condensed', sans-serif; font-style: italic; font-weight: 800; font-size: 34px; text-transform: uppercase; color: var(--accent2); }
  .l { font-weight: 600; font-size: 17px; }
  .confettis { position: absolute; inset: 0; pointer-events: none; overflow: visible; }
  .confettis span { position: absolute; left: 50%; top: 40%; font-size: 20px; opacity: 0;
    animation: eclat 1.3s ease-out forwards; animation-delay: calc(var(--i) * 25ms);
    --a: calc(var(--i) * 30deg); }
  @keyframes pop { from { transform: translate(-50%, -50%) scale(.6); opacity: 0; } }
  @keyframes eclat {
    0% { opacity: 1; transform: rotate(var(--a)) translateY(0) rotate(calc(-1 * var(--a))); }
    100% { opacity: 0; transform: rotate(var(--a)) translateY(-150px) rotate(calc(-1 * var(--a))); }
  }
  @media (prefers-reduced-motion: reduce) { .pr, .confettis span { animation: none; } .confettis { display: none; } }
</style>
