<script lang="ts">
  import DateField from '../components/DateField.svelte';
  import CorpsMesures from '../components/CorpsMesures.svelte';
  import LineChart from '../components/LineChart.svelte';
  import { listMeasurements, addMeasurement } from '../data/body';
  import { isoDay } from '../domain/week';
  import { parseNum } from '../lib/num';
  import { frMessage } from '../lib/errors';
  import { retour } from '../lib/nav';
  import { ZONES, type Measurement, type Zone } from '../lib/types';

  let mesures = $state<Measurement[]>([]);
  let zone = $state<Zone | null>(null);
  let date = $state(isoDay(new Date()));
  let valeur = $state('');
  let erreur = $state('');

  const charger = () => listMeasurements().then((m) => (mesures = m)).catch((e) => (erreur = frMessage(e)));
  $effect(() => { charger(); });

  let dernieres = $derived.by(() => {
    const d: Partial<Record<Zone, number>> = {};
    for (const m of [...mesures].sort((a, b) => a.date.localeCompare(b.date)))
      for (const z of ZONES) if (m.valeurs[z.key] != null) d[z.key] = m.valeurs[z.key];
    return d;
  });
  let nom = $derived(ZONES.find((z) => z.key === zone)?.label ?? '');
  let pts = $derived(zone ? mesures.filter((m) => m.valeurs[zone!] != null).map((m) => ({ x: m.date, y: m.valeurs[zone!]! })) : []);

  function choisir(z: Zone) { zone = zone === z ? null : z; valeur = ''; erreur = ''; }

  async function enregistrer() {
    if (!zone) return;
    const v = parseNum(valeur);
    if (v == null || v <= 0 || v > 300) { erreur = 'Indique la mesure en cm.'; return; }
    try { await addMeasurement({ date, valeurs: { [zone]: v } }); valeur = ''; await charger(); } catch (e) { erreur = frMessage(e); }
  }
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button><h1>Mensurations</h1></div>

<CorpsMesures valeurs={dernieres} actif={zone} onzone={choisir} />

{#if zone}
  <section class="card saisie">
    <div class="grid2">
      <label class="champ"><span class="muted small">{nom} (cm)</span><input inputmode="decimal" aria-label={`${nom} (cm)`} bind:value={valeur} /></label>
      <label class="champ"><span class="muted small">Date</span><DateField label="Date" bind:value={date} /></label>
    </div>
    {#if erreur}<p class="error">{erreur}</p>{/if}
    <button class="block" onclick={enregistrer}>Enregistrer</button>
    {#if pts.length > 1}<LineChart points={pts} unit="cm" />{/if}
  </section>
{/if}

<style>
  .saisie { margin-top: 14px; display: flex; flex-direction: column; gap: 10px; }
  .champ { display: flex; flex-direction: column; gap: 2px; }
</style>
