<script lang="ts">
  // Un exercice de la séance en cours : ses séries (reps et kg), la dernière perf, les commentaires et médias.
  // Dans un superset, tous les exercices du tour sont sur la même page : celui à faire est mis en avant.
  import { validateSet, addSet, type ActiveSession } from '../../offline/active';
  import { lastPerf, history } from '../../offline/cache';
  import { records } from '../../domain/records';
  import { compareSet, beatenLabels, type Verdict } from '../../domain/compare';
  import { formatSet } from '../../domain/format';
  import { fmtReps } from '../../lib/num';
  import { frMessage } from '../../lib/errors';
  import SetFields from '../SetFields.svelte';
  import ExoExtras from '../ExoExtras.svelte';
  import type { DoneSet, SetTarget, TemplateExercise } from '../../lib/types';
  import type { DatedSet } from '../../domain/records';

  let { act, ex, actif = true, titre = false, oninfo, onactiver, onvalide, onplus }: {
    act: ActiveSession; ex: TemplateExercise; actif?: boolean; titre?: boolean;
    oninfo: () => void; onactiver?: () => void;
    onvalide: (a: ActiveSession, battus: string[]) => void; onplus: (a: ActiveSession) => void;
  } = $props();

  const exoId = $derived(ex.exercice_id);
  let derniere = $state<DatedSet[]>([]);
  let passe = $state<DatedSet[]>([]);
  let valeurs = $state<SetTarget[]>([]);
  let erreur = $state('');
  let initPour = '';

  let miennes = $derived(act.series.filter((s) => s.exercice_id === exoId));
  let faites = $derived(new Set(miennes.map((s) => s.numero)));
  let verdicts = $derived.by(() => {
    const m = new Map<number, Verdict>();
    if (!ex.exercice) return m;
    for (const d of miennes) {
      const cible = ex.series[d.numero - 1] ?? ex.series.at(-1) ?? { reps: null, poids: null, duree_s: null, distance_m: null };
      m.set(d.numero, compareSet(ex.exercice.type, cible, d));
    }
    return m;
  });

  function remplir(a: ActiveSession, e: TemplateExercise) {
    valeurs = e.series.map((t, k) => {
      const d = a.series.find((s) => s.exercice_id === e.exercice_id && s.numero === k + 1);
      return d ? { reps: d.reps, poids: d.poids, duree_s: d.duree_s, distance_m: d.distance_m } : { ...t };
    });
  }

  // Les valeurs tapées ne sont remplies qu'une fois par exercice : valider dans l'autre bloc ne les efface pas.
  $effect(() => {
    const id = exoId;
    if (initPour === id) return;
    initPour = id;
    remplir(act, ex);
    lastPerf(id, act.id).then((d) => (derniere = d)).catch(() => (derniere = []));
    history(id).then((h) => (passe = h.filter((x) => x.seance_id !== act.id))).catch(() => (passe = []));
  });

  async function valider(k: number) {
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
      onvalide(a, beatenLabels(avant, records(type, [...passe, ...autres, { ...s, date: today }])));
    } catch (e) { erreur = frMessage(e); }
  }

  async function plusUne() {
    const a = await addSet(exoId);
    const e = a.template.exercices.find((x) => x.exercice_id === exoId);
    if (e) valeurs = [...valeurs, { ...(e.series.at(-1) ?? { reps: null, poids: null, duree_s: null, distance_m: null }) }];
    onplus(a);
  }

  const prec = (k: number) => derniere.find((d) => d.numero === k + 1);
</script>

<section class={{ bloc: true, actif, groupe: titre }} aria-label={ex.exercice?.nom ?? 'Exercice'} aria-current={titre && actif ? 'step' : undefined}
  data-exo={exoId} onfocusin={() => { if (!actif) onactiver?.(); }}>
  {#if titre}
    <button class="nom" onclick={oninfo}><h2>{ex.exercice?.nom} <span class="i" aria-hidden="true">ⓘ</span></h2></button>
  {/if}
  {#if !derniere.length}<p class="muted small" style="margin:0 0 8px">Première fois sur cet exercice</p>{/if}
  <div class="card">
    {#each valeurs as v, k}
      <div class="row serie">
        <span class="n">S{k + 1}</span>
        <span class="col">
          <SetFields type={ex.exercice!.type} value={v} n={k + 1} unites onchange={(nv) => (valeurs[k] = nv)} />
          {#if ex.series[k]?.reps_max}<span class="prec">Visé {fmtReps(ex.series[k])} reps</span>{/if}
          {#if prec(k)}<span class="prec" data-testid={`prec-${exoId}-${k + 1}`}>Préc. {formatSet(ex.exercice!.type, prec(k)!)}</span>{/if}
        </span>
        <button class={{ valider: true, fait: faites.has(k + 1) }} data-verdict={verdicts.get(k + 1)} onclick={() => valider(k)} aria-label={`Valider S${k + 1}`}>✓</button>
      </div>
    {/each}
    <div class="row" style="margin-top:10px"><button class="ghost" onclick={plusUne}>＋ Série</button></div>
  </div>
  {#if erreur}<p class="error">{erreur}</p>{/if}
  <ExoExtras {exoId} medias={(act.medias ?? []).filter((m) => m.exercice_id === exoId)} note={act.notes?.[exoId] ?? ''} />
</section>

<style>
  .bloc { scroll-margin-top: 80px; }
  .bloc.groupe { border-radius: 18px; padding: 10px 10px 2px; margin-bottom: 12px; transition: background .25s, opacity .25s; opacity: .62; }
  .bloc.groupe.actif { opacity: 1; background: color-mix(in srgb, var(--accent) 30%, transparent); box-shadow: inset 0 0 0 2px var(--accent); }
  .nom { all: unset; cursor: pointer; display: block; margin: 0 0 6px 4px; }
  .nom h2 { margin: 0; }
  .i { font-size: .6em; color: var(--muted); vertical-align: middle; }
  .serie { padding: 6px 0; }
  .n { width: 28px; color: var(--muted); }
  .col { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .prec { font-size: 12px; color: var(--muted); padding-left: 4px; }
  .valider { width: 48px; height: 44px; padding: 0; background: var(--surface-2); color: var(--muted); font-size: 20px; }
  .valider.fait { background: var(--ok); color: #fff; }
  .valider[data-verdict='mieux'] { background: var(--mieux); color: #1E2025; }
  .valider[data-verdict='moins'] { background: var(--moins); color: #fff; }
  .valider[data-verdict='zero'] { background: var(--zero); color: #fff; }
</style>
