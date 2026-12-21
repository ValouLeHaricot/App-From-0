<script lang="ts">
  // Menu des exercices : recherche, favoris, et accès à la fiche de chaque exercice.
  import ChoixExercice from './ChoixExercice.svelte';
</script>

<ChoixExercice titre="Exercices" onpick={(e) => (location.hash = `#/exercices/${e.id}`)} onclose={() => history.back()} />
