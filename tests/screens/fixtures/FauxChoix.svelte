<script lang="ts">
  let { onpick, titre = 'Choisir un exercice' }: { onpick: (e: unknown) => void; onclose?: () => void; titre?: string } = $props();
</script>
<p>{titre}</p>
<button onclick={() => onpick({ id: 'e7', nom: 'Tractions', description: '', type: 'poids_du_corps', muscles: [], materiel: null, image_url: null, createur: null })}>Prendre Tractions</button>
