<script lang="ts">
  import { listMesRecettes, listLivre } from '../data/recettes';
  import { parPortion } from '../domain/nutrition';
  import { ent } from '../lib/fmt';
  import { frMessage } from '../lib/errors';
  import type { Recette } from '../lib/types';

  let onglet = $state<'mes' | 'livre'>('mes');
  let mes = $state<Recette[]>([]);
  let livre = $state<Recette[]>([]);
  let charge = $state(false);
  let erreur = $state('');

  $effect(() => {
    Promise.all([listMesRecettes(), listLivre().catch(() => [])])
      .then(([a, b]) => { mes = a; livre = b; charge = true; })
      .catch((e) => (erreur = frMessage(e)));
  });
  let liste = $derived(onglet === 'mes' ? mes : livre);
</script>

<div class="topbar"><button class="icon" onclick={() => history.back()} aria-label="Retour">←</button><h1>Recettes</h1></div>
{#if erreur}<p class="error">{erreur}</p>{/if}

<div class="chips">
  <button class={{ chip: true, on: onglet === 'mes' }} aria-pressed={onglet === 'mes'} onclick={() => (onglet = 'mes')}>Mes recettes</button>
  <button class={{ chip: true, on: onglet === 'livre' }} aria-pressed={onglet === 'livre'} onclick={() => (onglet = 'livre')}>Enregistrées</button>
</div>

<a class="btn block nouvelle" href="#/recettes/nouvelle">Nouvelle recette</a>

{#each liste as r (r.id)}
  <a class="card ligne" href={`#/recettes/${r.id}`}>
    {#if r.photo_url}<img src={r.photo_url} alt="" loading="lazy" />{:else}<span class="vide" aria-hidden="true">🍽️</span>{/if}
    <span class="txt"><strong>{r.nom}</strong>
      <span class="muted small">{ent(parPortion(r.ingredients, r.portions).kcal)} kcal / portion{r.temps_min ? ` · ${r.temps_min} min` : ''}</span></span>
  </a>
{:else}
  {#if charge}<p class="muted center">{onglet === 'mes' ? 'Aucune recette pour l’instant.' : 'Aucune recette enregistrée.'}</p>{/if}
{/each}

<style>
  .chips { display: flex; gap: 8px; margin-bottom: 12px; }
  .chip { flex: 1; }
  .nouvelle { margin-bottom: 12px; }
  .ligne { display: flex; align-items: center; gap: 12px; color: var(--text); text-decoration: none; }
  .ligne img, .vide { width: 64px; height: 64px; border-radius: 12px; object-fit: cover; flex: none; background: var(--surface-2); display: grid; place-items: center; font-size: 28px; }
  .txt { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
</style>
