<script lang="ts">
  import DateField from '../components/DateField.svelte';
  import { me } from '../data/profiles';
  import { listWeighings, addWeighing, deleteWeighing } from '../data/body';
  import { weightSummary } from '../domain/weight';
  import { isoDay, frDate } from '../domain/week';
  import { parseNum, fmtNum } from '../lib/num';
  import { frMessage } from '../lib/errors';
  import LineChart from '../components/LineChart.svelte';
  import type { Weighing } from '../lib/types';

  let pesees = $state<Weighing[]>([]);
  let date = $state(isoDay(new Date()));
  let kg = $state('');
  let erreur = $state('');

  const charger = () => listWeighings().then((p) => (pesees = p)).catch((e) => (erreur = frMessage(e)));
  $effect(() => { charger(); });

  let r = $derived(weightSummary($me, pesees));

  async function ajouter() {
    erreur = '';
    const v = parseNum(kg);
    if (v == null || v <= 0 || v > 400) { erreur = 'Indique un poids valide.'; return; }
    try { await addWeighing({ date, kg: v }); kg = ''; await charger(); } catch (e) { erreur = frMessage(e); }
  }
  async function supprimer(id: string) {
    if (!confirm('Supprimer cette pesée ?')) return;
    try { await deleteWeighing(id); await charger(); } catch (e) { erreur = frMessage(e); }
  }
</script>

<div class="topbar"><button class="icon" onclick={() => history.back()} aria-label="Retour">←</button><h1>Poids</h1></div>
<div class="card">
  <div class="grid2">
    <div><span class="muted small">Départ</span><br /><strong>{r.depart != null ? fmtNum(r.depart) + ' kg' : '—'}</strong></div>
    <div><span class="muted small">Actuel</span><br /><strong>{r.actuel != null ? fmtNum(r.actuel) + ' kg' : '—'}</strong></div>
    <div><span class="muted small">Objectif</span><br /><strong>{r.objectif != null ? fmtNum(r.objectif) + ' kg' : '—'}</strong></div>
    <div><span class="muted small">Reste</span><br /><strong>{r.reste != null ? fmtNum(r.reste) + ' kg' : '—'}</strong></div>
  </div>
</div>
<p class="muted small" style="margin:-4px 0 12px">Départ et objectif se règlent dans <a href="#/reglages">Réglages › Données perso</a>.</p>
<div class="card"><LineChart points={pesees.map((p) => ({ x: p.date, y: p.kg }))} goal={r.objectif} unit="kg" /></div>

<h2>Ajouter une pesée</h2>
<div class="card">
  <DateField label="Date" bind:value={date} />
  <div class="row" style="margin-top:10px">
    <input inputmode="decimal" aria-label="Poids (kg)" placeholder="kg" bind:value={kg} />
    <button onclick={ajouter}>Ajouter</button>
  </div>
</div>
{#if erreur}<p class="error">{erreur}</p>{/if}

<h2>Historique</h2>
<div class="card">
  {#each [...pesees].reverse() as p (p.id)}
    <div class="list-item"><span>{frDate(p.date)}</span><span class="row"><strong>{fmtNum(p.kg)} kg</strong>
      <button class="icon" onclick={() => supprimer(p.id)} aria-label="Supprimer">✕</button></span></div>
  {:else}<p class="muted center">Aucune pesée.</p>{/each}
</div>
