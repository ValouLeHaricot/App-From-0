<script lang="ts">
  import DateField from '../components/DateField.svelte';
  import { listMeasurements, addMeasurement, deleteMeasurement } from '../data/body';
  import { isoDay, frDate } from '../domain/week';
  import { parseNum, fmtNum } from '../lib/num';
  import { frMessage } from '../lib/errors';
  import { ZONES, type Measurement, type Zone } from '../lib/types';
  import LineChart from '../components/LineChart.svelte';

  let mesures = $state<Measurement[]>([]);
  let zone = $state<Zone>('taille');
  let date = $state(isoDay(new Date()));
  let saisie = $state<Record<string, string>>({});
  let erreur = $state('');

  const charger = () => listMeasurements().then((m) => (mesures = m)).catch((e) => (erreur = frMessage(e)));
  $effect(() => { charger(); });

  let pts = $derived(mesures.filter((m) => m.valeurs[zone] != null).map((m) => ({ x: m.date, y: m.valeurs[zone]! })));

  async function ajouter() {
    erreur = '';
    const valeurs: Partial<Record<Zone, number>> = {};
    for (const z of ZONES) { const v = parseNum(saisie[z.key]); if (v != null && v > 0) valeurs[z.key] = v; }
    if (!Object.keys(valeurs).length) { erreur = 'Remplis au moins une mesure.'; return; }
    try { await addMeasurement({ date, valeurs }); saisie = {}; await charger(); } catch (e) { erreur = frMessage(e); }
  }
  async function supprimer(id: string) {
    if (!confirm('Supprimer ces mesures ?')) return;
    try { await deleteMeasurement(id); await charger(); } catch (e) { erreur = frMessage(e); }
  }
  const resume = (m: Measurement) => ZONES.filter((z) => m.valeurs[z.key] != null).map((z) => `${z.label} ${fmtNum(m.valeurs[z.key])}`).join(' · ');
</script>

<div class="topbar"><button class="icon" onclick={() => history.back()} aria-label="Retour">←</button><h1>Mensurations</h1></div>
<div class="chips">{#each ZONES as z}<button class={{ on: zone === z.key }} onclick={() => (zone = z.key)}>{z.label}</button>{/each}</div>
<div class="card" style="margin-top:10px"><LineChart points={pts} unit="cm" /></div>

<h2>Nouvelles mesures (cm)</h2>
<div class="card">
  <div class="field"><label for="me-date">Date</label><DateField id="me-date" label="Date" bind:value={date} /></div>
  <div class="grid2">
    {#each ZONES as z}
      <div class="field"><label for={`me-${z.key}`}>{z.label}</label>
        <input id={`me-${z.key}`} inputmode="decimal" bind:value={saisie[z.key]} /></div>
    {/each}
  </div>
  {#if erreur}<p class="error">{erreur}</p>{/if}
  <button class="block" onclick={ajouter}>Enregistrer</button>
</div>

<h2>Historique</h2>
<div class="card">
  {#each [...mesures].reverse() as m (m.id)}
    <div class="list-item"><span><strong>{frDate(m.date)}</strong><br /><span class="muted small">{resume(m)}</span></span>
      <button class="icon" onclick={() => supprimer(m.id)} aria-label="Supprimer">✕</button></div>
  {:else}<p class="muted center">Aucune mesure.</p>{/each}
</div>
