<script lang="ts">
  import { getActive, validateSet, addSet, setCurrent, setRest, type ActiveSession } from '../offline/active';
  import { lastPerf, history } from '../offline/cache';
  import { records } from '../domain/records';
  import { compareSet, beatenLabels, type Verdict } from '../domain/compare';
  import ExoInfo from '../components/ExoInfo.svelte';
  import PrPopup from '../components/PrPopup.svelte';
  import ExoExtras from '../components/ExoExtras.svelte';
  import { formatSet } from '../domain/format';
  import { apresSerie, groupeDe } from '../domain/superset';
  import { fmtReps } from '../lib/num';
  import { frMessage } from '../lib/errors';
  import SetFields from '../components/SetFields.svelte';
  import RestTimer from '../components/RestTimer.svelte';
  import type { DoneSet, SetTarget } from '../lib/types';
  import type { DatedSet } from '../domain/records';

  let { exoId }: { exoId: string } = $props();

  let act = $state<ActiveSession | null>(null);
  let derniere = $state<DatedSet[]>([]);
  let valeurs = $state<SetTarget[]>([]);
  let finRepos = $state<number | null>(null);
  let erreur = $state('');
  let passe = $state<DatedSet[]>([]);
  let info = $state(false);
  let pr = $state<string[]>([]);

  let ex = $derived(act?.template.exercices.find((e) => e.exercice_id === exoId));
  let idx = $derived(act?.template.exercices.findIndex((e) => e.exercice_id === exoId) ?? -1);
  /** Les exercices du superset de celui-ci (un seul s'il n'est pas en superset). */
  let groupe = $derived(act && idx >= 0 ? groupeDe(act.template.exercices, idx).map((i) => act!.template.exercices[i]) : []);
  let allerA = $state<string | null>(null);
  let miennes = $derived((act?.series ?? []).filter((s) => s.exercice_id === exoId));
  let faites = $derived(new Set(miennes.map((s) => s.numero)));
  /** Couleur de chaque série validée, comparée à ce qui était prévu dans la séance. */
  let verdicts = $derived.by(() => {
    const m = new Map<number, Verdict>();
    if (!ex?.exercice) return m;
    for (const d of miennes) {
      const cible = ex.series[d.numero - 1] ?? ex.series.at(-1) ?? { reps: null, poids: null, duree_s: null, distance_m: null };
      m.set(d.numero, compareSet(ex.exercice.type, cible, d));
    }
    return m;
  });

  function init(a: ActiveSession) {
    act = a;
    const e = a.template.exercices.find((x) => x.exercice_id === exoId);
    valeurs = (e?.series ?? []).map((t, k) => {
      const d = a.series.find((s) => s.exercice_id === exoId && s.numero === k + 1);
      return d ? { reps: d.reps, poids: d.poids, duree_s: d.duree_s, distance_m: d.distance_m } : { ...t };
    });
  }

  $effect(() => {
    const id = exoId;
    getActive().then((a) => {
      if (!a) { location.hash = '#/demarrer'; return; }
      init(a);
      if (a.finRepos && a.finRepos > Date.now()) finRepos = a.finRepos;
      setCurrent(id);
      lastPerf(id, a.id).then((d) => (derniere = d)).catch(() => (derniere = []));
      history(id).then((h) => (passe = h.filter((x) => x.seance_id !== a.id))).catch(() => (passe = []));
    });
  });

  async function valider(k: number) {
    if (!ex) return;
    const v = valeurs[k];
    if ((v.poids ?? 0) > 1000 || (v.reps ?? 0) > 1000 || (v.duree_s ?? 0) > 86_400 || (v.distance_m ?? 0) > 500_000) {
      erreur = 'Valeur trop grande : vérifie ta saisie.'; return;
    }
    erreur = '';
    const s: DoneSet = { exercice_id: exoId, numero: k + 1, reps: v.reps, poids: v.poids, duree_s: v.duree_s, distance_m: v.distance_m, note: null };
    const type = ex.exercice!.type;
    const today = new Date().toISOString().slice(0, 10);
    const autres = miennes.filter((d) => d.numero !== s.numero).map((d) => ({ ...d, date: today }));
    const avant = records(type, [...passe, ...autres]);
    try {
      const a = await validateSet(s);
      const battus = beatenLabels(avant, records(type, [...passe, ...autres, { ...s, date: today }]));
      if (battus.length) pr = battus;
      act = a;
      const exos = a.template.exercices;
      const suite = apresSerie(exos, idx, exos.map((e) => a.series.filter((x) => x.exercice_id === e.exercice_id).length), exos.map((e) => e.series.length));
      if (suite.repos && ex.repos_s > 0) repos(Date.now() + ex.repos_s * 1000);
      // Superset : on enchaîne sur l'exercice suivant (après le pop-up PR s'il y en a un).
      if (suite.suivant != null && suite.suivant !== idx) {
        allerA = exos[suite.suivant].exercice_id;
        if (!battus.length) suivre();
      }
    } catch (e) { erreur = frMessage(e); }
  }

  function repos(endAt: number | null) {
    finRepos = endAt;
    setRest(endAt).catch(() => undefined);
  }

  async function plusUne() {
    const a = await addSet(exoId);
    init(a);
  }

  function suivre() {
    const id = allerA;
    allerA = null;
    if (!id) return;
    void setCurrent(id);
    location.hash = `#/en-cours/${id}`;
  }

  const prec = (k: number) => derniere.find((d) => d.numero === k + 1);
  const versListe = () => { setCurrent(null); location.hash = '#/en-cours'; };
