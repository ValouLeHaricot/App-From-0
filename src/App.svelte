<script lang="ts">
  import { onMount } from 'svelte';
  import { route } from './lib/router';
  import { isoDay } from './domain/week';
  import { supabase, configured, storedUserId } from './lib/supabase';
  import { getMyProfile, me } from './data/profiles';
  import { applyTheme } from './ui/theme';
  import { frMessage } from './lib/errors';
  import { startAutoFlush } from './offline/queue';
  import { cacheForOffline } from './offline/cache';
  import BottomNav from './components/BottomNav.svelte';
  import { glisseOnglets, voisins } from './lib/glisseOnglets';
  import Connexion from './screens/Connexion.svelte';
  import Inscription from './screens/Inscription.svelte';
  import ProfilInitial from './screens/ProfilInitial.svelte';
  import Seances from './screens/Seances.svelte';
  import EditionSeance from './screens/EditionSeance.svelte';
  import Programme from './screens/Programme.svelte';
  import FicheExercice from './screens/FicheExercice.svelte';
  import Exercices from './screens/Exercices.svelte';
  import Demarrer from './screens/Demarrer.svelte';
  import SeanceEnCours from './screens/SeanceEnCours.svelte';
  import ExoEnCours from './screens/ExoEnCours.svelte';
  import FinSeance from './screens/FinSeance.svelte';
  import Course from './screens/Course.svelte';
  import Activites from './screens/Activites.svelte';
  import Activite from './screens/Activite.svelte';
  import Accueil from './screens/Accueil.svelte';
  import Membres from './screens/Membres.svelte';
  import Membre from './screens/Membre.svelte';
  import Notifications from './screens/Notifications.svelte';
  import SeanceFaite from './screens/SeanceFaite.svelte';
  import Suivi from './screens/Suivi.svelte';
  import Poids from './screens/Poids.svelte';
  import Mensurations from './screens/Mensurations.svelte';
  import Regles from './screens/Regles.svelte';
  import Reglages from './screens/Reglages.svelte';
  import Import from './screens/Import.svelte';
  import Alimentation from './screens/Alimentation.svelte';
  import ObjectifNutrition from './screens/ObjectifNutrition.svelte';
  import AjoutAliment from './screens/AjoutAliment.svelte';
  import Recettes from './screens/Recettes.svelte';
  import Aliments from './screens/Aliments.svelte';
  import Recette from './screens/Recette.svelte';
  import EditionRecette from './screens/EditionRecette.svelte';
  import CoachClients from './screens/CoachClients.svelte';
  import CoachClient from './screens/CoachClient.svelte';
  import CoachAgenda from './screens/CoachAgenda.svelte';
  import { espaceDe, autre, NOM_ESPACE } from './lib/espace';

  let etat = $state<'chargement' | 'deconnecte' | 'connecte' | 'erreur'>('chargement');
  let erreur = $state('');

  async function charger() {
    const { data } = await supabase.auth.getSession();
    // Hors ligne avec un jeton expiré, la session n'est pas rendue : on garde l'utilisateur connecté s'il l'était.
    if (!data.session && !storedUserId()) { etat = 'deconnecte'; return; }
    try {
      const p = await getMyProfile();
      if (p) applyTheme(p.theme);
      etat = 'connecte';
      startAutoFlush();
      cacheForOffline().catch(() => undefined);
    } catch (e) {
      erreur = frMessage(e);
      etat = 'erreur';
    }
  }

  onMount(() => {
    charger();
    const { data } = supabase.auth.onAuthStateChange((ev) => {
      if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT') charger();
    });
    return () => data.subscription.unsubscribe();
  });

  const SANS_MENU = ['seance-en-cours', 'exo-en-cours', 'fin-seance'];
  let feuille = $state<HTMLElement | null>(null);
  let glisse = $state(false);
  let coach = $derived(!!$me?.est_coach);
  let espace = $derived(coach ? espaceDe($route.name) : 'perso');
</script>

