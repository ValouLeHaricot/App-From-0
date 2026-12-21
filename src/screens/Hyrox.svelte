<script lang="ts">
  // Hyrox en direct : on choisit sa catégorie (poids officiels), puis les 16 étapes s'enchaînent.
  // Chaque étape décrit ce qu'il faut faire ; on corrige distance, reps ou poids si on a fait plus ou moins.
  import { get, set, del } from 'idb-keyval';
  import { getExerciseBySource } from '../data/exercises';
  import { saveSession } from '../data/sessions';
  import { myId } from '../lib/supabase';
  import { parseNum, fmtNum } from '../lib/num';
  import { frMessage } from '../lib/errors';
  import { DIVISIONS, etapesHyrox, type EtapeHyrox } from '../domain/hyrox';
  import { chronoLong } from '../domain/sports';
  import { demarrerActivite, effacerActivite } from '../offline/activite';
  import type { DoneSet } from '../lib/types';

  interface EnCours { division: string; debut: string; etape: number; fins: string[]; etapes: EtapeHyrox[] }
  const KEY = 'hyrox-en-cours';

  let h = $state<EnCours | null>(null);
  let charge = $state(false);
  let division = $state<string | null>(null);
  let maintenant = $state(Date.now());
  let erreur = $state('');
  let envoi = $state(false);

  $effect(() => { get<EnCours>(KEY).then((x) => { h = x ?? null; charge = true; }); });
  $effect(() => {
    if (!h || h.etape >= 16) return;
    const t = setInterval(() => (maintenant = Date.now()), 1000);
    return () => clearInterval(t);
  });
  const garder = (x: EnCours) => set(KEY, JSON.parse(JSON.stringify(x)));

  let fini = $derived(!!h && h.etape >= 16);
  let etape = $derived(h && !fini ? h.etapes[h.etape] : null);
  const ms = (iso: string) => new Date(iso).getTime();
  let total = $derived(h ? ((fini ? ms(h.fins[15]) : maintenant) - ms(h.debut)) / 1000 : 0);
  let partiel = $derived(h && !fini ? (maintenant - ms(h.etape ? h.fins[h.etape - 1] : h.debut)) / 1000 : 0);
  const duree = (x: EnCours, i: number) => (ms(x.fins[i]) - ms(i ? x.fins[i - 1] : x.debut)) / 1000;
  let nomDivision = $derived(DIVISIONS.find((d) => d.cle === (h?.division ?? division))?.nom ?? '');

  async function demarrer() {
    const d = DIVISIONS.find((x) => x.cle === division);
    if (!d) return;
    maintenant = Date.now();
    const a = await demarrerActivite('hyrox');
    h = { division: d.cle, debut: a.debut, etape: 0, fins: [], etapes: etapesHyrox(d) };
    await garder(h);
  }

  function modifier(champ: 'distance_m' | 'reps' | 'poids', v: string) {
    if (!h || !etape) return;
    h.etapes[h.etape] = { ...etape, [champ]: parseNum(v) };
    garder(h);
  }

  async function suivante() {
    if (!h) return;
    maintenant = Date.now();
    h.fins = [...h.fins, new Date().toISOString()];
    h.etape += 1;
    await garder(h);
  }

  async function abandonner() {
    if (!confirm('Abandonner ce Hyrox sans l’enregistrer ?')) return;
    await del(KEY); await effacerActivite(); h = null;
  }

  async function enregistrer(partagee: boolean) {
    if (!h) return;
    erreur = ''; envoi = true;
    try {
      const ex = await getExerciseBySource('fr-hyrox');
      const x = h;
      const series: DoneSet[] = x.etapes.map((e, i) => ({ exercice_id: ex.id, numero: i + 1, reps: e.reps, poids: e.poids,
        duree_s: Math.round(duree(x, i)), distance_m: e.distance_m, note: e.nom }));
      const id = crypto.randomUUID();
      await saveSession({ id, user_id: await myId(), template_id: null, nom: 'Hyrox', debut: x.debut, fin: x.fins[15], partagee, series });
      await del(KEY); await effacerActivite();
      location.hash = `#/historique/${id}`;
    } catch (e) { erreur = frMessage(e); }
    finally { envoi = false; }
  }
