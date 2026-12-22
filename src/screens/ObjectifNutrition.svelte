<script lang="ts">
  import { me, saveProfile } from '../data/profiles';
  import { listWeighings } from '../data/body';
  import { OBJECTIFS, MOMENTS, objectifs, profilDepuis, type Macros, type ObjectifNutrition, type PlanRepas } from '../domain/nutrition';
  import { ajustDe, ajustCoach, planDe, chargerSeances, nombreSigne as nombre, signe } from '../lib/objectifsJour';
  import { parseNum, fmtNum } from '../lib/num';
  import { retour } from '../lib/nav';
  import { ent } from '../lib/fmt';
  import { frMessage } from '../lib/errors';
  import DateField from '../components/DateField.svelte';
  import CalculNutrition from '../components/CalculNutrition.svelte';
  import { getObjectifCoach, retirerObjectifCoach, type ObjectifCoach } from '../data/coaching';

  let duCoach = $state<ObjectifCoach | null>(null);
  $effect(() => { getObjectifCoach().then((o) => (duCoach = o)).catch(() => undefined); });
  async function reprendre() {
    if (!confirm('Revenir à ton propre calcul ? Ton coach pourra fixer de nouveau tes macros.')) return;
    try { await retirerObjectifCoach(); duCoach = null; } catch (e) { erreur = frMessage(e); }
  }

  let objectif = $state<ObjectifNutrition>('maintenir');
  let naissance = $state('');
  let taille = $state('');
  let depart = $state('');
  let cible = $state('');
  let ajust = $state<Record<keyof Macros, string>>({ kcal: '', proteines: '', glucides: '', lipides: '' });
  let parts = $state<Record<string, string>>({});
  let poids = $state<number | null>(null);
  let seances = $state(0);
  let charge = $state(false);
  let erreur = $state('');
  let ok = $state(false);


  $effect(() => {
    if (charge || !$me) return;
    const p = $me;
    objectif = p.objectif_nutrition ?? 'maintenir';
    naissance = p.date_naissance ?? '';
    taille = p.taille_cm ? String(p.taille_cm) : '';
    depart = fmtNum(p.poids_depart); cible = fmtNum(p.poids_objectif);
    const a = ajustDe(p);
    ajust = { kcal: signe(a.kcal ?? 0), proteines: signe(a.proteines ?? 0), glucides: signe(a.glucides ?? 0), lipides: signe(a.lipides ?? 0) };
    parts = Object.fromEntries(planDe(p).map((r) => [r.moment, String(r.pct)]));
    Promise.all([listWeighings().catch(() => []), chargerSeances()]).then(([w, n]) => {
      poids = [...w].sort((x, y) => x.date.localeCompare(y.date)).at(-1)?.kg ?? p.poids_depart ?? null;
      seances = n; charge = true;
    });
  });

  let deltas = $derived({ kcal: nombre(ajust.kcal), proteines: nombre(ajust.proteines), glucides: nombre(ajust.glucides), lipides: nombre(ajust.lipides) });
  let profil = $derived($me ? profilDepuis({ sexe: $me.sexe, date_naissance: naissance || null, taille_cm: parseNum(taille), objectif_nutrition: objectif }, poids, seances) : null);
  let plan = $derived<PlanRepas>(MOMENTS.map((m) => ({ moment: m.cle, pct: nombre(parts[m.cle] ?? '') })).filter((r) => r.pct > 0));
  let total = $derived(plan.reduce((s, r) => s + r.pct, 0));
  let poidsVise = $derived(objectif !== 'maintenir');
  // Réglé par le coach : les valeurs brutes (ancien réglage) ou son calcul (objectif, ajustements) sur mon profil.
  let valeursCoach = $derived.by(() => {
    if (!duCoach) return null;
    if (duCoach.kcal != null) return { kcal: duCoach.kcal, proteines: duCoach.proteines ?? 0, glucides: duCoach.glucides ?? 0, lipides: duCoach.lipides ?? 0 };
    const pc = profil && duCoach.objectif_nutrition ? { ...profil, objectif: duCoach.objectif_nutrition } : profil;
    return pc ? objectifs(pc, ajustCoach(duCoach)) : null;
  });

  async function enregistrer() {
    erreur = ''; ok = false;
    const t = parseNum(taille);
    if (t != null && (t < 100 || t > 250)) { erreur = 'Indique ta taille en cm.'; return; }
    const pd = parseNum(depart), po = parseNum(cible);
    if ((pd != null && (pd < 20 || pd > 400)) || (po != null && (po < 20 || po > 400))) { erreur = 'Indique un poids en kg.'; return; }
    if (plan.length && total !== 100) { erreur = `Les repas doivent faire 100 % (Total ${total} %).`; return; }
    try {
      await saveProfile({
        poids_depart: pd, poids_objectif: po,
        objectif_nutrition: objectif, date_naissance: naissance || null, taille_cm: t,
        ajust_kcal: deltas.kcal, ajust_proteines: deltas.proteines, ajust_glucides: deltas.glucides, ajust_lipides: deltas.lipides,
        repas_plan: plan,
      });
      ok = true;
    } catch (e) { erreur = frMessage(e); }
  }
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button><h1>Objectif</h1></div>
{#if erreur}<p class="error">{erreur}</p>{/if}

{#if duCoach && valeursCoach}
  <section class="card coach" aria-label="Fixé par ton coach">
    <strong>Fixé par ton coach</strong>
    <div class="valeurs">
      {#each [['kcal', 'kcal', ''], ['proteines', 'Protéines', ' g'], ['glucides', 'Glucides', ' g'], ['lipides', 'Lipides', ' g']] as const as [k, nom, u] (k)}
        <span><b data-testid={`coach-${k}`}>{ent(valeursCoach[k])}{u}</b><i>{nom}</i></span>
      {/each}
    </div>
    <button class="ghost block" onclick={reprendre}>Reprendre la main</button>
  </section>
{/if}

<section class="card">
  <div class="chips">
    {#each OBJECTIFS as o (o.cle)}
      <button class={{ chip: true, on: objectif === o.cle }} aria-pressed={objectif === o.cle} onclick={() => { objectif = o.cle; ok = false; }}>{o.nom}</button>
    {/each}
  </div>
  {#if poidsVise}
    <div class="grid2 profil">
      <label class="champ"><span class="muted small">Poids de départ (kg)</span><input inputmode="decimal" aria-label="Poids de départ (kg)" placeholder="—" bind:value={depart} oninput={() => (ok = false)} /></label>
      <label class="champ"><span class="muted small">Poids objectif (kg)</span><input inputmode="decimal" aria-label="Poids objectif (kg)" placeholder="—" bind:value={cible} oninput={() => (ok = false)} /></label>
    </div>
  {/if}
  <div class="grid2 profil">
    <label class="champ"><span class="muted small">Date de naissance</span><DateField label="Date de naissance" bind:value={naissance} vide="Choisir" /></label>
    <label class="champ"><span class="muted small">Taille (cm)</span><input inputmode="numeric" aria-label="Taille (cm)" bind:value={taille} /></label>
  </div>
</section>

{#if charge && !duCoach}
  <CalculNutrition {profil} {poids} {seances} bind:ajust bind:parts onchange={() => (ok = false)} />
{/if}

<button class="block" onclick={enregistrer}>Enregistrer</button>
{#if ok}<p class="center small">Enregistré ✓</p>{/if}

<style>
  .valeurs { display: flex; justify-content: space-between; gap: 8px; }
  .valeurs span { display: flex; flex-direction: column; }
  .valeurs b { font-size: 19px; }
  .valeurs i { font-style: normal; font-size: 12px; color: var(--muted); }
  .coach { border: 1px solid var(--accent); }
  .coach strong { display: block; color: var(--accent); margin-bottom: 10px; }
  .coach button { margin-top: 12px; }
  .chips { display: flex; gap: 8px; }
  .chip { flex: 1; }
  .profil { margin-top: 12px; }
  .champ { display: flex; flex-direction: column; gap: 2px; }
</style>
