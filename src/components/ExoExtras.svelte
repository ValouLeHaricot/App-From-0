<script lang="ts">
  // Commentaire + photos/vidéos d'un exercice pendant la séance.
  import { get } from 'idb-keyval';
  import { untrack } from 'svelte';
  import { addMedia, removeMedia, setNote, type MediaLocal } from '../offline/active';
  import { prepareFile } from '../lib/media';
  import { recadrer } from '../lib/recadrer';
  import { mediaUrl } from '../data/medias';

  let { exoId, medias, note }: { exoId: string; medias: MediaLocal[]; note: string } = $props();

  let liste = $state<MediaLocal[]>([]);
  let texte = $state('');
  let urls = $state<Record<string, string>>({});
  let erreur = $state('');
  let envoi = $state(false);
  let ouvert = $state(false);

  // Repart des valeurs de la séance quand on change d'exercice (pas à chaque rafraîchissement de l'écran).
  $effect(() => { void exoId; untrack(() => { liste = [...medias]; texte = note; ouvert = !!note || medias.length > 0; }); });

  // Aperçu : le fichier encore dans l'appareil, sinon un lien temporaire vers le stockage.
  $effect(() => {
    for (const m of liste) {
      if (urls[m.id]) continue;
      get<Blob>(`media:${m.id}`).then(async (b) => {
        const u = b ? URL.createObjectURL(b) : await mediaUrl(m.chemin).catch(() => '');
        if (u) urls = { ...urls, [m.id]: u };
      }).catch(() => undefined);
    }
  });

  async function choisir(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const fichiers = [...(input.files ?? [])];
    input.value = '';
    erreur = '';
    envoi = true;
    for (const brut of fichiers) {
      const f = await recadrer(brut);
      if (!f) continue;
      const r = await prepareFile(f);
      if ('erreur' in r) { erreur = r.erreur; continue; }
      const m = await addMedia(exoId, r.blob, r.type);
      urls = { ...urls, [m.id]: URL.createObjectURL(r.blob) };
      liste = [...liste, m];
    }
    envoi = false;
  }

  async function retirer(id: string) {
    await removeMedia(id);
    liste = liste.filter((m) => m.id !== id);
  }

  function enregistrer() { if (texte !== note) void setNote(exoId, texte); }
</script>

{#if !ouvert}
  <button class="ghost plus" onclick={() => (ouvert = true)} aria-label="Ajouter un commentaire ou un média">＋</button>
{:else}
<div class="card">
  <textarea aria-label="Commentaire" placeholder="Commentaire…" rows="2" maxlength="1000"
    bind:value={texte} onblur={enregistrer}></textarea>
  {#if liste.length}
    <div class="vignettes">
      {#each liste as m, i (m.id)}
        <span class="v">
          {#if urls[m.id]}
            {#if m.type === 'image'}<img src={urls[m.id]} alt={`Média ${i + 1}`} />
            {:else}<video src={urls[m.id]} muted playsinline preload="metadata" aria-label={`Média ${i + 1}`}></video><span class="play" aria-hidden="true">▶</span>{/if}
          {/if}
          <button class="x" onclick={() => retirer(m.id)} aria-label={`Retirer le média ${i + 1}`}>✕</button>
        </span>
      {/each}
    </div>
  {/if}
  <label class="btn ghost ajout">
    {envoi ? 'Préparation…' : '📷 Photo / vidéo'}
    <input type="file" accept="image/*,video/*" multiple aria-label="Ajouter une photo ou une vidéo" onchange={choisir} />
  </label>
  {#if erreur}<p class="error">{erreur}</p>{/if}
</div>
{/if}

<style>
  .plus { width: 34px; height: 34px; padding: 0; border-radius: 50%; font-size: 20px; line-height: 1; }
  textarea { resize: vertical; min-height: 56px; }
  .vignettes { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
  .v { position: relative; width: 76px; height: 76px; border-radius: 12px; overflow: hidden; background: var(--surface-2); }
  .v img, .v video { width: 100%; height: 100%; object-fit: cover; display: block; }
  .play { position: absolute; inset: 0; display: grid; place-items: center; color: #fff; font-size: 22px; text-shadow: 0 1px 6px rgba(0, 0, 0, .6); pointer-events: none; }
  .x { position: absolute; top: 4px; right: 4px; width: 24px; height: 24px; padding: 0; border-radius: 50%; font-size: 12px;
    background: rgba(0, 0, 0, .6); color: #fff; }
  .ajout { position: relative; display: inline-flex; margin-top: 10px; cursor: pointer; }
  .ajout input { position: absolute; inset: 0; opacity: 0; width: 100%; cursor: pointer; }
</style>
