<script lang="ts">
  import { getObjectifCoach, setObjectifCoach, retirerObjectifCoach } from '../../data/coaching';
  import { bilanRepas } from '../../data/nutrition';
  import { platsPour, retirerPlat, type Plat } from '../../data/plats';
  import { MOMENTS } from '../../domain/nutrition';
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

  let { client, prenom, jour: jourInitial = '' }: { client: string; prenom: string; jour?: string } = $props();
  // Journée proposée : des plats repas par repas, que le client ajoute à son journal.
  let jourP = $state(isoDay(new Date()));
  $effect(() => { if (jourInitial) jourP = jourInitial; });
  let plats = $state<Plat[]>([]);
  $effect(() => { const c = client, j = jourP; platsPour(c, j).then((p) => { if (jourP === j) plats = p; }).catch((e) => (erreur = frMessage(e))); });
  const decaler = (n: number) => { const d = new Date(jourP + 'T12:00:00'); d.setDate(d.getDate() + n); jourP = isoDay(d); };
  const titreJ = (j: string) => { const t = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(j + 'T12:00:00')); return t[0].toUpperCase() + t.slice(1); };
  let totalPlats = $derived(Math.round(plats.reduce((s, p) => s + p.kcal, 0)));
  async function retirerP(p: Plat) {
    const avant = plats; plats = plats.filter((x) => x.id !== p.id);
    try { await retirerPlat(p.id); } catch (e) { plats = avant; erreur = frMessage(e); }
  }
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

  <h2>Journée proposée</h2>
  <section class="card">
    <div class="row between"><button class="icon" onclick={() => decaler(-1)} aria-label="Jour précédent">‹</button>
      <strong>{titreJ(jourP)}</strong><button class="icon" onclick={() => decaler(1)} aria-label="Jour suivant">›</button></div>
    {#each MOMENTS as m (m.cle)}
      <div class="moment">
        <div class="row between"><strong>{m.nom}</strong>
          <a class="plus" href={`#/coach/client/${client}/plat/${m.cle}/${jourP}`} aria-label={`Proposer pour ${m.nom}`}>＋</a></div>
        {#each plats.filter((p) => p.moment === m.cle) as p (p.id)}
          <div class="plat"><span class="txt">{p.nom}</span><span class="muted small">{ent(p.grammes)} g · {ent(p.kcal)} kcal</span>
            <button class="icon" onclick={() => retirerP(p)} aria-label={`Retirer ${p.nom}`}>✕</button></div>
        {/each}
      </div>
    {/each}
    {#if plats.length}<p class="muted small total">Total proposé : {ent(totalPlats)} kcal{existe && n(valeurs.kcal) ? ` / ${ent(n(valeurs.kcal)!)} kcal` : ''}</p>{/if}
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
  .moment { padding: 10px 0; border-bottom: 1px solid var(--border); }
  .moment:last-of-type { border-bottom: 0; }
  .plus { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; border: 1px solid var(--border); color: var(--accent); text-decoration: none; font-size: 18px; }
  .plat { display: flex; align-items: center; gap: 10px; margin-top: 6px; padding: 6px 4px 6px 12px; border-radius: 12px; background: var(--surface-2); }
  .plat .txt { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .plat .icon { width: 30px; height: 30px; }
  .total { margin: 8px 0 0; text-align: center; }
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
