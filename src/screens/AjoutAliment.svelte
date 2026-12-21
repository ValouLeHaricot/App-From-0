<script lang="ts">
  import { searchAliments, addRepas, createAliment, alimentParCode } from '../data/nutrition';
  import Scanner from '../components/Scanner.svelte';
  import { MOMENTS, pourGrammes, type Moment } from '../domain/nutrition';
  import { parseNum } from '../lib/num';
  import { ent } from '../lib/fmt';
  import { frMessage } from '../lib/errors';
  import type { Aliment } from '../lib/types';

  let { moment, jour }: { moment: string; jour: string } = $props();
  let nomMoment = $derived(MOMENTS.find((m) => m.cle === moment)?.nom ?? 'Repas');

  let q = $state('');
  let resultats = $state<Aliment[]>([]);
  let choisi = $state<Aliment | null>(null);
  let grammes = $state('100');
  let creer = $state(false);
  let nouveau = $state({ nom: '', marque: '', kcal: '', proteines: '', glucides: '', lipides: '' });
  let erreur = $state('');
  let envoi = $state(false);
  let minuterie: ReturnType<typeof setTimeout> | undefined;
  let scan = $state(false);
  let code = $state<string | null>(null);
  let inconnu = $state(false);
  let recherche = $state(false);

  async function scanne(c: string) {
    scan = false; erreur = ''; recherche = true;
    try {
      const a = await alimentParCode(c);
      if (a) choisir(a);
      else { code = c; inconnu = true; creer = true; nouveau = { nom: '', marque: '', kcal: '', proteines: '', glucides: '', lipides: '' }; }
    } catch (e) { erreur = frMessage(e); }
    recherche = false;
  }

  function chercher() {
    clearTimeout(minuterie);
    const t = q;
    if (t.trim().length < 2) { resultats = []; return; }
    minuterie = setTimeout(() => {
      searchAliments(t).then((r) => { if (t === q) resultats = r; }).catch((e) => (erreur = frMessage(e)));
    }, 250);
  }

  let g = $derived(parseNum(grammes));
  let apercu = $derived(choisi && g && g > 0 ? pourGrammes(choisi, g) : null);

  function choisir(a: Aliment) { choisi = a; grammes = '100'; creer = false; }

  async function ajouter() {
    if (!choisi || !apercu || !g || g > 5000) { erreur = 'Indique une quantité valide.'; return; }
    envoi = true; erreur = '';
    try {
      await addRepas({ jour, moment: moment as Moment, aliment_id: choisi.id, nom: choisi.nom, grammes: g, ...apercu });
      location.hash = `#/alimentation/${jour}`;
    } catch (e) { erreur = frMessage(e); }
    envoi = false;
  }

  async function valider() {
    const kcal = parseNum(nouveau.kcal);
    const val = (s: string) => parseNum(s) ?? 0;
    if (!nouveau.nom.trim()) { erreur = 'Donne un nom à l’aliment.'; return; }
    if (kcal == null || kcal < 0 || kcal > 950) { erreur = 'Indique les kcal pour 100 g.'; return; }
    const m = { proteines: val(nouveau.proteines), glucides: val(nouveau.glucides), lipides: val(nouveau.lipides) };
    if (Object.values(m).some((x) => x < 0 || x > 100)) { erreur = 'Les macros se donnent en grammes pour 100 g (0 à 100).'; return; }
    envoi = true; erreur = '';
    try { choisir(await createAliment({ nom: nouveau.nom.trim(), marque: nouveau.marque.trim() || null, code, kcal, ...m })); code = null; inconnu = false; }
    catch (e) { erreur = frMessage(e); }
    envoi = false;
  }
</script>

