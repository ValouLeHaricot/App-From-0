<script lang="ts">
  import ExoImage from '../components/ExoImage.svelte';
  import { getActive, setCurrent, discardSession, type ActiveSession } from '../offline/active';
  import { formatTarget } from '../domain/format';
  import { formatDuree } from '../domain/pace';

  let act = $state<ActiveSession | null>(null);
  let now = $state(Date.now());

  $effect(() => {
    getActive().then((a) => { if (!a) location.hash = '#/demarrer'; else act = a; });
    const t = setInterval(() => (now = Date.now()), 30_000);
    return () => clearInterval(t);
  });

  const nbFaites = (id: string) => (act?.series ?? []).filter((s) => s.exercice_id === id).length;
  function etat(id: string, total: number): 'fait' | 'en cours' | 'à faire' {
    const n = nbFaites(id);
    return n >= total ? 'fait' : n > 0 ? 'en cours' : 'à faire';
  }

  function libelle(id: string, total: number): string {
    const st = etat(id, total);
    return st === 'fait' ? '✓ Fait' : st === 'en cours' ? `${nbFaites(id)}/${total}` : 'À faire';
  }

  const lieAvant = (i: number) => i > 0 && !!act?.template.exercices[i - 1].lie;
  async function ouvrir(id: string) { await setCurrent(id); location.hash = `#/en-cours/${id}`; }
  async function abandonner() {
    if (!confirm('Abandonner la séance ? Les séries validées seront effacées.')) return;
    await discardSession();
    location.hash = '#/demarrer';
  }
</script>

{#if act}
  <div class="topbar"><h1>{act.nom}</h1><span class="muted">{formatDuree((now - new Date(act.debut).getTime()) / 1000)}</span></div>
  <p class="muted small">Choisis l'exercice que tu fais maintenant.</p>
  {#each act.template.exercices as e, i (e.exercice_id)}
    {#if !lieAvant(i) && e.lie && i < act.template.exercices.length - 1}<span class="chip ss">Superset</span>{/if}
    <button class={{ card: true, exo: true, ss: lieAvant(i) || (!!e.lie && i < act.template.exercices.length - 1), fait: etat(e.exercice_id, e.series.length) === 'fait' }} onclick={() => ouvrir(e.exercice_id)}>
      <span class="g"><ExoImage src={e.exercice?.image_url ?? null} nom={e.exercice?.nom ?? '?'} /><span><strong>{e.exercice?.nom}</strong><br /><span class="muted small">{formatTarget(e.exercice!.type, e.series)}</span></span></span>
      <span class={{ chip: true, ok: etat(e.exercice_id, e.series.length) === 'fait' }}>{libelle(e.exercice_id, e.series.length)}</span>
    </button>
  {/each}
  <a class="btn block" href="#/fin-seance">Terminer la séance</a>
  <button class="link block" onclick={abandonner}>Abandonner</button>
{/if}

<style>
  .g { display: flex; align-items: center; justify-content: flex-start; gap: 12px; text-align: left; }
  .exo { width: 100%; display: flex; justify-content: space-between; align-items: center; text-align: left; color: var(--text); font-weight: normal; }
  .exo.fait { opacity: .7; }
  .exo.ss { border-left: 3px solid var(--accent2); }
  .chip.ss { background: var(--accent2); color: var(--accent2-text); margin: 4px 0 6px; }
  .chip.ok { background: var(--ok); color: #fff; }
</style>
