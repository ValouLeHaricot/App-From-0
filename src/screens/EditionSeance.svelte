<script lang="ts">
  import { getTemplate, saveTemplate, deleteTemplate } from '../data/templates';
  import { frMessage } from '../lib/errors';
  import { parseNum } from '../lib/num';
  import { TYPES_LABEL, EMOJIS } from '../lib/labels';
  import ChoixExercice from './ChoixExercice.svelte';
  import SetFields from '../components/SetFields.svelte';
  import ExoImage from '../components/ExoImage.svelte';
  import ExoInfo from '../components/ExoInfo.svelte';
  import type { Exercise, SetTarget, TemplateExercise } from '../lib/types';

  let { id }: { id: string } = $props();
  const vide = (): SetTarget => ({ reps: null, poids: null, duree_s: null, distance_m: null });

  let nom = $state('');
  let emoji = $state<string | null>(null);
  let tid = $state('');
  let exos = $state<(TemplateExercise & { exercice: Exercise; memes: boolean; plage: boolean })[]>([]);
  let choix = $state(false);
  let erreur = $state('');
  let envoi = $state(false);
  let info = $state<Exercise | null>(null);

  $effect(() => {
    if (id && id !== 'nouvelle') {
      getTemplate(id).then((t) => {
        tid = t.id; nom = t.nom; emoji = t.emoji ?? null;
        exos = t.exercices.map((e) => ({ ...e, exercice: e.exercice!, memes: false, plage: e.series.some((x) => x.reps_max != null) }));
      }).catch((e) => (erreur = frMessage(e)));
    }
  });

  function ajouter(e: Exercise) {
    exos.push({ exercice_id: e.id, ordre: exos.length, repos_s: 90, series: [vide(), vide(), vide()], exercice: e, memes: false, plage: false, lie: false });
    choix = false;
  }

  function ajouterSerie(i: number) {
    const s = exos[i].series;
    exos[i].series = [...s, { ...(s.at(-1) ?? vide()) }];
  }

  function retirerSerie(i: number, k: number) {
    if (exos[i].series.length > 1) exos[i].series = exos[i].series.filter((_, j) => j !== k);
  }

  function setSerie(i: number, k: number, v: SetTarget) {
    if (exos[i].memes && k === 0) exos[i].series = exos[i].series.map(() => ({ ...v }));
    else exos[i].series[k] = v;
  }

  /** Sans fourchette, on efface le haut de fourchette des séries. */
  function basculerPlage(i: number) {
    exos[i].plage = !exos[i].plage;
    if (!exos[i].plage) exos[i].series = exos[i].series.map(({ reps_max: _r, ...x }) => x);
  }

  function bouger(i: number, d: number) {
    const j = i + d;
    if (j < 0 || j >= exos.length) return;
    [exos[i], exos[j]] = [exos[j], exos[i]];
  }

  async function enregistrer() {
    erreur = '';
    if (!nom.trim()) { erreur = 'Donne un nom à la séance.'; return; }
    envoi = true;
    try {
      await saveTemplate({ id: tid, nom: nom.trim(), emoji,
        exercices: exos.map((e, i) => ({ exercice_id: e.exercice_id, ordre: i, repos_s: e.repos_s, lie: i < exos.length - 1 && !!e.lie,
          series: e.series.map(({ reps_max, ...s }) => (e.plage && reps_max != null ? { ...s, reps_max } : s)) })) });
      location.hash = '#/seances';
    } catch (e) { erreur = frMessage(e); }
    finally { envoi = false; }
  }

  async function supprimer() {
    if (!tid || !confirm('Supprimer cette séance ?')) return;
    try { await deleteTemplate(tid); location.hash = '#/seances'; } catch (e) { erreur = frMessage(e); }
  }
</script>

