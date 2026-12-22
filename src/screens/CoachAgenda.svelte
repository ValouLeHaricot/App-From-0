<script lang="ts">
  import { listClients, type Lien } from '../data/coaching';
  import { listTemplates, listTemplatesPour } from '../data/templates';
  import { listRdvCoach, creerRdv, supprimerRdv, heureDe, jourDe, type RendezVous, type GenreRdv } from '../data/rdv';
  import { isoDay } from '../domain/week';
  import { MOIS } from '../domain/calendar';
  import { frMessage } from '../lib/errors';
  import MonthCalendar from '../components/MonthCalendar.svelte';
  import Avatar from '../components/Avatar.svelte';
  import type { Template } from '../lib/types';

  const DUREES = [30, 45, 60, 90];
  let clients = $state<Lien[]>([]);
  let modeles = $state<Template[]>([]);
  let rdvs = $state<RendezVous[]>([]);
  let charge = $state(false);
  let erreur = $state('');
  const now = new Date();
  let year = $state(now.getFullYear());
  let month0 = $state(now.getMonth());
  let jour = $state(isoDay(now));
  // Formulaire du nouveau rendez-vous
  let ouvert = $state(false);
  let client = $state<string | null>(null);
  let heure = $state('18:00');
  let duree = $state(60);
  let genre = $state<GenreRdv>('seance');
  let modele = $state<string | null>(null);
  let note = $state('');
  let erreurForm = $state('');
  let persoClient = $state<Template[]>([]);
  $effect(() => {
    const c = client;
    persoClient = [];
    if (c) listTemplatesPour(c).then((p) => { if (client === c) persoClient = p; }).catch(() => undefined);
  });

  $effect(() => {
    Promise.all([listClients(), listTemplates()])
      .then(async ([l, t]) => {
        clients = l.filter((x) => x.statut === 'accepte'); modeles = t.filter((m) => !m.coach);
        const p = await Promise.all(clients.map((c) => listTemplatesPour(c.membre.id).catch(() => [] as Template[])));
        connus = new Map(p.flat().map((m) => [m.id, m]));
      })
      .catch((e) => (erreur = frMessage(e)))
      .finally(() => (charge = true));
  });
  $effect(() => {
    const du = new Date(year, month0, 1), au = new Date(year, month0 + 1, 1), cle = `${year}-${month0}`;
    listRdvCoach(du.toISOString(), au.toISOString())
      .then((r) => { if (`${year}-${month0}` === cle) rdvs = r; })
      .catch((e) => (erreur = frMessage(e)));
  });

  let jours = $derived(new Set(rdvs.map((r) => jourDe(r.debut))));
  let emojis = $derived(new Map([...jours].map((d) => [d, '📅'])));
  let duJour = $derived(rdvs.filter((r) => jourDe(r.debut) === jour));
  const membre = (id: string) => clients.find((c) => c.membre.id === id)?.membre;
  let connus = $state(new Map<string, Template>());
  const modeleDe = (id: string | null) => (id ? modeles.find((m) => m.id === id) ?? connus.get(id) : undefined);
  const fin = (r: RendezVous) => heureDe(new Date(new Date(r.debut).getTime() + r.duree_min * 60000).toISOString());
  const date = (d: string) => { const [y, m, j] = d.split('-').map(Number); return new Date(y, m - 1, j); };
  const titreJour = (d: string) => { const t = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(date(d)); return t[0].toUpperCase() + t.slice(1); };

  function mois(k: number) { const t = new Date(year, month0 + k, 1); year = t.getFullYear(); month0 = t.getMonth(); }
  function nouveau() {
    client = clients.length === 1 ? clients[0].membre.id : null;
    heure = '18:00'; duree = 60; genre = 'seance'; modele = null; note = ''; erreurForm = '';
    ouvert = true;
  }
  async function enregistrer() {
    erreurForm = '';
    if (!client) { erreurForm = 'Choisis un client.'; return; }
    if (!/^\d{2}:\d{2}$/.test(heure)) { erreurForm = 'Indique une heure.'; return; }
    if (genre === 'seance' && !modele) { erreurForm = 'Choisis une séance.'; return; }
    const [h, m] = heure.split(':').map(Number), d = date(jour);
    d.setHours(h, m, 0, 0);
    try {
      const r = await creerRdv({ client_id: client, debut: d.toISOString(), duree_min: duree, genre, modele_id: genre === 'seance' ? modele : null, note: note.trim() || null });
      const p = persoClient.find((x) => x.id === r.modele_id);
      if (p) connus = new Map(connus).set(p.id, p);
      rdvs = [...rdvs, r].sort((a, b) => a.debut.localeCompare(b.debut));
      ouvert = false;
    } catch (e) { erreurForm = frMessage(e); }
  }
  async function supprimer(r: RendezVous) {
    if (!confirm(`Annuler le rendez-vous de ${heureDe(r.debut)} avec ${membre(r.client_id)?.prenom ?? 'ce client'} ?`)) return;
    const avant = rdvs;
    rdvs = rdvs.filter((x) => x.id !== r.id);
    try { await supprimerRdv(r.id); } catch (e) { rdvs = avant; erreur = frMessage(e); }
  }
</script>

