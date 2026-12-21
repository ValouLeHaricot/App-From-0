<script lang="ts">
  // Choisir un aliment (recherche, scan ou création) et sa quantité.
  import { searchAliments, createAliment, alimentParCode, listMesAliments, setFavori } from '../data/nutrition';
  import Etoile from './Etoile.svelte';
  import BaseAliments from './BaseAliments.svelte';
  import Scanner from './Scanner.svelte';
  import { pourGrammes, type Macros } from '../domain/nutrition';
  import { parseNum } from '../lib/num';
  import { ent } from '../lib/fmt';
  import { frMessage } from '../lib/errors';
  import type { Aliment, MonAliment } from '../lib/types';

  let { onajout, bouton = 'Ajouter' }: { onajout: (a: Aliment, grammes: number, valeurs: Macros) => Promise<void>; bouton?: string } = $props();

  let q = $state('');
  let resultats = $state<MonAliment[]>([]);
  let mes = $state<MonAliment[]>([]);
  let favoris = $state(new Set<string>());
  $effect(() => {
    listMesAliments().then((m) => {
      mes = m; favoris = new Set(m.filter((x) => x.favori).map((x) => x.id));
      if (!favoris.size && source === 'favoris') source = m.length ? 'mes' : 'base';
    }).catch(() => {});
  });
  let source = $state<'favoris' | 'mes' | 'base'>('favoris');
  let mesFavoris = $derived(mes.filter((x) => favoris.has(x.id)));

  async function basculer(a: Aliment) {
    const f = !favoris.has(a.id);
    const n = new Set(favoris); if (f) n.add(a.id); else n.delete(a.id); favoris = n;
    if (f && !mes.some((x) => x.id === a.id)) mes = [{ ...a, favori: true }, ...mes];
    try { await setFavori(a.id, f); } catch (e) { erreur = frMessage(e); }
  }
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
      await onajout(choisi, g, apercu);
      choisi = null; q = ''; resultats = [];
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

{#if erreur}<p class="error">{erreur}</p>{/if}

{#if choisi}
  <section class="card">
    <div class="row between titre"><span><strong>{choisi.nom}</strong>{#if choisi.marque}<span class="muted small">&nbsp;· {choisi.marque}</span>{/if}</span>
      <Etoile actif={favoris.has(choisi.id)} onbascule={() => choisi && basculer(choisi)} /></div>
    {#if choisi.source === 'off'}<span class="muted small source">Open Food Facts</span>{/if}
    <label class="champ"><span class="muted small">Quantité (g)</span>
      <input inputmode="decimal" aria-label="Quantité (g)" bind:value={grammes} /></label>
    {#if apercu}
      <p class="apercu" data-testid="apercu"><strong>{ent(apercu.kcal)} kcal</strong>
        <span class="muted small">P {ent(apercu.proteines)} g · G {ent(apercu.glucides)} g · L {ent(apercu.lipides)} g</span></p>
    {/if}
    <div class="row">
      <button class="block" onclick={ajouter} disabled={envoi || !apercu}>{bouton}</button>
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
  {#if q.trim().length < 2}
    <div class="chips sources">
      <button class={{ on: source === 'favoris' }} aria-pressed={source === 'favoris'} onclick={() => (source = 'favoris')}>Favoris</button>
      <button class={{ on: source === 'mes' }} aria-pressed={source === 'mes'} onclick={() => (source = 'mes')}>Mes aliments</button>
      <button class={{ on: source === 'base' }} aria-pressed={source === 'base'} onclick={() => (source = 'base')}>Base</button>
    </div>
    {#if source === 'favoris'}
      {#each mesFavoris as a (a.id)}{@render ligne(a)}{:else}<p class="muted center small">Aucun favori.</p>{/each}
    {:else if source === 'mes'}
      {#each mes as a (a.id)}{@render ligne(a)}{:else}<p class="muted center small">Aucun aliment.</p>{/each}
    {:else}
      <BaseAliments {ligne} />
    {/if}
  {:else}
    {#each resultats as a (a.id)}{@render ligne(a)}{/each}
  {/if}
  <button class="ghost block creer" onclick={() => { creer = true; nouveau.nom = q.trim(); }}>Créer un aliment</button>
  <p class="muted small center">Données Ciqual (Anses) et Open Food Facts</p>
{/if}

{#snippet ligne(a: Aliment)}
  <button class="card res" onclick={() => choisir(a)}>
    <span class="nom">{#if favoris.has(a.id)}<span class="fav" aria-hidden="true">★&nbsp;</span>{/if}{a.nom}{#if a.marque}<span class="muted">&nbsp;· {a.marque}</span>{/if}</span>
    <span class="muted small">{ent(a.kcal)} kcal / 100 g</span>
  </button>
{/snippet}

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
  .res .small { white-space: nowrap; }
  .creer { margin-top: 6px; }
  .sources { display: flex; gap: 6px; margin-bottom: 10px; }
  .sources button { flex: 1; white-space: nowrap; padding-left: 6px; padding-right: 6px; font-size: 13px; }
  .fav { color: var(--accent); }
  .titre { align-items: flex-start; gap: 8px; }
</style>
