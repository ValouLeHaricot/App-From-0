<script lang="ts">
  import { searchExercises, createExercise } from '../data/exercises';
  import { listFavoriteIds, listFavorites, setFavorite } from '../data/favorites';
  import ExoImage from '../components/ExoImage.svelte';
  import { MUSCLES_FR, TYPES_LABEL } from '../lib/labels';
  import { frMessage } from '../lib/errors';
  import type { Exercise, ExerciseType } from '../lib/types';

  let { onpick, onclose, titre = 'Choisir un exercice' }: { onpick: (e: Exercise) => void; onclose?: () => void; titre?: string } = $props();

  let q = $state('');
  let muscle = $state<string | undefined>(undefined);
  let favorisSeuls = $state(false);
  let favoris = $state(new Set<string>());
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
      const r = favorisSeuls ? filtrer(await listFavorites()) : await searchExercises(q, muscle);
      if (n === seq) { resultats = r; erreur = ''; }
    } catch (e) { if (n === seq) erreur = frMessage(e); }
  }

  const sansAccent = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function filtrer(l: Exercise[]) {
    const t = sansAccent(q.trim());
    return l.filter((e) => (!t || sansAccent(e.nom).includes(t)) && (!muscle || e.muscles.includes(muscle)));
  }

  $effect(() => { listFavoriteIds().then((f) => (favoris = f)).catch(() => undefined); });

  async function basculer(e: Exercise) {
    const on = !favoris.has(e.id);
    const f = new Set(favoris); if (on) f.add(e.id); else f.delete(e.id);
    favoris = f;
    try { await setFavorite(e.id, on); } catch (err) { erreur = frMessage(err); }
  }

  $effect(() => {
    void q; void muscle; void favorisSeuls;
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
  <h1>{creation ? 'Mon exercice' : titre}</h1>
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
    <button class={{ on: favorisSeuls }} onclick={() => (favorisSeuls = !favorisSeuls)}>★ Favoris</button>
    <button class={{ on: !muscle }} onclick={() => (muscle = undefined)}>Tous</button>
    {#each MUSCLES_FR as m}<button class={{ on: muscle === m }} onclick={() => (muscle = muscle === m ? undefined : m)}>{m}</button>{/each}
  </div>
  <button class="ghost block" onclick={() => (creation = true)}>Créer mon exercice</button>
  {#if erreur}<p class="error" role="alert">{erreur}</p>{/if}
  <div class="card">
    {#each resultats as e (e.id)}
      <div class="item">
        <button class="pick" onclick={() => onpick(e)}>
          <ExoImage src={e.image_url} nom={e.nom} />
          <span class="txt"><strong>{e.nom}</strong>{#if e.createur} <span class="chip">Perso</span>{/if}<br />
            <span class="muted small">{e.muscles.join(', ')}{e.materiel ? ' · ' + e.materiel : ''}</span></span>
        </button>
        <button class={{ star: true, on: favoris.has(e.id) }} onclick={() => basculer(e)}
          aria-label={favoris.has(e.id) ? `Retirer ${e.nom} des favoris` : `Ajouter ${e.nom} aux favoris`}>{favoris.has(e.id) ? '★' : '☆'}</button>
      </div>
    {:else}
      <p class="muted center">{favorisSeuls ? 'Pas encore de favori : touche ☆ sur un exercice.' : 'Aucun exercice trouvé.'}</p>
    {/each}
  </div>
{/if}

<style>
  .scroll { flex-wrap: nowrap; overflow-x: auto; margin: 10px 0; padding-bottom: 4px; }
  .scroll button { flex: none; }
  .item { display: flex; align-items: center; gap: 6px; border-bottom: 1px solid var(--border); }
  .pick { flex: 1; min-width: 0; background: none; color: var(--text); display: flex; align-items: center; justify-content: flex-start; gap: 12px; text-align: left;
    padding: 8px 0; border-radius: 0; font-weight: normal; }
  .txt { min-width: 0; }
  .star { background: none; color: var(--muted); font-size: 22px; padding: 6px 8px; }
  .star.on { color: #F5B301; }
  .item:last-child { border-bottom: 0; }
</style>
