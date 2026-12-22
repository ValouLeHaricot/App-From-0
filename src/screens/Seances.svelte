<script lang="ts">
  import { listTemplates, duplicateTemplate, deleteTemplate } from '../data/templates';
  import { getProgram, getProgramDates, getProgramDetails, setIndispo, type JourPlan, setProgramDay, setProgramDate, clearProgramDate, getProgramSeries, setProgramSeries, deleteProgramSeries } from '../data/program';
  import { SPORTS } from '../domain/sports';
  import { activiteDuPlan, datesRecurrence, PREFIXE_ACTIVITE } from '../domain/plan';
  import DateField from '../components/DateField.svelte';
  import { frMessage } from '../lib/errors';
  import { JOURS, isoDay, weekdayIndex, plannedTemplateId } from '../domain/week';
  import { MOIS } from '../domain/calendar';
  import MonthCalendar from '../components/MonthCalendar.svelte';
  import { listRdvClient, heureDe, jourDe, type RendezVous } from '../data/rdv';
  import type { Template, WeekProgram } from '../lib/types';

  let modeles = $state<Template[]>([]);
  let prog = $state<WeekProgram>([]);
  let exceptions = $state(new Map<string, string | null>());
  const now = new Date();
  let year = $state(now.getFullYear());
  let month0 = $state(now.getMonth());
  let jourChoisi = $state<string | null>(null);
  let choix = $state<string | null>(null);
  let erreur = $state('');
  let charge = $state(false);
  let aSupprimer = $state<string | null>(null);
  let series = $state(new Map<string, string>());
  let details = $state(new Map<string, JourPlan>());
  const INDISPO = 'indispo';
  let mesModeles = $derived(modeles.filter((m) => !m.coach));
  let repeter = $state(false);
  let du = $state('');
  let au = $state('');
  let pas = $state<'semaine' | 'jour'>('semaine');

  async function charger() {
    try {
      [modeles, prog, exceptions, series, details] = await Promise.all([listTemplates(), getProgram(), getProgramDates().catch(() => new Map<string, string | null>()),
        getProgramSeries().catch(() => new Map<string, string>()), getProgramDetails().catch(() => new Map<string, JourPlan>())]);
    }
    catch (e) { erreur = frMessage(e); }
    finally { charge = true; }
  }
  $effect(() => { charger(); });
  // Rendez-vous posés par mon coach sur le mois affiché.
  let rdvs = $state<RendezVous[]>([]);
  $effect(() => {
    const du = new Date(year, month0, 1), au = new Date(year, month0 + 1, 1), cle = `${year}-${month0}`;
    listRdvClient(du.toISOString(), au.toISOString()).then((r) => { if (`${year}-${month0}` === cle) rdvs = r; }).catch(() => undefined);
  });
  const finRdv = (r: RendezVous) => heureDe(new Date(new Date(r.debut).getTime() + r.duree_min * 60000).toISOString());
  const nomRdv = (r: RendezVous) => r.genre === 'seance'
    ? `${modeles.find((m) => m.id === r.modele_id)?.emoji ?? '🏋️'} Séance avec ton coach${modeles.find((m) => m.id === r.modele_id) ? ' : ' + modeles.find((m) => m.id === r.modele_id)!.nom : ''}`
    : '🤝 Accompagnement avec ton coach';
  let rdvDuJour = $derived(jourChoisi ? rdvs.filter((r) => jourDe(r.debut) === jourChoisi) : []);

  async function dupliquer(id: string) {
    try { await duplicateTemplate(id); await charger(); } catch (e) { erreur = frMessage(e); }
  }
  async function supprimer(id: string) {
    try { await deleteTemplate(id); aSupprimer = null; await charger(); } catch (e) { erreur = frMessage(e); }
  }
  const date = (d: string) => { const [y, m, j] = d.split('-').map(Number); return new Date(y, m - 1, j); };
  const prevue = (d: string) => plannedTemplateId(prog, exceptions, date(d));

  // Séance prévue chaque jour du mois affiché (emoji de la séance, sinon un point).
  let planMois = $derived.by(() => {
    const emojis = new Map<string, string>(), jours = new Set<string>();
    const n = new Date(year, month0 + 1, 0).getDate();
    for (let j = 1; j <= n; j++) {
      const d = isoDay(new Date(year, month0, j));
      if (details.get(d)?.indispo) { emojis.set(d, '🚫'); continue; }
      const id = prevue(d);
      if (!id) { if (rdvs.some((r) => jourDe(r.debut) === d)) { jours.add(d); emojis.set(d, '📅'); } continue; }
      jours.add(d);
      const e = activiteDuPlan(id)?.emoji ?? modeles.find((m) => m.id === id)?.emoji;
      if (e) emojis.set(d, e);
    }
    return { emojis, jours };
  });

  function mois(k: number) { const t = new Date(year, month0 + k, 1); year = t.getFullYear(); month0 = t.getMonth(); }
  function ouvrir(d: string) { jourChoisi = d; choix = details.get(d)?.indispo ? INDISPO : prevue(d); repeter = false; du = d; au = ''; pas = 'semaine'; }
  const titreJour = (d: string) => { const t = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(date(d)); return t[0].toUpperCase() + t.slice(1); };

  async function toutesLesSemaines() {
    if (!jourChoisi) return;
    const i = weekdayIndex(date(jourChoisi)), d = jourChoisi, avant = [...prog], avEx = new Map(exceptions);
    prog[i] = choix;
    if (exceptions.has(d)) { const m = new Map(exceptions); m.delete(d); exceptions = m; }
    jourChoisi = null;
    try { await setProgramDay(i, choix); if (avEx.has(d)) await clearProgramDate(d); }
    catch (e) { prog = avant; exceptions = avEx; erreur = frMessage(e); }
  }

  function detail(d: string, j: JourPlan | null) { const m = new Map(details); if (j) m.set(d, j); else m.delete(d); details = m; }

  async function ceJourSeulement() {
    if (!jourChoisi) return;
    const d = jourChoisi, avant = new Map(exceptions), avD = new Map(details), indispo = choix === INDISPO;
    exceptions = new Map(exceptions).set(d, indispo ? null : choix);
    detail(d, { valeur: indispo ? null : choix, indispo, coach_id: null });
    jourChoisi = null;
    try { if (indispo) await setIndispo(d); else await setProgramDate(d, choix); } catch (e) { exceptions = avant; details = avD; erreur = frMessage(e); }
  }

  async function supprimerJour() {
    if (!jourChoisi) return;
    const d = jourChoisi, avant = new Map(exceptions);
    exceptions = new Map(exceptions).set(d, null);
    detail(d, null);
    jourChoisi = null;
    try { await setProgramDate(d, null); } catch (e) { exceptions = avant; erreur = frMessage(e); }
  }

  async function creerRecurrence() {
    erreur = '';
    if (!au || au < du) { erreur = 'Choisis une date de fin après le début.'; return; }
    const dates = datesRecurrence(du, au, pas), serie = crypto.randomUUID(), avant = [new Map(exceptions), new Map(series)] as const;
    const ex = new Map(exceptions), se = new Map(series);
    for (const d of dates) { ex.set(d, choix); se.set(d, serie); }
    exceptions = ex; series = se; jourChoisi = null;
    try { await setProgramSeries(dates, choix, serie); } catch (e) { [exceptions, series] = avant; erreur = frMessage(e); }
  }

  async function supprimerRecurrence(serie: string) {
    const avant = [new Map(exceptions), new Map(series)] as const;
    const ex = new Map(exceptions), se = new Map(series);
    for (const [d, s] of series) if (s === serie) { ex.delete(d); se.delete(d); }
    exceptions = ex; series = se; jourChoisi = null;
    try { await deleteProgramSeries(serie); } catch (e) { [exceptions, series] = avant; erreur = frMessage(e); }
  }
  let parCoach = $derived(jourChoisi ? !!details.get(jourChoisi)?.coach_id : false);
  let indispoChoisi = $derived(jourChoisi ? !!details.get(jourChoisi)?.indispo : false);
  let serieChoisie = $derived(jourChoisi ? series.get(jourChoisi) ?? null : null);
  const tailleSerie = (serie: string) => [...series.values()].filter((s) => s === serie).length;

  async function revenir() {
    if (!jourChoisi) return;
    const d = jourChoisi, avant = new Map(exceptions);
    const m = new Map(exceptions); m.delete(d); exceptions = m;
    detail(d, null);
    jourChoisi = null;
    try { await clearProgramDate(d); } catch (e) { exceptions = avant; erreur = frMessage(e); }
  }

  const jours = (id: string) => prog.map((p, i) => (p === id ? JOURS[i].slice(0, 3) : null)).filter(Boolean).join(', ');
