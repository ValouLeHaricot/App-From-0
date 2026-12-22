<script lang="ts">
  import Avatar from './Avatar.svelte';
  import GradeBadge from './GradeBadge.svelte';
  import CoachBadge from './CoachBadge.svelte';
  import type { FeedItem } from '../data/social';
  import { formatDuree, formatDistance, formatPace, paceSecPerKm } from '../domain/pace';
  import { formatKg } from '../domain/format';
  import { frDate } from '../domain/week';
  import { sportDuNom, formatPace100 } from '../domain/sports';

  let { item, moi, suivi, ontoggle }: { item: FeedItem; moi: boolean; suivi: boolean; ontoggle?: () => void } = $props();

  function ilYa(iso: string): string {
    const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 60) return `il y a ${Math.max(1, m)} min`;
    if (m < 24 * 60) return `il y a ${Math.round(m / 60)} h`;
    return frDate(iso);
  }
  // Activité saisie à la main (course, natation, rando…) : une seule série avec distance et/ou durée.
  let sport = $derived(sportDuNom(item.session.nom));
  let course = $derived.by(() => {
    const s = item.session.series;
    if (s.length !== 1) return null;
    const x = s[0];
    return x.distance_m || (x.duree_s && (sport || (!x.reps && !x.poids))) ? x : null;
  });
  let allure = $derived.by(() => {
    if (!course?.distance_m || !course.duree_s) return null;
    if (sport?.allure === '100m') return formatPace100(course.distance_m, course.duree_s);
    if (!sport || sport.allure === 'km') return formatPace(paceSecPerKm(course.distance_m, course.duree_s)!);
    return null;
  });
  let lien = $derived(`#/historique/${item.session.id}`);
</script>

<article class="card">
  <div class="row between">
    <a class="row profil" href={`#/membre/${item.auteur.id}`}><Avatar prenom={item.auteur.prenom} photo={item.auteur.photo_url} />
      <span><span class="qui"><strong>{moi ? 'Moi' : item.auteur.prenom}</strong> <GradeBadge pts={item.auteur.points} /><CoachBadge on={item.auteur.coach_certifie} /></span>
        <span class="muted small">{ilYa(item.session.fin ?? item.session.debut)}</span></span></a>
    {#if !moi && ontoggle}<button class={suivi ? 'ghost' : ''} onclick={ontoggle}>{suivi ? 'Suivi' : 'Suivre'}</button>{/if}
  </div>
  <a class="corps" href={lien}>
    <strong class="titre">{#if sport}<span aria-hidden="true">{sport.emoji} </span>{/if}{item.session.nom}</strong>
    <span class="stats">
      {#if course}
        {#if course.distance_m}<span><b>{formatDistance(course.distance_m)}</b><i>Distance</i></span>{/if}
        {#if course.duree_s}<span><b>{formatDuree(course.duree_s)}</b><i>Durée</i></span>{/if}
        {#if allure}<span><b>{allure}</b><i>Allure</i></span>{/if}
        {#if course.denivele_m}<span><b>{course.denivele_m} m</b><i>D+</i></span>{/if}
      {:else if sport}
        <span><b>{formatDuree(item.dureeS)}</b><i>Durée</i></span>
      {:else}
        <span><b>{formatDuree(item.dureeS)}</b><i>Durée</i></span>
        <span><b>{item.nbExos}</b><i>Exercice{item.nbExos > 1 ? 's' : ''}</i></span>
        {#if item.volume > 0}<span><b>{formatKg(item.volume)}</b><i>Soulevés</i></span>{/if}
      {/if}
    </span>
    {#if item.recordsBattus}<span class="pr">🏆 <span>{item.recordsBattus} nouveau{item.recordsBattus > 1 ? 'x' : ''} PR</span></span>{/if}
  </a>
  {#if item.medias.length}
    <a class="medias" href={lien} data-n={item.medias.length}>
      {#each item.medias as m, i (m.id)}
        {#if m.type === 'image'}<img src={m.url} alt={i === 0 ? `Photo de la séance ${item.session.nom}` : ''} loading="lazy" />
        {:else}<span class="vid"><video src={m.url} muted playsinline preload="metadata"></video><span aria-hidden="true">▶</span></span>{/if}
      {/each}
    </a>
  {/if}
  <a class="msg" href={lien}>{item.nbMessages ? `${item.nbMessages} message${item.nbMessages > 1 ? 's' : ''}` : 'Écrire un message'}</a>
</article>

<style>
  .profil { color: var(--text); text-decoration: none; }
  .qui { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .qui + .muted { display: block; }
  .corps { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; color: var(--text); text-decoration: none; }
  .titre { font-size: 24px !important; text-transform: uppercase; }
  .stats { display: flex; gap: 22px; }
  .stats span { display: flex; flex-direction: column; }
  .stats b { font-size: 17px; }
  .stats i { font-style: normal; font-size: 12px; color: var(--muted); }
  .pr { align-self: flex-start; padding: 4px 10px; border-radius: 99px; font-weight: 700; font-size: 13px;
    background: color-mix(in srgb, var(--accent2) 22%, transparent); color: var(--text); border: 1px solid color-mix(in srgb, var(--accent2) 55%, transparent); }
  .medias { display: grid; grid-template-columns: repeat(var(--n, 3), 1fr); gap: 4px; margin-top: 12px; border-radius: 14px; overflow: hidden; }
  .medias[data-n='1'] { --n: 1; } .medias[data-n='2'] { --n: 2; }
  .medias img, .medias video { width: 100%; height: 100%; aspect-ratio: 1; object-fit: cover; display: block; background: var(--surface-2); }
  .medias[data-n='1'] img, .medias[data-n='1'] video { aspect-ratio: 16 / 10; }
  .vid { position: relative; display: block; }
  .vid span { position: absolute; inset: 0; display: grid; place-items: center; color: #fff; font-size: 24px; text-shadow: 0 1px 8px rgba(0, 0, 0, .6); }
  .msg { display: block; margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--border); color: var(--muted); text-decoration: none; font-size: 14px; }
</style>
