<script lang="ts">
  // Ajouter un repas : on choisit le moment, puis des aliments ou des recettes.
  import { addRepas } from '../data/nutrition';
  import { proposerPlat } from '../data/plats';
  import { listMesRecettes, listLivre } from '../data/recettes';
  import { MOMENTS, parPortion, type Moment } from '../domain/nutrition';
  import { ent } from '../lib/fmt';
  import { frMessage } from '../lib/errors';
  import { apresPublication, retour } from '../lib/nav';
  import ChoixAliment from '../components/ChoixAliment.svelte';
  import type { EntreeRepas, Recette } from '../lib/types';

  /** pour : client du coach à qui on propose ces plats (fiche client › Objectifs) ; sinon mon journal. */
  let { moment: initial, jour, pour = null }: { moment: string; jour: string; pour?: string | null } = $props();
  const parHeure = (): Moment => { const h = new Date().getHours(); return h < 10 ? 'petit_dejeuner' : h < 15 ? 'dejeuner' : h < 18 ? 'collation' : 'diner'; };
  let moment = $state<Moment>(parHeure());
  $effect(() => { if (MOMENTS.some((m) => m.cle === initial)) moment = initial as Moment; });

  let mode = $state<'aliments' | 'recettes'>('aliments');
  let ajoutes = $state<Omit<EntreeRepas, 'id'>[]>([]);
  let recettes = $state<Recette[]>([]);
  let recette = $state<Recette | null>(null);
  let n = $state(1);
  let erreur = $state('');
  let pr = $derived(recette ? parPortion(recette.ingredients, recette.portions) : null);

  $effect(() => {
    if (mode !== 'recettes' || recettes.length) return;
    Promise.all([listMesRecettes(), pour ? Promise.resolve([]) : listLivre().catch(() => [])])
      .then(([a, b]) => { recettes = [...a, ...b.filter((x) => !a.some((y) => y.id === x.id))]; })
      .catch((e) => (erreur = frMessage(e)));
  });

  async function noter(e: Omit<EntreeRepas, 'id'>) { if (pour) { const { jour: _j, ...plat } = e; await proposerPlat(pour, plat); } else await addRepas(e); ajoutes = [...ajoutes, e]; }

  async function ajouterRecette() {
    if (!recette) return;
    const p = parPortion(recette.ingredients, recette.portions);
    const k = (x: number) => Math.round(x * n * 10) / 10;
    try {
      await noter({ jour, moment, aliment_id: null, nom: n === 1 ? recette.nom : `${recette.nom} (${n} portions)`,
        grammes: Math.max(1, k(p.poids)), kcal: k(p.kcal), proteines: k(p.proteines), glucides: k(p.glucides), lipides: k(p.lipides) });
      recette = null; n = 1;
    } catch (e) { erreur = frMessage(e); }
  }
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button><h1>{pour ? 'Proposer un plat' : 'Repas'}</h1></div>

<div class="chips moments">
  {#each MOMENTS as m (m.cle)}
    <button class={{ on: moment === m.cle }} aria-pressed={moment === m.cle} onclick={() => (moment = m.cle)}>{m.nom}</button>
  {/each}
</div>

{#if ajoutes.length}
  <section class="card ajoutes" data-testid="ajoutes">
    {#each ajoutes as e, i (i)}<div class="row between"><span>{e.nom}</span><span class="muted small">{ent(e.grammes)} g · {ent(e.kcal)} kcal</span></div>{/each}
    <button class="block terminer" onclick={() => (pour ? (location.hash = `#/coach/client/${pour}/objectifs`) : apresPublication(`#/alimentation/${jour}`))}>Terminer</button>
  </section>
{/if}

{#if erreur}<p class="error">{erreur}</p>{/if}

<div class="chips modes">
  <button class={{ on: mode === 'aliments' }} aria-pressed={mode === 'aliments'} onclick={() => (mode = 'aliments')}>Aliments</button>
  <button class={{ on: mode === 'recettes' }} aria-pressed={mode === 'recettes'} onclick={() => (mode = 'recettes')}>Recettes</button>
</div>

{#if mode === 'aliments'}
  <ChoixAliment onajout={(a, grammes, v) => noter({ jour, moment, aliment_id: a.id, nom: a.nom, grammes, ...v })} />
{:else if recette && pr}
  <section class="card">
    <strong>{recette.nom}</strong>
    <div class="row portions">
      <button class="icon" aria-label="Une portion de moins" onclick={() => (n = Math.max(1, n - 1))}>−</button>
      <span><strong>{n}</strong> {n > 1 ? 'portions' : 'portion'}</span>
      <button class="icon" aria-label="Une portion de plus" onclick={() => (n = Math.min(20, n + 1))}>＋</button>
    </div>
    <p class="muted small">{ent(pr.kcal * n)} kcal · P {ent(pr.proteines * n)} g · G {ent(pr.glucides * n)} g · L {ent(pr.lipides * n)} g</p>
    <div class="row">
      <button class="block" onclick={ajouterRecette}>Ajouter</button>
      <button class="ghost" onclick={() => (recette = null)}>Changer</button>
    </div>
  </section>
{:else}
  {#each recettes as r (r.id)}
    <button class="card res" onclick={() => { recette = r; n = 1; }}>
      <span class="nom">{r.nom}</span><span class="muted small">{ent(parPortion(r.ingredients, r.portions).kcal)} kcal / portion</span>
    </button>
  {:else}
    <p class="muted center small">Aucune recette.</p>
  {/each}
{/if}

<style>
  .moments button { flex: 1 1 40%; }
  .moments { display: flex; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 12px; }
  .modes { display: flex; gap: 6px; margin-bottom: 12px; }
  .modes button { flex: 1; }
  .ajoutes { display: flex; flex-direction: column; gap: 6px; }
  .terminer { margin-top: 6px; }
  .portions { gap: 14px; align-items: center; margin: 10px 0 4px; }
  .res { display: flex; justify-content: space-between; align-items: center; gap: 10px; width: 100%; margin: 0 0 8px; color: var(--text); text-align: left; font-weight: 500; }
  .res .small { white-space: nowrap; }
  .nom { min-width: 0; }
</style>
