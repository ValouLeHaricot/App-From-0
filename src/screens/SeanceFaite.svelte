<script lang="ts">
  import { retour } from '../lib/nav';
  import { getSession, setShared } from '../data/sessions';
  import { me } from '../data/profiles';
  import { formatSet, volumeKg, formatKg } from '../domain/format';
  import { formatDuree } from '../domain/pace';
  import { frMessage } from '../lib/errors';
  import { prepareFile } from '../lib/media';
  import { recadrer } from '../lib/recadrer';
  import { sessionExtras, uploadMediaNow, deleteMediaNow, saveNoteNow, setMediasShared, type MediaRow } from '../data/medias';
  import { memberPoints, listMessages, addMessage, deleteMessage, type Message } from '../data/social';
  import Avatar from '../components/Avatar.svelte';
  import CoachBadge from '../components/CoachBadge.svelte';
  import ExoImage from '../components/ExoImage.svelte';
  import GradeBadge from '../components/GradeBadge.svelte';
  import type { DoneSession, ExerciseType } from '../lib/types';

  let { id }: { id: string } = $props();
  let data = $state<Awaited<ReturnType<typeof getSession>> | null>(null);
  let erreur = $state('');
  let notes = $state<Record<string, string>>({});
  let medias = $state<(MediaRow & { url: string })[]>([]);
  let points = $state<number | null>(null);
  let messages = $state<Message[]>([]);
  let nouveau = $state('');
  let envoi = $state(false);
  let ajoutEnCours = $state<string | null>(null);
  let grand = $state<string | null>(null);
  let ouverts = $state<Record<string, boolean>>({});
  let ecrire = $state(false);

  // Ma séance : le commentaire se lit comme un texte ; on ne l'édite (et on n'ajoute un média) qu'après le bouton +.
  const deplie = (exId: string) => !!ouverts[exId];

  let mienne = $derived(!!data && data.session.user_id === $me?.id);

  $effect(() => {
    const sid = id;
    getSession(sid).then((d) => {
      data = d;
      memberPoints([d.session.user_id]).then((m) => (points = m.get(d.session.user_id) ?? 0)).catch(() => undefined);
    }).catch((e) => (erreur = frMessage(e)));
    sessionExtras(sid).then((x) => { notes = x.notes; medias = x.medias; }).catch(() => undefined);
    chargerMessages(sid);
  });

  function chargerMessages(sid = id) { listMessages(sid).then((m) => (messages = m)).catch(() => undefined); }

  function groupes(s: DoneSession) {
    const m = new Map<string, DoneSession['series']>();
    for (const x of s.series) m.set(x.exercice_id, [...(m.get(x.exercice_id) ?? []), x]);
    return [...m.entries()];
  }

  const duree = (s: DoneSession) => (s.fin ? (new Date(s.fin).getTime() - new Date(s.debut).getTime()) / 1000 : 0);
  const quand = (iso: string) => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  const court = (iso: string) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

  async function basculerPartage() {
    if (!data) return;
    const v = !data.session.partagee;
    try { await setShared(data.session.id, v); data.session.partagee = v; } catch (e) { erreur = frMessage(e); }
  }

  async function basculerMedias() {
    if (!data) return;
    const v = !data.session.medias_partages;
    try { await setMediasShared(data.session.id, v); data.session.medias_partages = v; } catch (e) { erreur = frMessage(e); }
  }

  async function ajouter(exId: string, e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const fichiers = [...(input.files ?? [])];
    input.value = '';
    erreur = '';
    ajoutEnCours = exId;
    for (const brut of fichiers) {
      const f = await recadrer(brut);
      if (!f) continue;
      const r = await prepareFile(f);
      if ('erreur' in r) { erreur = r.erreur; continue; }
      try { medias = [...medias, await uploadMediaNow(id, exId, r.blob, r.type)]; }
      catch (x) { erreur = frMessage(x); }
    }
    ajoutEnCours = null;
  }

  async function retirer(m: MediaRow) {
    try { await deleteMediaNow(m); medias = medias.filter((x) => x.id !== m.id); } catch (e) { erreur = frMessage(e); }
  }

  async function noter(exId: string, texte: string) {
    if ((notes[exId] ?? '') === texte) return;
    try { await saveNoteNow(id, exId, texte); notes = { ...notes, [exId]: texte }; } catch (e) { erreur = frMessage(e); }
  }

  async function envoyer() {
    const t = nouveau.trim();
    if (!t || envoi) return;
    envoi = true;
    try { await addMessage(id, t); nouveau = ''; chargerMessages(); } catch (e) { erreur = frMessage(e); }
    envoi = false;
  }

  async function effacer(m: Message) {
    try { await deleteMessage(m.id); messages = messages.filter((x) => x.id !== m.id); } catch (e) { erreur = frMessage(e); }
  }
</script>

