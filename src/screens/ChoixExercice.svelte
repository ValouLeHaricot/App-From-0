<script lang="ts">
  import { searchExercises, createExercise } from '../data/exercises';
  import { MUSCLES_FR, TYPES_LABEL } from '../lib/labels';
  import { frMessage } from '../lib/errors';
  import type { Exercise, ExerciseType } from '../lib/types';

  let { onpick, onclose }: { onpick: (e: Exercise) => void; onclose?: () => void } = $props();

  let q = $state('');
  let muscle = $state<string | undefined>(undefined);
  let resultats = $state<Exercise[]>([]);
  let erreur = $state('');
  let creation = $state(false);
  let nom = $state('');
  let description = $state('');
  let muscleNouveau = $state('');
  let type = $state<ExerciseType>('reps_poids');
  let timer: ReturnType<typeof setTimeout> | undefined;
  let seq = 0;

  async function chercher() {
    const n = ++seq;
    try {
      const r = await searchExercises(q, muscle);
      if (n === seq) { resultats = r; erreur = ''; }
    } catch (e) { if (n === seq) erreur = frMessage(e); }
  }

  $effect(() => {
    void q; void muscle;
    clearTimeout(timer);
    timer = setTimeout(chercher, 200);
    return () => clearTimeout(timer);
  });

  async function enregistrer() {
    erreur = '';
    if (!nom.trim()) { erreur = "Donne un nom à l'exercice."; return; }
    try {
      const e = await createExercise({ nom: nom.trim(), description: description.trim(), type,
        muscles: muscleNouveau ? [muscleNouveau] : [], materiel: null });
      onpick(e);
    } catch (e) { erreur = frMessage(e); }
  }
</script>

<div class="topbar">
  {#if onclose}<button class="icon" onclick={onclose} aria-label="Fermer">✕</button>{/if}
  <h1>{creation ? 'Mon exercice' : 'Choisir un exercice'}</h1>
</div>

{#if creation}
  <div class="card">
    <div class="field"><label for="ce-nom">Nom</label><input id="ce-nom" bind:value={nom} /></div>
    <div class="field"><label for="ce-desc">Description</label><textarea id="ce-desc" rows="2" bind:value={description}></textarea></div>
    <div class="field"><label for="ce-muscle">Muscle</label>
      <select id="ce-muscle" bind:value={muscleNouveau}><option value="">—</option>
        {#each MUSCLES_FR as m}<option value={m}>{m}</option>{/each}</select></div>
    <div class="field"><label for="ce-type">Type</label>
      <select id="ce-type" bind:value={type}>
        {#each Object.entries(TYPES_LABEL) as [v, l]}<option value={v}>{l}</option>{/each}</select></div>
    {#if erreur}<p class="error" role="alert">{erreur}</p>{/if}
    <div class="row"><button class="ghost" onclick={() => (creation = false)}>Annuler</button>
      <button onclick={enregistrer}>Enregistrer</button></div>
  </div>
{:else}
  <input placeholder="Rechercher un exercice" bind:value={q} />
  <div class="chips scroll">
    <button class={{ on: !muscle }} onclick={() => (muscle = undefined)}>Tous</button>
    {#each MUSCLES_FR as m}<button class={{ on: muscle === m }} onclick={() => (muscle = m)}>{m}</button>{/each}
  </div>
  <button class="ghost block" onclick={() => (creation = true)}>Créer mon exercice</button>
  {#if erreur}<p class="error" role="alert">{erreur}</p>{/if}
  <div class="card">
    {#each resultats as e (e.id)}
      <button class="item" onclick={() => onpick(e)}>
        <span><strong>{e.nom}</strong>{#if e.createur} <span class="chip">Perso</span>{/if}<br />
          <span class="muted small">{e.muscles.join(', ')}{e.materiel ? ' · ' + e.materiel : ''}</span></span>
        <span class="muted">＋</span>
      </button>
    {:else}
      <p class="muted center">Aucun exercice trouvé.</p>
    {/each}
  </div>
{/if}

<style>
  .scroll { flex-wrap: nowrap; overflow-x: auto; margin: 10px 0; padding-bottom: 4px; }
  .scroll button { flex: none; }
  .item { width: 100%; background: none; color: var(--text); display: flex; justify-content: space-between; text-align: left;
    padding: 10px 0; border-radius: 0; border-bottom: 1px solid var(--border); font-weight: normal; }
  .item:last-child { border-bottom: 0; }
</style>
