<script lang="ts">
  // Fiche d'un nouvel aliment (saisie manuelle, ou produit scanné inconnu quand `code` est donné).
  import { createAliment } from '../data/nutrition';
  import { parseNum } from '../lib/num';
  import { frMessage } from '../lib/errors';
  import type { Aliment } from '../lib/types';

  let { code = null, nom = '', oncree, onannule }: { code?: string | null; nom?: string; oncree: (a: Aliment) => void; onannule: () => void } = $props();
  let f = $state({ nom: '', marque: '', kcal: '', proteines: '', glucides: '', lipides: '' });
  $effect(() => { f.nom = nom; });
  let erreur = $state('');
  let envoi = $state(false);

  async function valider() {
    const kcal = parseNum(f.kcal);
    const val = (s: string) => parseNum(s) ?? 0;
    if (!f.nom.trim()) { erreur = 'Donne un nom à l’aliment.'; return; }
    if (kcal == null || kcal < 0 || kcal > 950) { erreur = 'Indique les kcal pour 100 g.'; return; }
    const m = { proteines: val(f.proteines), glucides: val(f.glucides), lipides: val(f.lipides) };
    if (Object.values(m).some((x) => x < 0 || x > 100)) { erreur = 'Les macros se donnent en grammes pour 100 g (0 à 100).'; return; }
    envoi = true; erreur = '';
    try { oncree(await createAliment({ nom: f.nom.trim(), marque: f.marque.trim() || null, code, kcal, ...m })); }
    catch (e) { erreur = frMessage(e); }
    envoi = false;
  }
</script>

<section class="card stack">
  {#if code}<p class="small" style="margin:0">Produit inconnu ({code}) : complète la fiche avec l'emballage.</p>{/if}
  {#if erreur}<p class="error">{erreur}</p>{/if}
  <label class="champ"><span class="muted small">Nom</span><input aria-label="Nom" maxlength="200" bind:value={f.nom} /></label>
  <label class="champ"><span class="muted small">Marque</span><input aria-label="Marque" maxlength="100" bind:value={f.marque} /></label>
  <div class="grid2">
    <label class="champ"><span class="muted small">Kcal / 100 g</span><input inputmode="decimal" aria-label="Kcal pour 100 g" bind:value={f.kcal} /></label>
    <label class="champ"><span class="muted small">Protéines / 100 g</span><input inputmode="decimal" aria-label="Protéines pour 100 g" bind:value={f.proteines} /></label>
    <label class="champ"><span class="muted small">Glucides / 100 g</span><input inputmode="decimal" aria-label="Glucides pour 100 g" bind:value={f.glucides} /></label>
    <label class="champ"><span class="muted small">Lipides / 100 g</span><input inputmode="decimal" aria-label="Lipides pour 100 g" bind:value={f.lipides} /></label>
  </div>
  <div class="row">
    <button class="block" onclick={valider} disabled={envoi}>Créer</button>
    <button class="ghost" onclick={onannule}>Annuler</button>
  </div>
</section>

<style>
  .champ { display: flex; flex-direction: column; gap: 2px; margin-top: 10px; }
</style>
