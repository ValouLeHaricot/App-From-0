<script lang="ts">
  import { retour } from '../lib/nav';
  import { listNotifications, notifsVues, marquerNotifsVues, type Notif } from '../data/social';
  import { frDate } from '../domain/week';
  import { frMessage } from '../lib/errors';
  import Avatar from '../components/Avatar.svelte';
  import CoachBadge from '../components/CoachBadge.svelte';
  import { listCoachs, accepterCoach, quitterCoach, type Lien } from '../data/coaching';

  let demandes = $state<Lien[]>([]);
  let acceptes = $state(new Set<string>());
  $effect(() => { listCoachs().then((l) => (demandes = l.filter((x) => x.statut === 'en_attente'))).catch(() => undefined); });
  async function accepter(l: Lien) {
    try { await accepterCoach(l.membre.id); acceptes = new Set([...acceptes, l.membre.id]); } catch (e) { erreur = frMessage(e); }
  }
  async function refuser(l: Lien) {
    try { await quitterCoach(l.membre.id); demandes = demandes.filter((x) => x.membre.id !== l.membre.id); } catch (e) { erreur = frMessage(e); }
  }

  let liste = $state<Notif[]>([]);
  let charge = $state(false);
  let erreur = $state('');
  const vues = notifsVues();

  $effect(() => {
    listNotifications()
      .then((n) => { liste = n; marquerNotifsVues(); })
      .catch((e) => (erreur = frMessage(e)))
      .finally(() => (charge = true));
  });

  function quand(iso: string): string {
    const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 60) return `il y a ${Math.max(1, m)} min`;
    if (m < 24 * 60) return `il y a ${Math.round(m / 60)} h`;
    return frDate(iso);
  }
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button><h1>Notifications</h1></div>
{#if erreur}<p class="error">{erreur}</p>{/if}

{#each demandes as l (l.membre.id)}
  <div class="card demande" data-nouveau="">
    <div class="row"><a href={`#/membre/${l.membre.id}`} aria-label={l.membre.prenom}><Avatar prenom={l.membre.prenom} photo={l.membre.photo_url} /></a>
      <span class="txt">{#if acceptes.has(l.membre.id)}<span><strong>{l.membre.prenom}</strong> est ton coach</span>
        {:else}<span><strong>{l.membre.prenom}</strong> veut devenir ton coach</span>{/if}<CoachBadge on={l.membre.coach_certifie} /></span></div>
    {#if !acceptes.has(l.membre.id)}
      <div class="row choix">
        <button onclick={() => accepter(l)} aria-label={`Accepter ${l.membre.prenom} comme coach`}>Accepter</button>
        <button class="ghost" onclick={() => refuser(l)} aria-label={`Refuser la demande de ${l.membre.prenom}`}>Refuser</button>
      </div>
    {/if}
  </div>
{/each}

{#each liste as n (n.id)}
  <div class={{ card: true, notif: true }} data-nouveau={n.date > vues ? '' : undefined}>
    <a href={`#/membre/${n.auteur.id}`} aria-label={n.auteur.prenom}><Avatar prenom={n.auteur.prenom} photo={n.auteur.photo_url} /></a>
    {#if n.kind === 'message'}
      <a class="txt" href={`#/historique/${n.seance_id}`}>
        <span><strong>{n.auteur.prenom}</strong> a écrit sur {n.seance_nom}</span>
        <span class="cite">« {n.texte} »</span>
        <span class="muted small">{quand(n.date)}</span>
      </a>
    {:else}
      <a class="txt" href={`#/membre/${n.auteur.id}`}><span><strong>{n.auteur.prenom}</strong> te suit maintenant</span><span class="muted small">{quand(n.date)}</span></a>
    {/if}
  </div>
{:else}
  {#if charge && !erreur}<div class="card center"><p class="muted">Rien de nouveau pour l'instant.</p></div>{/if}
{/each}

<style>
  .demande .txt { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
  .choix { margin-top: 12px; gap: 8px; }
  .choix button { flex: 1; }
  .notif { display: flex; gap: 12px; align-items: flex-start; }
  .notif[data-nouveau] { border-color: var(--accent); box-shadow: inset 3px 0 0 var(--accent); }
  .txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; color: var(--text); text-decoration: none; }
  .txt strong { font-family: inherit; font-size: inherit; }
  .cite { color: var(--muted); overflow-wrap: anywhere; }
</style>
