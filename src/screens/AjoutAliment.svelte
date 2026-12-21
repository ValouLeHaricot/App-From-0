<script lang="ts">
  import { addRepas } from '../data/nutrition';
  import { MOMENTS, type Moment } from '../domain/nutrition';
  import ChoixAliment from '../components/ChoixAliment.svelte';

  let { moment, jour }: { moment: string; jour: string } = $props();
  let nomMoment = $derived(MOMENTS.find((m) => m.cle === moment)?.nom ?? 'Repas');
</script>

<div class="topbar"><button class="icon" onclick={() => history.back()} aria-label="Retour">←</button><h1>{nomMoment}</h1></div>
<ChoixAliment onajout={async (a, grammes, v) => {
  await addRepas({ jour, moment: moment as Moment, aliment_id: a.id, nom: a.nom, grammes, ...v });
  location.hash = `#/alimentation/${jour}`;
}} />
