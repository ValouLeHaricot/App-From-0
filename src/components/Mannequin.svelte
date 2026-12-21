<script lang="ts">
  // Corps vu de face et de dos. Mode semaine (`series`) : chaque zone est colorée selon les séries faites.
  // Mode fiche exercice (`cibles`) : seuls les muscles visés sont allumés.
  import { corpsPour, CHEVEUX } from '../lib/bodyMap';
  import { me } from '../data/profiles';
  import type { Sexe } from '../lib/types';
  import { MUSCLES_FR } from '../lib/labels';
  import { niveau } from '../domain/muscles';

  // Silhouette féminine automatique si le profil est « femme » (sexe permet de forcer, pour les tests).
  let { series, cibles, sexe }: { series?: Map<string, number>; cibles?: string[]; sexe?: Sexe } = $props();
  let femme = $derived((sexe ?? $me?.sexe) === 'femme');
  let corps = $derived(corpsPour(femme ? 'femme' : undefined));
  let choisi = $state<string | null>(null);

  const nb = (m: string) => series?.get(m) ?? 0;
  function niv(muscles: string[]): number {
    if (!muscles.length) return -1; // tête, genoux : simple silhouette
    if (cibles) return muscles.some((m) => cibles.includes(m)) ? 3 : 0;
    return Math.max(...muscles.map((m) => niveau(nb(m))));
  }
  let oublies = $derived(series ? MUSCLES_FR.filter((m) => m !== 'Cou' && nb(m) === 0) : []);
  const attr = (ms: string[]) => ms.map((m) => m.replace(/ /g, '_')).join(' ');
</script>

<div class="corps">
  {#each [['avant', 'Face'], ['arriere', 'Dos']] as [face, titre]}
    <figure>
      <svg viewBox={femme ? '0 -2 100 202' : '0 0 100 200'} role="img" aria-label={`Muscles, vue de ${titre.toLowerCase()}`}>
        {#if femme && face === 'avant'}<polygon class="cheveux" data-cheveux points={CHEVEUX.avant} />{/if}
        {#each corps.filter((z) => z.face === face) as z}
          {#each z.points as p}
            <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
            <polygon points={p} data-muscles={attr(z.muscles)} data-niveau={niv(z.muscles)}
              onclick={() => (choisi = z.muscles[0] ?? null)} />
          {/each}
        {/each}
        {#if femme && face === 'arriere'}<polygon class="cheveux" data-cheveux points={CHEVEUX.arriere} />{/if}
      </svg>
      <figcaption class="muted small">{titre}</figcaption>
    </figure>
  {/each}
</div>

{#if choisi}
  <p class="center small info">{series ? `${choisi} : ${nb(choisi)} série${nb(choisi) > 1 ? 's' : ''}` : choisi}</p>
{/if}

{#if series}
  <div class="legende small muted"><span><i data-n="0"></i>rien</span><span><i data-n="1"></i>1-3</span><span><i data-n="2"></i>4-9</span><span><i data-n="3"></i>10+ séries</span></div>
  {#if oublies.length}<p class="small oublis"><strong>Pas encore travaillé cette semaine :</strong> {oublies.join(', ')}</p>{/if}
{/if}

<style>
  .corps { display: flex; justify-content: center; gap: 8px; }
  figure { margin: 0; flex: 1; max-width: 125px; text-align: center; }
  svg { width: 100%; height: auto; display: block; }
  /* Couleurs pleines (sans transparence) calculées sur le fond du thème : lisibles sur les thèmes clairs comme sombres. */
  .corps, .legende { --m-base: color-mix(in srgb, var(--text) 16%, var(--bg)); --m-hors: color-mix(in srgb, var(--text) 32%, var(--bg)); }
  polygon { stroke: var(--bg); stroke-width: .4; cursor: pointer; transition: fill .2s; }
  polygon.cheveux { fill: color-mix(in srgb, var(--text) 24%, var(--bg)); cursor: default; }
  polygon[data-niveau='-1'] { fill: var(--m-hors); cursor: default; }
  polygon[data-niveau='0'], .legende i[data-n='0'] { fill: var(--m-base); background: var(--m-base); }
  polygon[data-niveau='1'], .legende i[data-n='1'] { fill: color-mix(in srgb, var(--accent) 38%, var(--m-base)); background: color-mix(in srgb, var(--accent) 38%, var(--m-base)); }
  polygon[data-niveau='2'], .legende i[data-n='2'] { fill: color-mix(in srgb, var(--accent) 70%, var(--m-base)); background: color-mix(in srgb, var(--accent) 70%, var(--m-base)); }
  polygon[data-niveau='3'], .legende i[data-n='3'] { fill: var(--accent); background: var(--accent); }
  .legende { display: flex; justify-content: center; gap: 12px; flex-wrap: wrap; margin-top: 8px; }
  .legende i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 4px; vertical-align: -1px; }
  .info { font-weight: 600; margin: 6px 0 0; }
  .oublis { margin: 10px 0 0; line-height: 1.4; }
  .oublis strong { font-family: inherit; font-size: inherit; }
</style>