{#if !configured}
  <h1>Fit From 0</h1>
  <div class="card"><p>La base de données n'est pas encore branchée.</p>
    <p class="muted small">Suis le guide <code>docs/guide-supabase.md</code>, étape 6.</p></div>
{:else if etat === 'chargement'}
  <p class="center muted">Chargement…</p>
{:else if etat === 'erreur'}
  <div class="card"><p class="error">{erreur}</p><button onclick={charger}>Réessayer</button></div>
{:else if etat === 'deconnecte'}
  {#if $route.name === 'inscription'}<Inscription />{:else}<Connexion />{/if}
{:else if !$me || !$me.prenom}
  <ProfilInitial />
{:else}
  {#if glisse}<div class="dessous" aria-hidden="true"><span class="logo">FF0</span><strong>{NOM_ESPACE[autre(espace)]}</strong></div>{/if}
  <div class="feuille" bind:this={feuille}><div class="ecran">
  <div class="page" {@attach glisseOnglets(() => voisins($route.name))}>
  {#if espace === 'coach' && $route.name === 'coach-clients'}
    <CoachClients />
  {:else if espace === 'coach' && $route.name === 'coach-client'}
    {#key $route.params.id}<CoachClient id={$route.params.id} onglet={$route.params.onglet} />{/key}
  {:else if espace === 'coach' && $route.name === 'coach-seance'}
    {#key $route.params.tid}<EditionSeance id={$route.params.tid} pour={$route.params.id} />{/key}
  {:else if espace === 'coach' && $route.name === 'coach-plat'}
    <AjoutAliment moment={$route.params.moment} jour={isoDay(new Date())} pour={$route.params.id} />
  {:else if espace === 'coach' && $route.name === 'coach-agenda'}
    <CoachAgenda />
  {:else if $route.name === 'alimentation'}
    {#key $route.params.jour}<Alimentation jour={$route.params.jour ?? ''} />{/key}
  {:else if $route.name === 'aliments'}
    <Aliments />
  {:else if $route.name === 'recettes'}
    <Recettes />
  {:else if $route.name === 'nouvelle-recette'}
    <EditionRecette />
  {:else if $route.name === 'recette'}
    {#key $route.params.id}<Recette id={$route.params.id} />{/key}
  {:else if $route.name === 'modifier-recette'}
    {#key $route.params.id}<EditionRecette id={$route.params.id} />{/key}
  {:else if $route.name === 'objectif-nutrition'}
    <ObjectifNutrition />
  {:else if $route.name === 'ajout-aliment'}
    {#key `${$route.params.moment}/${$route.params.jour}`}<AjoutAliment moment={$route.params.moment} jour={$route.params.jour} />{/key}
  {:else if $route.name === 'seances'}
    <Seances />
  {:else if $route.name === 'seance'}
    {#key $route.params.id}<EditionSeance id={$route.params.id} />{/key}
  {:else if $route.name === 'programme'}
    <Programme />
  {:else if $route.name === 'demarrer'}
    <Demarrer />
  {:else if $route.name === 'seance-en-cours'}
    <SeanceEnCours />
  {:else if $route.name === 'exo-en-cours'}
    {#key $route.params.exo}<ExoEnCours exoId={$route.params.exo} />{/key}
  {:else if $route.name === 'fin-seance'}
    <FinSeance />
  {:else if $route.name === 'course'}
    <Course />
  {:else if $route.name === 'activites'}
    <Activites />
  {:else if $route.name === 'activite'}
    {#key $route.params.cle}<Activite cle={$route.params.cle} />{/key}
  {:else if $route.name === 'exercices'}
    <Exercices />
  {:else if $route.name === 'exercice'}
    {#key $route.params.id}<FicheExercice id={$route.params.id} />{/key}
  {:else if $route.name === 'suivi'}
    <Suivi />
  {:else if $route.name === 'poids'}
    <Poids />
  {:else if $route.name === 'mensurations'}
    <Mensurations />
  {:else if $route.name === 'regles' && $me.sexe === 'femme'}
    <Regles />
  {:else if $route.name === 'reglages'}
    <Reglages />
  {:else if $route.name === 'import'}
    <Import />
  {:else if $route.name === 'membres'}
    <Membres />
  {:else if $route.name === 'membre'}
    {#key $route.params.id}<Membre id={$route.params.id} />{/key}
  {:else if $route.name === 'notifications'}
    <Notifications />
  {:else if $route.name === 'seance-faite'}
    {#key $route.params.id}<SeanceFaite id={$route.params.id} />{/key}
  {:else}
    <Accueil />
  {/if}
  </div>
  {#if !SANS_MENU.includes($route.name)}
    <BottomNav current={espace === 'coach' ? $route.name : $route.name.startsWith('coach') ? 'accueil' : $route.name}
      espace={coach ? espace : null} {feuille} ondrag={(v) => (glisse = v)} />
  {/if}
  </div></div>
{/if}

<style>
  /* Pendant le glissé, la page devient une feuille opaque à la taille de l'écran, qui monte et laisse voir l'autre espace. */
  :global(.feuille.glisse) { position: fixed; inset: 0; z-index: 5; overflow: hidden; background: var(--bg);
    box-shadow: 0 18px 50px rgba(0, 0, 0, .5); border-radius: 0 0 28px 28px; }
  :global(.feuille.glisse > .ecran) { max-width: 520px; margin-left: auto; margin-right: auto;
    padding: calc(env(safe-area-inset-top) + 26px) 16px 0; }
  :global(#app:has(nav.poignee)) { padding-bottom: calc(env(safe-area-inset-bottom) + 130px); }
  .dessous { position: fixed; inset: 0; z-index: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
    background: var(--fond); }
  .dessous .logo { font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-style: italic; font-size: 64px;
    background: var(--accent-grad); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .dessous strong { font-family: 'Barlow Condensed', sans-serif; font-size: 30px; text-transform: uppercase; letter-spacing: .04em; }
</style>
