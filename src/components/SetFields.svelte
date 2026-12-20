<script lang="ts">
  import type { ExerciseType, SetTarget } from '../lib/types';
  import { parseNum, parseChrono, fmtNum } from '../lib/num';
  import { formatChrono } from '../domain/pace';

  let { type, value, n, onchange }: { type: ExerciseType; value: SetTarget; n: number; onchange: (v: SetTarget) => void } = $props();

  const set = (patch: Partial<SetTarget>) => onchange({ ...value, ...patch });
  const chrono = (s: number | null) => (s == null ? '' : formatChrono(s));
</script>

<span class="sf">
  {#if type === 'reps_poids' || type === 'poids_du_corps'}
    <input inputmode="numeric" aria-label={`Reps S${n}`} placeholder="reps" value={value.reps ?? ''}
      oninput={(e) => set({ reps: parseNum(e.currentTarget.value) })} />
    <input inputmode="decimal" aria-label={`Kg S${n}`} placeholder={type === 'poids_du_corps' ? '+kg' : 'kg'} value={fmtNum(value.poids)}
      oninput={(e) => set({ poids: parseNum(e.currentTarget.value) })} />
  {:else if type === 'duree'}
    <input inputmode="numeric" aria-label={`Durée S${n}`} placeholder="m:ss" value={chrono(value.duree_s)}
      onchange={(e) => set({ duree_s: parseChrono(e.currentTarget.value) })} />
  {:else}
    <input inputmode="decimal" aria-label={`Km S${n}`} placeholder="km" value={value.distance_m == null ? '' : fmtNum(value.distance_m / 1000, 2)}
      oninput={(e) => { const k = parseNum(e.currentTarget.value); set({ distance_m: k == null ? null : Math.round(k * 1000) }); }} />
    <input inputmode="numeric" aria-label={`Durée S${n}`} placeholder="m:ss" value={chrono(value.duree_s)}
      onchange={(e) => set({ duree_s: parseChrono(e.currentTarget.value) })} />
  {/if}
</span>

<style>
  .sf { display: flex; gap: 6px; flex: 1; }
  .sf input { padding: 8px; text-align: center; min-width: 0; }
</style>
