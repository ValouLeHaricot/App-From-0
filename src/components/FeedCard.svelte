<script lang="ts">
  import Avatar from './Avatar.svelte';
  import type { FeedItem } from '../data/social';
  import { formatDuree, formatDistance, formatPace, paceSecPerKm } from '../domain/pace';
  import { frDate } from '../domain/week';

  let { item, moi, suivi, ontoggle }: { item: FeedItem; moi: boolean; suivi: boolean; ontoggle?: () => void } = $props();

  function ilYa(iso: string): string {
    const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 60) return `il y a ${Math.max(1, m)} min`;
    if (m < 24 * 60) return `il y a ${Math.round(m / 60)} h`;
    return frDate(iso);
  }
  let course = $derived(item.session.series.length === 1 && item.session.series[0].distance_m ? item.session.series[0] : null);
</script>

<div class="card">
  <div class="row between">
    <span class="row"><Avatar prenom={item.auteur.prenom} photo={item.auteur.photo_url} />
      <span><strong>{moi ? 'Moi' : item.auteur.prenom}</strong><br /><span class="muted small">{ilYa(item.session.fin ?? item.session.debut)}</span></span></span>
    {#if !moi && ontoggle}<button class={suivi ? 'ghost' : ''} onclick={ontoggle}>{suivi ? 'Suivi' : 'Suivre'}</button>{/if}
  </div>
  <a class="corps" href={`#/historique/${item.session.id}`}>
    <strong>{item.session.nom}</strong>
    <span class="muted small">
      {#if course}
        {formatDistance(course.distance_m!)} · {course.duree_s ? formatDuree(course.duree_s) : ''}{#if course.duree_s}{' · '}{formatPace(paceSecPerKm(course.distance_m!, course.duree_s)!)}{/if}
      {:else}
        {item.nbExos} exo{item.nbExos > 1 ? 's' : ''} · {formatDuree(item.dureeS)}{#if item.recordsBattus}{' · '}🏆 {item.recordsBattus} record{item.recordsBattus > 1 ? 's' : ''}{/if}
      {/if}
    </span>
  </a>
</div>

<style>.corps { display: flex; flex-direction: column; gap: 2px; margin-top: 10px; color: var(--text); text-decoration: none; }</style>
