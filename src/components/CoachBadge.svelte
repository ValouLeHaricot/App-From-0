<script lang="ts">
  let { on = false }: { on?: boolean } = $props();
</script>

{#if on}<span class="cb"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.0 1.5 L14.2 3.7 L17.2 2.9 L18.1 5.9 L21.1 6.8 L20.3 9.8 L22.5 12.0 L20.3 14.2 L21.1 17.2 L18.1 18.1 L17.2 21.1 L14.2 20.3 L12.0 22.5 L9.8 20.3 L6.8 21.1 L5.9 18.1 L2.9 17.3 L3.7 14.2 L1.5 12.0 L3.7 9.8 L2.9 6.7 L5.9 5.9 L6.7 2.9 L9.8 3.7Z"/><path class="v" d="m8.3 12.4 2.5 2.5 4.9-5.2"/></svg>Coach certifié</span>{/if}

<style>
  .cb { display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px 1px 4px; border-radius: 99px; font-size: 11px; font-weight: 700;
    text-transform: uppercase; letter-spacing: .03em; font-family: 'Inter', sans-serif; vertical-align: middle;
    color: #3B9EFF; background: color-mix(in srgb, #3B9EFF 16%, transparent); border: 1px solid color-mix(in srgb, #3B9EFF 45%, transparent); }
  svg { width: 15px; height: 15px; }
  svg path:first-child { fill: #3B9EFF; }
  .v { fill: none; stroke: #fff; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
</style>
