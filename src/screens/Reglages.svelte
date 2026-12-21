<script lang="ts">
  import { me, saveProfile, uploadPhoto, signOut } from '../data/profiles';
  import { supabase, myId } from '../lib/supabase';
  import { unsentCount, clearLocalData } from '../offline/local';
  import { applyTheme, THEMES } from '../ui/theme';
  import { frMessage } from '../lib/errors';
  import Avatar from '../components/Avatar.svelte';
  import { parseNum, fmtNum } from '../lib/num';
  import type { Sexe, Theme } from '../lib/types';

  let prenom = $state($me?.prenom ?? '');
  let erreur = $state('');
  let ok = $state('');
  let depart = $state(fmtNum($me?.poids_depart));
  let objectif = $state(fmtNum($me?.poids_objectif));
  // Le profil peut arriver après l'ouverture de l'écran.
  $effect(() => { depart = fmtNum($me?.poids_depart); objectif = fmtNum($me?.poids_objectif); });

  async function maj(patch: Parameters<typeof saveProfile>[0]) {
    erreur = ''; ok = '';
    try { await saveProfile(patch); ok = 'Enregistré.'; } catch (e) { erreur = frMessage(e); }
  }
  async function theme(t: Theme) { applyTheme(t); await maj({ theme: t }); }
  async function photo(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    try { await maj({ photo_url: await uploadPhoto(f) }); } catch (err) { erreur = frMessage(err); }
  }
  async function deconnexion() {
    const n = await unsentCount();
    if (n && !confirm(`${n} enregistrement${n > 1 ? 's' : ''} pas encore envoyé${n > 1 ? 's' : ''} (pas de réseau ?) sera${n > 1 ? 'ont' : ''} perdu${n > 1 ? 's' : ''}. Se déconnecter quand même ?`)) return;
    await clearLocalData();
    await signOut();
    location.hash = '#/connexion';
  }
  async function supprimer() {
    if (!confirm('Supprimer ton compte et toutes tes données ? C\'est définitif.')) return;
    if (!confirm('Vraiment ? Séances, suivi et photo seront effacés.')) return;
    try {
      const uid = await myId();
      await supabase.storage.from('photos').remove([`${uid}/profil.jpg`]);
      const r = await supabase.rpc('delete_my_account');
      if (r.error) throw r.error;
      await clearLocalData();
      await signOut();
      location.hash = '#/connexion';
    } catch (e) { erreur = frMessage(e); }
  }
  const sexes: [Sexe, string][] = [['femme', 'Femme'], ['homme', 'Homme'], ['autre', 'Autre']];
</script>

<div class="topbar"><button class="icon" onclick={() => history.back()} aria-label="Retour">←</button><h1>Réglages</h1></div>

<h2>Profil</h2>
<div class="card">
  <div class="row field"><Avatar prenom={$me?.prenom} photo={$me?.photo_url} big />
    <label class="btn ghost" style="margin:0">Changer la photo<input type="file" accept="image/*" hidden onchange={photo} /></label></div>
  <div class="field"><label for="rg-prenom">Prénom</label>
    <div class="row"><input id="rg-prenom" bind:value={prenom} /><button class="ghost" onclick={() => prenom.trim() && maj({ prenom: prenom.trim() })}>OK</button></div></div>
  <span class="muted small">Sexe</span>
  <div class="chips">{#each sexes as [v, l]}<button class={{ on: $me?.sexe === v }} onclick={() => maj({ sexe: v })}>{l}</button>{/each}</div>
  <span class="muted small">Es-tu coach ?</span>
  <div class="chips">
    <button class={{ on: !!($me?.est_coach || $me?.coach_demande) }} aria-label="Coach : oui" onclick={() => maj({ coach_demande: true })}>Oui</button>
    <button class={{ on: !($me?.est_coach || $me?.coach_demande) }} aria-label="Coach : non" onclick={() => maj({ coach_demande: false })}>Non</button>
  </div>
  {#if $me?.coach_demande && !$me?.est_coach}<p class="muted small">Demande enregistrée : l'espace coach arrive à une prochaine étape.</p>{/if}
</div>

<h2>Données perso</h2>
<div class="card">
  <div class="row">
    <div class="field"><label for="rg-dep">Poids de départ (kg)</label><input id="rg-dep" inputmode="decimal" placeholder="—" bind:value={depart} /></div>
    <div class="field"><label for="rg-obj">Poids objectif (kg)</label><input id="rg-obj" inputmode="decimal" placeholder="—" bind:value={objectif} /></div>
  </div>
  <button class="ghost block" onclick={() => maj({ poids_depart: parseNum(depart), poids_objectif: parseNum(objectif) })}>Enregistrer les objectifs</button>
</div>

<h2>Thème</h2>
<div class="themes">
  {#each THEMES as t}
    <button class={{ th: true, on: ($me?.theme ?? 'volcan') === t.key }} data-theme={t.key} onclick={() => theme(t.key)} aria-pressed={($me?.theme ?? 'volcan') === t.key}>
      <img src={`icon-${t.key}-192.png`} alt="" /><span>{t.label}</span>
    </button>
  {/each}
</div>
<p class="muted small">L'icône de l'app suit le thème. Sur iPhone, elle se met à jour si tu ajoutes à nouveau l'app sur l'écran d'accueil. Unités : kg et km.</p>

{#if ok}<p class="muted small">{ok}</p>{/if}
{#if erreur}<p class="error">{erreur}</p>{/if}

<h2>Données</h2>
<a class="btn ghost block" href="#/import">Importer mon ancienne app</a>

<h2>Compte</h2>
<div class="stack">
  <button class="ghost block" onclick={deconnexion}>Se déconnecter</button>
  <button class="danger block" onclick={supprimer}>Supprimer mon compte</button>
</div>

<style>
  .themes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  .th { flex-direction: column; gap: 6px; padding: 8px 4px; background: var(--surface-2); color: var(--text); font-size: 12px; border: 2px solid transparent; }
  .th.on { border-color: var(--accent); }
  .th img { width: 44px; height: 44px; border-radius: 11px; }
</style>
