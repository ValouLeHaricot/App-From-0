<script lang="ts">
  // Fiche client › Objectifs : le coach règle le même calcul que le client (objectif, ajustements, repas en %),
  // propose des plats pour chaque repas, donne des recettes et suit ses 7 derniers jours.
  import { getObjectifCoach, setObjectifCoach, retirerObjectifCoach, getProfilNutrition, type ProfilNutritionClient } from '../../data/coaching';
  import { listWeighings } from '../../data/body';
  import { bilanRepas } from '../../data/nutrition';
  import { platsPour, retirerPlat, type Plat } from '../../data/plats';
  import { listMesRecettes, recettesDonneesA, donnerRecette, reprendreRecette } from '../../data/recettes';
  import { MOMENTS, OBJECTIFS, parPortion, profilDepuis, type Macros, type ObjectifNutrition, type PlanRepas } from '../../domain/nutrition';
  import { ajustDe, ajustCoach, planDe, chargerSeancesDe, nombreSigne, signe } from '../../lib/objectifsJour';
  import type { Recette } from '../../lib/types';
  import { isoDay, frDate } from '../../domain/week';
  import { ent } from '../../lib/fmt';
  import { frMessage } from '../../lib/errors';
  import CalculNutrition from '../CalculNutrition.svelte';

  let { client, prenom }: { client: string; prenom: string } = $props();

  let pn = $state<ProfilNutritionClient | null>(null);
  let poids = $state<number | null>(null);
  let seances = $state(0);
  let objectif = $state<ObjectifNutrition>('maintenir');
  let ajust = $state<Record<keyof Macros, string>>({ kcal: '', proteines: '', glucides: '', lipides: '' });
  let parts = $state<Record<string, string>>({});
  let existe = $state(false);
  let charge = $state(false);
  let erreur = $state('');
  let ok = $state('');
  let bilan = $state<{ jour: string; kcal: number; proteines: number; glucides: number; lipides: number }[]>([]);
  let plats = $state<Plat[]>([]);
  let recettes = $state<Recette[]>([]);
  let donnees = $state(new Set<string>());

  function remplir(a: Partial<Macros>, plan: PlanRepas) {
    ajust = { kcal: signe(a.kcal ?? 0), proteines: signe(a.proteines ?? 0), glucides: signe(a.glucides ?? 0), lipides: signe(a.lipides ?? 0) };
    parts = Object.fromEntries(plan.map((r) => [r.moment, String(r.pct)]));
  }

  $effect(() => {
    const c = client;
    charge = false; ok = ''; erreur = '';
    const au = new Date(), du = new Date(au.getFullYear(), au.getMonth(), au.getDate() - 6);
    Promise.all([getProfilNutrition(c).catch(() => null), getObjectifCoach(c), listWeighings(c).catch(() => []), chargerSeancesDe(c)])
      .then(([p, o, w, n]) => {
        if (client !== c) return;
        pn = p; seances = n;
        poids = [...w].sort((x, y) => x.date.localeCompare(y.date)).at(-1)?.kg ?? p?.poids_depart ?? null;
        existe = !!o;
        // Tant que le coach n'a rien réglé, on part des réglages du client.
        objectif = o?.objectif_nutrition ?? p?.objectif_nutrition ?? 'maintenir';
        if (o && o.kcal == null) remplir(ajustCoach(o), planDe(o).length ? planDe(o) : planDe(p));
        else remplir(ajustDe(p), planDe(p));
      })
      .catch((e) => (erreur = frMessage(e)))
      .finally(() => (charge = true));
    bilanRepas(c, isoDay(du), isoDay(au)).then((b) => { if (client === c) bilan = b; }).catch(() => undefined);
    platsPour(c).then((p) => { if (client === c) plats = p; }).catch(() => undefined);
    recettesDonneesA(c).then((d) => { if (client === c) donnees = d; }).catch(() => undefined);
  });
  $effect(() => { listMesRecettes().then((r) => (recettes = r)).catch(() => undefined); });

  let profil = $derived(pn ? profilDepuis({ sexe: pn.sexe ?? 'autre', date_naissance: pn.date_naissance, taille_cm: pn.taille_cm, objectif_nutrition: objectif }, poids, seances) : null);
  let plan = $derived<PlanRepas>(MOMENTS.map((m) => ({ moment: m.cle, pct: nombreSigne(parts[m.cle] ?? '') })).filter((r) => r.pct > 0));
  let total = $derived(plan.reduce((s, r) => s + r.pct, 0));
  let moyenne = $derived(bilan.length ? Math.round(bilan.reduce((s, b) => s + b.kcal, 0) / bilan.length) : null);
  let totalPlats = $derived(Math.round(plats.reduce((s, p) => s + p.kcal, 0)));

  async function enregistrer() {
    erreur = ''; ok = '';
    if (plan.length && total !== 100) { erreur = `Les repas doivent faire 100 % (Total ${total} %).`; return; }
    try {
      await setObjectifCoach(client, { objectif_nutrition: objectif, ajust_kcal: nombreSigne(ajust.kcal), ajust_proteines: nombreSigne(ajust.proteines),
        ajust_glucides: nombreSigne(ajust.glucides), ajust_lipides: nombreSigne(ajust.lipides), repas_plan: plan });
      existe = true; ok = `Objectif envoyé à ${prenom}.`;
    } catch (e) { erreur = frMessage(e); }
  }
  async function retirer() {
    try {
      await retirerObjectifCoach(client);
      existe = false; ok = `${prenom} revient à son propre calcul.`;
      objectif = pn?.objectif_nutrition ?? 'maintenir'; remplir(ajustDe(pn), planDe(pn));
    } catch (e) { erreur = frMessage(e); }
  }
  async function retirerP(p: Plat) {
    const avant = plats; plats = plats.filter((x) => x.id !== p.id);
    try { await retirerPlat(p.id); } catch (e) { plats = avant; erreur = frMessage(e); }
  }
  async function basculer(r: Recette) {
    const c = client, avait = donnees.has(r.id), avant = new Set(donnees), d = new Set(donnees);
    if (avait) d.delete(r.id); else d.add(r.id);
    donnees = d;
    try { if (avait) await reprendreRecette(r.id, c); else await donnerRecette(r.id, c); } catch (e) { donnees = avant; erreur = frMessage(e); }
  }
