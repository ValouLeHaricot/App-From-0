<script lang="ts">
  import { listTemplates, duplicateTemplate, deleteTemplate } from '../data/templates';
  import { getProgram } from '../data/program';
  import { frMessage } from '../lib/errors';
  import { JOURS } from '../domain/week';
  import type { Template, WeekProgram } from '../lib/types';

  let modeles = $state<Template[]>([]);
  let prog = $state<WeekProgram>([]);
  let erreur = $state('');
  let charge = $state(false);
  let aSupprimer = $state<string | null>(null);

  async function charger() {
    try { [modeles, prog] = await Promise.all([listTemplates(), getProgram()]); }
    catch (e) { erreur = frMessage(e); }
    finally { charge = true; }
  }
  $effect(() => { charger(); });

  async function dupliquer(id: string) {
    try { await duplicateTemplate(id); await charger(); } catch (e) { erreur = frMessage(e); }
  }
  async function supprimer(id: string) {
    try { await deleteTemplate(id); aSupprimer = null; await charger(); } catch (e) { erreur = frMessage(e); }
  }
  const jours = (id: string) => prog.map((p, i) => (p === id ? JOURS[i].slice(0, 3) : null)).filter(Boolean).join(', ');
</script>

<h1>Mes séances</h1>
{#if erreur}<p class="error">{erreur}</p>{/if}
<a class="btn block" href="#/seances/nouvelle">＋ Nouvelle séance</a>
<div class="row duo"><a class="btn ghost" href="#/programme">Programme de la semaine</a>
  <a class="btn ghost" href="#/exercices">Exercices ★</a></div>
<h2>Séances</h2>
{#each modeles as m (m.id)}
  <div class="card">
    <div class="row between">
      <a href={`#/seances/${m.id}`} class="titre"><strong>{#if m.emoji}<span class="emoji">{m.emoji}</span>{/if}{m.nom}</strong><br />
        <span class="muted small">{m.exercices.length} exercice{m.exercices.length > 1 ? 's' : ''}{jours(m.id) ? ' · ' + jours(m.id) : ''}</span></a>
      <span class="row actions">
        <button class="icon" onclick={() => dupliquer(m.id)} aria-label={`Dupliquer ${m.nom}`}>⧉</button>
        {#if aSupprimer === m.id}
          <button class="danger-btn" onclick={() => supprimer(m.id)} aria-label={`Confirmer la suppression de ${m.nom}`}>Supprimer ?</button>
        {:else}
          <button class="icon" onclick={() => (aSupprimer = m.id)} aria-label={`Supprimer ${m.nom}`}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        {/if}
      </span>
    </div>
    <div class="chips" style="margin-top:8px">
      {#each m.exercices as e}<a class="chip" href={`#/exercices/${e.exercice_id}`}>{e.exercice?.nom}</a>{/each}
    </div>
  </div>
{:else}
  {#if charge}<p class="muted center">Crée ta première séance pour commencer.</p>{/if}
{/each}

<style>
  .titre { color: var(--text); text-decoration: none; flex: 1; } .chip { text-decoration: none; }
  .emoji { margin-right: 6px; }
  .duo { margin-top: 8px; gap: 8px; } .duo > a { flex: 1; text-align: center; }
  .actions { gap: 6px; }
  .danger-btn { background: var(--danger); color: #fff; padding: 8px 12px; font-size: 14px; }
</style>
