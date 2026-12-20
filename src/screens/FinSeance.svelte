<script lang="ts">
  import { getActive, finishSession, discardSession, type ActiveSession } from '../offline/active';
  import { history } from '../offline/cache';
  import { records, countBeaten } from '../domain/records';
  import { formatDuree } from '../domain/pace';
  import { isoDay } from '../domain/week';
  import { frMessage } from '../lib/errors';

  let act = $state<ActiveSession | null>(null);
  let battus = $state(0);
  let envoi = $state(false);
  let erreur = $state('');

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
    });
  });

  async function terminer(partager: boolean) {
    envoi = true;
    try { await finishSession(battus, partager); location.hash = '#/'; }
    catch (e) { erreur = frMessage(e); envoi = false; }
  }
  async function abandonner() { await discardSession(); location.hash = '#/'; }
</script>

{#if act}
  <h1>Bravo ! 🎉</h1>
  <div class="card">
    <div class="grid2">
      <div><span class="muted small">Durée</span><br /><strong>{formatDuree(duree)}</strong></div>
      <div><span class="muted small">Exercices</span><br /><strong>{nbExos}</strong></div>
      <div><span class="muted small">Séries</span><br /><strong>{act.series.length}</strong></div>
      <div><span class="muted small">Records battus</span><br /><strong>{battus}</strong></div>
    </div>
  </div>
  {#if act.series.length}
    <h2>Partager sur mon fil ?</h2>
    <p class="muted small">Les personnes qui te suivent verront cette séance.</p>
    <div class="stack">
      <button class="block" disabled={envoi} onclick={() => terminer(true)}>Oui, partager</button>
      <button class="ghost block" disabled={envoi} onclick={() => terminer(false)}>Non, garder pour moi</button>
      <a class="btn ghost block" href="#/en-cours">Revenir à la séance</a>
    </div>
  {:else}
    <p>Aucune série validée.</p>
    <div class="stack">
      <a class="btn block" href="#/en-cours">Revenir à la séance</a>
      <button class="ghost block" onclick={abandonner}>Abandonner sans rien enregistrer</button>
    </div>
  {/if}
  {#if erreur}<p class="error">{erreur}</p>{/if}
{/if}