<div class="topbar"><button class="icon" onclick={retour} aria-label="Retour">←</button><h1 class="petit">Activité</h1></div>
{#if erreur}<p class="error">{erreur}</p>{/if}

{#if data}
  <section class="card hero">
    <a class="row profil" href={`#/membre/${data.auteur.id}`}>
      <Avatar prenom={data.auteur.prenom} photo={data.auteur.photo_url} />
      <span class="qui"><span class="row" style="gap:6px"><strong>{mienne ? 'Moi' : data.auteur.prenom}</strong><GradeBadge pts={points} /><CoachBadge on={data.auteur.coach_certifie} /></span>
        <span class="muted small date">{quand(data.session.debut)}</span></span>
    </a>
    <h2 class="titre">{data.session.nom}</h2>
    <div class="stats">
      <span><b>{formatDuree(duree(data.session))}</b><i>Durée</i></span>
      <span><b>{data.session.series.length}</b><i>Séries</i></span>
      {#if volumeKg(data.session.series) > 0}<span><b>{formatKg(volumeKg(data.session.series))}</b><i>Soulevés</i></span>{/if}
      {#if data.session.records_battus}<span class="pr"><b>🏆 {data.session.records_battus}</b><i>PR</i></span>{/if}
    </div>
  </section>

  {#each groupes(data.session) as [exId, sets]}
    <section class="card exo">
      <a class="tete" href={`#/exercices/${exId}`}><ExoImage src={data.exercices[exId]?.image_url ?? null} nom={data.exercices[exId]?.nom ?? '?'} /><strong>{data.exercices[exId]?.nom ?? 'Exercice'}</strong></a>
      <div class="series">
        {#each sets as x}<span class="serie"><i>{x.note ?? `S${x.numero}`}</i>{formatSet((data.exercices[exId]?.type ?? 'reps_poids') as ExerciseType, x)}</span>{/each}
      </div>
      {#if notes[exId] && !(mienne && deplie(exId))}<p class="note">{notes[exId]}</p>{/if}
      {#if mienne && deplie(exId)}
        <textarea rows="2" maxlength="1000" placeholder="Ajouter un commentaire…" aria-label={`Commentaire sur ${data.exercices[exId]?.nom ?? 'l’exercice'}`}
          value={notes[exId] ?? ''} onblur={(e) => noter(exId, e.currentTarget.value)}></textarea>
      {/if}
      {#if medias.some((m) => m.exercice_id === exId) || (mienne && deplie(exId))}
        <div class="vignettes">
          {#each medias.filter((m) => m.exercice_id === exId) as m, i (m.id)}
            <span class="v">
              {#if m.type === 'image'}
                <button class="voir" onclick={() => (grand = m.url)}><img src={m.url} alt={`Photo ${data.exercices[exId]?.nom ?? ''} ${i + 1}`} loading="lazy" /></button>
              {:else}
                <!-- svelte-ignore a11y_media_has_caption -->
                <video src={m.url} controls playsinline preload="metadata"></video>
              {/if}
              {#if mienne && deplie(exId)}<button class="x" onclick={() => retirer(m)} aria-label={`Retirer le média ${i + 1} de ${data.exercices[exId]?.nom ?? ''}`}>✕</button>{/if}
            </span>
          {/each}
          {#if mienne && deplie(exId)}
            <label class="v ajout">{ajoutEnCours === exId ? '…' : '＋'}
              <input type="file" accept="image/*,video/*" multiple aria-label={`Ajouter une photo ou une vidéo à ${data.exercices[exId]?.nom ?? 'l’exercice'}`} onchange={(e) => ajouter(exId, e)} />
            </label>
          {/if}
        </div>
      {/if}
      {#if mienne && !deplie(exId)}
        <button class="ghost plus" onclick={() => (ouverts = { ...ouverts, [exId]: true })}
          aria-label={`Ajouter un commentaire ou un média à ${data.exercices[exId]?.nom ?? 'l’exercice'}`}>＋</button>
      {/if}
    </section>
  {/each}

  {#if mienne}
    <div class="stack">
      <button class="ghost block" onclick={basculerPartage}>{data.session.partagee ? 'Ne plus partager sur mon fil' : 'Partager sur mon fil'}</button>
      {#if data.session.partagee}
        <button class="ghost block" onclick={basculerMedias}>{data.session.medias_partages ? 'Garder mes photos et commentaires pour moi' : 'Partager aussi mes photos et commentaires'}</button>
      {/if}
    </div>
  {/if}

  {#if messages.length || ecrire || !mienne}
    <h2>Messages</h2>
    <section class="card">
      {#each messages as m (m.id)}
        {#if m.auteur.id === $me?.id}
          <div class="message moi">
            <button class="icon x2" onclick={() => effacer(m)} aria-label="Effacer le message">✕</button>
            <span class="bulle"><span>{m.texte}</span><span class="heure">{court(m.cree_le)}</span></span>
          </div>
        {:else}
          <div class="message">
            <a href={`#/membre/${m.auteur.id}`} aria-label={m.auteur.prenom}><Avatar prenom={m.auteur.prenom} photo={m.auteur.photo_url} /></a>
            <span class="bulle"><strong>{m.auteur.prenom}</strong><span>{m.texte}</span><span class="heure">{court(m.cree_le)}</span></span>
            {#if mienne}<button class="icon x2" onclick={() => effacer(m)} aria-label="Effacer le message">✕</button>{/if}
          </div>
        {/if}
      {/each}
      <div class="row ecrire">
        <input placeholder="Écrire un message…" aria-label="Écrire un message" maxlength="500" bind:value={nouveau}
          onkeydown={(e) => e.key === 'Enter' && envoyer()} />
        <button onclick={envoyer} disabled={envoi || !nouveau.trim()}>Envoyer</button>
      </div>
    </section>
  {:else}
    <button class="ghost ecrire-plus" onclick={() => (ecrire = true)} aria-label="Écrire un message">＋ Message</button>
  {/if}

  {#if grand}
    <button class="plein" onclick={() => (grand = null)} aria-label="Fermer la photo"><img src={grand} alt="" /></button>
  {/if}
{/if}

<style>
  .petit { font-size: 26px; }
  .hero { padding: 18px 16px; background: linear-gradient(150deg, color-mix(in srgb, var(--accent) 22%, var(--surface)), var(--surface) 65%); }
  .profil { color: var(--text); text-decoration: none; }
  .qui { display: flex; flex-direction: column; gap: 2px; }
  .date::first-letter { text-transform: uppercase; }
  .titre { color: var(--text); font-size: 34px; margin: 14px 0 12px; letter-spacing: .01em; font-style: italic; }
  .stats { display: flex; gap: 22px; flex-wrap: wrap; }
  .stats span { display: flex; flex-direction: column; }
  .stats b { font-size: 20px; }
  .stats i { font-style: normal; font-size: 12px; color: var(--muted); }
  .stats .pr b { color: var(--accent2); }
  .exo .tete { display: flex; align-items: center; gap: 12px; color: var(--text); text-decoration: none; }
  .exo .tete strong { font-size: 19px !important; text-transform: uppercase; }
  .series { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0 4px; }
  .serie { padding: 5px 10px; border-radius: 10px; background: var(--surface-2); font-size: 14px; font-weight: 600; }
  .serie i { font-style: normal; color: var(--muted); font-weight: 400; margin-right: 6px; font-size: 12px; }
  textarea { margin-top: 10px; resize: vertical; }
  .plus { margin-top: 8px; width: 34px; height: 34px; padding: 0; border-radius: 50%; font-size: 20px; line-height: 1; }
  .note { margin: 10px 0 4px; font-size: 14px; line-height: 1.4; }
  .vignettes { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
  .v { position: relative; width: 92px; height: 92px; border-radius: 12px; overflow: hidden; background: var(--surface-2); }
  .v img, .v video { width: 100%; height: 100%; object-fit: cover; display: block; }
  .voir { padding: 0; width: 100%; height: 100%; border-radius: 0; background: none; }
  .x { position: absolute; top: 4px; right: 4px; width: 24px; height: 24px; padding: 0; border-radius: 50%; font-size: 12px; background: rgba(0, 0, 0, .6); color: #fff; }
  .ajout { display: grid; place-items: center; font-size: 28px; color: var(--muted); cursor: pointer; border: 2px dashed var(--border); }
  .ajout input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
  .message { display: flex; gap: 8px; align-items: flex-end; margin-bottom: 10px; }
  .message a { text-decoration: none; }
  .message.moi { justify-content: flex-end; }
  .bulle { max-width: 78%; min-width: 0; display: flex; flex-direction: column; gap: 2px; padding: 8px 12px; border-radius: 18px 18px 18px 4px;
    background: var(--surface-2); overflow-wrap: anywhere; }
  .moi .bulle { border-radius: 18px 18px 4px 18px; background: var(--accent-grad); color: var(--accent-text); }
  .heure { font-size: 11px; opacity: .7; align-self: flex-end; }
  .bulle strong { font-family: inherit; font-size: 14px !important; }
  .x2 { padding: 4px 8px; font-size: 12px; align-self: center; background: none; color: var(--muted); }
  .ecrire { margin-top: 4px; }
  .ecrire-plus { margin-top: 14px; }
  .ecrire input { flex: 1; min-width: 0; }
  .plein { position: fixed; inset: 0; z-index: 40; background: rgba(0, 0, 0, .9); padding: 16px; border-radius: 0; display: grid; place-items: center; }
  .plein img { max-width: 100%; max-height: 100%; border-radius: 12px; }
</style>
