<script lang="ts">
  // La base d'aliments parcourue par catégorie.
  import type { Snippet } from 'svelte';
  import { listParCategorie } from '../data/nutrition';
  import { CATEGORIES } from '../domain/aliments';
  import { frMessage } from '../lib/errors';
  import type { MonAliment } from '../lib/types';

  let { ligne }: { ligne: Snippet<[MonAliment]> } = $props();
  let categorie = $state<string | null>(null);
  let liste = $state<MonAliment[]>([]);
  let erreur = $state('');

  async function ouvrir(c: string) {
    categorie = c; liste = []; erreur = '';
    try { const r = await listParCategorie(c); if (categorie === c) liste = r; } catch (e) { erreur = frMessage(e); }
  }
</script>

{#if erreur}<p class="error">{erreur}</p>{/if}
{#if categorie}
  <div class="row entete">
    <button class="ghost retour" onclick={() => (categorie = null)}>Catégories</button>
    <strong>{categorie}</strong>
  </div>
  {#each liste as a (a.id)}{@render ligne(a)}{/each}
{:else}
  <div class="grille">
    {#each CATEGORIES as c (c)}<button class="ghost cat" onclick={() => ouvrir(c)}>{c}</button>{/each}
  </div>
{/if}

<style>
  .grille { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .cat { padding: 14px 10px; font-size: 14px; text-align: left; justify-content: flex-start; }
  .entete { gap: 10px; align-items: center; margin-bottom: 10px; }
  .retour { padding: 6px 12px; font-size: 13px; }
  .retour::before { content: '‹ '; }
</style>