<div class="topbar"><button class="icon" onclick={() => history.back()} aria-label="Retour">←</button><h1>{nomMoment}</h1></div>
{#if erreur}<p class="error">{erreur}</p>{/if}

{#if choisi}
  <section class="card">
    <strong>{choisi.nom}</strong>{#if choisi.marque}<span class="muted small"> · {choisi.marque}</span>{/if}
    {#if choisi.source === 'off'}<span class="muted small source">Open Food Facts</span>{/if}
    <label class="champ"><span class="muted small">Quantité (g)</span>
      <input inputmode="decimal" aria-label="Quantité (g)" bind:value={grammes} /></label>
    {#if apercu}
      <p class="apercu" data-testid="apercu"><strong>{ent(apercu.kcal)} kcal</strong>
        <span class="muted small">P {ent(apercu.proteines)} g · G {ent(apercu.glucides)} g · L {ent(apercu.lipides)} g</span></p>
    {/if}
    <div class="row">
      <button class="block" onclick={ajouter} disabled={envoi || !apercu}>Ajouter</button>
      <button class="ghost" onclick={() => (choisi = null)}>Changer</button>
    </div>
  </section>
{:else if creer}
  <section class="card stack">
    {#if inconnu}<p class="small" style="margin:0">Produit inconnu ({code}) : complète la fiche avec l'emballage.</p>{/if}
    <label class="champ"><span class="muted small">Nom</span><input aria-label="Nom" maxlength="200" bind:value={nouveau.nom} /></label>
    <label class="champ"><span class="muted small">Marque</span><input aria-label="Marque" maxlength="100" bind:value={nouveau.marque} /></label>
    <div class="grid2">
      <label class="champ"><span class="muted small">Kcal / 100 g</span><input inputmode="decimal" aria-label="Kcal pour 100 g" bind:value={nouveau.kcal} /></label>
      <label class="champ"><span class="muted small">Protéines / 100 g</span><input inputmode="decimal" aria-label="Protéines pour 100 g" bind:value={nouveau.proteines} /></label>
      <label class="champ"><span class="muted small">Glucides / 100 g</span><input inputmode="decimal" aria-label="Glucides pour 100 g" bind:value={nouveau.glucides} /></label>
      <label class="champ"><span class="muted small">Lipides / 100 g</span><input inputmode="decimal" aria-label="Lipides pour 100 g" bind:value={nouveau.lipides} /></label>
    </div>
    <div class="row">
      <button class="block" onclick={valider} disabled={envoi}>Créer</button>
      <button class="ghost" onclick={() => { creer = false; inconnu = false; code = null; }}>Annuler</button>
    </div>
  </section>
{:else}
  <div class="row cherche">
    <input type="search" class="recherche" placeholder="Riz, poulet, yaourt…" aria-label="Chercher un aliment" bind:value={q} oninput={chercher} />
    <button class="ghost scan-btn" onclick={() => (scan = true)} aria-label="Scanner un code-barres" disabled={recherche}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M7.5 8v8M10.5 8v8M13 8v8M16.5 8v8"/></svg>
    </button>
  </div>
  {#if recherche}<p class="muted center">Recherche du produit…</p>{/if}
  {#each resultats as a (a.id)}
    <button class="card res" onclick={() => choisir(a)}>
      <span class="nom">{a.nom}{#if a.marque}<span class="muted"> · {a.marque}</span>{/if}</span>
      <span class="muted small">{ent(a.kcal)} kcal / 100 g</span>
    </button>
  {/each}
  <button class="ghost block creer" onclick={() => { creer = true; nouveau.nom = q.trim(); }}>Créer un aliment</button>
  <p class="muted small center">Données Ciqual (Anses) et Open Food Facts</p>
{/if}

{#if scan}<Scanner oncode={scanne} onfermer={() => (scan = false)} />{/if}

<style>
  .champ { display: flex; flex-direction: column; gap: 2px; margin-top: 10px; }
  .apercu { display: flex; flex-direction: column; gap: 2px; margin: 12px 0; }
  .apercu strong { font-size: 22px; }
  .cherche { gap: 8px; margin-bottom: 10px; }
  .recherche { flex: 1; min-width: 0; }
  .scan-btn { width: 48px; height: 46px; padding: 0; flex: none; display: grid; place-items: center; }
  .scan-btn svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; }
  .source { display: block; }
  .res { display: flex; justify-content: space-between; align-items: center; gap: 10px; width: 100%; margin: 0 0 8px; color: var(--text); text-align: left; font-weight: 500; }
  .nom { min-width: 0; }
  .creer { margin-top: 6px; }
</style>
