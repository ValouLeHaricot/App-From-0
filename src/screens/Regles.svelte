<script lang="ts">
  // Suivi des règles façon Clue : où j'en suis dans mon cycle, la journée notée en un tap
  // (flux, douleur, symptômes), un calendrier avec la prévision, et l'historique des périodes.
  import DateField from '../components/DateField.svelte';
  import { listPeriods, addPeriod, updatePeriod, deletePeriod, listCycleDays, saveCycleDay } from '../data/body';
  import { statsCycle, etatJour, actionFlux, ajouterJours, ecartJours } from '../domain/cycle';
  import { isoDay, frDate } from '../domain/week';
  import { frMessage } from '../lib/errors';
  import type { CycleDay, Douleur, Flux, Period } from '../lib/types';

  const FLUX: [Flux, string][] = [['spotting', 'Spotting'], ['leger', 'Léger'], ['moyen', 'Moyen'], ['abondant', 'Abondant']];
  const DOULEURS: [Douleur, string][] = [['legere', 'Légère'], ['moyenne', 'Moyenne'], ['forte', 'Forte']];
  const SYMPTOMES: [string, string][] = [
    ['crampes', 'Crampes'], ['dos', 'Mal de dos'], ['tete', 'Maux de tête'], ['fatigue', 'Fatigue'], ['ballonnements', 'Ballonnements'],
    ['seins', 'Seins sensibles'], ['humeur', 'Humeur changeante'], ['acne', 'Acné'], ['nausees', 'Nausées'], ['fringales', 'Fringales'],
  ];
  const MOIS = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
  const LONG = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const COURT = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
  const enDate = (d: string) => new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));

  const today = isoDay(new Date());
  let periodes = $state<Period[]>([]);
  let journal = $state<Record<string, CycleDay>>({});
  let charge = $state(false);
  let jour = $state(today);
  let mois = $state(today.slice(0, 7));
  let erreur = $state('');
  let debut = $state(today);
  let fin = $state('');

  let stats = $derived(statsCycle(periodes, today));
  let jj = $derived<CycleDay>(journal[jour] ?? { jour, flux: null, douleur: null, symptomes: [] });

  const charger = () => Promise.all([listPeriods(), listCycleDays()])
    .then(([p, j]) => { periodes = p; journal = Object.fromEntries(j.map((x) => [x.jour, x])); charge = true; })
    .catch((e) => (erreur = frMessage(e)));
  $effect(() => { charger(); });

  async function noter(maj: Partial<CycleDay>) {
    erreur = '';
    const nouveau = { ...jj, ...maj, jour };
    journal = { ...journal, [jour]: nouveau };
    try {
      await saveCycleDay(nouveau);
      if (maj.flux && maj.flux !== 'spotting') {
        const a = actionFlux(periodes, jour, today);
        if (a.type === 'creer') await addPeriod({ debut: a.debut, fin: a.fin });
        else if (a.type === 'modifier') await updatePeriod({ id: a.id, debut: a.debut, fin: a.fin });
        if (a.type !== 'aucune') periodes = await listPeriods();
      }
    } catch (e) { erreur = frMessage(e); }
  }
  const basculerSymptome = (s: string) => noter({ symptomes: jj.symptomes.includes(s) ? jj.symptomes.filter((x) => x !== s) : [...jj.symptomes, s] });

  async function commencer() {
    try { await addPeriod({ debut: today, fin: null }); await charger(); } catch (e) { erreur = frMessage(e); }
  }
  async function terminer(p: Period) {
    try { await updatePeriod({ ...p, fin: today }); await charger(); } catch (e) { erreur = frMessage(e); }
  }
  async function ajouter() {
    erreur = '';
    if (fin && fin < debut) { erreur = 'La fin doit être après le début.'; return; }
    try { await addPeriod({ debut, fin: fin || null }); fin = ''; await charger(); } catch (e) { erreur = frMessage(e); }
  }
  async function supprimer(id: string) {
    if (!confirm('Supprimer cette période ?')) return;
    try { await deletePeriod(id); await charger(); } catch (e) { erreur = frMessage(e); }
  }
  const duree = (p: Period) => ecartJours(p.debut, p.fin ?? today) + 1;

  // Calendrier du mois : lundi en premier.
  let cases = $derived.by(() => {
    const premier = `${mois}-01`;
    const decalage = (enDate(premier).getDay() + 6) % 7;
    const nb = ecartJours(premier, ajouterJours(`${mois}-28`, 4).slice(0, 7) + '-01');
    return [...Array(decalage).fill(null), ...Array.from({ length: nb }, (_, i) => ajouterJours(premier, i))] as (string | null)[];
  });
  const changerMois = (n: number) => { const d = enDate(`${mois}-01`); d.setMonth(d.getMonth() + n); mois = isoDay(d).slice(0, 7); };
