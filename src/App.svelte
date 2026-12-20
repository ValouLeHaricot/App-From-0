<script lang="ts">
  import { route } from './lib/router';
  import BottomNav from './components/BottomNav.svelte';
  import Bientot from './screens/Bientot.svelte';
</script>

{#if $route.name === 'alimentation'}
  <Bientot titre="Alimentation" />
{:else}
  <Bientot titre="Mon suivi" />
{/if}
<BottomNav current={$route.name} />
