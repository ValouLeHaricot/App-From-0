<script lang="ts">
  import { me } from '../data/profiles';
  import { loadProgram, loadTemplates } from '../offline/cache';
  import { listMySessions } from '../data/sessions';
  import { getActive, startSession, type ActiveSession } from '../offline/active';
  import { feed, myFollows, follow, unfollow, type FeedItem } from '../data/social';
  import { rejected, clearRejected } from '../offline/queue';
  import { todayTemplateId, isoDay } from '../domain/week';
  import { frMessage } from '../lib/errors';
  import FeedCard from '../components/FeedCard.svelte';
  import type { Template } from '../lib/types';

  let duJour = $state<Template | null>(null);
  let statut = $state<'À faire' | 'Terminée' | null>(null);
  let pret = $state(false);
  let act = $state<ActiveSession | null>(null);
  let items = $state<FeedItem[]>([]);
  let suivis = $state<Set<string>>(new Set());
  let finFil = $state(false);
  let filCharge = $state(false);
  let erreur = $state('');
  let refus = $state(0);
  let compacte = $state(false);
  let actualise = $state(false);

  async function chargerJour() {
    try {
      const [prog, tpls] = await Promise.all([loadProgram(), loadTemplates()]);
      const id = todayTemplateId(prog, new Date());
      duJour = tpls.find((t) => t.id === id) ?? null;
      if (duJour) {
        const today = isoDay(new Date());
        const faites = await listMySessions().catch(() => []);
        statut = faites.some((s) => s.template_id === duJour!.id && isoDay(new Date(s.debut)) === today) ? 'Terminée' : 'À faire';
      }
    } catch { duJour = null; }
    pret = true;
  }

  async function chargerFil(plus = false) {
    try {
      const page = await feed(plus ? items.at(-1)?.session.debut : undefined);
      items = plus ? [...items, ...page] : page;
      finFil = page.length < 20;
      if (!plus) suivis = await myFollows();
    } catch (e) { erreur = frMessage(e); }
    filCharge = true;
  }

  $effect(() => {
    chargerJour();
    chargerFil();
    getActive().then((a) => (act = a));
    rejected().then((n) => (refus = n)).catch(() => undefined);
  });

  async function lancer() {
    if (act) { location.hash = '#/en-cours'; return; }
    if (!duJour) { location.hash = '#/demarrer'; return; }
    await startSession(duJour);
    location.hash = '#/en-cours';
  }

  /** Barre de verre : remonte en haut et recharge l'accueil. */
  async function remonter() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    actualise = true;
    erreur = '';
    await Promise.all([chargerJour(), chargerFil()]);
    actualise = false;
  }

  async function basculer(id: string) {
    const avant = new Set(suivis);
    const n = new Set(suivis);
    if (n.has(id)) n.delete(id); else n.add(id);
    suivis = n;
    try { if (avant.has(id)) await unfollow(id); else await follow(id); } catch (e) { suivis = avant; erreur = frMessage(e); }
  }
</script>

<svelte:window onscroll={() => (compacte = window.scrollY > 70)} />

<div class="row between"><h1>Bonjour {$me?.prenom}</h1><a href="#/membres" class="btn ghost" aria-label="Membres">👥</a></div>

{#if compacte}
  <div class="barre glass">
    <button class="haut" onclick={remonter} aria-label="Remonter et actualiser">
      <strong>Bonjour {$me?.prenom}</strong><span class={{ maj: true, tourne: actualise }} aria-hidden="true">↻</span>
    </button>
    <a href="#/membres" class="membres" aria-label="Membres">👥</a>
  </div>
{/if}

<div class="grid2">
  <div class="card tile off"><span class="muted small">Kcal</span><strong>—</strong><span class="muted small">Bientôt</span></div>
  <button class="card tile" onclick={lancer}>
    <span class="muted small">{act ? 'En cours' : 'Séance du jour'}</span>
    {#if act}<strong>{act.nom}</strong><span class="muted small">Reprendre ▶</span>
    {:else if pret}
      {#if duJour}<strong>{duJour.nom} · {statut}</strong><span class="muted small">{statut === 'À faire' ? 'Démarrer ▶' : 'Bravo ✓'}</span>
      {:else}<strong>Repos</strong><span class="muted small">Aucune séance prévue</span>{/if}
    {/if}
  </button>
</div>

{#if refus}
  <div class="card"><p class="error" style="margin-top:0">{refus} enregistrement{refus > 1 ? 's' : ''} refusé{refus > 1 ? 's' : ''} par la base (valeur invalide ?) n'a pas pu être envoyé.</p>
    <button class="ghost" onclick={async () => { await clearRejected(); refus = 0; }}>OK, ignorer</button></div>
{/if}

<h2>Fil d'activité</h2>
{#if erreur}<p class="error">{erreur}</p>{/if}
{#each items as it (it.session.id)}
  <FeedCard item={it} moi={it.auteur.id === $me?.id} suivi={suivis.has(it.auteur.id)} ontoggle={() => basculer(it.auteur.id)} />
{:else}
  {#if filCharge && !erreur}
    <div class="card center"><p>Suis des membres pour voir leurs séances</p><a class="btn" href="#/membres">Voir les membres</a></div>
  {/if}
{/each}
{#if items.length && !finFil}<button class="ghost block" onclick={() => chargerFil(true)}>Voir plus</button>{/if}

<style>
  .tile { display: flex; flex-direction: column; gap: 4px; text-align: left; color: var(--text); font-weight: normal; margin: 0; min-height: 96px; }
  .tile strong { font-size: 17px; }
  .off { opacity: .6; }
  .barre { position: fixed; top: calc(env(safe-area-inset-top) + 8px); left: 12px; right: 12px; max-width: 496px; margin: 0 auto; z-index: 12;
    display: flex; align-items: center; gap: 6px; padding: 6px 6px 6px 16px; border-radius: 22px; animation: entre .2s ease-out; }
  .haut { all: unset; flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; cursor: pointer; height: 38px; }
  .haut strong { font-family: 'Barlow Condensed', sans-serif; font-size: 21px; font-weight: 800; text-transform: uppercase;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .maj { color: var(--muted); font-size: 18px; }
  .maj.tourne { animation: tourne .8s linear infinite; display: inline-block; }
  .membres { width: 38px; height: 38px; display: grid; place-items: center; border-radius: 50%; text-decoration: none;
    background: color-mix(in srgb, var(--text) 10%, transparent); }
  @keyframes entre { from { opacity: 0; transform: translateY(-12px); } }
  @keyframes tourne { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .barre, .maj.tourne { animation: none; } }
</style>
