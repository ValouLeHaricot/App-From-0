<script lang="ts">
  import { me, saveProfile } from '../data/profiles';
  import { listWeighings } from '../data/body';
  import { OBJECTIFS, MOMENTS, objectifs, profilDepuis, type Macros, type ObjectifNutrition, type PlanRepas } from '../domain/nutrition';
  import { ajustDe, planDe, chargerSeances } from '../lib/objectifsJour';
  import { parseNum, fmtNum } from '../lib/num';
  import { retour } from '../lib/nav';
  import { ent } from '../lib/fmt';
  import { frMessage } from '../lib/errors';
  import DateField from '../components/DateField.svelte';
  import { getObjectifCoach, retirerObjectifCoach, type ObjectifCoach } from '../data/coaching';

  let duCoach = $state<ObjectifCoach | null>(null);
  $effect(() => { getObjectifCoach().then((o) => (duCoach = o)).catch(() => undefined); });
  async function reprendre() {
    if (!confirm('Revenir à ton propre calcul ? Ton coach pourra fixer de nouveau tes macros.')) return;
    try { await retirerObjectifCoach(); duCoach = null; } catch (e) { erreur = frMessage(e); }
  }

  const CHAMPS = [
    { k: 'kcal', nom: 'Kcal', label: 'Ajustement kcal', u: '' }, { k: 'proteines', nom: 'Protéines', label: 'Ajustement protéines (g)', u: ' g' },
    { k: 'glucides', nom: 'Glucides', label: 'Ajustement glucides (g)', u: ' g' }, { k: 'lipides', nom: 'Lipides', label: 'Ajustement lipides (g)', u: ' g' },
  ] as const;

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

  const signe = (n: number) => (n ? (n > 0 ? `+${n}` : String(n)) : '');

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

  const nombre = (v: string) => { const n = parseNum(v.replace('+', '')); return n == null ? 0 : Math.round(n); };
  let deltas = $derived({ kcal: nombre(ajust.kcal), proteines: nombre(ajust.proteines), glucides: nombre(ajust.glucides), lipides: nombre(ajust.lipides) });
  let profil = $derived($me ? profilDepuis({ sexe: $me.sexe, date_naissance: naissance || null, taille_cm: parseNum(taille), objectif_nutrition: objectif }, poids, seances) : null);
  let calc = $derived(profil ? objectifs(profil) : null);
  let fin = $derived(profil ? objectifs(profil, deltas) : null);
  let plan = $derived<PlanRepas>(MOMENTS.map((m) => ({ moment: m.cle, pct: nombre(parts[m.cle] ?? '') })).filter((r) => r.pct > 0));
  let total = $derived(plan.reduce((s, r) => s + r.pct, 0));
  let poidsVise = $derived(objectif !== 'maintenir');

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

{#if duCoach}
  <section class="card coach" aria-label="Fixé par ton coach">
    <strong>Fixé par ton coach</strong>
    <div class="valeurs">
      {#each [['kcal', 'kcal', ''], ['proteines', 'Protéines', ' g'], ['glucides', 'Glucides', ' g'], ['lipides', 'Lipides', ' g']] as const as [k, nom, u] (k)}
        <span><b data-testid={`coach-${k}`}>{ent(duCoach[k])}{u}</b><i>{nom}</i></span>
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

{#if calc && fin && charge}
  <h2>Calcul</h2>
  <section class="card" aria-label="Calcul">
    <div class="valeurs">
      {#each CHAMPS as c (c.k)}<span><b data-testid={`calc-${c.k}`}>{ent(calc[c.k])}{c.u}</b><i>{c.nom}</i></span>{/each}
    </div>
    <p class="muted small">{poids != null ? `${fmtNum(poids)} kg` : '70 kg (pas de pesée)'} · {seances} séance{seances > 1 ? 's' : ''} prévue{seances > 1 ? 's' : ''} cette semaine</p>
  </section>

  <h2>Mes ajustements</h2>
  <section class="card grid2">
    {#each CHAMPS as c (c.k)}
      <label class="champ"><span class="muted small">{c.nom}{c.u ? ' (g)' : ''}</span>
        <input inputmode="text" aria-label={c.label} placeholder="+0" bind:value={ajust[c.k]} oninput={() => (ok = false)} /></label>
    {/each}
  </section>

  <h2>Mon objectif</h2>
  <section class="card final" aria-label="Mon objectif">
    <div class="valeurs">
      {#each CHAMPS as c (c.k)}<span><b data-testid={`fin-${c.k}`}>{ent(fin[c.k])}{c.u}</b><i>{c.nom}</i></span>{/each}
    </div>
    <p class="muted small">P {ent(fin.proteines * 4)} · G {ent(fin.glucides * 4)} · L {ent(fin.lipides * 9)} kcal</p>
  </section>
{/if}

<h2>Repas</h2>
<section class="card">
  {#each MOMENTS as m (m.cle)}
    <label class="row between repas"><span>{m.nom}</span>
      <span class="pct"><input inputmode="numeric" aria-label={`${m.nom} (%)`} placeholder="—" bind:value={parts[m.cle]} oninput={() => (ok = false)} /> %</span></label>
  {/each}
  {#if plan.length}<p class={{ small: true, muted: total === 100, error: total !== 100 }}>Total {total} %</p>{/if}
</section>

<button class="block" onclick={enregistrer}>Enregistrer</button>
{#if ok}<p class="center small">Enregistré ✓</p>{/if}

<style>
  .coach { border: 1px solid var(--accent); }
  .coach strong { display: block; color: var(--accent); margin-bottom: 10px; }
  .coach button { margin-top: 12px; }
  .chips { display: flex; gap: 8px; }
  .chip { flex: 1; }
  .profil { margin-top: 12px; }
  .champ { display: flex; flex-direction: column; gap: 2px; }
  .valeurs { display: flex; justify-content: space-between; gap: 8px; }
  .valeurs span { display: flex; flex-direction: column; }
  .valeurs b { font-size: 19px; }
  .valeurs i { font-style: normal; font-size: 12px; color: var(--muted); }
  .final { box-shadow: inset 0 0 0 1.5px var(--accent); }
  .final b { color: var(--accent); }
  .repas { padding: 6px 0; gap: 10px; }
  .pct { display: flex; align-items: center; gap: 6px; }
  .pct input { width: 72px; text-align: right; }
</style>
