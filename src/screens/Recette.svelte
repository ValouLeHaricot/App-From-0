<script lang="ts">
  import { retour } from '../lib/nav';
  import { me } from '../data/profiles';
  import { getRecette, deleteRecette, setRecettePartagee, ajouterAuLivre, retirerDuLivre } from '../data/recettes';
  import { addRepas } from '../data/nutrition';
  import { MOMENTS, parPortion, type Moment } from '../domain/nutrition';
  import { isoDay } from '../domain/week';
  import { ent } from '../lib/fmt';
  import { fmtNum } from '../lib/num';
  import { frMessage } from '../lib/errors';
  import Avatar from '../components/Avatar.svelte';
  import type { Recette } from '../lib/types';
  import type { Author } from '../data/social';

  let { id }: { id: string } = $props();
  let r = $state<Recette | null>(null);
  let auteur = $state<Author | null>(null);
  let dansLivre = $state(false);
  let erreur = $state('');
  let moment = $state<Moment>(MOMENTS[1].cle);
  let n = $state(1);
  let ajoute = $state(false);

  $effect(() => {
    const rid = id;
    getRecette(rid).then((x) => { r = x.recette; auteur = x.auteur; dansLivre = x.dansLivre; }).catch((e) => (erreur = frMessage(e)));
    const h = new Date().getHours();
    moment = h < 10 ? 'petit_dejeuner' : h < 15 ? 'dejeuner' : h < 18 ? 'collation' : 'diner';
  });

  let mienne = $derived(!!r && r.user_id === $me?.id);
  let p = $derived(r ? parPortion(r.ingredients, r.portions) : null);
  let etapes = $derived((r?.etapes ?? '').split('\n').map((x) => x.trim()).filter(Boolean));

  async function ajouterRepas() {
    if (!r || !p) return;
    const k = (x: number) => Math.round(x * n * 10) / 10;
    try {
      await addRepas({ jour: isoDay(new Date()), moment, aliment_id: null, nom: n === 1 ? r.nom : `${r.nom} (${n} portions)`,
        grammes: Math.max(1, k(p.poids)), kcal: k(p.kcal), proteines: k(p.proteines), glucides: k(p.glucides), lipides: k(p.lipides) });
      ajoute = true;
    } catch (e) { erreur = frMessage(e); }
  }
  async function publier() {
    if (!r) return;
    try { await setRecettePartagee(r.id, !r.partagee); r.partagee = !r.partagee; } catch (e) { erreur = frMessage(e); }
  }
  async function livre() {
    if (!r) return;
    try { if (dansLivre) await retirerDuLivre(r.id); else await ajouterAuLivre(r.id); dansLivre = !dansLivre; } catch (e) { erreur = frMessage(e); }
  }
  async function supprimer() {
    if (!r || !confirm('Supprimer cette recette ?')) return;
    try { await deleteRecette(r.id); location.hash = '#/recettes'; } catch (e) { erreur = frMessage(e); }
  }
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button><h1 class="petit">Recette</h1></div>
{#if erreur}<p class="error">{erreur}</p>{/if}

{#if r && p}
  <section class="card hero">
    {#if r.photo_url}<img class="photo" src={r.photo_url} alt={`Photo de ${r.nom}`} />{/if}
    <div class="row auteur">{#if auteur}<Avatar prenom={auteur.prenom} photo={auteur.photo_url} /><strong>{mienne ? 'Moi' : auteur.prenom}</strong>{/if}</div>
    <h2 class="titre">{r.nom}</h2>
    <p class="muted small">{r.portions} portion{r.portions > 1 ? 's' : ''}{r.temps_min ? ` · ${r.temps_min} min` : ''} · {ent(p.poids)} g par portion</p>
    <div class="stats">
      <span><b>{ent(p.kcal)}</b><i>kcal</i></span>
      <span><b>{fmtNum(p.proteines)} g</b><i>Protéines</i></span>
      <span><b>{fmtNum(p.glucides)} g</b><i>Glucides</i></span>
      <span><b>{fmtNum(p.lipides)} g</b><i>Lipides</i></span>
    </div>
  </section>

  <section class="card">
    <div class="chips">
      {#each MOMENTS as m (m.cle)}
        <button class={{ chip: true, on: moment === m.cle }} aria-pressed={moment === m.cle} onclick={() => { moment = m.cle; ajoute = false; }}>{m.nom}</button>
      {/each}
    </div>
    <div class="row between portions">
      <button class="icon" onclick={() => { n = Math.max(1, n - 1); ajoute = false; }} aria-label="Une portion de moins">−</button>
      <strong>{n} portion{n > 1 ? 's' : ''} · {ent(p.kcal * n)} kcal</strong>
      <button class="icon" onclick={() => { n = Math.min(20, n + 1); ajoute = false; }} aria-label="Une portion de plus">＋</button>
    </div>
    <button class="block" onclick={ajouterRepas} disabled={ajoute}>{ajoute ? 'Ajouté ✓' : 'Ajouter au repas'}</button>
  </section>

  <h2>Ingrédients</h2>
  <section class="card">
    {#each r.ingredients as i}
      <div class="row between ing"><span>{i.nom}</span><span class="muted small">{ent(i.grammes)} g</span></div>
    {:else}<p class="muted">Aucun ingrédient.</p>{/each}
  </section>

  {#if etapes.length}
    <h2>Étapes</h2>
    <section class="card"><ol class="etapes">{#each etapes as e}<li>{e}</li>{/each}</ol></section>
  {/if}

  <div class="stack">
    {#if mienne}
      <button class="ghost block" onclick={publier}>{r.partagee ? 'Ne plus publier' : 'Publier dans le fil'}</button>
      <a class="btn ghost block" href={`#/recettes/${r.id}/modifier`}>Modifier</a>
      <button class="ghost block" onclick={supprimer}>Supprimer</button>
    {:else}
      <button class="ghost block" onclick={livre}>{dansLivre ? 'Retirer de mon livre' : 'Enregistrer dans mon livre'}</button>
    {/if}
  </div>
{/if}

<style>
  .petit { font-size: 26px; }
  .hero { padding: 0 0 16px; overflow: hidden; }
  .hero > :not(.photo) { margin-left: 16px; margin-right: 16px; }
  .photo { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
  .auteur { margin-top: 14px; gap: 8px; }
  .titre { color: var(--text); font-size: 32px; margin: 10px 0 4px; font-style: italic; }
  .stats { display: flex; gap: 18px; flex-wrap: wrap; margin-top: 10px; }
  .stats span { display: flex; flex-direction: column; }
  .stats b { font-size: 19px; }
  .stats i { font-style: normal; font-size: 12px; color: var(--muted); }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .portions { margin: 12px 0; }
  .ing { padding: 8px 0; border-bottom: 1px solid var(--border); }
  .ing:last-child { border-bottom: 0; }
  .etapes { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; line-height: 1.45; }
</style>
