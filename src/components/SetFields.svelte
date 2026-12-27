<script lang="ts">
  import type { ExerciseType, SetTarget } from '../lib/types';
  import { parseNum, parseChrono, fmtNum } from '../lib/num';
  import { formatChrono } from '../domain/pace';

  // `fourchette` : deux champs de reps pour l'objectif d'une séance. Le second suit le premier tant qu'on ne
  // l'a pas changé ; s'ils diffèrent, c'est une fourchette (« 8 à 12 »). Le second ne descend pas sous le premier.
  let { type, value, n, onchange, fourchette = false, unites = false }: { type: ExerciseType; value: SetTarget; n: number; onchange: (v: SetTarget) => void; fourchette?: boolean; unites?: boolean } = $props();

  const set = (patch: Partial<SetTarget>) => onchange({ ...value, ...patch });
  function setMin(v: number | null) {
    if (!fourchette) return set({ reps: v });
    const m = value.reps_max;
    const suit = m == null || m === value.reps || (v != null && m < v);
    set({ reps: v, reps_max: suit ? v : m });
  }
  const borne = (v: number | null) => (v == null || value.reps == null || v < value.reps ? value.reps : v);
  const chrono = (s: number | null) => (s == null ? '' : formatChrono(s));
</script>

<span class="sf">
  {#if type === 'reps_poids' || type === 'poids_du_corps'}
    <span class="champ"><input inputmode="numeric" aria-label={`Reps S${n}`} placeholder={unites ? '—' : 'reps'} value={value.reps ?? ''}
      oninput={(e) => setMin(parseNum(e.currentTarget.value))} />{#if unites}<span class="u">reps</span>{/if}</span>
    {#if fourchette}<span class="a">à</span><span class="champ"><input inputmode="numeric" aria-label={`Reps max S${n}`} placeholder="max" value={value.reps_max ?? ''}
      oninput={(e) => set({ reps_max: parseNum(e.currentTarget.value) })}
      onchange={(e) => { const b = borne(parseNum(e.currentTarget.value)); set({ reps_max: b }); e.currentTarget.value = b == null ? '' : String(b); }} /></span>{/if}
    <span class="champ"><input inputmode="decimal" aria-label={`Kg S${n}`} placeholder={unites ? '—' : type === 'poids_du_corps' ? '+kg' : 'kg'} value={fmtNum(value.poids)}
      oninput={(e) => set({ poids: parseNum(e.currentTarget.value) })} />{#if unites}<span class="u">{type === 'poids_du_corps' ? '+kg' : 'kg'}</span>{/if}</span>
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
  .champ { flex: 1; min-width: 0; display: flex; position: relative; }
  .champ input { flex: 1; width: 100%; }
  .u { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); font-size: 12px; color: var(--muted); pointer-events: none; }
  .champ:has(.u) input { padding-right: 34px; }
  .a { align-self: center; color: var(--muted); font-size: 13px; }
</style>
