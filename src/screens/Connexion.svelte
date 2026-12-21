<script lang="ts">
  import { signIn } from '../data/profiles';
  import { frMessage } from '../lib/errors';
  import { initialTheme } from '../ui/theme';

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

<div class="logo"><img src={`icon-${initialTheme()}-192.png`} alt="" class="ic" /><h1>Fit From 0</h1></div>
<form class="card" onsubmit={submit}>
  <div class="field"><label for="cx-mail">Mail</label>
    <input id="cx-mail" type="email" autocomplete="email" bind:value={email} /></div>
  <div class="field"><label for="cx-mdp">Mot de passe</label>
    <input id="cx-mdp" type="password" autocomplete="current-password" bind:value={password} /></div>
  {#if erreur}<p class="error" role="alert">{erreur}</p>{/if}
  <button class="block" type="submit" disabled={envoi}>Se connecter</button>
</form>
<p class="center"><a href="#/inscription">Créer un compte</a></p>

<style>.logo { display: flex; flex-direction: column; align-items: center; gap: 12px; margin: 24px 0 20px; } .ic { width: 88px; height: 88px; border-radius: 22px; }</style>
