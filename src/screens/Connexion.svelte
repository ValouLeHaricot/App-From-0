<script lang="ts">
  import { signIn } from '../data/profiles';
  import { frMessage } from '../lib/errors';

  let email = $state('');
  let password = $state('');
  let erreur = $state('');
  let envoi = $state(false);

  async function submit(e: Event) {
    e.preventDefault();
    erreur = '';
    envoi = true;
    try { await signIn(email, password); location.hash = '#/'; }
    catch (err) { erreur = frMessage(err); }
    finally { envoi = false; }
  }
</script>

<h1>Mon suivi</h1>
<form class="card" onsubmit={submit}>
  <div class="field"><label for="cx-mail">Mail</label>
    <input id="cx-mail" type="email" autocomplete="email" bind:value={email} /></div>
  <div class="field"><label for="cx-mdp">Mot de passe</label>
    <input id="cx-mdp" type="password" autocomplete="current-password" bind:value={password} /></div>
  {#if erreur}<p class="error" role="alert">{erreur}</p>{/if}
  <button class="block" type="submit" disabled={envoi}>Se connecter</button>
</form>
<p class="center"><a href="#/inscription">Créer un compte</a></p>
