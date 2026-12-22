<script lang="ts">
  import { me } from '../data/profiles';
  import Avatar from '../components/Avatar.svelte';
  import CoachBadge from '../components/CoachBadge.svelte';

  const TUILES = [
    { href: '#/coach/clients', titre: 'Clients', sous: 'Demandes et suivi' },
    { href: '#/coach/agenda', titre: 'Agenda', sous: 'Séances du mois' },
    { href: '#/coach/nutrition', titre: 'Nutrition', sous: 'Macros et recettes' },
  ];
</script>

<div class="row tete">
  <Avatar prenom={$me?.prenom} photo={$me?.photo_url} big />
  <span class="nom"><h1>Espace coach</h1><CoachBadge on={$me?.coach_certifie} /></span>
</div>

<div class="tuiles">
  {#each TUILES as t (t.href)}
    <a class="card tuile" href={t.href}><strong>{t.titre}</strong><span class="muted small">{t.sous}</span></a>
  {/each}
</div>

<style>
  .tete { margin-bottom: 18px; }
  .nom { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  .nom h1 { margin: 0; }
  .tuiles { display: flex; flex-direction: column; gap: 10px; }
  .tuile { margin: 0; display: flex; flex-direction: column; gap: 2px; color: var(--text); text-decoration: none; padding: 18px 16px; }
  .tuile strong { font-size: 24px; text-transform: uppercase; }
</style>
