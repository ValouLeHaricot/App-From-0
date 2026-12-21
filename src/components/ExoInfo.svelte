<script lang="ts">
  // Fiche rapide d'un exercice, en feuille qui monte du bas (sans quitter l'écran en cours).
  import { TYPES_LABEL } from '../lib/labels';
  import Mannequin from './Mannequin.svelte';
  import type { Exercise } from '../lib/types';

  let { ex, onclose }: { ex: Exercise; onclose: () => void } = $props();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="voile" onclick={onclose}></div>
<div class="feuille" role="dialog" aria-modal="true" aria-label={ex.nom}>
  <div class="row between"><h2 style="margin:0">{ex.nom}</h2><button class="icon" onclick={onclose} aria-label="Fermer">✕</button></div>
  {#if ex.image_url}<img class="photo" src={ex.image_url} alt="" loading="lazy" />{/if}
  <div class="chips"><span class="chip">{TYPES_LABEL[ex.type]}</span>{#each ex.muscles as m}<span class="chip">{m}</span>{/each}
    {#if ex.materiel}<span class="chip">{ex.materiel}</span>{/if}</div>
  {#if ex.muscles.length}<div class="mq"><Mannequin cibles={ex.muscles} /></div>{/if}
  {#if ex.description}<p class="desc">{ex.description}</p>{:else}<p class="muted">Pas encore de description pour cet exercice.</p>{/if}
  <a class="btn ghost block" href={`#/exercices/${ex.id}`}>Records et historique</a>
</div>

<style>
  .voile { position: fixed; inset: 0; background: rgba(0, 0, 0, .45); z-index: 30; }
  .feuille { position: fixed; left: 0; right: 0; bottom: 0; max-width: 520px; margin: 0 auto; max-height: 82vh; overflow-y: auto; z-index: 31;
    background: var(--surface); border-radius: 24px 24px 0 0; padding: 18px 16px calc(env(safe-area-inset-bottom) + 18px);
    box-shadow: 0 -10px 40px rgba(0, 0, 0, .35); animation: monte .22s ease-out; }
  .photo { width: 100%; border-radius: 14px; margin: 12px 0 8px; }
  .mq { max-width: 260px; margin: 10px auto 0; }
  .desc { line-height: 1.5; white-space: pre-line; }
  @keyframes monte { from { transform: translateY(40px); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .feuille { animation: none; } }
</style>
