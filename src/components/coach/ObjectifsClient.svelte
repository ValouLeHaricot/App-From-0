<script lang="ts">
  import { getObjectifCoach, setObjectifCoach, retirerObjectifCoach } from '../../data/coaching';
  import { bilanRepas } from '../../data/nutrition';
  import { listMesRecettes, recettesDonneesA, donnerRecette, reprendreRecette } from '../../data/recettes';
  import { parPortion } from '../../domain/nutrition';
  import type { Recette } from '../../lib/types';
  import { isoDay, frDate } from '../../domain/week';
  import { parseNum } from '../../lib/num';
  import { ent } from '../../lib/fmt';
  import { frMessage } from '../../lib/errors';

  type K = 'kcal' | 'proteines' | 'glucides' | 'lipides';
  const CHAMPS: { k: K; nom: string; u: string }[] = [
    { k: 'kcal', nom: 'Calories', u: 'kcal' }, { k: 'proteines', nom: 'Protéines', u: 'g' },
    { k: 'glucides', nom: 'Glucides', u: 'g' }, { k: 'lipides', nom: 'Lipides', u: 'g' },
  ];

  let { client, prenom }: { client: string; prenom: string } = $props();
  let valeurs = $state<Record<K, string>>({ kcal: '', proteines: '', glucides: '', lipides: '' });
  let existe = $state(false);
  let bilan = $state<{ jour: string; kcal: number; proteines: number; glucides: number; lipides: number }[]>([]);
  let erreur = $state('');
  let ok = $state('');
  let recettes = $state<Recette[]>([]);
  let donnees = $state(new Set<string>());
  $effect(() => { listMesRecettes().then((r) => (recettes = r)).catch(() => undefined); });
  $effect(() => { const c = client; if (c) recettesDonneesA(c).then((d) => { if (client === c) donnees = d; }).catch(() => undefined); });
  async function basculer(r: Recette) {
    const c = client, avait = donnees.has(r.id), avant = new Set(donnees), d = new Set(donnees);
    if (avait) d.delete(r.id); else d.add(r.id);
    donnees = d;
    try { if (avait) await reprendreRecette(r.id, c); else await donnerRecette(r.id, c); } catch (e) { donnees = avant; erreur = frMessage(e); }
  }

  $effect(() => {
    const c = client;
    ok = ''; erreur = '';
    const au = new Date(), du = new Date(au.getFullYear(), au.getMonth(), au.getDate() - 6);
    Promise.all([getObjectifCoach(c), bilanRepas(c, isoDay(du), isoDay(au)).catch(() => [])]).then(([o, b]) => {
      if (client !== c) return;
      existe = !!o;
      valeurs = { kcal: o ? String(o.kcal) : '', proteines: o ? String(o.proteines) : '', glucides: o ? String(o.glucides) : '', lipides: o ? String(o.lipides) : '' };
      bilan = b;
    }).catch((e) => (erreur = frMessage(e)));
  });

  const n = (v: string) => { const x = parseNum(v); return x == null ? null : Math.round(x); };
  let macrosKcal = $derived.by(() => {
    const p = n(valeurs.proteines), g = n(valeurs.glucides), l = n(valeurs.lipides);
    return p != null && g != null && l != null ? p * 4 + g * 4 + l * 9 : null;
  });
  let moyenne = $derived(bilan.length ? Math.round(bilan.reduce((s, b) => s + b.kcal, 0) / bilan.length) : null);

  async function enregistrer() {
    erreur = ''; ok = '';
    const m = { kcal: n(valeurs.kcal), proteines: n(valeurs.proteines), glucides: n(valeurs.glucides), lipides: n(valeurs.lipides) };
    if (Object.values(m).some((v) => v == null)) { erreur = 'Renseigne les calories et les trois macros.'; return; }
    if (m.kcal! < 800 || m.kcal! > 8000) { erreur = 'Les calories doivent être entre 800 et 8 000 kcal.'; return; }
    try { await setObjectifCoach(client, m as Record<K, number>); existe = true; ok = `Objectif envoyé à ${prenom}.`; } catch (e) { erreur = frMessage(e); }
  }
  async function retirer() {
    try { await retirerObjectifCoach(client); existe = false; valeurs = { kcal: '', proteines: '', glucides: '', lipides: '' }; ok = `${prenom} revient à son propre calcul.`; }
    catch (e) { erreur = frMessage(e); }
  }
</script>

<h2>Objectif du jour</h2>
  <section class="card">
    <div class="grille">
      {#each CHAMPS as c (c.k)}
        <label class="champ"><span class="muted small">{c.nom} ({c.u})</span>
          <input inputmode="numeric" aria-label={`${c.nom} (${c.u})`} placeholder="—" bind:value={valeurs[c.k]} oninput={() => (ok = '')} /></label>
      {/each}
    </div>
    {#if macrosKcal != null}<p class="muted small">Les macros font {ent(macrosKcal)} kcal.</p>{/if}
    {#if erreur}<p class="error">{erreur}</p>{/if}
    {#if ok}<p class="ok">{ok}</p>{/if}
    <button class="block" onclick={enregistrer}>{existe ? 'Mettre à jour' : `Fixer pour ${prenom}`}</button>
    {#if existe}<button class="link block danger" onclick={retirer}>Retirer (retour à son calcul)</button>{/if}
  </section>

  <h2>Recettes</h2>
  <section class="card">
    {#each recettes as r (r.id)}
      <div class="list-item recette"><span class="txt"><strong>{r.nom}</strong>
        <span class="muted small">{ent(parPortion(r.ingredients, r.portions).kcal)} kcal / portion</span></span>
        <button class={{ ghost: !donnees.has(r.id) }} aria-pressed={donnees.has(r.id)} aria-label={donnees.has(r.id) ? `Reprendre ${r.nom}` : `Donner ${r.nom} à ${prenom}`}
          onclick={() => basculer(r)}>{donnees.has(r.id) ? 'Donnée ✓' : 'Donner'}</button></div>
    {:else}
      <p class="muted">Aucune recette.</p>
    {/each}
  </section>

  <h2>7 derniers jours</h2>
  <section class="card">
    {#if moyenne != null}<p class="moy"><strong>{ent(moyenne)} kcal</strong> <span class="muted small">en moyenne par jour noté</span></p>{/if}
    {#each bilan as b (b.jour)}
      <div class="list-item jour"><span>{frDate(b.jour)}</span>
        <span class="muted small">P {ent(Math.round(b.proteines))} · G {ent(Math.round(b.glucides))} · L {ent(Math.round(b.lipides))}</span>
        <strong>{ent(Math.round(b.kcal))} kcal</strong></div>
    {:else}
      <p class="muted">Aucun repas noté.</p>
    {/each}
  </section>

<style>
  .recette { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .recette .txt { display: flex; flex-direction: column; min-width: 0; }
  .recette button { flex: none; padding: 8px 14px; }
  .grille { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 8px; }
  .champ { display: flex; flex-direction: column; gap: 4px; }
  .ok { color: var(--ok, #4cc38a); font-weight: 600; }
  .danger { color: var(--danger); }
  .moy { margin: 0 0 8px; }
  .jour { display: grid; grid-template-columns: auto 1fr auto; gap: 10px; align-items: center; }
  .jour .small { text-align: center; }
</style>
