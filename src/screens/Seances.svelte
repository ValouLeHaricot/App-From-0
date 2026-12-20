<script lang="ts">
  import { listTemplates, duplicateTemplate } from '../data/templates';
  import { getProgram } from '../data/program';
  import { frMessage } from '../lib/errors';
  import { JOURS } from '../domain/week';
  import type { Template, WeekProgram } from '../lib/types';

  let modeles = $state<Template[]>([]);
  let prog = $state<WeekProgram>([]);
  let erreur = $state('');
  let charge = $state(false);

  async function charger() {
    try { [modeles, prog] = await Promise.all([listTemplates(), getProgram()]); }
    catch (e) { erreur = frMessage(e); }
    finally { charge = true; }
  }
  $effect(() => { charger(); });

  async function dupliquer(id: string) {
    try { await duplicateTemplate(id); await charger(); } catch (e) { erreur = frMessage(e); }
  }
  const jours = (id: string) => prog.map((p, i) => (p === id ? JOURS[i].slice(0, 3) : null)).filter(Boolean).join(', ');
</script>

<h1>Mes séances</h1>
{#if erreur}<p class="error">{erreur}</p>{/if}
<a class="btn block" href="#/seances/nouvelle">＋ Nouvelle séance</a>
<a class="btn ghost block" style="margin-top:8px" href="#/programme">Programme de la semaine</a>
<h2>Séances</h2>
{#each modeles as m (m.id)}
  <div class="card">
    <div class="row between">
      <a href={`#/seances/${m.id}`} class="titre"><strong>{m.nom}</strong><br />
        <span class="muted small">{m.exercices.length} exercice{m.exercices.length > 1 ? 's' : ''}{jours(m.id) ? ' · ' + jours(m.id) : ''}</span></a>
      <button class="icon" onclick={() => dupliquer(m.id)} aria-label="Dupliquer">⧉</button>
    </div>
    <div class="chips" style="margin-top:8px">
      {#each m.exercices as e}<a class="chip" href={`#/exercices/${e.exercice_id}`}>{e.exercice?.nom}</a>{/each}
    </div>
  </div>
{:else}
  {#if charge}<p class="muted center">Crée ta première séance pour commencer.</p>{/if}
{/each}

<style>.titre { color: var(--text); text-decoration: none; flex: 1; } .chip { text-decoration: none; }</style>
