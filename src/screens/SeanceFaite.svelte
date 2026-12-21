<script lang="ts">
  import { getSession, setShared } from '../data/sessions';
  import { me } from '../data/profiles';
  import { formatSetsLine } from '../domain/format';
  import { formatDuree } from '../domain/pace';
  import { frDate } from '../domain/week';
  import { frMessage } from '../lib/errors';
  import Avatar from '../components/Avatar.svelte';
  import { sessionExtras } from '../data/medias';
  import type { DoneSession, ExerciseType } from '../lib/types';

  let { id }: { id: string } = $props();
  let data = $state<Awaited<ReturnType<typeof getSession>> | null>(null);
  let erreur = $state('');

  let extras = $state<Awaited<ReturnType<typeof sessionExtras>>>({ notes: {}, medias: [] });
  let grand = $state<string | null>(null);

  $effect(() => {
    getSession(id).then((d) => (data = d)).catch((e) => (erreur = frMessage(e)));
    sessionExtras(id).then((x) => (extras = x)).catch(() => undefined);
  });

  function groupes(s: DoneSession) {
    const m = new Map<string, DoneSession['series']>();
    for (const x of s.series) m.set(x.exercice_id, [...(m.get(x.exercice_id) ?? []), x]);
    return [...m.entries()];
  }

  async function basculerPartage() {
    if (!data) return;
    const v = !data.session.partagee;
    try { await setShared(data.session.id, v); data.session.partagee = v; } catch (e) { erreur = frMessage(e); }
  }
</script>

<div class="topbar"><button class="icon" onclick={() => history.back()} aria-label="Retour">←</button><h1>{data?.session.nom ?? 'Séance'}</h1></div>
{#if erreur}<p class="error">{erreur}</p>{/if}
{#if data}
  <div class="card row">
    <Avatar prenom={data.auteur.prenom} photo={data.auteur.photo_url} />
    <span><strong>{data.auteur.prenom}</strong><br /><span class="muted small">{frDate(data.session.debut)}
      {#if data.session.fin} · {formatDuree((new Date(data.session.fin).getTime() - new Date(data.session.debut).getTime()) / 1000)}{/if}
      {#if data.session.records_battus} · 🏆 {data.session.records_battus}{/if}</span></span>
  </div>
  <div class="card">
    {#each groupes(data.session) as [exId, sets]}
      <div class="list-item"><a href={`#/exercices/${exId}`}>{data.exercices[exId]?.nom ?? 'Exercice'}</a>
        <span class="muted small">{formatSetsLine((data.exercices[exId]?.type ?? 'reps_poids') as ExerciseType, sets)}</span></div>
      {#if extras.notes[exId]}<p class="note">💬 {extras.notes[exId]}</p>{/if}
      {#if extras.medias.some((m) => m.exercice_id === exId)}
        <div class="vignettes">
          {#each extras.medias.filter((m) => m.exercice_id === exId) as m, i (m.id)}
            {#if m.type === 'image'}
              <button class="v" onclick={() => (grand = m.url)}><img src={m.url} alt={`Photo ${data.exercices[exId]?.nom ?? ''} ${i + 1}`} loading="lazy" /></button>
            {:else}
              <!-- svelte-ignore a11y_media_has_caption -->
              <video class="v" src={m.url} controls playsinline preload="metadata"></video>
            {/if}
          {/each}
        </div>
      {/if}
    {/each}
  </div>
  {#if grand}
    <button class="plein" onclick={() => (grand = null)} aria-label="Fermer la photo"><img src={grand} alt="" /></button>
  {/if}
  {#if data.session.user_id === $me?.id}
    <button class="ghost block" onclick={basculerPartage}>{data.session.partagee ? 'Ne plus partager' : 'Partager sur mon fil'}</button>
  {/if}
{/if}

<style>
  .note { margin: 2px 0 8px; font-size: 14px; line-height: 1.4; }
  .vignettes { display: flex; gap: 8px; flex-wrap: wrap; margin: 4px 0 10px; }
  .v { width: 96px; height: 96px; padding: 0; border-radius: 12px; overflow: hidden; background: var(--surface-2); object-fit: cover; }
  .v img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .plein { position: fixed; inset: 0; z-index: 40; background: rgba(0, 0, 0, .9); padding: 16px; border-radius: 0; display: grid; place-items: center; }
  .plein img { max-width: 100%; max-height: 100%; border-radius: 12px; }
</style>
