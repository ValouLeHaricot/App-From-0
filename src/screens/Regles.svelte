<script lang="ts">
  import DateField from '../components/DateField.svelte';
  import { listPeriods, addPeriod, updatePeriod, deletePeriod } from '../data/body';
  import { isoDay, frDate } from '../domain/week';
  import { frMessage } from '../lib/errors';
  import type { Period } from '../lib/types';

  let periodes = $state<Period[]>([]);
  let debut = $state(isoDay(new Date()));
  let fin = $state('');
  let erreur = $state('');

  const charger = () => listPeriods().then((p) => (periodes = p)).catch((e) => (erreur = frMessage(e)));
  $effect(() => { charger(); });

  async function ajouter() {
    erreur = '';
    if (fin && fin < debut) { erreur = 'La fin doit être après le début.'; return; }
    try { await addPeriod({ debut, fin: fin || null }); fin = ''; await charger(); } catch (e) { erreur = frMessage(e); }
  }
  async function terminer(p: Period) {
    try { await updatePeriod({ ...p, fin: isoDay(new Date()) }); await charger(); } catch (e) { erreur = frMessage(e); }
  }
  async function supprimer(id: string) {
    if (!confirm('Supprimer cette période ?')) return;
    try { await deletePeriod(id); await charger(); } catch (e) { erreur = frMessage(e); }
  }
  const jours = (p: Period) => Math.round((new Date(p.fin ?? isoDay(new Date())).getTime() - new Date(p.debut).getTime()) / 86_400_000) + 1;
</script>

<div class="topbar"><button class="icon" onclick={() => history.back()} aria-label="Retour">←</button><h1>Règles</h1></div>
<p class="muted small">Visible par toi seule.</p>
<div class="card">
  <div class="row">
    <div class="field"><label for="rg-deb">Début</label><DateField id="rg-deb" label="Début" bind:value={debut} /></div>
    <div class="field"><label for="rg-fin">Fin (facultatif)</label><DateField id="rg-fin" label="Fin (facultatif)" vide="Pas encore" bind:value={fin} /></div>
  </div>
  {#if erreur}<p class="error">{erreur}</p>{/if}
  <button class="block" onclick={ajouter}>Ajouter la période</button>
</div>
<h2>Historique</h2>
<div class="card">
  {#each periodes as p (p.id)}
    <div class="list-item">
      <span><strong>{frDate(p.debut)} → {p.fin ? frDate(p.fin) : 'en cours'}</strong><br /><span class="muted small">{jours(p)} jour{jours(p) > 1 ? 's' : ''}</span></span>
      <span class="row">{#if !p.fin}<button class="ghost" onclick={() => terminer(p)}>Finie aujourd'hui</button>{/if}
        <button class="icon" onclick={() => supprimer(p.id)} aria-label="Supprimer">✕</button></span>
    </div>
  {:else}<p class="muted center">Aucune période enregistrée.</p>{/each}
</div>
