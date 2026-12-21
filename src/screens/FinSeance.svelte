<script lang="ts">
  import { getActive, finishSession, discardSession, type ActiveSession } from '../offline/active';
  import { history, loadProgram } from '../offline/cache';
  import { listMySessions } from '../data/sessions';
  import { points, gradeOf, type Grade } from '../domain/grades';
  import { records, countBeaten } from '../domain/records';
  import { formatDuree } from '../domain/pace';
  import { isoDay } from '../domain/week';
  import { frMessage } from '../lib/errors';

  let act = $state<ActiveSession | null>(null);
  let battus = $state(0);
  let envoi = $state(false);
  let erreur = $state('');
  let gagnes = $state<number | null>(null);
  let nouveauGrade = $state<Grade | null>(null);
  let questionMedias = $state(false);
  let extras = $derived(!!(act?.medias?.length || Object.values(act?.notes ?? {}).some((t) => t.trim())));

  let nbExos = $derived(new Set((act?.series ?? []).map((s) => s.exercice_id)).size);
  let duree = $derived(act ? (Date.now() - new Date(act.debut).getTime()) / 1000 : 0);

  $effect(() => {
    getActive().then(async (a) => {
      if (!a) { location.hash = '#/'; return; }
      act = a;
      let n = 0;
      for (const e of a.template.exercices) {
        const miennes = a.series.filter((s) => s.exercice_id === e.exercice_id);
        if (!miennes.length || !e.exercice) continue;
        const passe = (await history(e.exercice_id)).filter((s) => s.seance_id !== a.id);
        const today = isoDay(new Date());
        n += countBeaten(records(e.exercice.type, passe), records(e.exercice.type, [...passe, ...miennes.map((s) => ({ ...s, date: today }))]));
      }
      battus = n;
      try {
        const [passees, prog] = await Promise.all([listMySessions(), loadProgram()]);
        const now = new Date();
        const avant = points(passees, prog, now);
        const apres = points([...passees, { debut: a.debut, records_battus: n }], prog, now);
        gagnes = apres - avant;
        const g1 = gradeOf(avant).grade, g2 = gradeOf(apres).grade;
        if (g2.min > g1.min) nouveauGrade = g2;
      } catch { gagnes = null; } // hors ligne : on ne calcule pas
    });
  });

  async function terminer(partager: boolean, medias = false) {
    if (partager && extras && !questionMedias) { questionMedias = true; return; }
    envoi = true;
    try { await finishSession(battus, partager, medias); location.hash = '#/'; }
    catch (e) { erreur = frMessage(e); envoi = false; }
  }
  async function abandonner() { await discardSession(); location.hash = '#/'; }
</script>

{#if act}
  <h1>Bravo ! <span class="emoji">🎉</span></h1>
  <div class="card">
    <div class="grid2">
      <div><span class="muted small">Durée</span><br /><strong>{formatDuree(duree)}</strong></div>
      <div><span class="muted small">Exercices</span><br /><strong>{nbExos}</strong></div>
      <div><span class="muted small">Séries</span><br /><strong>{act.series.length}</strong></div>
      <div><span class="muted small">Records battus</span><br /><strong>{battus}</strong></div>
    </div>
  </div>
  {#if act.series.length && gagnes != null}
    <div class="card gain"><strong>+{gagnes} pts</strong>
      {#if nouveauGrade}<span class="ng">{nouveauGrade.icone} Nouveau grade : {nouveauGrade.nom} !</span>{/if}</div>
  {/if}
  {#if act.series.length}
    <h2>Partager sur mon fil ?</h2>
    <p class="muted small">Les personnes qui te suivent verront cette séance.</p>
    {#if questionMedias}
      <div class="card">
        <p style="margin-top:0"><strong>Partager aussi tes photos, vidéos et commentaires ?</strong></p>
        <div class="stack">
          <button class="block" disabled={envoi} onclick={() => terminer(true, true)}>Oui, avec les médias</button>
          <button class="ghost block" disabled={envoi} onclick={() => terminer(true, false)}>Sans les médias</button>
        </div>
      </div>
    {:else}
    <div class="stack">
      <button class="block" disabled={envoi} onclick={() => terminer(true)}>Oui, partager</button>
      <button class="ghost block" disabled={envoi} onclick={() => terminer(false)}>Non, garder pour moi</button>
      <a class="btn ghost block" href="#/en-cours">Revenir à la séance</a>
    </div>
    {/if}
  {:else}
    <p>Aucune série validée.</p>
    <div class="stack">
      <a class="btn block" href="#/en-cours">Revenir à la séance</a>
      <button class="ghost block" onclick={abandonner}>Abandonner sans rien enregistrer</button>
    </div>
  {/if}
  {#if erreur}<p class="error">{erreur}</p>{/if}
{/if}

<style>
  .gain { display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
  .gain strong { font-size: 30px !important; color: var(--accent2); font-style: italic; }
  .ng { font-weight: 700; font-size: 18px; }
</style>
