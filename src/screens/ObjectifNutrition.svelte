<script lang="ts">
  import { me, saveProfile } from '../data/profiles';
  import { listWeighings } from '../data/body';
  import { loadProgram } from '../offline/cache';
  import { OBJECTIFS, objectifs, profilDepuis, type Macros, type ObjectifNutrition } from '../domain/nutrition';
  import { manuelDe } from '../lib/objectifsJour';
  import { parseNum, fmtNum } from '../lib/num';
  import { retour } from '../lib/nav';
  import { ent } from '../lib/fmt';
  import { frMessage } from '../lib/errors';
  import DateField from '../components/DateField.svelte';

  const CHAMPS = [
    { k: 'kcal', label: 'Kcal par jour' }, { k: 'proteines', label: 'Protéines (g)' },
    { k: 'glucides', label: 'Glucides (g)' }, { k: 'lipides', label: 'Lipides (g)' },
  ] as const;

  let objectif = $state<ObjectifNutrition>('maintenir');
  let naissance = $state('');
  let taille = $state('');
  let depart = $state('');
  let cible = $state('');
  let manuel = $state<Partial<Macros>>({});
  let poids = $state<number | null>(null);
  let semaine = $state<(string | null)[]>([]);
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
    manuel = manuelDe(p);
    Promise.all([listWeighings().catch(() => []), loadProgram().catch(() => [])]).then(([w, s]) => {
      poids = [...w].sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.kg ?? p.poids_depart ?? null;
      semaine = s; charge = true;
    });
  });

  let profil = $derived($me ? profilDepuis({ sexe: $me.sexe, date_naissance: naissance || null, taille_cm: parseNum(taille), objectif_nutrition: objectif }, poids, semaine) : null);
  let calc = $derived(profil ? objectifs(profil, manuel) : null);
  let seances = $derived(semaine.filter((v) => v != null).length);

  function saisir(k: keyof Macros, v: string) {
    const n = parseNum(v);
    const m = { ...manuel };
    if (n == null) delete m[k]; else m[k] = Math.round(n);
    manuel = m; ok = false;
  }

  async function enregistrer() {
    erreur = ''; ok = false;
    const t = parseNum(taille);
    if (t != null && (t < 100 || t > 250)) { erreur = 'Indique ta taille en cm.'; return; }
    const pd = parseNum(depart), po = parseNum(cible);
    if ((pd != null && (pd < 20 || pd > 400)) || (po != null && (po < 20 || po > 400))) { erreur = 'Indique un poids en kg.'; return; }
    try {
      await saveProfile({
        poids_depart: pd, poids_objectif: po,
        objectif_nutrition: objectif, date_naissance: naissance || null, taille_cm: t,
        kcal_obj: manuel.kcal ?? null, proteines_obj: manuel.proteines ?? null, glucides_obj: manuel.glucides ?? null, lipides_obj: manuel.lipides ?? null,
      });
      ok = true;
    } catch (e) { erreur = frMessage(e); }
  }
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button><h1>Objectif</h1></div>
{#if erreur}<p class="error">{erreur}</p>{/if}

<h2>Poids</h2>
<section class="card grid2">
  <label class="champ"><span class="muted small">Poids de départ (kg)</span><input inputmode="decimal" aria-label="Poids de départ (kg)" placeholder="—" bind:value={depart} oninput={() => (ok = false)} /></label>
  <label class="champ"><span class="muted small">Poids objectif (kg)</span><input inputmode="decimal" aria-label="Poids objectif (kg)" placeholder="—" bind:value={cible} oninput={() => (ok = false)} /></label>
</section>

<h2>Alimentation</h2>
<section class="card">
  <div class="chips">
    {#each OBJECTIFS as o (o.cle)}
      <button class={{ chip: true, on: objectif === o.cle }} aria-pressed={objectif === o.cle} onclick={() => { objectif = o.cle; ok = false; }}>{o.nom}</button>
    {/each}
  </div>
  <div class="grid2 profil">
    <label class="champ"><span class="muted small">Date de naissance</span><DateField label="Date de naissance" bind:value={naissance} vide="Choisir" /></label>
    <label class="champ"><span class="muted small">Taille (cm)</span><input inputmode="numeric" aria-label="Taille (cm)" bind:value={taille} /></label>
  </div>
  <p class="muted small">{poids != null ? `${String(poids).replace('.', ',')} kg` : '70 kg (pas de pesée)'} · {seances} séance{seances > 1 ? 's' : ''} par semaine</p>
</section>

{#if calc && charge}
  <section class="card">
    <div class="grid2">
      {#each CHAMPS as c (c.k)}
        <label class="champ"><span class="muted small">{c.label}</span>
          <input inputmode="numeric" aria-label={c.label} value={String(calc[c.k])} class={{ perso: manuel[c.k] != null }}
            onchange={(e) => saisir(c.k, e.currentTarget.value)} oninput={(e) => saisir(c.k, e.currentTarget.value)} /></label>
      {/each}
    </div>
    {#if !calc.auto}<button class="ghost recalc" onclick={() => { manuel = {}; ok = false; }}>Recalculer</button>{/if}
    <p class="muted small">P {ent(calc.proteines * 4)} · G {ent(calc.glucides * 4)} · L {ent(calc.lipides * 9)} kcal</p>
  </section>
{/if}

<button class="block" onclick={enregistrer}>Enregistrer</button>
{#if ok}<p class="center small">Enregistré ✓</p>{/if}

<style>
  .chips { display: flex; gap: 8px; }
  .chip { flex: 1; }
  .profil { margin-top: 12px; }
  .champ { display: flex; flex-direction: column; gap: 2px; }
  input.perso { border-color: var(--accent); }
  .recalc { margin-top: 10px; }
</style>
