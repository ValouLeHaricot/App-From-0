<script lang="ts">
  import { retour } from '../lib/nav';
  // Autres activités que la muscu : on choisit, puis on démarre le chrono.
  import { SPORTS } from '../domain/sports';
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button><h1>Autres activités</h1></div>
<div class="grille">
  {#each SPORTS as s (s.cle)}
    <a class="card tuile" href={`#/activite/${s.cle}`}><span class="em" aria-hidden="true">{s.emoji}</span><strong>{s.nom}</strong></a>
  {/each}
</div>
<a class="btn ghost block" href="#/course">Ajouter une activité déjà faite</a>

<style>
  .grille { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
  .tuile { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 22px 8px; color: var(--text); text-decoration: none; }
  .tuile strong { font-size: 20px !important; text-transform: uppercase; }
  .em { font-size: 40px; }
</style>
