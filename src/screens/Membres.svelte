<script lang="ts">
  import { retour } from '../lib/nav';
  import { listMembers, myFollows, follow, unfollow, type Author } from '../data/social';
  import { frMessage } from '../lib/errors';
  import Avatar from '../components/Avatar.svelte';

  let q = $state('');
  let membres = $state<Author[]>([]);
  let suivis = $state<Set<string>>(new Set());
  let erreur = $state('');

  $effect(() => {
    const t = q;
    const h = setTimeout(() => listMembers(t).then((m) => (membres = m)).catch((e) => (erreur = frMessage(e))), 200);
    return () => clearTimeout(h);
  });
  $effect(() => { myFollows().then((s) => (suivis = s)).catch(() => undefined); });

  async function basculer(id: string) {
    const avant = suivis;
    const n = new Set(suivis);
    if (n.has(id)) n.delete(id); else n.add(id);
    suivis = n;
    try { if (avant.has(id)) await unfollow(id); else await follow(id); } catch (e) { suivis = avant; erreur = frMessage(e); }
  }
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button><h1>Membres</h1></div>
<input placeholder="Rechercher un prénom" bind:value={q} />
{#if erreur}<p class="error">{erreur}</p>{/if}
<div class="card" style="margin-top:12px">
  {#each membres as m (m.id)}
    <div class="list-item"><a class="row profil" href={`#/membre/${m.id}`}><Avatar prenom={m.prenom} photo={m.photo_url} />{m.prenom}</a>
      <button class={suivis.has(m.id) ? 'ghost' : ''} onclick={() => basculer(m.id)}>{suivis.has(m.id) ? 'Suivi' : 'Suivre'}</button></div>
  {:else}<p class="muted center">Aucun membre trouvé.</p>{/each}
</div>

<style>
  .profil { color: var(--text); text-decoration: none; }
</style>