{#if choix}
  <ChoixExercice onpick={ajouter} onclose={() => (choix = false)} />
{:else}
  <div class="topbar"><button class="icon" onclick={() => history.back()} aria-label="Retour">←</button>
    <h1>{tid ? 'Modifier la séance' : 'Nouvelle séance'}</h1></div>
  <div class="field"><label for="es-nom">Nom de la séance</label>
    <input id="es-nom" placeholder="Ex. Séance 1 : Pecs-Épaules" bind:value={nom} /></div>
  <div class="field"><span class="lbl">Emoji (dans le calendrier)</span>
    <div class="emojis">
      {#each EMOJIS as em}
        <button class={{ em: true, on: emoji === em }} aria-label={`Emoji ${em}`} aria-pressed={emoji === em}
          onclick={() => (emoji = emoji === em ? null : em)}>{em}</button>
      {/each}
    </div></div>

  {#each exos as e, i (e.exercice_id + '-' + i)}
    {#if i > 0 && exos[i - 1].lie}<div class="lien" aria-hidden="true"></div>{/if}
    <div class={{ card: true, 'dans-superset': (i > 0 && exos[i - 1].lie) || (e.lie && i < exos.length - 1) }}>
      {#if (e.lie && i < exos.length - 1) && !(i > 0 && exos[i - 1].lie)}<span class="chip ss">Superset</span>{/if}
      <div class="row between">
        <span class="g"><ExoImage src={e.exercice.image_url} nom={e.exercice.nom} /><button class="nomexo" onclick={() => (info = e.exercice)} aria-label={`Description de ${e.exercice.nom}`}><strong>{e.exercice.nom}</strong> <span class="muted" aria-hidden="true">ⓘ</span></button></span>
        <span class="row">
          <button class="icon" onclick={() => bouger(i, -1)} aria-label="Monter">↑</button>
          <button class="icon" onclick={() => bouger(i, 1)} aria-label="Descendre">↓</button>
          <button class="icon" onclick={() => exos.splice(i, 1)} aria-label="Retirer">✕</button>
        </span>
      </div>
      <p class="muted small">{TYPES_LABEL[e.exercice.type]}</p>
      <div class="field repos"><label for={`es-r-${i}`}>Repos (s)</label>
        <input id={`es-r-${i}`} inputmode="numeric" value={e.repos_s} oninput={(ev) => (e.repos_s = parseNum(ev.currentTarget.value) ?? 0)} /></div>
      <label class="check"><input type="checkbox" bind:checked={e.memes} /> Même valeur pour toutes les séries</label>
      {#if e.exercice.type === 'reps_poids' || e.exercice.type === 'poids_du_corps'}
        <label class="check"><input type="checkbox" checked={e.plage} onchange={() => basculerPlage(i)} /> Fourchette de reps (ex. 8 à 12)</label>
      {/if}
      {#each e.series as s, k}
        <div class="row serie"><span class="muted">S{k + 1}</span>
          <SetFields type={e.exercice.type} value={s} n={k + 1} plage={e.plage} onchange={(v) => setSerie(i, k, v)} />
          {#if e.series.length > 1}
            <button class="icon moins" onclick={() => retirerSerie(i, k)} aria-label={`Supprimer S${k + 1}`}>−</button>
          {:else}<span class="moins"></span>{/if}</div>
      {/each}
      <button class="ghost plus" onclick={() => ajouterSerie(i)} aria-label="Ajouter une série">＋ Série</button>
      {#if i < exos.length - 1}
        <button class={{ link: true, lier: true, on: !!e.lie }} aria-pressed={!!e.lie} onclick={() => (e.lie = !e.lie)}>
          🔗 {e.lie ? 'En superset avec l\'exercice suivant' : 'Superset avec l\'exercice suivant'}</button>
      {/if}
    </div>
  {/each}

  <button class="ghost block" onclick={() => (choix = true)}>Ajouter un exercice</button>
  {#if erreur}<p class="error" role="alert">{erreur}</p>{/if}
  <div class="stack" style="margin-top:12px">
    <button class="block" onclick={enregistrer} disabled={envoi}>Enregistrer la séance</button>
    {#if tid}<button class="link block" onclick={supprimer}>Supprimer la séance</button>{/if}
  </div>
{/if}

{#if info}<ExoInfo ex={info} onclose={() => (info = null)} />{/if}

<style>
  .nomexo { all: unset; cursor: pointer; }
  .check { display: flex; gap: 8px; align-items: center; color: var(--text); margin: 4px 0 8px; }
  .check input { width: auto; }
  .serie { margin-top: 6px; }
  .g { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .serie > span:first-child { width: 28px; }
  .moins { width: 36px; flex: none; }
  .plus { margin-top: 8px; width: 100%; }
  .repos { max-width: 140px; }
  .lier { display: block; width: 100%; margin-top: 6px; font-size: 14px; }
  .lier.on { color: var(--accent2); }
  .dans-superset { border-left: 3px solid var(--accent2); }
  .lien { width: 3px; height: 12px; margin: -12px 0 0 22px; background: var(--accent2); }
  .ss { margin-bottom: 6px; background: var(--accent2); color: var(--accent2-text); }
  .lbl { display: block; font-size: 14px; color: var(--muted); margin-bottom: 4px; }
  .emojis { display: flex; flex-wrap: wrap; gap: 6px; }
  .em { width: 40px; height: 40px; padding: 0; font-size: 20px; background: var(--surface-2); color: var(--text); border-radius: 12px; border: 2px solid transparent; }
  .em.on { border-color: var(--accent); background: var(--accent-soft); }
</style>
