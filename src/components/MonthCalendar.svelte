<script lang="ts">
  import { monthGrid } from '../domain/calendar';
  import { isoDay } from '../domain/week';

  let { year, month0, seances, regles, emojis = new Map(), onpick, selected = null, marques = new Set() }: {
    year: number; month0: number; seances: Set<string>; regles: Set<string>; emojis?: Map<string, string>;
    onpick?: (day: string) => void; selected?: string | null; marques?: Set<string>;
  } = $props();

  const today = isoDay(new Date());
  let grille = $derived(monthGrid(year, month0));
</script>

<div class="cal">
  {#each ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as j}<span class="tete">{j}</span>{/each}
  {#each grille as semaine}
    {#each semaine as d}
      {#if d}
        <button class={{ jour: true, regles: regles.has(d), auj: d === today, sel: d === selected, marque: marques.has(d) }} data-day={d}
          data-regles={regles.has(d) ? '' : undefined} data-seance={seances.has(d) ? '' : undefined} onclick={() => onpick?.(d)}>
          {Number(d.slice(8))}
          {#if emojis.get(d)}<span class="emo">{emojis.get(d)}</span>{:else if seances.has(d)}<span class="dot"></span>{/if}
        </button>
      {:else}<span></span>{/if}
    {/each}
  {/each}
</div>

<style>
  .cal { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; text-align: center; }
  .tete { font-size: 12px; color: var(--muted); }
  .jour { position: relative; padding: 8px 0 12px; background: none; color: var(--text); border-radius: 10px; font-weight: 500; }
  .jour.regles { background: var(--period); }
  .jour.auj { outline: 2px solid var(--accent); }
  .jour.sel { background: var(--accent-soft); }
  .dot { position: absolute; left: 50%; bottom: 4px; width: 6px; height: 6px; margin-left: -3px; border-radius: 50%; background: var(--accent); }
  .emo { position: absolute; left: 0; right: 0; bottom: -1px; font-size: 11px; line-height: 1; }
</style>
