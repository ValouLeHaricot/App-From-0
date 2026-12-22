<script lang="ts">
  import { me } from '../data/profiles';
  import { listWeighings, listMeasurements, listPeriods } from '../data/body';
  import { listMySessions } from '../data/sessions';
  import { listTemplates } from '../data/templates';
  import { daysInPeriods, MOIS } from '../domain/calendar';
  import { isoDay, frDate } from '../domain/week';
  import { formatDuree } from '../domain/pace';
  import { weightSummary } from '../domain/weight';
  import { fmtNum } from '../lib/num';
  import { frMessage } from '../lib/errors';
  import { ZONES, type DoneSession, type Measurement, type Period, type Weighing } from '../lib/types';
  import Avatar from '../components/Avatar.svelte';
  import CoachBadge from '../components/CoachBadge.svelte';
  import MonthCalendar from '../components/MonthCalendar.svelte';
  import LineChart from '../components/LineChart.svelte';
  import GradeCard from '../components/GradeCard.svelte';
  import { loadProgram } from '../offline/cache';
  import { points } from '../domain/grades';
  import { weeklyMuscleSets } from '../domain/muscles';
  import { exerciseMuscles } from '../data/exercises';
  import Mannequin from '../components/Mannequin.svelte';
  import { chargerObjectifs } from '../lib/objectifsJour';
  import { OBJECTIFS } from '../domain/nutrition';
  import { ent } from '../lib/fmt';

  let kcalObj = $state<number | null>(null);
  $effect(() => { const p = $me; chargerObjectifs(p).then((o) => (kcalObj = o.obj?.kcal ?? null)).catch(() => undefined); });

  const now = new Date();
  let year = $state(now.getFullYear());
  let month0 = $state(now.getMonth());
  let pesees = $state<Weighing[]>([]);
  let mesures = $state<Measurement[]>([]);
  let periodes = $state<Period[]>([]);
  let seances = $state<DoneSession[]>([]);
  let emojiModele = $state(new Map<string, string>());
  let jour = $state<string | null>(null);
  let erreur = $state('');
  let prog = $state<(string | null)[]>([]);
  let musclesExo = $state(new Map<string, string[]>());

  let femme = $derived($me?.sexe === 'femme');

  $effect(() => {
    const f = femme;
    Promise.all([listWeighings(), listMeasurements(), f ? listPeriods() : Promise.resolve([]), listMySessions()])
      .then(([p, m, r, s]) => {
        pesees = p; mesures = m; periodes = r; seances = s;
        const recentes = s.filter((x) => Date.now() - new Date(x.debut).getTime() < 8 * 86_400_000);
        exerciseMuscles(recentes.flatMap((x) => x.series.map((y) => y.exercice_id))).then((mm) => (musclesExo = mm)).catch(() => undefined);
      })
      .catch((e) => (erreur = frMessage(e)));
    loadProgram().then((p) => (prog = p)).catch(() => undefined);
    listTemplates().then((ts) => { emojiModele = new Map(ts.filter((t) => t.emoji).map((t) => [t.id, t.emoji!])); })
      .catch(() => undefined);
  });

  let joursSeance = $derived(new Set(seances.map((s) => isoDay(new Date(s.debut)))));
  let emojisJour = $derived(new Map(seances.filter((s) => s.template_id && emojiModele.has(s.template_id))
    .map((s) => [isoDay(new Date(s.debut)), emojiModele.get(s.template_id!)!])));
  let joursRegles = $derived(femme ? daysInPeriods(periodes, year, month0) : new Set<string>());
  let resume = $derived(weightSummary($me, pesees));
  let zoneTuile = $derived(ZONES.find((z) => mesures.filter((m) => m.valeurs[z.key] != null).length >= 2)?.key ?? 'taille');
  let ptsMesure = $derived(mesures.filter((m) => m.valeurs[zoneTuile] != null).map((m) => ({ x: m.date, y: m.valeurs[zoneTuile]! })));
  let semaine = $derived(weeklyMuscleSets(seances, musclesExo, new Date()));
  let pts = $derived(points(seances, prog, new Date()));
  let duJour = $derived(jour ? seances.filter((s) => isoDay(new Date(s.debut)) === jour) : []);

  function mois(d: number) {
    const t = new Date(year, month0 + d, 1);
    year = t.getFullYear(); month0 = t.getMonth(); jour = null;
  }
</script>

