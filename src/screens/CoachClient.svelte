<script lang="ts">
  import { retour } from '../lib/nav';
  import { getMembre, memberPoints, type Author } from '../data/social';
  import { listWeighings, listMeasurements } from '../data/body';
  import { listMySessions } from '../data/sessions';
  import { retirerClient } from '../data/coaching';
  import { frDate } from '../domain/week';
  import { formatDuree } from '../domain/pace';
  import { fmtNum } from '../lib/num';
  import { frMessage } from '../lib/errors';
  import { ZONES, type DoneSession, type Measurement, type Weighing } from '../lib/types';
  import Avatar from '../components/Avatar.svelte';
  import GradeBadge from '../components/GradeBadge.svelte';
  import LineChart from '../components/LineChart.svelte';

  let { id }: { id: string } = $props();
  let membre = $state<Author | null>(null);
  let pts = $state<number | null>(null);
  let pesees = $state<Weighing[]>([]);
  let mesures = $state<Measurement[]>([]);
  let seances = $state<DoneSession[]>([]);
  let erreur = $state('');

  $effect(() => {
    const uid = id;
    getMembre(uid).then((m) => (membre = m)).catch((e) => (erreur = frMessage(e)));
    memberPoints([uid]).then((m) => (pts = m.get(uid) ?? 0)).catch(() => undefined);
    listWeighings(uid).then((p) => (pesees = p)).catch(() => undefined);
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
    if (!membre || !confirm(`Arrêter de coacher ${membre.prenom} ?`)) return;
    try { await retirerClient(id); location.hash = '#/coach/clients'; } catch (e) { erreur = frMessage(e); }
  }
  const signe = (n: number) => (n > 0 ? `+${fmtNum(n)}` : n < 0 ? `−${fmtNum(-n)}` : '0');
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button></div>
{#if erreur}<p class="error">{erreur}</p>{/if}

{#if membre}
  <div class="row tete"><Avatar prenom={membre.prenom} photo={membre.photo_url} big />
    <span class="nom"><h1>{membre.prenom}</h1><GradeBadge {pts} /></span></div>

  <h2>Poids</h2>
  <section class="card">
    <div class="row between"><strong class="gros">{actuel != null ? `${fmtNum(actuel)} kg` : '—'}</strong>
      {#if ecart != null}<span class="muted small">{signe(ecart)} kg depuis le {frDate(pesees[0].date)}</span>{/if}</div>
    {#if pesees.length > 1}<LineChart points={pesees.map((p) => ({ x: p.date, y: p.kg }))} unit="kg" />{/if}
  </section>

  <h2>Mensurations</h2>
  <section class="card">
    {#each dernieres as z (z.key)}
      <div class="row between mesure"><span>{z.label}</span><span><strong>{fmtNum(z.v)} cm</strong> <span class="muted small">{frDate(z.date)}</span></span></div>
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
{/if}

<style>
  .tete { margin: 4px 0 8px; }
  .nom { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  .nom h1 { margin: 0; }
  .gros { font-size: 26px; }
  .mesure { padding: 7px 0; border-bottom: 1px solid var(--border); }
  .mesure:last-child { border-bottom: 0; }
  .ligne { display: flex; justify-content: space-between; align-items: center; color: var(--text); text-decoration: none; }
  .retirer { margin-top: 18px; }
</style>
