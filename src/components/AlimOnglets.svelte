<script lang="ts">
  let { actif }: { actif: 'journal' | 'aliments' | 'recettes' } = $props();
  const ONGLETS = [
    { cle: 'journal', nom: 'Journalier', href: '#/alimentation' },
    { cle: 'aliments', nom: 'Aliments', href: '#/aliments' },
    { cle: 'recettes', nom: 'Recettes', href: '#/recettes' },
  ] as const;
</script>

<h1>Alimentation</h1>
<nav class="switch" aria-label="Alimentation">
  {#each ONGLETS as o (o.cle)}
    <a href={o.href} class={{ on: o.cle === actif }} aria-current={o.cle === actif ? 'page' : undefined}>{o.nom}</a>
  {/each}
</nav>

<style>
  .switch { display: flex; gap: 4px; padding: 4px; margin: 8px 0 14px; border-radius: 999px; background: var(--surface-2); border: 1px solid var(--border); }
  .switch a { flex: 1; text-align: center; padding: 9px 4px; border-radius: 999px; color: var(--muted); text-decoration: none; font-weight: 600; font-size: 14px; }
  .switch a.on { background: var(--accent-grad, var(--accent)); color: var(--accent-text, #fff); }
</style>
