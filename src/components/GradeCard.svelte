<script lang="ts">
  import { gradeOf, PTS_SEANCE, PTS_PR, PTS_SEMAINE } from '../domain/grades';
  let { pts }: { pts: number } = $props();
  let g = $derived(gradeOf(pts));
  let pct = $derived(Math.round(g.progression * 100));
  let details = $state(false);
</script>

<button class="card grade" style={`--g:${g.grade.couleur}`} onclick={() => (details = !details)} aria-expanded={details}>
  <span class="medaille" aria-hidden="true">{g.grade.icone}</span>
  <span class="corps">
    <span class="row between"><strong class="nom">{g.grade.nom}</strong><span class="pts">{pts} pts</span></span>
    <span class="barre" role="progressbar" aria-label="Progression vers le grade suivant" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct}><span style={`width:${pct}%`}></span></span>
    <span class="muted small">{g.suivant ? `Encore ${g.reste} pts pour ${g.suivant.nom}` : 'Grade maximum atteint'}</span>
    {#if details}<span class="muted small regle">+{PTS_SEANCE} par séance · +{PTS_PR} par record · +{PTS_SEMAINE} par semaine tenue (toutes les séances du programme faites)</span>{/if}
  </span>
</button>

<style>
  .grade { display: flex; gap: 14px; align-items: center; width: 100%; text-align: left; color: var(--text); font-weight: normal;
    background: linear-gradient(120deg, color-mix(in srgb, var(--g) 22%, var(--surface)), var(--surface) 70%); }
  .medaille { font-size: 40px; line-height: 1; filter: drop-shadow(0 4px 10px color-mix(in srgb, var(--g) 60%, transparent)); }
  .corps { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
  .nom { font-size: 24px !important; text-transform: uppercase; font-style: italic; color: var(--g); }
  .pts { font-weight: 700; }
  .barre { height: 8px; border-radius: 99px; background: var(--surface-2); overflow: hidden; display: block; }
  .barre span { display: block; height: 100%; background: var(--g); border-radius: 99px; }
  .regle { line-height: 1.4; }
</style>
