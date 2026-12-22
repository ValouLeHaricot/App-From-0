<script lang="ts">
  import { me } from '../data/profiles';
  import { listRepas, deleteRepas, updateRepas, addRepas } from '../data/nutrition';
  import { platsProposes, type Plat } from '../data/plats';
  import { chargerObjectifs } from '../lib/objectifsJour';
  import type { PlanRepas } from '../domain/nutrition';
  import { MOMENTS, totaux, cibleRepas, type Objectifs } from '../domain/nutrition';
  import { isoDay } from '../domain/week';
  import { parseNum } from '../lib/num';
  import { ent } from '../lib/fmt';
  import { frMessage } from '../lib/errors';
  import Anneau from '../components/Anneau.svelte';
  import AlimOnglets from '../components/AlimOnglets.svelte';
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
    chargerObjectifs(p).then((o) => { obj = o.obj; planRepas = o.plan; pret = true; }).catch(() => (pret = true));
  });
  $effect(() => {
    const j = jour;
    listRepas(j).then((e) => (entrees = e)).catch((e) => (erreur = frMessage(e)));
  });
  // Plats proposés par mon coach, cachés une fois notés dans le journal.
  let plats = $state<Plat[]>([]);
  $effect(() => { platsProposes().then((p) => (plats = p)).catch(() => undefined); });
  const note = (p: Plat) => entrees.some((e) => e.moment === p.moment && e.nom === p.nom);
  async function prendre(p: Plat) {
    try {
      const e = await addRepas({ jour, moment: p.moment, aliment_id: p.aliment_id, nom: p.nom, grammes: p.grammes, kcal: p.kcal, proteines: p.proteines, glucides: p.glucides, lipides: p.lipides });
      entrees = [...entrees, e];
    } catch (x) { erreur = frMessage(x); }
  }

  let t = $derived(totaux(entrees));
  let planRepas = $state<PlanRepas>([]);
  let plan = $derived(obj ? planRepas : []);
  let parMoment = $derived(MOMENTS.map((m) => {
    const pct = plan.find((r) => r.moment === m.cle)?.pct ?? null;
    const lignes = entrees.filter((e) => e.moment === m.cle);
    const proposes = plats.filter((p) => p.moment === m.cle && !note(p));
    return { ...m, lignes, proposes, mange: Math.round(totaux(lignes).kcal), cible: pct != null && obj ? cibleRepas(obj, pct).kcal : null };
  }).filter((m) => m.lignes.length || m.proposes.length || m.cible != null));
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

<AlimOnglets actif="journal" />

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
    {#if obj.coach}<p class="small par-coach">Objectif fixé par ton coach</p>{/if}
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
  <a class="card invite" href="#/objectif"><strong>Calculer mon objectif</strong><span class="muted small">Âge, taille et objectif de poids</span></a>
{/if}

{#each parMoment as m (m.cle)}
  <section class="card repas">
    <div class="row between">
      <h2>{m.nom}{#if m.cible != null}<span class="muted small kcal"> · {ent(totaux(m.lignes).kcal)} / {ent(m.cible)} kcal</span>{:else if m.lignes.length}<span class="muted small kcal"> · {ent(totaux(m.lignes).kcal)} kcal</span>{/if}</h2>
      <a class="plus" href={`#/alimentation/ajout/${m.cle}/${jour}`} aria-label={`Ajouter à ${m.nom}`}>＋</a>
    </div>
    {#if m.cible != null}
      <div class={{ jauge: true, trop: m.mange > m.cible }} role="progressbar" aria-label={m.nom} aria-valuemin="0" aria-valuemax={m.cible} aria-valuenow={m.mange}>
        <span style={`width:${Math.min(100, m.cible ? (m.mange / m.cible) * 100 : 0)}%`}></span>
      </div>
    {/if}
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
    {#if m.proposes.length}
      <p class="small par-coach propose">Proposé par ton coach</p>
      {#each m.proposes as p (p.id)}
        <div class="ligne proposee"><span class="nom">{p.nom}</span><span class="muted small">{ent(p.grammes)} g · {ent(p.kcal)} kcal</span>
          <button class="icon" onclick={() => prendre(p)} aria-label={`Ajouter ${p.nom}`}>＋</button></div>
      {/each}
    {/if}
  </section>
{/each}

{#if !plan.length}<a class="btn block ajout" href={`#/alimentation/ajout/auto/${jour}`}>Ajouter un repas</a>{/if}

<style>
  .propose { margin: 12px 0 0; text-align: left; }
  .proposee { background: transparent; border: 1px dashed var(--border); padding: 4px 4px 4px 12px; }
  .proposee .icon { width: 32px; height: 32px; flex: none; color: var(--accent); }
  .par-coach { margin: -4px 0 8px; text-align: center; color: var(--accent); font-weight: 600; }
  .ajout { margin-top: 4px; }
  .jauge { height: 8px; border-radius: 99px; background: var(--surface-2); overflow: hidden; margin-top: 10px; }
  .jauge span { display: block; height: 100%; border-radius: inherit; background: var(--accent-grad); transition: width .3s; }
  .jauge.trop span { background: var(--danger, #e5484d); }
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
