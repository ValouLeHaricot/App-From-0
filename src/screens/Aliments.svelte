<script lang="ts">
  import AlimOnglets from '../components/AlimOnglets.svelte';
  // Ma bibliothèque : favoris, aliments créés ou scannés, et toute la base.
  import { listMesAliments, searchAliments, alimentParCode, setFavori, updateAliment, deleteAliment, retirerDeMesAliments } from '../data/nutrition';
  import { myId } from '../lib/supabase';
  import { parseNum, fmtNum } from '../lib/num';
  import { ent } from '../lib/fmt';
  import { frMessage } from '../lib/errors';
  import Etoile from '../components/Etoile.svelte';
  import BaseAliments from '../components/BaseAliments.svelte';
  import CreationAliment from '../components/CreationAliment.svelte';
  import Scanner from '../components/Scanner.svelte';
  import type { Aliment } from '../lib/types';
  import type { MonAliment } from '../lib/types';

  type Onglet = 'favoris' | 'mes' | 'base';
  let onglet = $state<Onglet>('favoris');
  let mes = $state<MonAliment[]>([]);
  let resultats = $state<MonAliment[]>([]);
  let favoris = $state(new Set<string>());
  let moi = $state('');
  let charge = $state(false);
  let erreur = $state('');
  let q = $state('');
  let ouvert = $state<string | null>(null);
  let fiche = $state({ nom: '', marque: '', kcal: '', proteines: '', glucides: '', lipides: '' });
  let minuterie: ReturnType<typeof setTimeout> | undefined;
  let creer = $state(false);
  let code = $state<string | null>(null);
  let scan = $state(false);
  let recherche = $state(false);

  function garder(a: Aliment) {
    const fav = favoris.has(a.id);
    mes = [{ ...a, favori: fav }, ...mes.filter((x) => x.id !== a.id)];
    onglet = 'mes'; creer = false; code = null; ouvert = null; q = '';
  }

  async function scanne(c: string) {
    scan = false; erreur = ''; recherche = true;
    try {
      const a = await alimentParCode(c);
      if (a) garder(a); else { code = c; creer = true; }
    } catch (e) { erreur = frMessage(e); }
    recherche = false;
  }

  $effect(() => {
    Promise.all([listMesAliments(), myId()])
      .then(([m, id]) => { mes = m; moi = id; favoris = new Set(m.filter((x) => x.favori).map((x) => x.id)); charge = true; })
      .catch((e) => { erreur = frMessage(e); charge = true; });
  });

  let liste = $derived(onglet === 'favoris' ? mes.filter((a) => favoris.has(a.id)) : onglet === 'mes' ? mes : resultats);
  const mien = (a: MonAliment) => a.createur === moi && a.source !== 'ciqual';
  const dansMes = (a: MonAliment) => mes.some((x) => x.id === a.id);

  function chercher() {
    clearTimeout(minuterie);
    const t = q;
    if (t.trim().length < 2) { resultats = []; return; }
    minuterie = setTimeout(() => {
      searchAliments(t).then((r) => { if (t === q) resultats = r; }).catch((e) => (erreur = frMessage(e)));
    }, 250);
  }

  async function basculer(a: MonAliment) {
    const favori = !favoris.has(a.id);
    const n = new Set(favoris); if (favori) n.add(a.id); else n.delete(a.id); favoris = n;
    if (!dansMes(a)) mes = [{ ...a, favori }, ...mes];
    try { await setFavori(a.id, favori); } catch (e) { erreur = frMessage(e); }
  }

  function ouvrir(a: MonAliment) {
    if (ouvert === a.id) { ouvert = null; return; }
    ouvert = a.id; erreur = '';
    fiche = { nom: a.nom, marque: a.marque ?? '', kcal: fmtNum(a.kcal), proteines: fmtNum(a.proteines), glucides: fmtNum(a.glucides), lipides: fmtNum(a.lipides) };
  }

  async function enregistrer(a: MonAliment) {
    const kcal = parseNum(fiche.kcal);
    const val = (s: string) => parseNum(s) ?? 0;
    if (!fiche.nom.trim()) { erreur = 'Donne un nom à l’aliment.'; return; }
    if (kcal == null || kcal < 0 || kcal > 950) { erreur = 'Indique les kcal pour 100 g.'; return; }
    const m = { proteines: val(fiche.proteines), glucides: val(fiche.glucides), lipides: val(fiche.lipides) };
    if (Object.values(m).some((x) => x < 0 || x > 100)) { erreur = 'Les macros se donnent en grammes pour 100 g (0 à 100).'; return; }
    const v = { id: a.id, nom: fiche.nom.trim(), marque: fiche.marque.trim() || null, kcal, ...m };
    try {
      await updateAliment(v);
      const maj = (l: MonAliment[]) => l.map((x) => (x.id === a.id ? { ...x, ...v } : x));
      mes = maj(mes); resultats = maj(resultats); ouvert = null; erreur = '';
    } catch (e) { erreur = frMessage(e); }
  }

  async function enlever(a: MonAliment) {
    try {
      if (mien(a) && a.source === 'perso') await deleteAliment(a.id);
      else await retirerDeMesAliments(a.id);
      mes = mes.filter((x) => x.id !== a.id);
      const f = new Set(favoris); f.delete(a.id); favoris = f;
      ouvert = null;
    } catch (e) { erreur = frMessage(e); }
  }
</script>

<AlimOnglets actif="aliments" />

