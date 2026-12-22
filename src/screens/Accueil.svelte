<script lang="ts">
  import { me } from '../data/profiles';
  import { loadProgram, loadTemplates, loadProgramDates } from '../offline/cache';
  import { listMySessions } from '../data/sessions';
  import { getActive, startSession, type ActiveSession } from '../offline/active';
  import { feed, myFollows, follow, unfollow, memberPoints, listNotifications, nonLues, type FeedItem } from '../data/social';
  import GradeBadge from '../components/GradeBadge.svelte';
  import CoachBadge from '../components/CoachBadge.svelte';
  import { rejected, clearRejected } from '../offline/queue';
  import { plannedTemplateId, isoDay } from '../domain/week';
  import { frMessage } from '../lib/errors';
  import FeedCard from '../components/FeedCard.svelte';
  import type { Template } from '../lib/types';
  import { activiteDuPlan } from '../domain/plan';
  import type { Sport } from '../domain/sports';
  import { chargerObjectifs } from '../lib/objectifsJour';
  import { feedRecettes } from '../data/recettes';
  import RecetteCard from '../components/RecetteCard.svelte';
  import { listRepas } from '../data/nutrition';
  import { totaux } from '../domain/nutrition';
  import { ent } from '../lib/fmt';
  import { listCoachs } from '../data/coaching';

  let kcalObj = $state<number | null>(null);
  let kcalMange = $state(0);
  $effect(() => {
    const p = $me;
    chargerObjectifs(p).then((o) => (kcalObj = o.obj?.kcal ?? null)).catch(() => undefined);
    listRepas(isoDay(new Date())).then((r) => (kcalMange = totaux(r).kcal)).catch(() => undefined);
  });

  let duJour = $state<Template | null>(null);
  let sportDuJour = $state<Sport | null>(null);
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
  let mesPoints = $state<number | null>(null);
  let notifs = $state(0);
  let tirage = $state(0); // distance tirée vers le bas (px), pour l'actualisation

  async function chargerJour() {
    try {
      const [prog, tpls, ex] = await Promise.all([loadProgram(), loadTemplates(), loadProgramDates().catch(() => new Map<string, string | null>())]);
      const id = plannedTemplateId(prog, ex, new Date());
      duJour = tpls.find((t) => t.id === id) ?? null;
      sportDuJour = activiteDuPlan(id);
      if (duJour || sportDuJour) {
        const today = isoDay(new Date());
        const faites = await listMySessions().catch(() => []);
        const fait = (s: { template_id: string | null; nom?: string }) => (duJour ? s.template_id === duJour.id : s.nom === sportDuJour!.nom);
        statut = faites.some((s) => fait(s) && isoDay(new Date(s.debut)) === today) ? 'Terminée' : 'À faire';
      }
    } catch { duJour = null; }
    pret = true;
  }

  let recettes = $state<Awaited<ReturnType<typeof feedRecettes>>>([]);
  let fil = $derived([
    ...items.map((it) => ({ cle: `s${it.session.id}`, date: it.session.debut, it, rec: null })),
    ...recettes.map((rec) => ({ cle: `r${rec.recette.id}`, date: rec.recette.cree_le, it: null, rec })),
  ].sort((a, b) => b.date.localeCompare(a.date)));

  async function chargerFil(plus = false) {
    try {
      const avant = plus ? items.at(-1)?.session.debut : undefined;
      const page = await feed(avant);
      items = plus ? [...items, ...page] : page;
      finFil = page.length < 20;
      // Recettes publiées sur la même période que cette page de séances.
      const borne = finFil ? '' : page.at(-1)?.session.debut ?? '';
      const rec = (await feedRecettes(avant, 50).catch(() => [])).filter((x) => x.recette.cree_le >= borne);
      recettes = plus ? [...recettes, ...rec] : rec;
      if (!plus) suivis = await myFollows();
    } catch (e) { erreur = frMessage(e); }
    filCharge = true;
  }

  $effect(() => {
    chargerJour();
    chargerFil();
    getActive().then((a) => (act = a));
    rejected().then((n) => (refus = n)).catch(() => undefined);
    chargerSocial();
  });

  function chargerSocial() {
    const id = $me?.id;
    if (id) memberPoints([id]).then((m) => (mesPoints = m.get(id) ?? 0)).catch(() => undefined);
    Promise.all([listNotifications().then(nonLues).catch(() => 0), listCoachs().then((l) => l.filter((x) => x.statut === 'en_attente').length).catch(() => 0)])
      .then(([a, b]) => (notifs = a + b));
  }

  async function lancer() {
    if (act) { location.hash = '#/en-cours'; return; }
    if (sportDuJour) { location.hash = `#/activite/${sportDuJour.cle}`; return; }
    if (!duJour) { location.hash = '#/demarrer'; return; }
    await startSession(duJour);
    location.hash = '#/en-cours';
  }

  async function actualiser() {
    if (actualise) return;
    actualise = true;
    erreur = '';
    chargerSocial();
    await Promise.all([chargerJour(), chargerFil()]);
    actualise = false;
  }

  /** Barre de verre : remonte en haut et recharge l'accueil. */
  async function remonter() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    await actualiser();
  }

  // Tirer vers le bas quand on est déjà en haut de page : recharge (comme dans les apps natives).
  const SEUIL = 80;
  let depart: number | null = null;
  function debut(e: TouchEvent) { depart = window.scrollY <= 0 ? e.touches[0].clientY : null; tirage = 0; }
  function bouge(e: TouchEvent) { if (depart != null) tirage = Math.max(0, Math.min(140, (e.touches[0].clientY - depart) * 0.6)); }
  function fin() {
    if (depart != null && tirage >= SEUIL * 0.6) void actualiser();
    depart = null; tirage = 0;
  }

  async function basculer(id: string) {
    const avant = new Set(suivis);
    const n = new Set(suivis);
    if (n.has(id)) n.delete(id); else n.add(id);
    suivis = n;
    try { if (avant.has(id)) await unfollow(id); else await follow(id); } catch (e) { suivis = avant; erreur = frMessage(e); }
  }
