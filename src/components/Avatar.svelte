<script lang="ts">
  let { prenom = '', photo = null, big = false }: { prenom?: string; photo?: string | null; big?: boolean } = $props();
</script>

<span class={{ avatar: true, big }}>
  {#if photo}<img src={photo} alt="" />{:else}{(prenom || '?').slice(0, 1).toUpperCase()}{/if}
</span>
