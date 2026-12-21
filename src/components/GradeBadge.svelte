<script lang="ts">
  import { gradeOf } from '../domain/grades';
  let { pts }: { pts: number | null | undefined } = $props();
  let g = $derived(pts == null ? null : gradeOf(pts).grade);
</script>

{#if g}<span class="gb" style={`--g:${g.couleur}`} title={`${pts} pts`}><span aria-hidden="true">{g.icone}</span>{g.nom}</span>{/if}

<style>
  .gb { display: inline-flex; align-items: center; gap: 3px; padding: 1px 7px 1px 4px; border-radius: 99px; font-size: 11px; font-weight: 700;
    text-transform: uppercase; letter-spacing: .03em; color: var(--g); background: color-mix(in srgb, var(--g) 16%, transparent);
    border: 1px solid color-mix(in srgb, var(--g) 40%, transparent); vertical-align: middle; font-family: 'Inter', sans-serif; }
</style>
