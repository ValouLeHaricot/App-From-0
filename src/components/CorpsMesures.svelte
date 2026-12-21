<script lang="ts">
  // Mannequin des mensurations : on touche un membre pour le mesurer, les dernières valeurs sont écrites dessus.
  import { corpsPour, CHEVEUX } from '../lib/bodyMap';
  import { zoneMesure, centre } from '../lib/mesuresCorps';
  import { me } from '../data/profiles';
  import { fmtNum } from '../lib/num';
  import { ZONES, type Zone } from '../lib/types';

  let { valeurs, actif = null, onzone }: { valeurs: Partial<Record<Zone, number>>; actif?: Zone | null; onzone: (z: Zone) => void } = $props();
  let femme = $derived($me?.sexe === 'femme');
  let corps = $derived(corpsPour(femme ? 'femme' : undefined));
  const nom = (z: Zone) => ZONES.find((x) => x.key === z)?.label ?? z;

  type Groupe = { zone: Zone | null; polys: string[] };
  function groupes(face: 'avant' | 'arriere'): Groupe[] {
    const g = new Map<string, Groupe>();
    const libres: Groupe[] = [];
    for (const z of corps.filter((c) => c.face === face)) {
      for (const p of z.points) {
        const m = zoneMesure(face, z.zone, p);
        if (!m) { libres.push({ zone: null, polys: [p] }); continue; }
        if (!g.has(m)) g.set(m, { zone: m, polys: [] });
        g.get(m)!.polys.push(p);
      }
    }
    return [...libres, ...g.values()];
  }
  function etiquettes(face: 'avant' | 'arriere') {
    return groupes(face).filter((g) => g.zone && valeurs[g.zone] != null)
      .map((g) => ({ zone: g.zone as Zone, texte: fmtNum(valeurs[g.zone as Zone]), ...centre(g.polys) }));
  }
</script>

<div class="corps">
  {#each [['avant', 'Face'], ['arriere', 'Dos']] as const as [face, titre] (face)}
    <figure>
      <svg viewBox={femme ? '0 -2 100 202' : '0 0 100 200'} role="img" aria-label={`Mensurations, vue de ${titre.toLowerCase()}`}>
        {#if femme && face === 'avant'}<polygon class="cheveux" points={CHEVEUX.avant} />{/if}
        {#each groupes(face) as g, i (i)}
          {#if g.zone}
            <g role="button" tabindex="0" aria-label={nom(g.zone)} class={{ zone: true, rempli: valeurs[g.zone] != null, actif: actif === g.zone }}
              onclick={() => g.zone && onzone(g.zone)} onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && g.zone && onzone(g.zone)}>
              {#each g.polys as p (p)}<polygon points={p} />{/each}
            </g>
          {:else}
            {#each g.polys as p (p)}<polygon class="neutre" points={p} />{/each}
          {/if}
        {/each}
        {#if femme && face === 'arriere'}<polygon class="cheveux" points={CHEVEUX.arriere} />{/if}
        {#each etiquettes(face) as t (t.zone)}
          <text x={t.x} y={t.y + 2} data-testid={`val-${t.zone}`}>{t.texte}</text>
        {/each}
      </svg>
      <figcaption class="muted small">{titre}</figcaption>
    </figure>
  {/each}
</div>

<style>
  .corps { display: flex; justify-content: center; gap: 10px; --m-base: color-mix(in srgb, var(--text) 16%, var(--bg)); }
  figure { margin: 0; flex: 1; max-width: 170px; text-align: center; }
  svg { width: 100%; height: auto; display: block; }
  polygon { stroke: var(--bg); stroke-width: .4; fill: var(--m-base); }
  polygon.cheveux { fill: color-mix(in srgb, var(--text) 24%, var(--bg)); }
  polygon.neutre { fill: color-mix(in srgb, var(--text) 10%, var(--bg)); }
  .zone { cursor: pointer; outline: none; }
  .zone polygon { fill: color-mix(in srgb, var(--accent) 35%, var(--m-base)); }
  .zone.rempli polygon { fill: color-mix(in srgb, var(--accent) 65%, var(--m-base)); }
  .zone.actif polygon { fill: var(--accent); }
  text { font-size: 6px; font-weight: 800; text-anchor: middle; fill: var(--text); paint-order: stroke; stroke: var(--bg); stroke-width: 1.4px; pointer-events: none; }
</style>