</script>

<svelte:window onscroll={() => (compacte = window.scrollY > 70)} ontouchstart={debut} ontouchmove={bouge} ontouchend={fin} />

{#if tirage > 0 || actualise}
  <div class="tirage" style={`height:${actualise ? 44 : tirage}px`} aria-hidden="true"><span class={{ rond: true, tourne: actualise }}
    style={`transform:rotate(${tirage * 3}deg)`}></span></div>
{/if}

{#snippet boutons(petit: boolean)}
  <span class="icones">
    <a href="#/notifications" class={petit ? 'rond-btn' : 'btn ghost'} aria-label={notifs ? `Notifications (${notifs} non lues)` : 'Notifications'}><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>{#if notifs}<span class="pastille">{notifs > 9 ? '9+' : notifs}</span>{/if}</a>
    <a href="#/membres" class={petit ? 'rond-btn' : 'btn ghost'} aria-label="Chercher des membres"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg></a>
  </span>
{/snippet}

<div class="row between entete">
  <span class="salut"><h1>Bonjour {$me?.prenom}</h1><span class="badges"><GradeBadge pts={mesPoints} /><CoachBadge on={$me?.coach_certifie} /></span></span>
  {@render boutons(false)}
</div>

{#if compacte}
  <div class="barre glass">
    <button class="haut" onclick={remonter} aria-label="Remonter et actualiser">
      <strong>Bonjour {$me?.prenom}</strong><GradeBadge pts={mesPoints} />
    </button>
    {@render boutons(true)}
  </div>
{/if}

<div class="grid2 jour">
  <a class="card tile kcal" href="#/alimentation">
    <span class="muted small">Kcal</span>
    {#if kcalObj}<strong>{ent(Math.max(0, kcalObj - kcalMange))}</strong><span class="muted small">{ent(kcalMange)} / {ent(kcalObj)}</span>
    {:else}<strong>—</strong><span class="muted small">Régler l'objectif</span>{/if}
  </a>
  {#if !act && pret && statut === 'Terminée'}
    <div class="card tile fini">
      <span class="muted small">Séance du jour</span>
      <strong>{sportDuJour ? `${sportDuJour.emoji} ${sportDuJour.nom}` : duJour?.nom} · {statut}</strong><span class="muted small">Bravo ✓</span>
    </div>
  {:else}
  <button class="card tile" onclick={lancer}>
    <span class="muted small">{act ? 'En cours' : 'Séance du jour'}</span>
    {#if act}<strong>{act.nom}</strong><span class="muted small">Reprendre ▶</span>
    {:else if pret}
      {#if sportDuJour}<strong>{sportDuJour.emoji} {sportDuJour.nom} · {statut}</strong><span class="muted small">Démarrer ▶</span>
      {:else if duJour}<strong>{duJour.nom} · {statut}</strong><span class="muted small">Démarrer ▶</span>
      {:else}<strong>Repos</strong><span class="muted small">Aucune séance prévue</span>{/if}
    {/if}
  </button>
  {/if}
</div>

{#if refus}
  <div class="card"><p class="error" style="margin-top:0">{refus} enregistrement{refus > 1 ? 's' : ''} refusé{refus > 1 ? 's' : ''} par la base (valeur invalide ?) n'a pas pu être envoyé.</p>
    <button class="ghost" onclick={async () => { await clearRejected(); refus = 0; }}>OK, ignorer</button></div>
{/if}

<h2>Fil d'activité</h2>
{#if erreur}<p class="error">{erreur}</p>{/if}
{#each fil as f (f.cle)}
  {#if f.it}<FeedCard item={f.it} moi={f.it.auteur.id === $me?.id} suivi={suivis.has(f.it.auteur.id)} ontoggle={() => basculer(f.it!.auteur.id)} />
  {:else if f.rec}<RecetteCard recette={f.rec.recette} auteur={f.rec.auteur} moi={f.rec.auteur.id === $me?.id} />{/if}
{:else}
  {#if filCharge && !erreur}
    <div class="card center"><p>Suis des membres pour voir leurs séances</p><a class="btn" href="#/membres">Voir les membres</a></div>
  {/if}
{/each}
{#if items.length && !finFil}<button class="ghost block" onclick={() => chargerFil(true)}>Voir plus</button>{/if}

<style>
  .tile { display: flex; flex-direction: column; gap: 4px; text-align: left; color: var(--text); font-weight: normal; margin: 0; min-height: 96px; }
  .tile strong { font-size: 17px; }
  a.tile { text-decoration: none; }
  .barre { position: fixed; top: calc(env(safe-area-inset-top) + 12px); left: 12px; right: 12px; max-width: 496px; margin: 0 auto; z-index: 12;
    display: flex; align-items: center; gap: 6px; padding: 6px 6px 6px 16px; border-radius: 22px; animation: entre .2s ease-out; }
  .haut { all: unset; flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; cursor: pointer; height: 38px; }
  .haut strong { font-family: 'Barlow Condensed', sans-serif; font-size: 21px; font-weight: 800; text-transform: uppercase;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .entete { margin-bottom: 22px; align-items: flex-start; }
  .jour .tile { box-shadow: inset 0 0 0 1.5px var(--accent2); border-color: transparent; }
  .jour button.tile { background: var(--accent-grad); color: var(--accent-text); }
  .jour button.tile .muted, .jour .fini .muted { color: inherit; opacity: .8; }
  .jour .fini { background: var(--accent-grad); color: var(--accent-text); opacity: .75; }
  .salut { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  .salut h1 { margin-bottom: 0; }
  .badges { display: flex; gap: 6px; flex-wrap: wrap; }
  .icones { display: flex; gap: 8px; align-items: center; }
  .icones a { position: relative; text-decoration: none; color: var(--text); }
  .ico { width: 21px; height: 21px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; display: block; }
  .rond-btn { width: 38px; height: 38px; display: grid; place-items: center; border-radius: 50%;
    background: color-mix(in srgb, var(--text) 10%, transparent); }
  .pastille { position: absolute; top: -4px; right: -4px; min-width: 18px; height: 18px; padding: 0 4px; border-radius: 99px;
    background: var(--accent); color: var(--accent-text); font-size: 11px; font-weight: 700; display: grid; place-items: center; }
  .tirage { display: grid; place-items: center; overflow: hidden; transition: height .15s; }
  .rond { width: 24px; height: 24px; border-radius: 50%; border: 3px solid var(--surface-2); border-top-color: var(--accent); }
  .rond.tourne { animation: tourne .7s linear infinite; }
  @keyframes entre { from { opacity: 0; transform: translateY(-12px); } }
  @keyframes tourne { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .barre, .rond.tourne { animation: none; } }
</style>
