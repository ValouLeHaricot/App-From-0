<script lang="ts">
  import { listTemplates } from '../data/templates';
  import { getProgram, setProgramDay } from '../data/program';
  import { frMessage } from '../lib/errors';
  import { JOURS } from '../domain/week';
  import type { Template, WeekProgram } from '../lib/types';

  let modeles = $state<Template[]>([]);
  let prog = $state<WeekProgram>(Array(7).fill(null));
  let erreur = $state('');

  $effect(() => {
    Promise.all([listTemplates(), getProgram()]).then(([m, p]) => { modeles = m; prog = p; }).catch((e) => (erreur = frMessage(e)));
  });

  async function changer(j: number, v: string) {
    const id = v || null;
    const avant = prog[j];
    prog[j] = id;
    try { await setProgramDay(j, id); } catch (e) { prog[j] = avant; erreur = frMessage(e); }
  }
</script>

<div class="topbar"><button class="icon" onclick={() => history.back()} aria-label="Retour">←</button><h1>Programme de la semaine</h1></div>
<p class="muted small">La séance du jour s'affiche sur l'accueil.</p>
{#if erreur}<p class="error">{erreur}</p>{/if}
<div class="card">
  {#each JOURS as j, i}
    <div class="list-item"><label for={`pg-${i}`} style="margin:0;color:var(--text)">{j}</label>
      <select id={`pg-${i}`} style="width:60%" value={prog[i] ?? ''} onchange={(e) => changer(i, e.currentTarget.value)}>
        <option value="">Repos</option>
        {#each modeles as m}<option value={m.id}>{m.nom}</option>{/each}
      </select></div>
  {/each}
</div>
