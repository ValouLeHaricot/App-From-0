<script lang="ts">
  // Choisir un aliment (recherche, scan ou création) et sa quantité.
  import { searchAliments, alimentParCode, listMesAliments, setFavori } from '../data/nutrition';
  import Etoile from './Etoile.svelte';
  import BaseAliments from './BaseAliments.svelte';
  import CreationAliment from './CreationAliment.svelte';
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
  let nomNouveau = $state('');
  let erreur = $state('');
  let envoi = $state(false);
  let minuterie: ReturnType<typeof setTimeout> | undefined;
  let scan = $state(false);
  let code = $state<string | null>(null);
  let recherche = $state(false);

  async function scanne(c: string) {
    scan = false; erreur = ''; recherche = true;
    try {
      const a = await alimentParCode(c);
      if (a) choisir(a);
      else { code = c; nomNouveau = ''; creer = true; }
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
  <CreationAliment {code} nom={nomNouveau} oncree={(a) => { choisir(a); code = null; }} onannule={() => { creer = false; code = null; }} />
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
  <button class="ghost block creer" onclick={() => { creer = true; code = null; nomNouveau = q.trim(); }}>Créer un aliment</button>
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
