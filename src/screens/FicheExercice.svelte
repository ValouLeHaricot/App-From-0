<script lang="ts">
  import { retour } from '../lib/nav';
  import { getExercise, exerciseHistory } from '../data/exercises';
  import { records } from '../domain/records';
  import { formatSetsLine } from '../domain/format';
  import { frDate } from '../domain/week';
  import { frMessage } from '../lib/errors';
  import { TYPES_LABEL } from '../lib/labels';
  import RecordsView from '../components/RecordsView.svelte';
  import Mannequin from '../components/Mannequin.svelte';
  import { listFavoriteIds, setFavorite } from '../data/favorites';
  import type { Exercise } from '../lib/types';
  import type { DatedSet } from '../domain/records';

  let { id }: { id: string } = $props();
  let ex = $state<Exercise | null>(null);
  let hist = $state<DatedSet[]>([]);
  let erreur = $state('');
  let favori = $state(false);

  $effect(() => {
    const cur = id;
    Promise.all([getExercise(cur), exerciseHistory(cur)])
      .then(([e, h]) => { ex = e; hist = h; })
      .catch((e) => (erreur = frMessage(e)));
    listFavoriteIds().then((f) => (favori = f.has(cur))).catch(() => undefined);
  });

  async function basculer() {
    favori = !favori;
    try { await setFavorite(id, favori); } catch (e) { favori = !favori; erreur = frMessage(e); }
  }

  let parJour = $derived.by(() => {
    const m = new Map<string, DatedSet[]>();
    for (const s of hist) m.set(s.date, [...(m.get(s.date) ?? []), s]);
    return [...m.entries()].reverse();
  });
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button>
  <h1 style="flex:1">{ex?.nom ?? 'Exercice'}</h1>
  <button class={{ star: true, on: favori }} onclick={basculer} aria-label={favori ? 'Retirer des favoris' : 'Ajouter aux favoris'}>{favori ? '★' : '☆'}</button></div>
{#if erreur}<p class="error">{erreur}</p>{/if}
{#if ex}
  <div class="card">
    {#if ex.image_url}<img class="photo" src={ex.image_url} alt="" loading="lazy" />{/if}
    <div class="chips"><span class="chip">{TYPES_LABEL[ex.type]}</span>{#each ex.muscles as m}<span class="chip">{m}</span>{/each}</div>
    {#if ex.muscles.length}<div class="mq"><Mannequin cibles={ex.muscles} /></div>{/if}
    {#if ex.description}<p>{ex.description}</p>{/if}
  </div>
  <h2>Records</h2>
  <RecordsView rec={records(ex.type, hist)} />
  <h2>Historique</h2>
  <div class="card">
    {#each parJour as [date, sets]}
      <div class="list-item"><span>{frDate(date)}</span><span class="muted">{formatSetsLine(ex.type, sets)}</span></div>
    {:else}<p class="muted center">Aucune séance avec cet exercice pour l'instant.</p>{/each}
  </div>
{/if}

<style>
  .mq { max-width: 260px; margin: 10px auto 0; }
  .photo { width: 100%; border-radius: 12px; margin-bottom: 8px; }
  .star { background: none; color: var(--muted); font-size: 26px; padding: 4px 8px; } .star.on { color: #F5B301; }
</style>
