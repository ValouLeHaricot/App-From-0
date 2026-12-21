<script lang="ts">
  import { retour } from '../lib/nav';
  import { prepareLegacyImport, runLegacyImport } from '../data/legacyImport';
  import { me } from '../data/profiles';
  import { frMessage } from '../lib/errors';
  import type { LegacyPlan } from '../domain/legacy';

  let plan = $state<LegacyPlan | null>(null);
  let etape = $state('');
  let fraction = $state(0);
  let fini = $state(false);
  let envoi = $state(false);
  let erreur = $state('');

  async function lire(e: Event) {
    erreur = ''; plan = null;
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    try { plan = await prepareLegacyImport(JSON.parse(await f.text())); }
    catch (err) { erreur = err instanceof SyntaxError ? 'Fichier illisible.' : err instanceof Error && err.message.startsWith('Ce fichier') ? err.message : frMessage(err); }
  }

  async function importer() {
    if (!plan) return;
    envoi = true; erreur = '';
    try { await runLegacyImport(plan, $me, (e, f) => { etape = e; fraction = f; }); fini = true; }
    catch (err) { erreur = frMessage(err); }
    finally { envoi = false; }
  }
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button><h1>Importer mon ancienne app</h1></div>

{#if fini && plan}
  <div class="card"><p><strong>Import terminé.</strong></p>
    <p>{plan.sessions.length} séances, {plan.weighings.length} pesées et {plan.measurements.length} mesures importées.</p>
    {#if plan.illisibles}<p class="muted">{plan.illisibles} série{plan.illisibles > 1 ? 's' : ''} n'ont pas pu être lues : elles sont gardées en note.</p>{/if}
    <a class="btn block" href="#/suivi">Voir mon suivi</a></div>
{:else}
  <div class="card">
    <p>Dans l'ancienne app, touche <strong>Sauvegarder</strong> sur l'accueil pour obtenir un fichier <code>.json</code>, puis choisis-le ici.</p>
    <label class="btn ghost block">Choisir le fichier<input type="file" accept=".json,application/json" hidden onchange={lire} /></label>
  </div>
  {#if plan}
    <div class="card">
      <p><strong>Ce qui sera importé :</strong></p>
      <ul>
        <li>{plan.templates.filter((t) => t.exercices.length).length} séances modèles</li>
        <li>{plan.sessions.length} séances passées (privées)</li>
        <li>{plan.weighings.length} pesées, {plan.measurements.length} mesures</li>
        {#if plan.aCreer.length}<li>{plan.aCreer.length} exercice{plan.aCreer.length > 1 ? 's' : ''} perso créé{plan.aCreer.length > 1 ? 's' : ''} : {plan.aCreer.join(', ')}</li>{/if}
        {#if plan.illisibles}<li>{plan.illisibles} série{plan.illisibles > 1 ? 's' : ''} illisible{plan.illisibles > 1 ? 's' : ''}, gardée{plan.illisibles > 1 ? 's' : ''} en note</li>{/if}
      </ul>
      <p class="muted small">Les calories seront importées à l'étape nutrition.</p>
      {#if envoi}<progress max="1" value={fraction} style="width:100%"></progress><p class="muted small">{etape}…</p>{/if}
      <button class="block" disabled={envoi} onclick={importer}>Importer</button>
    </div>
  {/if}
  {#if erreur}<p class="error">{erreur}</p>{/if}
{/if}
