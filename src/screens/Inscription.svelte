<script lang="ts">
  import { signUp } from '../data/profiles';
  import { frMessage } from '../lib/errors';

  let email = $state('');
  let password = $state('');
  let invitation = $state('');
  let erreur = $state('');
  let envoi = $state(false);
  let confirmer = $state(false);

  async function submit(e: Event) {
    e.preventDefault();
    erreur = '';
    if (!email.trim() || !password || !invitation.trim()) { erreur = 'Remplis les trois champs.'; return; }
    envoi = true;
    try {
      const r = await signUp(email, password, invitation);
      confirmer = r.confirmer;
    } catch (err) {
      erreur = frMessage(err);
    } finally {
      envoi = false;
    }
  }
</script>

<h1>Créer un compte</h1>
{#if confirmer}
  <div class="card"><p>Compte créé. Ouvre le lien reçu par mail pour le confirmer, puis connecte-toi.</p>
    <a class="btn block" href="#/connexion">Se connecter</a></div>
{:else}
  <form class="card" onsubmit={submit}>
    <div class="field"><label for="ins-mail">Mail</label>
      <input id="ins-mail" type="email" autocomplete="email" bind:value={email} /></div>
    <div class="field"><label for="ins-mdp">Mot de passe</label>
      <input id="ins-mdp" type="password" autocomplete="new-password" bind:value={password} /></div>
    <div class="field"><label for="ins-code">Code d'invitation</label>
      <input id="ins-code" autocapitalize="characters" bind:value={invitation} /></div>
    {#if erreur}<p class="error" role="alert">{erreur}</p>{/if}
    <button class="block" type="submit" disabled={envoi}>Créer mon compte</button>
  </form>
  <p class="center"><a href="#/connexion">J'ai déjà un compte</a></p>
{/if}
