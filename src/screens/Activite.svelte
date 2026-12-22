<script lang="ts">
  import { retour, apresPublication } from '../lib/nav';
  // Une activité en direct : Démarrer → chrono → Terminer → on corrige les heures et les infos → Publier.
  import { getExerciseBySource } from '../data/exercises';
  import { saveSession } from '../data/sessions';
  import { myId } from '../lib/supabase';
  import { parseNum } from '../lib/num';
  import { frMessage } from '../lib/errors';
  import { paceSecPerKm, formatPace } from '../domain/pace';
  import { sportDeCle, formatPace100, chronoLong, versLocal } from '../domain/sports';
  import { getActivite, demarrerActivite, effacerActivite, type ActiviteActive } from '../offline/activite';
  import type { DoneSet } from '../lib/types';
  import Hyrox from './Hyrox.svelte';

  let { cle }: { cle: string } = $props();
  let sport = $derived(sportDeCle(cle));
  let active = $state<ActiviteActive | null>(null);
  let charge = $state(false);
  let maintenant = $state(Date.now());
  let fini = $state(false);
  let debut = $state('');
  let fin = $state('');
  let dist = $state('');
  let deniv = $state('');
  let nom = $state('');
  let erreur = $state('');
  let envoi = $state(false);

  $effect(() => { getActivite().then((a) => { active = a; charge = true; }); });
  $effect(() => {
    if (!active || fini) return;
    const t = setInterval(() => (maintenant = Date.now()), 1000);
    return () => clearInterval(t);
  });

  let autre = $derived(active && active.cle !== cle ? sportDeCle(active.cle) : null);
  let ecoule = $derived(active ? (maintenant - new Date(active.debut).getTime()) / 1000 : 0);
  let duree = $derived(debut && fin ? (new Date(fin).getTime() - new Date(debut).getTime()) / 1000 : 0);
  let distance = $derived.by(() => {
    const k = parseNum(dist);
    if (k == null || k <= 0) return null;
    return Math.round(sport?.distance === 'm' ? k : k * 1000);
  });
  let allure = $derived.by(() => {
    if (!distance || duree <= 0) return null;
    if (sport?.allure === 'km') return formatPace(paceSecPerKm(distance, duree)!);
    if (sport?.allure === '100m') return formatPace100(distance, duree);
    return null;
  });

  async function demarrer() { maintenant = Date.now(); active = await demarrerActivite(sport!.cle); }
  function terminer() {
    debut = versLocal(active!.debut);
    fin = versLocal(new Date().toISOString());
    fini = true;
  }
  async function abandonner() {
    if (!confirm('Abandonner cette activité sans l’enregistrer ?')) return;
    await effacerActivite();
    active = null; fini = false;
  }

  async function enregistrer(partagee: boolean) {
    erreur = '';
    if (!sport) return;
    if (!(duree > 0)) { erreur = 'La fin doit être après le début.'; return; }
    if (!distance && sport.distance !== 'km-facultatif') { erreur = 'Indique la distance.'; return; }
    if (sport.libre && !nom.trim()) { erreur = 'Indique le nom de l’activité.'; return; }
    envoi = true;
    try {
      const ex = await getExerciseBySource(sport.source);
      const serie: DoneSet = { exercice_id: ex.id, numero: 1, reps: null, poids: null, duree_s: Math.round(duree), distance_m: distance, note: null };
      const d = parseNum(deniv);
      if (sport.denivele && d && d > 0) serie.denivele_m = Math.round(d);
      const id = crypto.randomUUID();
      await saveSession({ id, user_id: await myId(), template_id: null, nom: sport.libre ? nom.trim().slice(0, 80) : sport.nom, debut: new Date(debut).toISOString(),
        fin: new Date(fin).toISOString(), partagee, series: [serie] });
      await effacerActivite();
      apresPublication(`#/historique/${id}`);
    } catch (e) { erreur = frMessage(e); }
    finally { envoi = false; }
  }
  const libDistance = $derived(sport?.distance === 'm' ? 'Distance (m)' : sport?.distance === 'km' ? 'Distance (km)' : 'Distance (km, facultatif)');
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button><h1>{sport?.nom ?? 'Activité'}</h1></div>

{#if !sport}
  <p class="muted">Activité inconnue.</p>
{:else if sport.cle === 'hyrox' && (!active || active.cle === 'hyrox')}
  <Hyrox />
{:else if charge}
  {#if autre}
    <div class="card"><p>{autre.emoji} {autre.nom} est déjà en cours.</p>
      <a class="btn block" href={`#/activite/${autre.cle}`}>Reprendre {autre.nom}</a></div>
  {:else if !active}
    <div class="card hero"><span class="em" aria-hidden="true">{sport.emoji}</span>
      <button class="block go" onclick={demarrer}>Démarrer</button></div>
  {:else if !fini}
    <div class="card hero"><span class="em" aria-hidden="true">{sport.emoji}</span>
      <p class="chrono" role="timer">{chronoLong(ecoule)}</p>
      <button class="block go" onclick={terminer}>Terminer</button>
      <button class="ghost block" onclick={abandonner}>Abandonner</button></div>
  {:else}
    <div class="card">
      {#if sport.libre}<div class="field"><label for="ac-nom">Nom de l’activité</label><input id="ac-nom" placeholder="Yoga, vélo, danse…" maxlength="80" bind:value={nom} /></div>{/if}
      <div class="field"><label for="ac-deb">Début</label><input id="ac-deb" type="datetime-local" bind:value={debut} /></div>
      <div class="field"><label for="ac-fin">Fin</label><input id="ac-fin" type="datetime-local" bind:value={fin} /></div>
      <p class="muted small">Durée : <strong>{duree > 0 ? chronoLong(duree) : '—'}</strong></p>
      <div class="field"><label for="ac-dist">{libDistance}</label>
        <input id="ac-dist" inputmode="decimal" placeholder={sport.distance === 'm' ? '1500' : '5,0'} bind:value={dist} /></div>
      {#if sport.denivele}
        <div class="field"><label for="ac-deniv">Dénivelé positif (m)</label><input id="ac-deniv" inputmode="numeric" placeholder="0" bind:value={deniv} /></div>
      {/if}
      {#if sport.allure}<p class="center">Allure : <strong>{allure ?? '—'}</strong></p>{/if}
    </div>
    {#if erreur}<p class="error" role="alert">{erreur}</p>{/if}
    <div class="stack">
      <button class="block" disabled={envoi} onclick={() => enregistrer(true)}>Publier</button>
      <button class="ghost block" disabled={envoi} onclick={() => enregistrer(false)}>Garder pour moi</button>
    </div>
  {/if}
{/if}

<style>
  .hero { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 26px 16px; }
  .em { font-size: 64px; }
  .chrono { font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 64px; margin: 10px 0 18px; font-variant-numeric: tabular-nums; }
  .go { font-size: 20px; padding: 16px; }
  .hero .ghost { margin-top: 10px; }
</style>