<h1>Agenda</h1>
{#if erreur}<p class="error">{erreur}</p>{/if}

<div class="card">
  <div class="row between"><button class="icon" onclick={() => mois(-1)} aria-label="Mois précédent">‹</button>
    <strong>{MOIS[month0]} {year}</strong><button class="icon" onclick={() => mois(1)} aria-label="Mois suivant">›</button></div>
  <MonthCalendar {year} {month0} seances={jours} regles={new Set()} {emojis} selected={jour} onpick={(d) => (jour = d)} />
</div>

<h2>{titreJour(jour)}</h2>
{#each duJour as r (r.id)}
  <div class="card rdv">
    <span class="heure"><strong>{heureDe(r.debut)}</strong><span class="muted small">{fin(r)}</span></span>
    <span class="txt">
      <span class="qui"><Avatar prenom={membre(r.client_id)?.prenom} photo={membre(r.client_id)?.photo_url} />{membre(r.client_id)?.prenom ?? 'Client'}</span>
      <span class="small">{r.genre === 'seance' ? `${modeleDe(r.modele_id)?.emoji ?? '🏋️'} ${modeleDe(r.modele_id)?.nom ?? 'Séance'}` : '🤝 Accompagnement'}</span>
      {#if r.note}<span class="muted small">{r.note}</span>{/if}
    </span>
    <button class="icon" onclick={() => supprimer(r)} aria-label={`Annuler le rendez-vous de ${heureDe(r.debut)}`}>✕</button>
  </div>
{:else}
  <p class="muted center">Aucun rendez-vous ce jour-là.</p>
{/each}

{#if charge && !clients.length}
  <p class="muted center">Ajoute d'abord un client pour poser un rendez-vous.</p>
  <a class="btn block" href="#/coach/clients">Ajouter un client</a>
{:else if charge}
  <button class="block" onclick={nouveau}>＋ Nouveau rendez-vous</button>
{/if}

{#if ouvert}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="voile" onclick={() => (ouvert = false)}></div>
  <div class="feuille" role="dialog" aria-modal="true" aria-label="Nouveau rendez-vous">
    <div class="row between"><h2 style="margin:0;color:var(--text)">{titreJour(jour)}</h2>
      <button class="icon" onclick={() => (ouvert = false)} aria-label="Fermer">✕</button></div>

    <p class="muted small sous-titre">Client</p>
    <div class="options">
      {#each clients as l (l.membre.id)}
        <button class={{ cl: true, on: client === l.membre.id }} aria-pressed={client === l.membre.id} onclick={() => (client = l.membre.id)}>
          <Avatar prenom={l.membre.prenom} photo={l.membre.photo_url} />{l.membre.prenom}</button>
      {/each}
    </div>

    <div class="ligne-heure">
      <label class="champ"><span class="muted small">Heure</span><input type="time" aria-label="Heure" bind:value={heure} /></label>
      <div class="champ"><span class="muted small">Durée</span>
        <div class="durees">
          {#each DUREES as d (d)}
            <button class={{ opt: true, on: duree === d }} aria-pressed={duree === d} onclick={() => (duree = d)}>{d < 60 ? `${d} min` : d === 60 ? '1 h' : '1 h 30'}</button>
          {/each}
        </div>
      </div>
    </div>

    <p class="muted small sous-titre">Type</p>
    <div class="options">
      <button class={{ opt: true, on: genre === 'seance' }} aria-pressed={genre === 'seance'} onclick={() => (genre = 'seance')}>🏋️ Séance</button>
      <button class={{ opt: true, on: genre === 'accompagnement' }} aria-pressed={genre === 'accompagnement'} onclick={() => (genre = 'accompagnement')}>🤝 Accompagnement</button>
    </div>
    {#if genre === 'seance'}
      <div class="options">
        {#each [...persoClient, ...modeles] as m (m.id)}
          <button class={{ opt: true, on: modele === m.id }} aria-pressed={modele === m.id} onclick={() => (modele = m.id)}>{m.emoji ?? '🏋️'} {m.nom}</button>
        {:else}<p class="muted small">Crée d'abord une séance dans ton espace perso.</p>{/each}
      </div>
    {/if}
    <input class="note" placeholder={genre === 'seance' ? 'Note (facultatif)' : 'Bilan, appel, point du mois…'} aria-label="Note" maxlength="300" bind:value={note} />
    {#if erreurForm}<p class="error">{erreurForm}</p>{/if}
    <button class="block" onclick={enregistrer}>Enregistrer</button>
  </div>
{/if}

<style>
  h2 { margin-top: 18px; }
  .rdv { display: flex; align-items: center; gap: 12px; }
  .heure { display: flex; flex-direction: column; align-items: center; min-width: 48px; }
  .heure strong { font-size: 18px; }
  .txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .qui { display: flex; align-items: center; gap: 8px; font-weight: 700; }
  .qui :global(.avatar), .cl :global(.avatar) { width: 26px; height: 26px; font-size: 12px; }
  .voile { position: fixed; inset: 0; background: rgba(0, 0, 0, .45); z-index: 30; }
  .feuille { position: fixed; left: 0; right: 0; bottom: 0; max-width: 520px; margin: 0 auto; z-index: 31; max-height: 85vh; overflow-y: auto;
    background: linear-gradient(var(--surface), var(--surface)), var(--bg); border-radius: 24px 24px 0 0; padding: 18px 16px calc(env(safe-area-inset-bottom) + 18px); box-shadow: 0 -10px 40px rgba(0, 0, 0, .35); }
  .sous-titre { margin: 14px 0 -6px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; }
  .options { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; }
  .opt, .cl { background: var(--surface-2); color: var(--text); padding: 10px 14px; font-weight: 600; }
  .cl { display: flex; align-items: center; gap: 8px; padding: 6px 14px 6px 6px; }
  .opt.on, .cl.on { background: var(--accent-grad); color: var(--accent-text); }
  .ligne-heure { display: flex; gap: 12px; margin-top: 14px; align-items: flex-start; }
  .champ { display: flex; flex-direction: column; gap: 4px; }
  .champ input { width: 110px; }
  .durees { display: flex; gap: 6px; flex-wrap: wrap; }
  .durees .opt { padding: 9px 11px; }
  .note { width: 100%; margin: 4px 0 12px; }
</style>
