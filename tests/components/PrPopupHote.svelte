<script lang="ts">
  import PrPopup from '../../src/components/PrPopup.svelte';
  // Comme ExoEnCours : une nouvelle fonction onclose à chaque rafraîchissement.
  let { onclose, tick = 0 }: { onclose: () => void; tick?: number } = $props();
</script>
<span data-tick={tick}></span>
<PrPopup labels={['Squat : 100 kg']} onclose={() => onclose()} />
