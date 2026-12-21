<script lang="ts">
  import { searchAliments, addRepas, createAliment } from '../data/nutrition';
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
    try { choisir(await createAliment({ nom: nouveau.nom.trim(), marque: nouveau.marque.trim() || null, kcal, ...m })); }
    catch (e) { erreur = frMessage(e); }
    envoi = false;
  }
</script>

<div class="topbar"><button class="icon" onclick={() => history.back()} aria-label="Retour">←</button><h1>{nomMoment}</h1></div>
{#if erreur}<p class="error">{erreur}</p>{/if}

{#if choisi}
  <section class="card">
    <strong>{choisi.nom}</strong>{#if choisi.marque}<span class="muted small"> · {choisi.marque}</span>{/if}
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
      <button class="ghost" onclick={() => (creer = false)}>Annuler</button>
    </div>
  </section>
{:else}
  <input type="search" class="recherche" placeholder="Riz, poulet, yaourt…" aria-label="Chercher un aliment" bind:value={q} oninput={chercher} />
  {#each resultats as a (a.id)}
    <button class="card res" onclick={() => choisir(a)}>
      <span class="nom">{a.nom}{#if a.marque}<span class="muted"> · {a.marque}</span>{/if}</span>
      <span class="muted small">{ent(a.kcal)} kcal / 100 g</span>
    </button>
  {/each}
  <button class="ghost block creer" onclick={() => { creer = true; nouveau.nom = q.trim(); }}>Créer un aliment</button>
  <p class="muted small center">Données Ciqual (Anses)</p>
{/if}

<style>
  .champ { display: flex; flex-direction: column; gap: 2px; margin-top: 10px; }
  .apercu { display: flex; flex-direction: column; gap: 2px; margin: 12px 0; }
  .apercu strong { font-size: 22px; }
  .recherche { width: 100%; margin-bottom: 10px; }
  .res { display: flex; justify-content: space-between; align-items: center; gap: 10px; width: 100%; margin: 0 0 8px; color: var(--text); text-align: left; font-weight: 500; }
  .nom { min-width: 0; }
  .creer { margin-top: 6px; }
</style>