<div class="chips">
  <button class={{ chip: true, on: onglet === 'favoris' }} aria-pressed={onglet === 'favoris'} onclick={() => { onglet = 'favoris'; ouvert = null; }}>Favoris</button>
  <button class={{ chip: true, on: onglet === 'mes' }} aria-pressed={onglet === 'mes'} onclick={() => { onglet = 'mes'; ouvert = null; }}>Mes aliments</button>
  <button class={{ chip: true, on: onglet === 'base' }} aria-pressed={onglet === 'base'} onclick={() => { onglet = 'base'; ouvert = null; }}>Base</button>
</div>

{#if erreur}<p class="error">{erreur}</p>{/if}

{#if creer}
  <CreationAliment {code} oncree={garder} onannule={() => { creer = false; code = null; }} />
{:else}
  <div class="row actions">
    <button class="ghost block" onclick={() => { creer = true; code = null; }}>Créer un aliment</button>
    <button class="ghost scan-btn" onclick={() => (scan = true)} aria-label="Scanner un code-barres" disabled={recherche}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M7.5 8v8M10.5 8v8M13 8v8M16.5 8v8"/></svg>
    </button>
  </div>
  {#if recherche}<p class="muted center">Recherche du produit…</p>{/if}
{/if}
{#if scan}<Scanner oncode={scanne} onfermer={() => (scan = false)} />{/if}

{#if onglet === 'base'}
  <input type="search" class="recherche" placeholder="Riz, poulet, yaourt…" aria-label="Chercher un aliment" bind:value={q} oninput={chercher} />
{/if}

{#if charge && !liste.length && onglet !== 'base'}
  <p class="muted center vide">{onglet === 'favoris' ? 'Aucun favori.' : 'Aucun aliment.'}</p>
{/if}

{#if onglet === 'base' && q.trim().length < 2}
  <BaseAliments ligne={rangee} />
{:else}
  {#each liste as a (a.id)}{@render rangee(a)}{/each}
{/if}

{#snippet rangee(a: MonAliment)}
  <div class="card ligne">
    <div class="row haut">
      <button class="res" onclick={() => ouvrir(a)}>
        <span class="nom">{a.nom}{#if a.marque}<span class="muted">&nbsp;· {a.marque}</span>{/if}</span>
        <span class="muted small">{ent(a.kcal)} kcal · P {ent(a.proteines)} · G {ent(a.glucides)} · L {ent(a.lipides)}{#if a.source === 'off'}&nbsp;· scanné{/if}</span>
      </button>
      <Etoile actif={favoris.has(a.id)} onbascule={() => basculer(a)} />
    </div>
    {#if ouvert === a.id}
      {#if mien(a)}
        <div class="stack fiche">
          <label class="champ"><span class="muted small">Nom</span><input aria-label="Nom" maxlength="200" bind:value={fiche.nom} /></label>
          <label class="champ"><span class="muted small">Marque</span><input aria-label="Marque" maxlength="100" bind:value={fiche.marque} /></label>
          <div class="grid2">
            <label class="champ"><span class="muted small">Kcal / 100 g</span><input inputmode="decimal" aria-label="Kcal pour 100 g" bind:value={fiche.kcal} /></label>
            <label class="champ"><span class="muted small">Protéines / 100 g</span><input inputmode="decimal" aria-label="Protéines pour 100 g" bind:value={fiche.proteines} /></label>
            <label class="champ"><span class="muted small">Glucides / 100 g</span><input inputmode="decimal" aria-label="Glucides pour 100 g" bind:value={fiche.glucides} /></label>
            <label class="champ"><span class="muted small">Lipides / 100 g</span><input inputmode="decimal" aria-label="Lipides pour 100 g" bind:value={fiche.lipides} /></label>
          </div>
          <div class="row">
            <button class="block" onclick={() => enregistrer(a)}>Enregistrer</button>
            {#if a.source === 'perso'}
              <button class="ghost danger" onclick={() => enlever(a)}>Supprimer</button>
            {:else}
              <button class="ghost" onclick={() => enlever(a)}>Retirer de mes aliments</button>
            {/if}
          </div>
        </div>
      {:else if dansMes(a)}
        <button class="ghost block fiche" onclick={() => enlever(a)}>Retirer de mes aliments</button>
      {/if}
    {/if}
  </div>
{/snippet}

{#if onglet === 'base'}<p class="muted small center">Données Ciqual (Anses) et Open Food Facts</p>{/if}

<style>
  .actions { gap: 8px; margin-bottom: 12px; }
  .scan-btn { width: 48px; height: 46px; padding: 0; flex: none; display: grid; place-items: center; }
  .scan-btn svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; }
  .chips { display: flex; gap: 8px; margin-bottom: 12px; }
  .chip { flex: 1; white-space: nowrap; padding-left: 6px; padding-right: 6px; font-size: 13px; }
  .recherche { width: 100%; margin-bottom: 10px; }
  .ligne { margin: 0 0 8px; padding: 6px 6px 6px 14px; }
  .haut { align-items: center; gap: 6px; }
  button.res { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; padding: 6px 0; background: none; border: none; color: var(--text); text-align: left; justify-content: flex-start; align-items: flex-start; font-weight: 500; box-shadow: none; }
  .res span { width: 100%; text-align: left; }
  .nom { min-width: 0; }
  .fiche { margin: 4px 8px 8px 0; }
  .champ { display: flex; flex-direction: column; gap: 2px; }
  .vide { margin-top: 30px; }
  .danger { color: var(--danger); }
</style>
