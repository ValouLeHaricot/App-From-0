<script lang="ts">
  import type { Records } from '../domain/records';
  import { fmtNum } from '../lib/num';
  import { formatChrono, formatDistance, formatPace } from '../domain/pace';
  import { frDate } from '../domain/week';

  let { rec }: { rec: Records } = $props();
  let lignes = $derived([
    rec.poidsMax && { l: 'Charge max', v: `${fmtNum(rec.poidsMax.poids)} kg × ${rec.poidsMax.reps}`, d: rec.poidsMax.date },
    rec.rm1 && { l: '1RM estimé', v: `${fmtNum(rec.rm1.valeur)} kg`, d: rec.rm1.date },
    rec.repsMax && { l: 'Max de reps', v: `${rec.repsMax.reps}`, d: rec.repsMax.date },
    rec.dureeMax && { l: 'Plus long', v: formatChrono(rec.dureeMax.duree_s), d: rec.dureeMax.date },
    rec.distanceMax && { l: 'Plus longue distance', v: formatDistance(rec.distanceMax.distance_m), d: rec.distanceMax.date },
    rec.meilleureAllure && { l: 'Meilleure allure', v: formatPace(rec.meilleureAllure.s_par_km), d: rec.meilleureAllure.date },
  ].filter(Boolean) as { l: string; v: string; d: string }[]);
</script>

{#if lignes.length}
  <div class="grid2">
    {#each lignes as r}
      <div class="rec"><span class="muted small">{r.l}</span><strong>{r.v}</strong><span class="muted small">{frDate(r.d)}</span></div>
    {/each}
  </div>
{:else}
  <p class="muted">Pas encore de record : fais une séance avec cet exercice.</p>
{/if}

<style>
  .rec { display: flex; flex-direction: column; gap: 2px; background: var(--surface-2); border-radius: 12px; padding: 10px; }
  .rec strong { font-size: 18px; }
</style>
