<script lang="ts">
  import { getSession, setShared } from '../data/sessions';
  import { me } from '../data/profiles';
  import { formatSetsLine } from '../domain/format';
  import { formatDuree } from '../domain/pace';
  import { frDate } from '../domain/week';
  import { frMessage } from '../lib/errors';
  import Avatar from '../components/Avatar.svelte';
  import type { DoneSession, ExerciseType } from '../lib/types';

  let { id }: { id: string } = $props();
  let data = $state<Awaited<ReturnType<typeof getSession>> | null>(null);
  let erreur = $state('');

  $effect(() => { getSession(id).then((d) => (data = d)).catch((e) => (erreur = frMessage(e))); });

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
    {/each}
  </div>
  {#if data.session.user_id === $me?.id}
    <button class="ghost block" onclick={basculerPartage}>{data.session.partagee ? 'Ne plus partager' : 'Partager sur mon fil'}</button>
  {/if}
{/if}
