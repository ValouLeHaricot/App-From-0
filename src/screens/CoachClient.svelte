<script lang="ts">
  import { retour } from '../lib/nav';
  import { getMembre, memberPoints, type Author } from '../data/social';
  import { frMessage } from '../lib/errors';
  import Avatar from '../components/Avatar.svelte';
  import GradeBadge from '../components/GradeBadge.svelte';
  import ProgrammeClient from '../components/coach/ProgrammeClient.svelte';
  import SuiviClient from '../components/coach/SuiviClient.svelte';
  import ObjectifsClient from '../components/coach/ObjectifsClient.svelte';

  type OngletClient = 'programme' | 'suivi' | 'objectifs';
  let { id, onglet = 'programme', jour = '' }: { id: string; onglet?: string; jour?: string } = $props();
  const ONGLETS: { cle: OngletClient; nom: string }[] = [{ cle: 'programme', nom: 'Programme' }, { cle: 'suivi', nom: 'Suivi' }, { cle: 'objectifs', nom: 'Objectifs' }];
  let actif = $derived<OngletClient>(ONGLETS.some((o) => o.cle === onglet) ? (onglet as OngletClient) : 'programme');
  let membre = $state<Author | null>(null);
  let pts = $state<number | null>(null);
  let erreur = $state('');

  $effect(() => {
    const uid = id;
    getMembre(uid).then((m) => (membre = m)).catch((e) => (erreur = frMessage(e)));
    memberPoints([uid]).then((m) => (pts = m.get(uid) ?? 0)).catch(() => undefined);
  });
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button></div>
{#if erreur}<p class="error">{erreur}</p>{/if}

{#if membre}
  <div class="row tete"><Avatar prenom={membre.prenom} photo={membre.photo_url} big />
    <span class="nom"><h1>{membre.prenom}</h1><GradeBadge {pts} /></span></div>

  <nav class="switch" aria-label={`Fiche de ${membre.prenom}`}>
    {#each ONGLETS as o (o.cle)}
      <a href={`#/coach/client/${id}/${o.cle}`} class={{ on: o.cle === actif }} aria-current={o.cle === actif ? 'page' : undefined}>{o.nom}</a>
    {/each}
  </nav>

  {#if actif === 'programme'}<ProgrammeClient client={id} prenom={membre.prenom} />
  {:else if actif === 'suivi'}<SuiviClient {id} prenom={membre.prenom} />
  {:else}<ObjectifsClient client={id} prenom={membre.prenom} {jour} />{/if}
{/if}

<style>
  .tete { margin: 4px 0 8px; }
  .nom { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  .nom h1 { margin: 0; }
  .switch { display: flex; gap: 4px; padding: 4px; margin: 8px 0 14px; border-radius: 999px; background: var(--surface-2); border: 1px solid var(--border); }
  .switch a { flex: 1; text-align: center; padding: 9px 4px; border-radius: 999px; color: var(--muted); text-decoration: none; font-weight: 600; font-size: 14px; }
  .switch a.on { background: var(--accent-grad, var(--accent)); color: var(--accent-text, #fff); }
</style>
