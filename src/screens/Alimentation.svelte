<script lang="ts">
  import { me } from '../data/profiles';
  import { listRepas, deleteRepas, updateRepas } from '../data/nutrition';
  import { chargerObjectifs } from '../lib/objectifsJour';
  import { MOMENTS, totaux, type Objectifs } from '../domain/nutrition';
  import { isoDay } from '../domain/week';
  import { parseNum } from '../lib/num';
  import { ent } from '../lib/fmt';
  import { frMessage } from '../lib/errors';
  import Anneau from '../components/Anneau.svelte';
  import type { EntreeRepas } from '../lib/types';

  let { jour: jourInitial = '' }: { jour?: string } = $props();
  let jour = $state(isoDay(new Date()));
  $effect(() => { if (jourInitial) jour = jourInitial; });

  let entrees = $state<EntreeRepas[]>([]);
  let obj = $state<Objectifs | null>(null);
  let pret = $state(false);
  let erreur = $state('');
  let ouverte = $state<string | null>(null);
  let grammes = $state('');

  $effect(() => {
    const p = $me;
    chargerObjectifs(p).then((o) => { obj = o.obj; pret = true; }).catch(() => (pret = true));
  });
  $effect(() => {
    const j = jour;
    listRepas(j).then((e) => (entrees = e)).catch((e) => (erreur = frMessage(e)));
  });

  let t = $derived(totaux(entrees));
  let parMoment = $derived(MOMENTS.map((m) => ({ ...m, lignes: entrees.filter((e) => e.moment === m.cle) })));
  const aujourdhui = isoDay(new Date());
  const decaler = (n: number) => { const d = new Date(jour + 'T12:00:00'); d.setDate(d.getDate() + n); jour = isoDay(d); ouverte = null; };
  const titreJour = (j: string) => j === aujourdhui ? "Aujourd'hui"
    : new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(j + 'T12:00:00'));

  function ouvrir(e: EntreeRepas) { ouverte = ouverte === e.id ? null : e.id; grammes = String(e.grammes); }

  async function enregistrer(e: EntreeRepas) {
    const g = parseNum(grammes);
    if (g == null || g <= 0 || g > 5000) { erreur = 'Indique une quantité valide.'; return; }
    const k = g / e.grammes;
    const r1 = (x: number) => Math.round(x * k * 10) / 10;
    const maj = { ...e, grammes: g, kcal: r1(e.kcal), proteines: r1(e.proteines), glucides: r1(e.glucides), lipides: r1(e.lipides) };
    try { await updateRepas(maj); entrees = entrees.map((x) => (x.id === e.id ? maj : x)); ouverte = null; erreur = ''; }
    catch (x) { erreur = frMessage(x); }
  }
  async function supprimer(e: EntreeRepas) {
    try { await deleteRepas(e.id); entrees = entrees.filter((x) => x.id !== e.id); ouverte = null; } catch (x) { erreur = frMessage(x); }
  }
</script>

<div class="entete">
  <h1>Alimentation</h1>
  <span class="row liens"><a class="btn ghost" href="#/aliments">Aliments</a><a class="btn ghost" href="#/recettes">Recettes</a><a class="btn ghost" href="#/alimentation/objectif">Objectif</a></span>
</div>

<div class="row between jours">
  <button class="icon" onclick={() => decaler(-1)} aria-label="Jour précédent">‹</button>
  <strong class="titre-jour">{titreJour(jour)}</strong>
  <button class="icon" onclick={() => decaler(1)} aria-label="Jour suivant">›</button>
</div>

{#if erreur}<p class="error">{erreur}</p>{/if}

{#if obj}
  <section class="card bilan">
    <Anneau valeur={t.kcal} cible={obj.kcal} taille={132} epaisseur={12}>
      <strong class="reste">{ent(Math.max(0, obj.kcal - t.kcal))}</strong><span class="muted small">{t.kcal > obj.kcal ? 'kcal en trop' : 'kcal restantes'}</span>
    </Anneau>
    <p class="muted small total">{ent(t.kcal)} / {ent(obj.kcal)} kcal</p>
    <div class="macros">
      {#each [{ k: 'proteines', nom: 'Protéines', c: 'var(--accent)' }, { k: 'glucides', nom: 'Glucides', c: 'var(--accent2)' }, { k: 'lipides', nom: 'Lipides', c: 'var(--ok, #4cc38a)' }] as const as m (m.k)}
        <span class="macro" data-testid={`anneau-${m.k}`}>
          <Anneau valeur={t[m.k]} cible={obj[m.k]} couleur={m.c}><strong>{ent(t[m.k])}</strong></Anneau>
          <span class="small">{m.nom}</span><span class="muted small">{ent(t[m.k])} / {ent(obj[m.k])} g</span>
        </span>
      {/each}
    </div>
  </section>
{:else if pret}
  <a class="card invite" href="#/alimentation/objectif"><strong>Calculer mon objectif</strong><span class="muted small">Âge, taille et objectif de poids</span></a>
{/if}

{#each parMoment as m (m.cle)}
  <section class="card repas">
    <div class="row between">
      <h2>{m.nom}{#if m.lignes.length}<span class="muted small kcal"> · {ent(totaux(m.lignes).kcal)} kcal</span>{/if}</h2>
      <a class="plus" href={`#/alimentation/ajout/${m.cle}/${jour}`} aria-label={`Ajouter à ${m.nom}`}>＋</a>
    </div>
    {#each m.lignes as e (e.id)}
      <button class="ligne" onclick={() => ouvrir(e)}>
        <span class="nom">{e.nom}</span><span class="muted small">{ent(e.grammes)} g · {ent(e.kcal)} kcal</span>
      </button>
      {#if ouverte === e.id}
        <div class="row edit">
          <label class="g"><span class="muted small">Quantité (g)</span>
            <input inputmode="decimal" aria-label="Quantité (g)" bind:value={grammes} /></label>
          <button onclick={() => enregistrer(e)}>Enregistrer</button>
          <button class="ghost" onclick={() => supprimer(e)}>Supprimer</button>
        </div>
      {/if}
    {/each}
  </section>
{/each}

<style>
  .entete { margin-bottom: 4px; }
  .liens { gap: 6px; margin-top: 6px; }
  .liens .btn { flex: 1; padding-left: 8px; padding-right: 8px; }
  .jours { margin: 4px 0 10px; }
  .titre-jour::first-letter { text-transform: uppercase; }
  .bilan { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 18px 12px; }
  .reste { font-size: 30px; }
  .total { margin: 0; }
  .macros { display: flex; justify-content: space-around; width: 100%; margin-top: 6px; }
  .macro { display: flex; flex-direction: column; align-items: center; gap: 4px; }
  .invite { display: flex; flex-direction: column; gap: 2px; color: var(--text); text-decoration: none; }
  .repas h2 { margin: 0; font-size: 20px; }
  .kcal { font-family: inherit; text-transform: none; font-weight: 400; margin-left: 4px; }
  .plus { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; border: 1px solid var(--border); color: var(--accent); text-decoration: none; font-size: 20px; }
  .ligne { display: flex; justify-content: space-between; align-items: center; gap: 10px; width: 100%; margin-top: 8px; padding: 10px 12px;
    border-radius: 12px; background: var(--surface-2); color: var(--text); text-align: left; font-weight: 500; }
  .nom { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .edit { gap: 8px; align-items: flex-end; margin-top: 8px; }
  .g { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
</style>
