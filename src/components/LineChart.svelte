<script lang="ts">
  import { frDate } from '../domain/week';
  import { fmtNum } from '../lib/num';

  let { points, goal = null, unit = '', mini = false }: { points: { x: string; y: number }[]; goal?: number | null; unit?: string; mini?: boolean } = $props();

  const W = 320;
  let H = $derived(mini ? 70 : 180);
  const P = 8;
  let pts = $derived([...points].sort((a, b) => a.x.localeCompare(b.x)));
  let ys = $derived([...pts.map((p) => p.y), ...(goal != null ? [goal] : [])]);
  let min = $derived(Math.min(...ys));
  let max = $derived(Math.max(...ys));
  let t0 = $derived(pts.length ? new Date(pts[0].x).getTime() : 0);
  let t1 = $derived(pts.length ? new Date(pts.at(-1)!.x).getTime() : 1);
  const sx = (x: string) => P + ((new Date(x).getTime() - t0) / Math.max(1, t1 - t0)) * (W - 2 * P);
  const sy = (y: number) => P + (1 - (y - min) / Math.max(0.1, max - min)) * (H - 2 * P);
  let d = $derived(pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' '));
</script>

{#if pts.length < 2}
  <p class="muted small center">Pas encore assez de mesures</p>
{:else}
  <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Courbe">
    {#if goal != null}<line x1={P} x2={W - P} y1={sy(goal)} y2={sy(goal)} class="goal" />{/if}
    <path {d} class="line" />
    {#if !mini}{#each pts as p}<circle cx={sx(p.x)} cy={sy(p.y)} r="3" class="pt" />{/each}{/if}
  </svg>
  {#if !mini}<div class="row between muted small"><span>{frDate(pts[0].x)}</span><span>{fmtNum(min)}–{fmtNum(max)} {unit}</span><span>{frDate(pts.at(-1)!.x)}</span></div>{/if}
{/if}

<style>
  svg { width: 100%; height: auto; display: block; }
  .line { fill: none; stroke: var(--accent); stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round; }
  .goal { stroke: var(--muted); stroke-dasharray: 4 4; }
  .pt { fill: var(--accent); }
</style>
