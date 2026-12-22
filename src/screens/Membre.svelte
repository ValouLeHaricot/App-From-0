<script lang="ts">
  import { retour } from '../lib/nav';
  import { me } from '../data/profiles';
  import { getMembre, memberPoints, nbSeances, myFollows, follow, unfollow, feed, type Author, type FeedItem } from '../data/social';
  import { recettesDe } from '../data/recettes';
  import { frMessage } from '../lib/errors';
  import Avatar from '../components/Avatar.svelte';
  import GradeCard from '../components/GradeCard.svelte';
  import CoachBadge from '../components/CoachBadge.svelte';
  import FeedCard from '../components/FeedCard.svelte';
  import RecetteCard from '../components/RecetteCard.svelte';
  import type { Recette } from '../lib/types';

  let { id }: { id: string } = $props();
  let membre = $state<Author | null>(null);
  let pts = $state<number | null>(null);
  let nb = $state<number | null>(null);
  let suivi = $state(false);
  let seances = $state<FeedItem[]>([]);
  let recettes = $state<Recette[]>([]);
  let charge = $state(false);
  let erreur = $state('');

  let moi = $derived(id === $me?.id);
  let fil = $derived([
    ...seances.map((it) => ({ cle: `s${it.session.id}`, date: it.session.debut, it, rec: null })),
    ...recettes.map((rec) => ({ cle: `r${rec.id}`, date: rec.cree_le, it: null, rec })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10));

  $effect(() => {
    const uid = id;
    getMembre(uid).then((m) => (membre = m)).catch((e) => (erreur = frMessage(e)));
    memberPoints([uid]).then((m) => (pts = m.get(uid) ?? 0)).catch(() => undefined);
    nbSeances(uid).then((n) => (nb = n)).catch(() => undefined);
    myFollows().then((s) => (suivi = s.has(uid))).catch(() => undefined);
    Promise.all([feed(undefined, uid, 10).catch(() => []), recettesDe(uid, 10).catch(() => [])])
      .then(([s, r]) => { seances = s; recettes = r; charge = true; });
  });

  async function basculer() {
    const avant = suivi;
    suivi = !avant;
    try { if (avant) await unfollow(id); else await follow(id); } catch (e) { suivi = avant; erreur = frMessage(e); }
  }
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button></div>
{#if erreur}<p class="error">{erreur}</p>{/if}

{#if membre}
  <div class="row between tete">
    <span class="row"><Avatar prenom={membre.prenom} photo={membre.photo_url} big /><span class="nom"><h1>{membre.prenom}</h1><CoachBadge on={membre.coach_certifie} /></span></span>
    {#if !moi}<button class={suivi ? 'ghost' : ''} onclick={basculer}>{suivi ? 'Suivi' : 'Suivre'}</button>{/if}
  </div>

  {#if pts != null}<GradeCard {pts} />{/if}
  {#if nb != null}
    <div class="card stat"><b>{nb}</b><span class="muted">séance{nb > 1 ? 's' : ''}</span></div>
  {/if}

  <h2>Dernières publications</h2>
  {#each fil as f (f.cle)}
    {#if f.it}<FeedCard item={f.it} moi={moi} suivi={suivi} />
    {:else if f.rec}<RecetteCard recette={f.rec} auteur={membre} moi={moi} />{/if}
  {:else}
    {#if charge}<p class="muted center">{!moi && !suivi ? `Suis ${membre.prenom} pour voir ses séances` : 'Aucune publication'}</p>{/if}
  {/each}
  {#if fil.length && !moi && !suivi}<p class="muted center small">Suis {membre.prenom} pour voir ses séances</p>{/if}
{/if}

<style>
  .tete { margin: 4px 0 14px; }
  .tete h1 { margin: 0; }
  .nom { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  .stat { display: flex; align-items: baseline; gap: 8px; }
  .stat b { font-family: 'Barlow Condensed', sans-serif; font-size: 34px; font-weight: 800; }
</style>
