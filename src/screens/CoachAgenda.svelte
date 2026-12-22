<script lang="ts">
  import { listClients, type Lien } from '../data/coaching';
  import { listTemplates } from '../data/templates';
  import { getProgram, getProgramDetails, poserChezClient, retirerChezClient, type JourPlan } from '../data/program';
  import { SPORTS } from '../domain/sports';
  import { activiteDuPlan, PREFIXE_ACTIVITE } from '../domain/plan';
  import { isoDay, todayTemplateId } from '../domain/week';
  import { MOIS } from '../domain/calendar';
  import { frMessage } from '../lib/errors';
  import { myId } from '../lib/supabase';
  import MonthCalendar from '../components/MonthCalendar.svelte';
  import Avatar from '../components/Avatar.svelte';
  import type { Template, WeekProgram } from '../lib/types';

  let clients = $state<Lien[]>([]);
  let client = $state<string | null>(null);
  let modeles = $state<Template[]>([]);
  let prog = $state<WeekProgram>(Array(7).fill(null));
  let details = $state(new Map<string, JourPlan>());
  let moi = $state('');
  let erreur = $state('');
  let charge = $state(false);
  const now = new Date();
  let year = $state(now.getFullYear());
  let month0 = $state(now.getMonth());
  let jourChoisi = $state<string | null>(null);
  let choix = $state<string | null>(null);

  $effect(() => {
    Promise.all([listClients(), listTemplates(), myId()])
      .then(([l, t, id]) => { clients = l.filter((x) => x.statut === 'accepte'); modeles = t.filter((m) => !m.coach); moi = id; client = clients[0]?.membre.id ?? null; })
      .catch((e) => (erreur = frMessage(e)))
      .finally(() => (charge = true));
  });
  $effect(() => {
    const c = client;
    if (!c) return;
    Promise.all([getProgram(c), getProgramDetails(c)])
      .then(([p, d]) => { if (client === c) { prog = p; details = d; } })
      .catch((e) => (erreur = frMessage(e)));
  });

  const date = (d: string) => { const [y, m, j] = d.split('-').map(Number); return new Date(y, m - 1, j); };
  type Etat = { genre: 'indispo' } | { genre: 'client'; valeur: string } | { genre: 'coach'; valeur: string } | { genre: 'libre' };
  function etat(d: string): Etat {
    const j = details.get(d);
    if (j?.indispo) return { genre: 'indispo' };
    if (j) {
      if (j.coach_id === moi && j.valeur) return { genre: 'coach', valeur: j.valeur };
      return j.valeur ? { genre: 'client', valeur: j.valeur } : { genre: 'libre' };
    }
    const v = todayTemplateId(prog, date(d));
    return v ? { genre: 'client', valeur: v } : { genre: 'libre' };
  }
  const emojiDe = (v: string) => activiteDuPlan(v)?.emoji ?? modeles.find((m) => m.id === v)?.emoji ?? '🏋️';
  const nomDe = (v: string) => activiteDuPlan(v)?.nom ?? modeles.find((m) => m.id === v)?.nom ?? 'Séance';

  let mois$ = $derived.by(() => {
    const emojis = new Map<string, string>(), jours = new Set<string>(), poses = new Set<string>();
    const n = new Date(year, month0 + 1, 0).getDate();
    for (let j = 1; j <= n; j++) {
      const d = isoDay(new Date(year, month0, j)), e = etat(d);
      if (e.genre === 'indispo') emojis.set(d, '🚫');
      else if (e.genre !== 'libre') { jours.add(d); emojis.set(d, emojiDe(e.valeur)); if (e.genre === 'coach') poses.add(d); }
    }
    return { emojis, jours, poses };
  });

  function mois(k: number) { const t = new Date(year, month0 + k, 1); year = t.getFullYear(); month0 = t.getMonth(); }
  function ouvrir(d: string) { jourChoisi = d; const e = etat(d); choix = e.genre === 'coach' ? e.valeur : null; }
  const titreJour = (d: string) => { const t = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(date(d)); return t[0].toUpperCase() + t.slice(1); };
  let etatChoisi = $derived(jourChoisi ? etat(jourChoisi) : null);
  let prenom = $derived(clients.find((c) => c.membre.id === client)?.membre.prenom ?? '');

  async function poser() {
    if (!jourChoisi || !client || !choix) return;
    const d = jourChoisi, v = choix, avant = new Map(details);
    details = new Map(details).set(d, { valeur: v, indispo: false, coach_id: moi });
    jourChoisi = null;
    try { await poserChezClient(client, d, v); } catch (e) { details = avant; erreur = frMessage(e); }
  }
  async function retirer() {
    if (!jourChoisi || !client) return;
    const d = jourChoisi, avant = new Map(details), m = new Map(details);
    m.delete(d); details = m; jourChoisi = null;
    try { await retirerChezClient(client, d); } catch (e) { details = avant; erreur = frMessage(e); }
  }
</script>

