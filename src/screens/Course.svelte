<script lang="ts">
  import DateField from '../components/DateField.svelte';
  import { getExerciseBySource } from '../data/exercises';
  import { saveSession, setShared } from '../data/sessions';
  import { myId } from '../lib/supabase';
  import { parseNum } from '../lib/num';
  import { frMessage } from '../lib/errors';
  import { paceSecPerKm, formatPace } from '../domain/pace';
  import { isoDay } from '../domain/week';
  import type { DoneSession } from '../lib/types';

  let date = $state(isoDay(new Date()));
  let km = $state('');
  let h = $state('');
  let min = $state('');
  let sec = $state('');
  let erreur = $state('');
  let envoi = $state(false);
  let faite = $state<DoneSession | null>(null);

  let distance = $derived.by(() => { const k = parseNum(km); return k == null ? null : Math.round(k * 1000); });
  let duree = $derived((parseNum(h) ?? 0) * 3600 + (parseNum(min) ?? 0) * 60 + (parseNum(sec) ?? 0));
  let allure = $derived(distance && duree ? paceSecPerKm(distance, duree) : null);

  async function enregistrer() {
    erreur = '';
    if (!distance) { erreur = 'Indique la distance.'; return; }
    if (!duree) { erreur = 'Indique la durée.'; return; }
    envoi = true;
    try {
      const ex = await getExerciseBySource('fr-course');
      const debut = new Date(`${date}T12:00:00`).toISOString();
      faite = await saveSession({
        id: crypto.randomUUID(), user_id: await myId(), template_id: null, nom: 'Course à pied', debut,
        fin: new Date(new Date(debut).getTime() + duree * 1000).toISOString(), partagee: false,
        series: [{ exercice_id: ex.id, numero: 1, reps: null, poids: null, duree_s: duree, distance_m: distance, note: null }],
      });
    } catch (e) { erreur = frMessage(e); }
    finally { envoi = false; }
  }

  async function partager(oui: boolean) {
    if (oui && faite) await setShared(faite.id, true);
    location.hash = '#/';
  }
</script>

<div class="topbar"><button class="icon" onclick={() => history.back()} aria-label="Retour">←</button><h1>Course à pied</h1></div>

{#if faite}
  <div class="card center"><p><strong>Course enregistrée.</strong></p>
    {#if allure}<p class="muted">Allure {formatPace(allure)}</p>{/if}</div>
  <h2>Partager sur mon fil ?</h2>
  <div class="stack">
    <button class="block" onclick={() => partager(true)}>Oui, partager</button>
    <button class="ghost block" onclick={() => partager(false)}>Non, garder pour moi</button>
  </div>
{:else}
  <div class="card">
    <div class="field"><label for="co-date">Date</label><DateField id="co-date" label="Date" bind:value={date} /></div>
    <div class="field"><label for="co-km">Distance (km)</label><input id="co-km" inputmode="decimal" placeholder="5,0" bind:value={km} /></div>
    <span class="muted small">Durée</span>
    <div class="row">
      <div class="field"><label for="co-h">Heures</label><input id="co-h" inputmode="numeric" placeholder="0" bind:value={h} /></div>
      <div class="field"><label for="co-min">Minutes</label><input id="co-min" inputmode="numeric" placeholder="25" bind:value={min} /></div>
      <div class="field"><label for="co-sec">Secondes</label><input id="co-sec" inputmode="numeric" placeholder="00" bind:value={sec} /></div>
    </div>
    <p class="center">Allure : <strong>{allure ? formatPace(allure) : '—'}</strong></p>
  </div>
  {#if erreur}<p class="error" role="alert">{erreur}</p>{/if}
  <button class="block" disabled={envoi} onclick={enregistrer}>Enregistrer la course</button>
  <p class="muted small center">Saisie à la main : le suivi GPS n'est pas possible dans une app web écran verrouillé.</p>
{/if}