</script>

<h1>Mes séances</h1>
{#if erreur}<p class="error">{erreur}</p>{/if}
<div class="card prog">
  <div class="row between"><button class="icon" onclick={() => mois(-1)} aria-label="Mois précédent">‹</button>
    <strong>{MOIS[month0]} {year}</strong><button class="icon" onclick={() => mois(1)} aria-label="Mois suivant">›</button></div>
  <MonthCalendar {year} {month0} seances={planMois.jours} regles={new Set()} emojis={planMois.emojis} selected={jourChoisi} onpick={ouvrir} />
</div>
<div class="row duo"><a class="btn" href="#/seances/nouvelle">＋ Nouvelle séance</a>
  <a class="btn ghost" href="#/exercices">Liste d'exercices</a></div>
<h2>Séances</h2>
{#each mesModeles as m (m.id)}
  <div class="card">
    <div class="row between">
      <a href={`#/seances/${m.id}`} class="titre"><strong>{#if m.emoji}<span class="emoji">{m.emoji}</span>{/if}{m.nom}</strong><br />
        <span class="muted small">{m.exercices.length} exercice{m.exercices.length > 1 ? 's' : ''}{jours(m.id) ? ' · ' + jours(m.id) : ''}</span></a>
      <span class="row actions">
        <button class="icon" onclick={() => dupliquer(m.id)} aria-label={`Dupliquer ${m.nom}`}>⧉</button>
        {#if aSupprimer === m.id}
          <button class="danger-btn" onclick={() => supprimer(m.id)} aria-label={`Confirmer la suppression de ${m.nom}`}>Supprimer ?</button>
        {:else}
          <button class="icon" onclick={() => (aSupprimer = m.id)} aria-label={`Supprimer ${m.nom}`}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        {/if}
      </span>
    </div>
  </div>
{:else}
  {#if charge}<p class="muted center">Crée ta première séance pour commencer.</p>{/if}
{/each}

{#if jourChoisi}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="voile" onclick={() => (jourChoisi = null)}></div>
  <div class="feuille" role="dialog" aria-modal="true" aria-label={titreJour(jourChoisi)}>
    <div class="row between"><h2 style="margin:0;color:var(--text)">{titreJour(jourChoisi)}</h2>
      <button class="icon" onclick={() => (jourChoisi = null)} aria-label="Fermer">✕</button></div>
    {#each rdvDuJour as r (r.id)}
      <div class="rdv"><strong>{heureDe(r.debut)} – {finRdv(r)}</strong><span>{nomRdv(r)}</span>{#if r.note}<span class="muted small">{r.note}</span>{/if}</div>
    {/each}
    {#if parCoach}<p class="muted small coach">Prévu par ton coach</p>{/if}
    <div class="options">
      {#each modeles.filter((m) => !m.coach || m.id === prevue(jourChoisi!)) as m (m.id)}
        <button class={{ opt: true, on: choix === m.id }} aria-pressed={choix === m.id} onclick={() => (choix = m.id)}>{m.emoji ?? '🏋️'} {m.nom}</button>
      {/each}
      <button class={{ opt: true, on: choix === null }} aria-pressed={choix === null} onclick={() => (choix = null)}>😴 Repos</button>
      <button class={{ opt: true, on: choix === INDISPO }} aria-pressed={choix === INDISPO} onclick={() => (choix = INDISPO)}>🚫 Indisponible</button>
    </div>
    <p class="muted small sous-titre">Autres activités</p>
    <div class="options">
      {#each SPORTS as sp (sp.cle)}
        <button class={{ opt: true, on: choix === PREFIXE_ACTIVITE + sp.cle }} aria-pressed={choix === PREFIXE_ACTIVITE + sp.cle}
          onclick={() => (choix = PREFIXE_ACTIVITE + sp.cle)}>{sp.emoji} {sp.nom}</button>
      {/each}
    </div>
    {#if choix === INDISPO}
      <button class="block" onclick={ceJourSeulement}>Ce jour seulement</button>
    {:else if repeter}
      <div class="row duo">
        <div class="field"><label for="rp-du">Du</label><DateField id="rp-du" label="Du" bind:value={du} /></div>
        <div class="field"><label for="rp-au">Au</label><DateField id="rp-au" label="Au" vide="Choisir" bind:value={au} /></div>
      </div>
      <div class="options">
        <button class={{ opt: true, on: pas === 'semaine' }} aria-pressed={pas === 'semaine'} onclick={() => (pas = 'semaine')}>Chaque semaine</button>
        <button class={{ opt: true, on: pas === 'jour' }} aria-pressed={pas === 'jour'} onclick={() => (pas = 'jour')}>Chaque jour</button>
      </div>
      {#if erreur}<p class="error">{erreur}</p>{/if}
      <button class="block" onclick={creerRecurrence}>Créer la récurrence</button>
    {:else}
      <div class="row duo">
        <button onclick={toutesLesSemaines}>Tous les {JOURS[weekdayIndex(date(jourChoisi))].toLowerCase()}s</button>
        <button class="ghost" onclick={ceJourSeulement}>Ce jour seulement</button>
      </div>
      <button class="ghost block repeter" onclick={() => (repeter = true)}>Répéter sur une période</button>
    {/if}
    {#if prevue(jourChoisi) || indispoChoisi}<button class="link block danger" onclick={supprimerJour}>Supprimer ce jour</button>{/if}
    {#if serieChoisie}
      <button class="link block danger" onclick={() => supprimerRecurrence(serieChoisie!)}>Supprimer toute la récurrence ({tailleSerie(serieChoisie)} jours)</button>
    {/if}
    {#if exceptions.has(jourChoisi)}<button class="link block" onclick={revenir}>Revenir au programme de la semaine</button>{/if}
  </div>
{/if}

<style>
  .rdv { display: flex; flex-direction: column; gap: 2px; margin-top: 12px; padding: 10px 12px; border-radius: 14px; background: var(--surface-2); border-left: 4px solid var(--accent); }
  .voile { position: fixed; inset: 0; background: rgba(0, 0, 0, .45); z-index: 30; }
  .feuille { position: fixed; left: 0; right: 0; bottom: 0; max-width: 520px; margin: 0 auto; z-index: 31; max-height: 80vh; overflow-y: auto;
    background: linear-gradient(var(--surface), var(--surface)), var(--bg); border-radius: 24px 24px 0 0; padding: 18px 16px calc(env(safe-area-inset-bottom) + 18px); box-shadow: 0 -10px 40px rgba(0, 0, 0, .35); }
  .options { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; }
  .opt { background: var(--surface-2); color: var(--text); padding: 10px 14px; font-weight: 600; }
  .opt.on { background: var(--accent-grad); color: var(--accent-text); }
  /* Calendrier du programme en dégradé : les jours de repos sont plus pâles. */
  .prog :global(.jour) { background: var(--accent-grad); color: var(--accent-text); font-weight: 700; opacity: .45; }
  .prog :global(.jour[data-seance]) { opacity: 1; }
  .prog :global(.jour.sel) { outline: 2px solid var(--text); }
  .titre { color: var(--text); text-decoration: none; flex: 1; }
  .sous-titre { margin: 0 0 -6px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; }
  .repeter { margin-top: 8px; }
  .coach { margin: 8px 0 0; color: var(--accent); font-weight: 600; }
  .danger { color: var(--danger); }
  .duo .field { flex: 1 1 0; min-width: 0; }
  .emoji { margin-right: 6px; }
  .duo { margin-top: 8px; gap: 8px; align-items: stretch; }
  .duo > a, .duo > button { flex: 1 1 0; min-width: 0; display: flex; align-items: center; justify-content: center; text-align: center; white-space: nowrap; padding-left: 8px; padding-right: 8px; }
  .actions { gap: 6px; }
  .danger-btn { background: var(--danger); color: #fff; padding: 8px 12px; font-size: 14px; }
</style>