<div class="row between">
  <span class="row"><Avatar prenom={$me?.prenom} photo={$me?.photo_url} big /><span class="nom"><h1 style="margin:0">{$me?.prenom}</h1><CoachBadge on={$me?.coach_certifie} /></span></span>
  <a class="btn ghost reglages" href="#/reglages" aria-label="Réglages"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M18.6 9.5 L21.2 10.1 L21.2 13.9 L18.6 14.5 L18.4 14.9 L19.8 17.2 L17.2 19.8 L14.9 18.4 L14.5 18.6 L13.9 21.2 L10.1 21.2 L9.5 18.6 L9.1 18.4 L6.8 19.8 L4.2 17.2 L5.6 14.9 L5.4 14.5 L2.8 13.9 L2.8 10.1 L5.4 9.5 L5.6 9.1 L4.2 6.8 L6.8 4.2 L9.1 5.6 L9.5 5.4 L10.1 2.8 L13.9 2.8 L14.5 5.4 L14.9 5.6 L17.2 4.2 L19.8 6.8 L18.4 9.1Z"/><circle cx="12" cy="12" r="3"/></svg></a>
</div>
{#if erreur}<p class="error">{erreur}</p>{/if}

<div style="margin-top:12px"><GradeCard {pts} /></div>

<h2>Muscles de la semaine</h2>
<div class="card"><Mannequin series={semaine} /></div>

<div class="grid2">
  <a class="card tuile" href="#/poids">
    <span class="muted small">Poids</span>
    <strong>{resume.actuel != null ? `${fmtNum(resume.actuel)} kg` : '—'}</strong>
    {#if resume.reste != null}<span class="muted small">Reste {fmtNum(resume.reste)} kg</span>{/if}
    <LineChart points={pesees.map((p) => ({ x: p.date, y: p.kg }))} goal={resume.objectif} mini />
  </a>
  <a class="card tuile" href="#/mensurations">
    <span class="muted small">Mensurations</span>
    <strong>{ptsMesure.length ? `${ZONES.find((z) => z.key === zoneTuile)?.label} ${fmtNum(ptsMesure.at(-1)!.y)} cm` : '—'}</strong>
    <LineChart points={ptsMesure} mini />
  </a>
</div>
<a class="card tuile nutri" href="#/objectif">
  <span class="muted small">Objectif</span>
  <strong>{[$me?.poids_objectif ? `${fmtNum($me.poids_objectif)} kg` : null, kcalObj ? `${OBJECTIFS.find((o) => o.cle === ($me?.objectif_nutrition ?? 'maintenir'))?.nom} · ${ent(kcalObj)} kcal` : null].filter(Boolean).join(' · ') || 'À régler'}</strong>
</a>
<div class="card">
  <div class="row between"><button class="icon" onclick={() => mois(-1)} aria-label="Mois précédent">‹</button>
    <strong>{MOIS[month0]} {year}</strong><button class="icon" onclick={() => mois(1)} aria-label="Mois suivant">›</button></div>
  <MonthCalendar {year} {month0} seances={joursSeance} regles={joursRegles} emojis={emojisJour} selected={jour} onpick={(d) => (jour = jour === d ? null : d)} />
  <div class="row muted small" style="margin-top:6px"><span>● séance</span>{#if femme}<span class="leg">règles</span>{/if}</div>
  {#if jour}
    <p class="small"><strong>{frDate(jour)}</strong> : {duJour.length ? duJour.map((s) => s.nom).join(', ') : 'aucune séance'}{joursRegles.has(jour) ? ' · règles' : ''}</p>
  {/if}
</div>

{#if femme}<a class="btn ghost block" href="#/regles">Règles</a>{/if}

<h2>Séances passées</h2>
{#each seances as s (s.id)}
  <a class="card ligne" href={`#/historique/${s.id}`}>
    <span><strong>{s.nom}</strong><br /><span class="muted small">{new Set(s.series.map((x) => x.exercice_id)).size} exos{s.fin && s.fin !== s.debut ? ' · ' + formatDuree((new Date(s.fin).getTime() - new Date(s.debut).getTime()) / 1000) : ''}</span></span>
    <span class="muted small">{frDate(s.debut)}</span>
  </a>
{:else}<p class="muted center">Aucune séance pour l'instant.</p>{/each}

<style>
  .reglages { color: var(--text); }
  .nom { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  .ico { width: 21px; height: 21px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; display: block; }
  .tuile { display: flex; flex-direction: column; gap: 2px; color: var(--text); text-decoration: none; margin: 0 0 12px; }
  .ligne { display: flex; justify-content: space-between; align-items: center; color: var(--text); text-decoration: none; }
  .leg::before { content: ''; display: inline-block; width: 10px; height: 10px; border-radius: 3px; background: var(--period); margin-right: 4px; }
</style>
