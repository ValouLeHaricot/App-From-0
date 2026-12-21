<script lang="ts">
  import { retour, apresPublication } from '../lib/nav';
  import { getRecette, saveRecette, uploadPhotoRecette } from '../data/recettes';
  import { parPortion } from '../domain/nutrition';
  import { recadrer } from '../lib/recadrer';
  import { parseNum } from '../lib/num';
  import { ent } from '../lib/fmt';
  import { frMessage } from '../lib/errors';
  import ChoixAliment from '../components/ChoixAliment.svelte';
  import type { Ingredient } from '../lib/types';

  let { id }: { id?: string } = $props();
  let nom = $state('');
  let portions = $state('1');
  let temps = $state('');
  let etapes = $state('');
  let partagee = $state(false);
  let photo = $state<string | null>(null);
  let ingredients = $state<Ingredient[]>([]);
  let choix = $state(false);
  let erreur = $state('');
  let envoi = $state(false);

  $effect(() => {
    if (!id) return;
    getRecette(id).then(({ recette: r }) => {
      nom = r.nom; portions = String(r.portions); temps = r.temps_min ? String(r.temps_min) : '';
      etapes = r.etapes; partagee = r.partagee; photo = r.photo_url; ingredients = r.ingredients;
    }).catch((e) => (erreur = frMessage(e)));
  });

  let n = $derived(Math.max(1, Math.round(parseNum(portions) ?? 1)));
  let p = $derived(parPortion(ingredients, n));

  async function choisirPhoto(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    envoi = true; erreur = '';
    try { const c = await recadrer(f); if (c) photo = await uploadPhotoRecette(c); } catch (x) { erreur = frMessage(x); }
    envoi = false;
  }

  async function enregistrer() {
    erreur = '';
    if (!nom.trim()) { erreur = 'Donne un nom à la recette.'; return; }
    const t = temps.trim() ? parseNum(temps) : null;
    if (t != null && (t < 0 || t > 1440)) { erreur = 'Indique un temps en minutes.'; return; }
    envoi = true;
    try {
      const rid = await saveRecette({ id, nom: nom.trim(), portions: Math.min(50, n), temps_min: t == null ? null : Math.round(t), etapes: etapes.trim(), partagee, photo_url: photo, ingredients });
      apresPublication(`#/recettes/${rid}`);
    } catch (x) { erreur = frMessage(x); }
    envoi = false;
  }
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button><h1>{id ? 'Modifier' : 'Nouvelle recette'}</h1></div>
{#if erreur}<p class="error">{erreur}</p>{/if}

{#if choix}
  <ChoixAliment bouton="Ajouter à la recette" onajout={async (a, grammes, v) => {
    ingredients = [...ingredients, { aliment_id: a.id, nom: a.nom, grammes, ...v }];
    choix = false;
  }} />
  <button class="ghost block" onclick={() => (choix = false)}>Fermer</button>
{:else}
  <section class="card stack">
    <label class="photo">
      {#if photo}<img src={photo} alt={nom || "Recette"} />{:else}<span>{envoi ? '…' : '📷 Photo'}</span>{/if}
      <input type="file" accept="image/*" aria-label="Photo de la recette" onchange={choisirPhoto} />
    </label>
    <label class="champ"><span class="muted small">Nom</span><input aria-label="Nom de la recette" maxlength="120" bind:value={nom} /></label>
    <div class="grid2">
      <label class="champ"><span class="muted small">Portions</span><input inputmode="numeric" aria-label="Portions" bind:value={portions} /></label>
      <label class="champ"><span class="muted small">Temps (min)</span><input inputmode="numeric" aria-label="Temps (min)" bind:value={temps} /></label>
    </div>
  </section>

  <h2>Ingrédients</h2>
  <section class="card">
    {#each ingredients as i, k (k)}
      <div class="row between ing">
        <span class="nom">{i.nom}</span>
        <span class="row droite"><span class="muted small">{ent(i.grammes)} g · {ent(i.kcal)} kcal</span>
          <button class="icon x" onclick={() => (ingredients = ingredients.filter((_, j) => j !== k))} aria-label={`Retirer ${i.nom}`}>✕</button></span>
      </div>
    {/each}
    <button class="ghost block ajout" onclick={() => (choix = true)} aria-label="Ajouter un ingrédient">＋ Ingrédient</button>
    {#if ingredients.length}<p class="muted small total">Par portion : {ent(p.kcal)} kcal · P {ent(p.proteines)} g · G {ent(p.glucides)} g · L {ent(p.lipides)} g</p>{/if}
  </section>

  <h2>Étapes</h2>
  <textarea rows="6" maxlength="5000" aria-label="Étapes" placeholder="Une étape par ligne" bind:value={etapes}></textarea>

  <button class={{ ghost: !partagee, block: true, publier: true }} aria-pressed={partagee} onclick={() => (partagee = !partagee)}>
    {partagee ? '✓ Publiée dans le fil' : 'Publier dans le fil'}</button>
  <button class="block" onclick={enregistrer} disabled={envoi}>Enregistrer</button>
{/if}

<style>
  .photo { position: relative; display: grid; place-items: center; aspect-ratio: 4 / 3; border-radius: 14px; overflow: hidden;
    background: var(--surface-2); border: 2px dashed var(--border); color: var(--muted); font-size: 18px; cursor: pointer; }
  .photo img { width: 100%; height: 100%; object-fit: cover; }
  .photo input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
  .champ { display: flex; flex-direction: column; gap: 2px; }
  .ing { padding: 6px 0; border-bottom: 1px solid var(--border); gap: 8px; }
  .nom { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .droite { gap: 6px; flex: none; }
  .x { padding: 4px 8px; font-size: 12px; }
  .ajout { margin-top: 10px; }
  .total { margin: 10px 0 0; }
  textarea { width: 100%; resize: vertical; }
  .publier { margin: 12px 0 10px; }
</style>
