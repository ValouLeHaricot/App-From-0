<script lang="ts">
  import Avatar from './Avatar.svelte';
  import { parPortion } from '../domain/nutrition';
  import { ent } from '../lib/fmt';
  import { frDate } from '../domain/week';
  import type { Recette } from '../lib/types';
  import type { Author } from '../data/social';

  let { recette, auteur, moi }: { recette: Recette; auteur: Author; moi: boolean } = $props();
  let p = $derived(parPortion(recette.ingredients, recette.portions));
</script>

<article class="card">
  <a class="row profil" href={`#/membre/${auteur.id}`}><Avatar prenom={auteur.prenom} photo={auteur.photo_url} />
    <span><strong>{moi ? 'Moi' : auteur.prenom}</strong><br /><span class="muted small">Recette · {frDate(recette.cree_le)}</span></span></a>
  <a class="corps" href={`#/recettes/${recette.id}`}>
    {#if recette.photo_url}<img src={recette.photo_url} alt={`Photo de ${recette.nom}`} loading="lazy" />{/if}
    <strong class="titre">🍽️ {recette.nom}</strong>
    <span class="stats">
      <span><b>{ent(p.kcal)}</b><i>kcal / portion</i></span>
      <span><b>{ent(p.proteines)} g</b><i>Protéines</i></span>
      {#if recette.temps_min}<span><b>{recette.temps_min} min</b><i>Temps</i></span>{/if}
    </span>
  </a>
</article>

<style>
  .profil { color: var(--text); text-decoration: none; }
  .corps { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; color: var(--text); text-decoration: none; }
  img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 14px; }
  .titre { font-size: 22px; }
  .stats { display: flex; gap: 20px; }
  .stats span { display: flex; flex-direction: column; }
  .stats b { font-size: 18px; }
  .stats i { font-style: normal; font-size: 12px; color: var(--muted); }
</style>