</script>

{#if charge}
  {#if !h}
    <div class="card">
      <p class="muted" style="margin-top:0">Choisis ta catégorie : les poids officiels s'appliquent à chaque station.</p>
      <div class="chips">
        {#each DIVISIONS as d (d.cle)}
          <button class={{ on: division === d.cle }} aria-pressed={division === d.cle} onclick={() => (division = d.cle)}>{d.nom}</button>
        {/each}
      </div>
    </div>
    <button class="block go" disabled={!division} onclick={demarrer}>Démarrer</button>
  {:else if etape}
    <div class="card hero">
      <div class="row between"><span class="muted small">Étape {h.etape + 1}/16</span><span class="muted small">{nomDivision}</span></div>
      <p class="total" role="timer">{chronoLong(total)}</p>
      <h2 class="nom">{etape.nom}</h2>
      <p class="desc">{etape.description}</p>
      <p class="muted small">Cette étape : {chronoLong(partiel)}</p>
      <div class="row champs">
        {#if etape.distance_m != null}<div class="field"><label for="hx-d">Distance (m)</label>
          <input id="hx-d" inputmode="numeric" value={fmtNum(etape.distance_m)} oninput={(e) => modifier('distance_m', e.currentTarget.value)} /></div>{/if}
        {#if etape.reps != null}<div class="field"><label for="hx-r">Répétitions</label>
          <input id="hx-r" inputmode="numeric" value={fmtNum(etape.reps)} oninput={(e) => modifier('reps', e.currentTarget.value)} /></div>{/if}
        {#if etape.poids != null}<div class="field"><label for="hx-p">Poids (kg)</label>
          <input id="hx-p" inputmode="decimal" value={fmtNum(etape.poids)} oninput={(e) => modifier('poids', e.currentTarget.value)} /></div>{/if}
      </div>
      <button class="block go" onclick={suivante}>{h.etape === 15 ? 'Terminer' : 'Étape suivante'}</button>
      {#if h.etape < 15}<p class="muted small ensuite">Ensuite : {h.etapes[h.etape + 1].nom}</p>{/if}
      <button class="link block" onclick={abandonner}>Abandonner</button>
    </div>
  {:else}
    <div class="card center"><h2 class="nom">Hyrox terminé</h2><p class="total">{chronoLong(total)}</p><p class="muted">{nomDivision}</p></div>
    <div class="card">
      {#each h.etapes as e, i}
        <div class="list-item"><span>{e.nom}{#if e.poids} · {fmtNum(e.poids)} kg{/if}{#if e.reps} · {e.reps} reps{/if}</span><strong>{chronoLong(duree(h, i))}</strong></div>
      {/each}
    </div>
    {#if erreur}<p class="error" role="alert">{erreur}</p>{/if}
    <div class="stack">
      <button class="block" disabled={envoi} onclick={() => enregistrer(true)}>Publier</button>
      <button class="ghost block" disabled={envoi} onclick={() => enregistrer(false)}>Garder pour moi</button>
    </div>
  {/if}
{/if}

<style>
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .go { font-size: 20px; padding: 16px; margin-top: 12px; }
  .hero { padding: 18px 16px; }
  .total { font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 52px; margin: 6px 0; text-align: center; font-variant-numeric: tabular-nums; }
  .nom { margin: 8px 0 6px; color: var(--text); font-size: 30px; }
  .desc { margin: 0 0 8px; line-height: 1.45; }
  .champs { margin-top: 10px; gap: 8px; }
  .champs .field { flex: 1 1 0; min-width: 0; }
  .ensuite { text-align: center; margin: 8px 0 0; }
  .list-item strong { font-variant-numeric: tabular-nums; }
</style>
