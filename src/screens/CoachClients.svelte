<script lang="ts">
  import { listClients, envoyerDemande, retirerClient, type Lien } from '../data/coaching';
  import { listMembers, type Author } from '../data/social';
  import { frMessage } from '../lib/errors';
  import Avatar from '../components/Avatar.svelte';
  import CoachBadge from '../components/CoachBadge.svelte';

  let liens = $state<Lien[]>([]);
  let charge = $state(false);
  let erreur = $state('');
  let ajout = $state(false);
  let q = $state('');
  let trouves = $state<Author[]>([]);
  let envoyes = $state(new Set<string>());

  const charger = () => listClients().then((l) => { liens = l; charge = true; }).catch((e) => (erreur = frMessage(e)));
  $effect(() => { charger(); });
  $effect(() => {
    if (!ajout) return;
    const t = q;
    const h = setTimeout(() => listMembers(t).then((m) => (trouves = m)).catch(() => undefined), 200);
    return () => clearTimeout(h);
  });

  let clients = $derived(liens.filter((l) => l.statut === 'accepte'));
  let attente = $derived(liens.filter((l) => l.statut === 'en_attente'));
  let lies = $derived(new Set(liens.map((l) => l.membre.id)));

  async function demander(m: Author) {
    try { await envoyerDemande(m.id); envoyes = new Set([...envoyes, m.id]); charger(); } catch (e) { erreur = frMessage(e); }
  }
  async function annuler(m: Author) {
    try { await retirerClient(m.id); liens = liens.filter((l) => l.membre.id !== m.id); } catch (e) { erreur = frMessage(e); }
  }
</script>

<h1>Clients</h1>
{#if erreur}<p class="error">{erreur}</p>{/if}

{#each clients as l (l.membre.id)}
  <a class="card ligne" href={`#/coach/client/${l.membre.id}`}>
    <span class="row"><Avatar prenom={l.membre.prenom} photo={l.membre.photo_url} /><strong>{l.membre.prenom}</strong><CoachBadge on={l.membre.coach_certifie} /></span>
    <span class="muted" aria-hidden="true">›</span>
  </a>
{:else}
  {#if charge}<p class="muted center">Aucun client pour l'instant.</p>{/if}
{/each}

{#if attente.length}
  <h2>En attente</h2>
  <div class="card">
    {#each attente as l (l.membre.id)}
      <div class="list-item"><span class="row"><Avatar prenom={l.membre.prenom} photo={l.membre.photo_url} />{l.membre.prenom}</span>
        <button class="ghost" onclick={() => annuler(l.membre)} aria-label={`Annuler la demande à ${l.membre.prenom}`}>Annuler</button></div>
    {/each}
  </div>
{/if}

{#if !ajout}
  <button class="block" onclick={() => (ajout = true)}>Ajouter un client</button>
{:else}
  <h2>Ajouter un client</h2>
  <input placeholder="Rechercher un prénom" aria-label="Rechercher un membre" bind:value={q} />
  <div class="card" style="margin-top:10px">
    {#each trouves.filter((m) => !lies.has(m.id) || envoyes.has(m.id)) as m (m.id)}
      <div class="list-item"><span class="row"><Avatar prenom={m.prenom} photo={m.photo_url} />{m.prenom}</span>
        {#if envoyes.has(m.id)}<span class="muted small">Demande envoyée</span>
        {:else}<button onclick={() => demander(m)} aria-label={`Envoyer une demande à ${m.prenom}`}>Demander</button>{/if}</div>
    {:else}<p class="muted center">Aucun membre trouvé.</p>{/each}
  </div>
{/if}

<style>
  .ligne { display: flex; justify-content: space-between; align-items: center; color: var(--text); text-decoration: none; }
  .ligne .row { gap: 10px; }
  .ligne strong { font-size: 19px; }
</style>