</script>

<div class="topbar"><button class="icon" onclick={versListe} aria-label="Retour à la liste">←</button>
  {#if ex?.exercice}<button class="nom" onclick={() => (info = true)}><h1>{ex.exercice.nom} <span class="i" aria-hidden="true">ⓘ</span></h1></button>
  {:else}<h1>Exercice</h1>{/if}</div>

{#if ex}
  {#if groupe.length > 1}
    <p class="superset"><span class="chip">Superset</span>
      {#each groupe as g, j}{#if j > 0}<span class="muted fl">→</span>{/if}<span class={{ ici: g.exercice_id === exoId }}>{g.exercice?.nom}</span>{/each}</p>
  {/if}
  {#if !derniere.length}<p class="muted small" style="margin:0 0 8px">Première fois sur cet exercice</p>{/if}
  <div class="card">
    {#each valeurs as v, k}
      <div class="row serie">
        <span class="n">S{k + 1}</span>
        <span class="col">
          <SetFields type={ex.exercice!.type} value={v} n={k + 1} onchange={(nv) => (valeurs[k] = nv)} />
          {#if ex.series[k]?.reps_max}<span class="prec">Visé {fmtReps(ex.series[k])} reps</span>{/if}
          {#if prec(k)}<span class="prec" data-testid={`prec-${k + 1}`}>Préc. {formatSet(ex.exercice!.type, prec(k)!)}</span>{/if}
        </span>
        <button class={{ valider: true, fait: faites.has(k + 1) }} data-verdict={verdicts.get(k + 1)} onclick={() => valider(k)} aria-label={`Valider S${k + 1}`}>✓</button>
      </div>
    {/each}
    <div class="row" style="margin-top:10px">
      <button class="ghost" onclick={plusUne}>＋ Série</button>
      {#if !finRepos && ex.repos_s > 0}<button class="ghost" onclick={() => repos(Date.now() + ex.repos_s * 1000)}>⏱ Lancer le repos</button>{/if}
    </div>
  </div>
  {#if erreur}<p class="error">{erreur}</p>{/if}

  {#if finRepos}
    <RestTimer endAt={finRepos} onchange={repos} />
  {/if}

  <ExoExtras {exoId} medias={(act?.medias ?? []).filter((m) => m.exercice_id === exoId)} note={act?.notes?.[exoId] ?? ''} />

  <p class="legende muted small"><span class="pt pile"></span>prévu <span class="pt mieux"></span>mieux <span class="pt moins"></span>moins <span class="pt zero"></span>0</p>

  <button class="block" onclick={versListe}>{faites.size >= valeurs.length ? 'Exercice suivant' : 'Passer / autre exercice'}</button>
{/if}

{#if info && ex?.exercice}<ExoInfo ex={ex.exercice} onclose={() => (info = false)} />{/if}
{#if pr.length}<PrPopup labels={pr} onclose={() => { pr = []; suivre(); }} />{/if}

<style>
  .serie { padding: 6px 0; }
  .superset { margin: 0 0 10px; font-size: 14px; line-height: 1.6; }
  .superset .chip { background: var(--accent2); color: var(--accent2-text); margin-right: 6px; }
  .superset .ici { font-weight: 700; color: var(--accent); }
  .superset .fl { margin: 0 6px; }
  .n { width: 28px; color: var(--muted); }
  .col { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .prec { font-size: 12px; color: var(--muted); padding-left: 4px; }
  .valider { width: 48px; height: 44px; padding: 0; background: var(--surface-2); color: var(--muted); font-size: 20px; }
  .valider.fait { background: var(--ok); color: #fff; }
  .valider[data-verdict='mieux'] { background: var(--mieux); color: #1E2025; }
  .valider[data-verdict='moins'] { background: var(--moins); color: #fff; }
  .valider[data-verdict='zero'] { background: var(--zero); color: #fff; }
  .nom { all: unset; cursor: pointer; flex: 1; min-width: 0; }
  .nom h1 { margin: 0; }
  .i { font-size: .6em; color: var(--muted); vertical-align: middle; }
  .legende { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; margin: 4px 2px 12px; }
  .pt { width: 10px; height: 10px; border-radius: 50%; display: inline-block; margin-left: 6px; }
  .pt.pile { background: var(--ok); } .pt.mieux { background: var(--mieux); } .pt.moins { background: var(--moins); } .pt.zero { background: var(--zero); }
</style>