<h1>Agenda</h1>
{#if erreur}<p class="error">{erreur}</p>{/if}
{#if charge && !clients.length}
  <p class="muted center">Aucun client pour l'instant.</p>
  <a class="btn block" href="#/coach/clients">Ajouter un client</a>
{:else if clients.length}
  <div class="clients">
    {#each clients as l (l.membre.id)}
      <button class={{ cl: true, on: client === l.membre.id }} aria-pressed={client === l.membre.id} onclick={() => (client = l.membre.id)}>
        <Avatar prenom={l.membre.prenom} photo={l.membre.photo_url} />{l.membre.prenom}</button>
    {/each}
  </div>
  <div class="card prog">
    <div class="row between"><button class="icon" onclick={() => mois(-1)} aria-label="Mois précédent">‹</button>
      <strong>{MOIS[month0]} {year}</strong><button class="icon" onclick={() => mois(1)} aria-label="Mois suivant">›</button></div>
    <MonthCalendar {year} {month0} seances={mois$.jours} regles={new Set()} marques={mois$.poses} emojis={mois$.emojis} selected={jourChoisi} onpick={ouvrir} />
    <p class="legende muted small"><span><i class="pastille"></i>Posé par toi</span><span>🚫 Indisponible</span></p>
  </div>
{/if}

{#if jourChoisi && etatChoisi}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="voile" onclick={() => (jourChoisi = null)}></div>
  <div class="feuille" role="dialog" aria-modal="true" aria-label={titreJour(jourChoisi)}>
    <div class="row between"><h2 style="margin:0;color:var(--text)">{titreJour(jourChoisi)}</h2>
      <button class="icon" onclick={() => (jourChoisi = null)} aria-label="Fermer">✕</button></div>
    {#if etatChoisi.genre === 'indispo'}
      <p class="etat">🚫 {prenom} n'est pas disponible ce jour-là.</p>
    {:else if etatChoisi.genre === 'client'}
      <p class="etat">{emojiDe(etatChoisi.valeur)} {prenom} a déjà prévu : {nomDe(etatChoisi.valeur)}</p>
    {:else}
      <div class="options">
        {#each modeles as m (m.id)}
          <button class={{ opt: true, on: choix === m.id }} aria-pressed={choix === m.id} onclick={() => (choix = m.id)}>{m.emoji ?? '🏋️'} {m.nom}</button>
        {/each}
      </div>
      <p class="muted small sous-titre">Autres activités</p>
      <div class="options">
        {#each SPORTS as sp (sp.cle)}
          <button class={{ opt: true, on: choix === PREFIXE_ACTIVITE + sp.cle }} aria-pressed={choix === PREFIXE_ACTIVITE + sp.cle}
            onclick={() => (choix = PREFIXE_ACTIVITE + sp.cle)}>{sp.emoji} {sp.nom}</button>
        {/each}
      </div>
      <button class="block" disabled={!choix} onclick={poser}>Placer pour {prenom}</button>
      {#if etatChoisi.genre === 'coach'}<button class="link block danger" onclick={retirer}>Retirer</button>{/if}
    {/if}
  </div>
{/if}

<style>
  .clients { display: flex; gap: 8px; overflow-x: auto; margin-bottom: 12px; padding-bottom: 4px; }
  .cl { display: flex; align-items: center; gap: 8px; background: var(--surface-2); color: var(--text); padding: 6px 14px 6px 6px; font-weight: 600; white-space: nowrap; }
  .cl :global(.avatar) { width: 30px; height: 30px; font-size: 13px; }
  .cl.on { background: var(--accent-grad); color: var(--accent-text); }
  .prog :global(.jour) { background: var(--accent-grad); color: var(--accent-text); font-weight: 700; opacity: .45; }
  .prog :global(.jour[data-seance]) { opacity: 1; }
  .prog :global(.jour.marque) { outline: 2px solid var(--text); outline-offset: -2px; }
  .prog :global(.jour.sel) { outline: 2px solid var(--text); }
  .legende { display: flex; gap: 16px; justify-content: center; margin: 12px 0 0; }
  .legende span { display: inline-flex; align-items: center; gap: 6px; }
  .pastille { display: inline-block; width: 14px; height: 14px; border-radius: 4px; background: var(--accent-grad); outline: 2px solid var(--text); outline-offset: -2px; }
  .voile { position: fixed; inset: 0; background: rgba(0, 0, 0, .45); z-index: 30; }
  .feuille { position: fixed; left: 0; right: 0; bottom: 0; max-width: 520px; margin: 0 auto; z-index: 31; max-height: 80vh; overflow-y: auto;
    background: linear-gradient(var(--surface), var(--surface)), var(--bg); border-radius: 24px 24px 0 0; padding: 18px 16px calc(env(safe-area-inset-bottom) + 18px); box-shadow: 0 -10px 40px rgba(0, 0, 0, .35); }
  .options { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; }
  .opt { background: var(--surface-2); color: var(--text); padding: 10px 14px; font-weight: 600; }
  .opt.on { background: var(--accent-grad); color: var(--accent-text); }
  .sous-titre { margin: 0 0 -6px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; }
  .etat { margin: 18px 0 6px; font-weight: 600; }
  .danger { color: var(--danger); }
</style>