</script>

{#if charge}
  <h2>Objectif</h2>
  <section class="card">
    <div class="chips">
      {#each OBJECTIFS as o (o.cle)}
        <button class={{ chip: true, on: objectif === o.cle }} aria-pressed={objectif === o.cle} onclick={() => { objectif = o.cle; ok = ''; }}>{o.nom}</button>
      {/each}
    </div>
    {#if !profil}<p class="muted small">{prenom} n'a pas encore indiqué sa date de naissance et sa taille : le calcul apparaîtra ensuite.</p>{/if}
  </section>

  <CalculNutrition {profil} {poids} {seances} bind:ajust bind:parts titreAjust="Ajustements" titreFinal={`Objectif de ${prenom}`} onchange={() => (ok = '')} />

  {#if erreur}<p class="error">{erreur}</p>{/if}
  {#if ok}<p class="ok center">{ok}</p>{/if}
  <div class="actions">
    <button class="block" onclick={enregistrer}>{existe ? 'Mettre à jour' : `Fixer pour ${prenom}`}</button>
    {#if existe}<button class="link block danger" onclick={retirer}>Retirer (retour à son calcul)</button>{/if}
  </div>

  <h2>Plats proposés</h2>
  <section class="card">
    {#each MOMENTS as m (m.cle)}
      <div class="moment">
        <div class="row between"><strong>{m.nom}</strong>
          <a class="plus" href={`#/coach/client/${client}/plat/${m.cle}`} aria-label={`Proposer pour ${m.nom}`}>＋</a></div>
        {#each plats.filter((p) => p.moment === m.cle) as p (p.id)}
          <div class="plat"><span class="txt">{p.nom}</span><span class="muted small">{ent(p.grammes)} g · {ent(p.kcal)} kcal</span>
            <button class="icon" onclick={() => retirerP(p)} aria-label={`Retirer ${p.nom}`}>✕</button></div>
        {/each}
      </div>
    {/each}
    {#if plats.length}<p class="muted small total">Total proposé : {ent(totalPlats)} kcal</p>{/if}
  </section>

<h2>Recettes</h2>
<section class="card">
  {#each recettes as r (r.id)}
    <div class="list-item recette"><span class="txt"><strong>{r.nom}</strong>
      <span class="muted small">{ent(parPortion(r.ingredients, r.portions).kcal)} kcal / portion</span></span>
      <button class={{ ghost: !donnees.has(r.id) }} aria-pressed={donnees.has(r.id)} aria-label={donnees.has(r.id) ? `Reprendre ${r.nom}` : `Donner ${r.nom} à ${prenom}`}
        onclick={() => basculer(r)}>{donnees.has(r.id) ? 'Donnée ✓' : 'Donner'}</button></div>
  {:else}
    <p class="muted">Aucune recette.</p>
  {/each}
</section>

<h2>7 derniers jours</h2>
<section class="card">
  {#if moyenne != null}<p class="moy"><strong>{ent(moyenne)} kcal</strong> <span class="muted small">en moyenne par jour noté</span></p>{/if}
  {#each bilan as b (b.jour)}
    <div class="list-item jour"><span>{frDate(b.jour)}</span>
      <span class="muted small">P {ent(Math.round(b.proteines))} · G {ent(Math.round(b.glucides))} · L {ent(Math.round(b.lipides))}</span>
      <strong>{ent(Math.round(b.kcal))} kcal</strong></div>
  {:else}
    <p class="muted">Aucun repas noté.</p>
  {/each}
</section>

{/if}

<style>
  .moment { padding: 10px 0; border-bottom: 1px solid var(--border); }
  .moment:last-of-type { border-bottom: 0; }
  .plus { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; border: 1px solid var(--border); color: var(--accent); text-decoration: none; font-size: 18px; }
  .plat { display: flex; align-items: center; gap: 10px; margin-top: 6px; padding: 6px 4px 6px 12px; border-radius: 12px; background: var(--surface-2); }
  .plat .txt { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .plat .icon { width: 30px; height: 30px; }
  .total { margin: 8px 0 0; text-align: center; }
  .chips { display: flex; gap: 8px; }
  .chip { flex: 1; }
  .actions { margin-top: 14px; }
  .recette { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .recette .txt { display: flex; flex-direction: column; min-width: 0; }
  .recette button { flex: none; padding: 8px 14px; }
  .ok { color: var(--ok, #4cc38a); font-weight: 600; }
  .danger { color: var(--danger); }
  .moy { margin: 0 0 8px; }
  .jour { display: grid; grid-template-columns: auto 1fr auto; gap: 10px; align-items: center; }
  .jour .small { text-align: center; }
</style>
