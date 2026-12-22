<script lang="ts">
  // Calcul de l'objectif nutrition, ajustements (+/−), objectif final et repas en %.
  // Le même écran sert au membre (Mon suivi › Objectif) et au coach (fiche client › Objectifs).
  import { MOMENTS, objectifs, type Macros, type ProfilNutrition } from '../domain/nutrition';
  import { nombreSigne } from '../lib/objectifsJour';
  import { fmtNum } from '../lib/num';
  import { ent } from '../lib/fmt';

  let { profil, poids, seances, ajust = $bindable(), parts = $bindable(), titreAjust = 'Mes ajustements', titreFinal = 'Mon objectif', onchange = () => {} }: {
    profil: ProfilNutrition | null; poids: number | null; seances: number;
    ajust: Record<keyof Macros, string>; parts: Record<string, string>;
    titreAjust?: string; titreFinal?: string; onchange?: () => void;
  } = $props();

  const CHAMPS = [
    { k: 'kcal', nom: 'Kcal', label: 'Ajustement kcal', u: '' }, { k: 'proteines', nom: 'Protéines', label: 'Ajustement protéines (g)', u: ' g' },
    { k: 'glucides', nom: 'Glucides', label: 'Ajustement glucides (g)', u: ' g' }, { k: 'lipides', nom: 'Lipides', label: 'Ajustement lipides (g)', u: ' g' },
  ] as const;

  let deltas = $derived({ kcal: nombreSigne(ajust.kcal), proteines: nombreSigne(ajust.proteines), glucides: nombreSigne(ajust.glucides), lipides: nombreSigne(ajust.lipides) });
  let calc = $derived(profil ? objectifs(profil) : null);
  let fin = $derived(profil ? objectifs(profil, deltas) : null);
  let total = $derived(MOMENTS.reduce((s, m) => s + Math.max(0, nombreSigne(parts[m.cle] ?? '')), 0));
</script>

{#if calc && fin}
  <h2>Calcul</h2>
  <section class="card" aria-label="Calcul">
    <div class="valeurs">
      {#each CHAMPS as c (c.k)}<span><b data-testid={`calc-${c.k}`}>{ent(calc[c.k])}{c.u}</b><i>{c.nom}</i></span>{/each}
    </div>
    <p class="muted small">{poids != null ? `${fmtNum(poids)} kg` : '70 kg (pas de pesée)'} · {seances} séance{seances > 1 ? 's' : ''} prévue{seances > 1 ? 's' : ''} cette semaine</p>
  </section>

  <h2>{titreAjust}</h2>
  <section class="card grid2">
    {#each CHAMPS as c (c.k)}
      <label class="champ"><span class="muted small">{c.nom}{c.u ? ' (g)' : ''}</span>
        <input inputmode="text" aria-label={c.label} placeholder="+0" bind:value={ajust[c.k]} oninput={onchange} /></label>
    {/each}
  </section>

  <h2>{titreFinal}</h2>
  <section class="card final" aria-label={titreFinal}>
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
      <span class="pct"><input inputmode="numeric" aria-label={`${m.nom} (%)`} placeholder="—" bind:value={parts[m.cle]} oninput={onchange} /> %</span></label>
  {/each}
  {#if total}<p class={{ small: true, muted: total === 100, error: total !== 100 }}>Total {total} %</p>{/if}
</section>

<style>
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
