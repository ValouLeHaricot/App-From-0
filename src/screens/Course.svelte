<script lang="ts">
  import { retour } from '../lib/nav';
  // Saisie manuelle d'une activité : course, natation, randonnée, équitation, ski.
  import DateField from '../components/DateField.svelte';
  import { getExerciseBySource } from '../data/exercises';
  import { saveSession, setShared } from '../data/sessions';
  import { myId } from '../lib/supabase';
  import { parseNum } from '../lib/num';
  import { frMessage } from '../lib/errors';
  import { paceSecPerKm, formatPace } from '../domain/pace';
  import { SPORTS, formatPace100, type Sport } from '../domain/sports';
  import { isoDay } from '../domain/week';
  import type { DoneSession, DoneSet } from '../lib/types';

  let sport = $state<Sport>(SPORTS[0]);
  let date = $state(isoDay(new Date()));
  let dist = $state('');
  let deniv = $state('');
  let nom = $state('');
  let h = $state('');
  let min = $state('');
  let sec = $state('');
  let erreur = $state('');
  let envoi = $state(false);
  let faite = $state<DoneSession | null>(null);

  let distance = $derived.by(() => {
    const k = parseNum(dist);
    if (k == null || k <= 0) return null;
    return Math.round(sport.distance === 'm' ? k : k * 1000);
  });
  let denivele = $derived.by(() => { const d = parseNum(deniv); return d == null || d <= 0 ? null : Math.round(d); });
  let duree = $derived((parseNum(h) ?? 0) * 3600 + (parseNum(min) ?? 0) * 60 + (parseNum(sec) ?? 0));
  let allure = $derived.by(() => {
    if (!distance || !duree) return null;
    if (sport.allure === 'km') return formatPace(paceSecPerKm(distance, duree)!);
    if (sport.allure === '100m') return formatPace100(distance, duree);
    return null;
  });
  const libDistance = (s: Sport) => (s.distance === 'm' ? 'Distance (m)' : s.distance === 'km' ? 'Distance (km)' : 'Distance (km, facultatif)');
  const course = $derived(sport.cle === 'course');

  function choisir(s: Sport) { sport = s; dist = ''; deniv = ''; erreur = ''; }

  async function enregistrer() {
    erreur = '';
    if (!distance && sport.distance !== 'km-facultatif') { erreur = 'Indique la distance.'; return; }
    if (!duree) { erreur = 'Indique la durée.'; return; }
    if (sport.libre && !nom.trim()) { erreur = 'Indique le nom de l’activité.'; return; }
    envoi = true;
    try {
      const ex = await getExerciseBySource(sport.source);
      const debut = new Date(`${date}T12:00:00`).toISOString();
      const serie: DoneSet = { exercice_id: ex.id, numero: 1, reps: null, poids: null, duree_s: duree, distance_m: distance, note: null };
      if (sport.denivele && denivele) serie.denivele_m = denivele;
      faite = await saveSession({
        id: crypto.randomUUID(), user_id: await myId(), template_id: null, nom: sport.libre ? nom.trim().slice(0, 80) : sport.nom, debut,
        fin: new Date(new Date(debut).getTime() + duree * 1000).toISOString(), partagee: false, series: [serie],
      });
    } catch (e) { erreur = frMessage(e); }
    finally { envoi = false; }
  }

  async function partager(oui: boolean) {
    if (oui && faite) await setShared(faite.id, true);
    location.replace('#/');
  }
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button><h1>{faite ? sport.nom : 'Activité'}</h1></div>

{#if faite}
  <div class="card center"><p><strong>{course ? 'Course enregistrée.' : 'Activité enregistrée.'}</strong></p>
    {#if allure}<p class="muted">Allure {allure}</p>{/if}</div>
  <h2>Partager sur mon fil ?</h2>
  <div class="stack">
    <button class="block" onclick={() => partager(true)}>Oui, partager</button>
    <button class="ghost block" onclick={() => partager(false)}>Non, garder pour moi</button>
  </div>
{:else}
  <div class="sports">
    {#each SPORTS as s (s.cle)}
      <button class={{ sport: true, on: s.cle === sport.cle }} aria-pressed={s.cle === sport.cle} onclick={() => choisir(s)}>
        <span class="em" aria-hidden="true">{s.emoji}</span>{s.nom}
      </button>
    {/each}
  </div>
  <div class="card">
    {#if sport.libre}<div class="field"><label for="co-nom">Nom de l’activité</label><input id="co-nom" placeholder="Yoga, vélo, danse…" maxlength="80" bind:value={nom} /></div>{/if}
    <div class="field"><label for="co-date">Date</label><DateField id="co-date" label="Date" bind:value={date} /></div>
    <div class="field"><label for="co-dist">{libDistance(sport)}</label>
      <input id="co-dist" inputmode="decimal" placeholder={sport.distance === 'm' ? '1500' : '5,0'} bind:value={dist} /></div>
    {#if sport.denivele}
      <div class="field"><label for="co-deniv">Dénivelé positif (m)</label><input id="co-deniv" inputmode="numeric" placeholder="0" bind:value={deniv} /></div>
    {/if}
    <span class="muted small">Durée</span>
    <div class="row">
      <div class="field"><label for="co-h">Heures</label><input id="co-h" inputmode="numeric" placeholder="0" bind:value={h} /></div>
      <div class="field"><label for="co-min">Minutes</label><input id="co-min" inputmode="numeric" placeholder="25" bind:value={min} /></div>
      <div class="field"><label for="co-sec">Secondes</label><input id="co-sec" inputmode="numeric" placeholder="00" bind:value={sec} /></div>
    </div>
    {#if sport.allure}<p class="center">Allure : <strong>{allure ?? '—'}</strong></p>{/if}
  </div>
  {#if erreur}<p class="error" role="alert">{erreur}</p>{/if}
  <button class="block" disabled={envoi} onclick={enregistrer}>{course ? 'Enregistrer la course' : "Enregistrer l'activité"}</button>
{/if}

<style>
  .sports { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 12px; }
  .sport { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px 2px; font-size: 11px; line-height: 1.15;
    background: var(--surface); color: var(--text); border: 1px solid var(--border); border-radius: 14px; }
  .sport.on { background: var(--accent-grad); color: #fff; border-color: transparent; }
  .em { font-size: 24px; }
</style>
