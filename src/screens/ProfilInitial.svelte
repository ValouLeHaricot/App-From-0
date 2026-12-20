<script lang="ts">
  import { saveProfile, uploadPhoto } from '../data/profiles';
  import { frMessage } from '../lib/errors';
  import type { Sexe } from '../lib/types';
  import Avatar from '../components/Avatar.svelte';

  let { onDone }: { onDone?: () => void } = $props();
  let prenom = $state('');
  let sexe = $state<Sexe | ''>('');
  let coach = $state<boolean | null>(null);
  let photo = $state<string | null>(null);
  let erreur = $state('');
  let envoi = $state(false);

  async function pickPhoto(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    try { photo = await uploadPhoto(f); } catch (err) { erreur = frMessage(err); }
  }

  async function submit(e: Event) {
    e.preventDefault();
    erreur = '';
    if (!prenom.trim()) { erreur = 'Indique ton prénom.'; return; }
    if (!sexe) { erreur = 'Choisis ton sexe.'; return; }
    if (coach === null) { erreur = 'Dis-nous si tu es coach.'; return; }
    envoi = true;
    try {
      await saveProfile({ prenom: prenom.trim(), sexe, coach_demande: coach, photo_url: photo });
      onDone?.();
      location.hash = '#/';
    } catch (err) { erreur = frMessage(err); }
    finally { envoi = false; }
  }
</script>

<h1>Ton profil</h1>
<form class="card" onsubmit={submit}>
  <div class="row field">
    <Avatar prenom={prenom} {photo} big />
    <label class="btn ghost" style="margin:0">Ajouter une photo
      <input type="file" accept="image/*" hidden onchange={pickPhoto} /></label>
  </div>
  <div class="field"><label for="pi-prenom">Prénom</label><input id="pi-prenom" bind:value={prenom} /></div>
  <div class="field"><span class="muted small">Sexe</span>
    <div class="chips">
      {#each [['femme', 'Femme'], ['homme', 'Homme'], ['autre', 'Autre']] as [v, l]}
        <button type="button" class={{ on: sexe === v }} onclick={() => (sexe = v as Sexe)}>{l}</button>
      {/each}
    </div>
  </div>
  <div class="field"><span class="muted small">Es-tu coach ?</span>
    <div class="chips">
      <button type="button" class={{ on: coach === true }} onclick={() => (coach = true)}>Oui</button>
      <button type="button" class={{ on: coach === false }} onclick={() => (coach = false)}>Non</button>
    </div>
    {#if coach}<p class="muted small">L'espace coach arrive à une prochaine étape.</p>{/if}
  </div>
  {#if erreur}<p class="error" role="alert">{erreur}</p>{/if}
  <button class="block" type="submit" disabled={envoi}>C'est parti</button>
</form>