</script>

<div class="topbar"><button class="icon" onclick={() => history.back()} aria-label="Retour">←</button><h1>Règles</h1></div>
<p class="muted small">Visible par toi seule.</p>
{#if erreur}<p class="error">{erreur}</p>{/if}

{#if charge}
  <section class="card hero">
    {#if stats.enCours}
      <p class="grand">Règles · jour {stats.jourRegles}</p>
      <p class="muted small">Durée habituelle : {stats.dureeRegles} jours</p>
      <button class="block" onclick={() => terminer(stats.enCours!)}>Finies aujourd'hui</button>
    {:else}
      {#if stats.jourCycle && stats.prochaine}
        <p class="grand">Jour {stats.jourCycle} du cycle</p>
        <p class="sous">
          {#if stats.dansJours! > 1}Prochaines règles dans {stats.dansJours} jours · vers le {COURT.format(enDate(stats.prochaine))}
          {:else if stats.dansJours === 1}Prochaines règles prévues demain
          {:else if stats.dansJours === 0}Prochaines règles prévues aujourd'hui
          {:else}Règles en retard de {-stats.dansJours!} jour{stats.dansJours! < -1 ? 's' : ''}{/if}
        </p>
        <p class="muted small">Cycle moyen : {stats.dureeCycle} jours</p>
      {:else}
        <p class="sous">Note le début de tes règles : l'app prévoira les suivantes.</p>
      {/if}
      <button class="block" onclick={commencer}>Mes règles commencent aujourd'hui</button>
    {/if}
  </section>

  <section class="card">
    <div class="row between entete">
      <h2 class="titre-jour">{jour === today ? "Aujourd'hui" : LONG.format(enDate(jour))}</h2>
      <div class="choix-jour"><DateField label="Jour noté" bind:value={jour} /></div>
    </div>
    <p class="etiquette">Flux</p>
    <div class="chips">
      {#each FLUX as [k, t]}<button class={{ on: jj.flux === k }} aria-pressed={jj.flux === k} onclick={() => noter({ flux: jj.flux === k ? null : k })}>{t}</button>{/each}
    </div>
    <p class="etiquette">Douleur</p>
    <div class="chips">
      {#each DOULEURS as [k, t]}<button class={{ on: jj.douleur === k }} aria-pressed={jj.douleur === k} onclick={() => noter({ douleur: jj.douleur === k ? null : k })}>{t}</button>{/each}
    </div>
    <p class="etiquette">Symptômes</p>
    <div class="chips">
      {#each SYMPTOMES as [k, t]}<button class={{ on: jj.symptomes.includes(k) }} aria-pressed={jj.symptomes.includes(k)} onclick={() => basculerSymptome(k)}>{t}</button>{/each}
    </div>
  </section>

  <section class="card">
    <div class="row between">
      <button class="icon" onclick={() => changerMois(-1)} aria-label="Mois précédent">‹</button>
      <strong class="mois">{MOIS.format(enDate(`${mois}-01`))}</strong>
      <button class="icon" onclick={() => changerMois(1)} aria-label="Mois suivant">›</button>
    </div>
    <div class="cal">
      {#each ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as l}<span class="l muted small">{l}</span>{/each}
      {#each cases as c}
        {#if c}
          <button class={{ j: true, auj: c === today, sel: c === jour }} data-etat={etatJour(c, periodes, stats, today)}
            onclick={() => (jour = c)} aria-label={LONG.format(enDate(c))}>
            {+c.slice(8)}{#if journal[c]}<i class="point"></i>{/if}
          </button>
        {:else}<span></span>{/if}
      {/each}
    </div>
    <div class="legende small muted">
      <span><i data-etat="regles"></i>Règles</span><span><i data-etat="prevu"></i>Prévues</span><span><i data-etat="fertile"></i>Fenêtre fertile (estimée)</span>
    </div>
  </section>

  <h2>Historique</h2>
  <div class="card">
    {#each periodes as p (p.id)}
      <div class="list-item">
        <span><strong>{frDate(p.debut)} → {p.fin ? frDate(p.fin) : 'en cours'}</strong><br /><span class="muted small">{duree(p)} jour{duree(p) > 1 ? 's' : ''}</span></span>
        <button class="icon" onclick={() => supprimer(p.id)} aria-label="Supprimer">✕</button>
      </div>
    {:else}<p class="muted center">Aucune période enregistrée.</p>{/each}
    <details>
      <summary>Ajouter une période passée</summary>
      <div class="row">
        <div class="field"><label for="rg-deb">Début</label><DateField id="rg-deb" label="Début" bind:value={debut} /></div>
        <div class="field"><label for="rg-fin">Fin (facultatif)</label><DateField id="rg-fin" label="Fin (facultatif)" vide="Pas encore" bind:value={fin} /></div>
      </div>
      <button class="block" onclick={ajouter}>Ajouter la période</button>
    </details>
  </div>
{/if}

<style>
  .hero { padding: 18px 16px; background: linear-gradient(150deg, color-mix(in srgb, var(--accent) 24%, var(--surface)), var(--surface) 70%); }
  .grand { font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-style: italic; text-transform: uppercase; font-size: 34px; margin: 0 0 4px; }
  .sous { margin: 0 0 4px; font-weight: 600; }
  .hero button { margin-top: 12px; }
  .entete { gap: 10px; }
  .titre-jour { margin: 0; font-size: 22px; }
  .titre-jour::first-letter { text-transform: uppercase; }
  .choix-jour { width: 170px; flex: none; }
  .etiquette { margin: 14px 0 6px; font-size: 13px; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: .04em; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .mois { text-transform: capitalize; }
  .cal { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; margin-top: 8px; }
  .l { text-align: center; }
  .j { position: relative; aspect-ratio: 1; padding: 0; border-radius: 50%; font-size: 14px; background: none; color: var(--text); border: 2px solid transparent; }
  .j[data-etat='regles'] { background: var(--accent-grad); color: #fff; }
  .j[data-etat='prevu'] { border: 2px dashed var(--accent); }
  .j[data-etat='fertile'] { background: color-mix(in srgb, var(--accent2) 28%, transparent); }
  .j.auj { font-weight: 800; text-decoration: underline; }
  .j.sel { outline: 2px solid var(--text); outline-offset: 1px; }
  .point { position: absolute; bottom: 3px; left: 50%; width: 5px; height: 5px; margin-left: -2.5px; border-radius: 50%; background: currentColor; }
  .legende { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 10px; }
  .legende i { display: inline-block; width: 12px; height: 12px; border-radius: 50%; margin-right: 5px; vertical-align: -2px; }
  .legende i[data-etat='regles'] { background: var(--accent-grad); }
  .legende i[data-etat='prevu'] { border: 2px dashed var(--accent); }
  .legende i[data-etat='fertile'] { background: color-mix(in srgb, var(--accent2) 28%, transparent); }
  details { margin-top: 10px; }
  summary { cursor: pointer; color: var(--muted); font-weight: 600; padding: 6px 0; }
</style>
