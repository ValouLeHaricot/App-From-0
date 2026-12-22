<script lang="ts">
  import { listWeighings, listMeasurements } from '../../data/body';
  import { listMySessions } from '../../data/sessions';
  import { retirerClient } from '../../data/coaching';
  import { frDate } from '../../domain/week';
  import { formatDuree } from '../../domain/pace';
  import { fmtNum } from '../../lib/num';
  import { frMessage } from '../../lib/errors';
  import { ZONES, type DoneSession, type Measurement, type Weighing } from '../../lib/types';
  import LineChart from '../../components/LineChart.svelte';

  let { id, prenom }: { id: string; prenom: string } = $props();
  let pesees = $state<Weighing[]>([]);
  let mesures = $state<Measurement[]>([]);
  let seances = $state<DoneSession[]>([]);
  let erreur = $state('');

  $effect(() => {
    const uid = id;
    listWeighings(uid).then((p) => (pesees = p)).catch((e) => (erreur = frMessage(e)));
    listMeasurements(uid).then((m) => (mesures = m)).catch(() => undefined);
    listMySessions(uid).then((s) => (seances = s)).catch(() => undefined);
  });

  let actuel = $derived(pesees.at(-1)?.kg ?? null);
  let ecart = $derived(pesees.length > 1 ? Math.round((pesees.at(-1)!.kg - pesees[0].kg) * 10) / 10 : null);
  /** Dernière valeur connue de chaque zone. */
  let dernieres = $derived(ZONES.map((z) => {
    const m = [...mesures].reverse().find((x) => x.valeurs[z.key] != null);
    return m ? { ...z, v: m.valeurs[z.key]!, date: m.date, points: mesures.filter((x) => x.valeurs[z.key] != null).map((x) => ({ x: x.date, y: x.valeurs[z.key]! })) } : null;
  }).filter((x) => x != null));

  async function retirer() {
    if (!confirm(`Arrêter de coacher ${prenom} ?`)) return;
    try { await retirerClient(id); location.hash = '#/coach/clients'; } catch (e) { erreur = frMessage(e); }
  }
  const mois = Date.now() - 30 * 86400000;
  let du30 = $derived(seances.filter((s) => new Date(s.debut).getTime() >= mois).length);
  let series30 = $derived(seances.filter((s) => new Date(s.debut).getTime() >= mois).reduce((n, s) => n + s.series.length, 0));
  const signe = (n: number) => (n > 0 ? `+${fmtNum(n)}` : n < 0 ? `−${fmtNum(-n)}` : '0');
</script>

{#if erreur}<p class="error">{erreur}</p>{/if}

<div class="stats">
  <div class="card stat"><strong>{du30}</strong><span class="muted small">séances sur 30 jours</span></div>
  <div class="card stat"><strong>{series30}</strong><span class="muted small">séries sur 30 jours</span></div>
  <div class="card stat"><strong>{seances.length}</strong><span class="muted small">séances au total</span></div>
</div>

<h2>Poids</h2>
<section class="card">
  <div class="row between"><strong class="gros">{actuel != null ? `${fmtNum(actuel)} kg` : '—'}</strong>
    {#if ecart != null}<span class="muted small">{signe(ecart)} kg depuis le {frDate(pesees[0].date)}</span>{/if}</div>
  {#if pesees.length > 1}<LineChart points={pesees.map((p) => ({ x: p.date, y: p.kg }))} unit="kg" />{/if}
</section>

<h2>Mensurations</h2>
<section class="card">
  {#each dernieres as z (z.key)}
    <div class="mesure">
      <div class="row between"><span>{z.label}</span><span><strong>{fmtNum(z.v)} cm</strong> <span class="muted small">{frDate(z.date)}</span></span></div>
      {#if z.points.length > 1}<LineChart points={z.points} unit="cm" />{/if}
    </div>
  {:else}<p class="muted">Aucune mesure.</p>{/each}
</section>

<h2>Séances passées</h2>
{#each seances.slice(0, 30) as s (s.id)}
  <a class="card ligne" href={`#/historique/${s.id}`}>
    <span><strong>{s.nom}</strong><br /><span class="muted small">{new Set(s.series.map((x) => x.exercice_id)).size} exos{s.fin && s.fin !== s.debut ? ' · ' + formatDuree((new Date(s.fin).getTime() - new Date(s.debut).getTime()) / 1000) : ''}</span></span>
    <span class="muted small">{frDate(s.debut)}</span>
  </a>
{:else}<p class="muted center">Aucune séance.</p>{/each}

<button class="ghost block retirer" onclick={retirer}>Arrêter le coaching</button>

<style>
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .stat { margin: 0; display: flex; flex-direction: column; gap: 2px; padding: 12px 10px; text-align: center; }
  .stat strong { font-size: 24px; }
  .gros { font-size: 26px; }
  .mesure { padding: 7px 0; border-bottom: 1px solid var(--border); }
  .mesure:last-child { border-bottom: 0; }
  .ligne { display: flex; justify-content: space-between; align-items: center; color: var(--text); text-decoration: none; }
  .retirer { margin-top: 18px; }
</style>
