<script lang="ts">
  import { loadTemplates, loadProgram, loadProgramDates } from '../offline/cache';
  import { getActive, startSession, discardSession, type ActiveSession } from '../offline/active';
  import { getActivite } from '../offline/activite';
  import { sportDeCle, type Sport } from '../domain/sports';
  import { activiteDuPlan } from '../domain/plan';
  import { plannedTemplateId } from '../domain/week';
  import { formatTarget } from '../domain/format';
  import { frMessage } from '../lib/errors';
  import type { Template } from '../lib/types';

  let modeles = $state<Template[]>([]);
  let duJour = $state<string | null>(null);
  let act = $state<ActiveSession | null>(null);
  let sportEnCours = $state<Sport | null>(null);
  let sportDuJour = $derived(activiteDuPlan(duJour));
  let erreur = $state('');
  let charge = $state(false);

  $effect(() => {
    getActive().then((a) => (act = a));
    getActivite().then((a) => (sportEnCours = a ? sportDeCle(a.cle) : null)).catch(() => undefined);
    Promise.all([loadTemplates(), loadProgram(), loadProgramDates().catch(() => new Map<string, string | null>())])
      .then(([m, p, ex]) => { duJour = plannedTemplateId(p, ex, new Date()); modeles = [...m].sort((a, b) => Number(b.id === duJour) - Number(a.id === duJour)); })
      .catch((e) => (erreur = frMessage(e)))
      .finally(() => (charge = true));
  });

  async function demarrer(t: Template) {
    if (act) {
      if (!confirm(`La séance « ${act.nom} » est en cours. L'abandonner pour démarrer « ${t.nom} » ?`)) return;
      await discardSession();
    }
    try { await startSession(t); location.hash = '#/en-cours'; } catch (e) { erreur = frMessage(e); }
  }
</script>

<h1>Démarrer</h1>
{#if act}
  <a class="btn block" href="#/en-cours">▶ Reprendre « {act.nom} »</a>
{/if}
{#if sportEnCours}
  <a class="btn block" href={`#/activite/${sportEnCours.cle}`}>▶ Reprendre {sportEnCours.emoji} {sportEnCours.nom}</a>
{/if}
{#if sportDuJour && !sportEnCours}
  <a class="btn block" href={`#/activite/${sportDuJour.cle}`}>Aujourd'hui : {sportDuJour.emoji} {sportDuJour.nom} ▶</a>
{/if}
{#if erreur}<p class="error">{erreur}</p>{/if}
<h2>Mes séances</h2>
{#each modeles as m (m.id)}
  <button class="card item" onclick={() => demarrer(m)} disabled={!m.exercices.length}>
    <span><strong>{m.nom}</strong>{#if m.id === duJour} <span class="chip">Aujourd'hui</span>{/if}<br />
      <span class="muted small">{m.exercices.map((e) => e.exercice?.nom).join(', ') || 'Aucun exercice'}</span></span>
    <span class="go">▶</span>
  </button>
{:else}
  {#if charge}<p class="muted">Aucune séance. <a href="#/seances/nouvelle">Crée ta première séance</a>.</p>{/if}
{/each}
<a class="btn ghost block" href="#/activites">Autres activités</a>
<p class="muted small center">Course, natation, randonnée, équitation, ski…</p>

<style>
  .item { width: 100%; display: flex; justify-content: space-between; align-items: center; text-align: left; color: var(--text); font-weight: normal; }
  .go { color: var(--accent); font-size: 20px; }
</style>
