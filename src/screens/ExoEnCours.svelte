<script lang="ts">
  import { tick } from 'svelte';
  import { getActive, setCurrent, setRest, type ActiveSession } from '../offline/active';
  import ExoInfo from '../components/ExoInfo.svelte';
  import PrPopup from '../components/PrPopup.svelte';
  import RestTimer from '../components/RestTimer.svelte';
  import BlocExo from '../components/seance/BlocExo.svelte';
  import { apresSerie, groupeDe } from '../domain/superset';
  import type { Exercise } from '../lib/types';

  let { exoId }: { exoId: string } = $props();

  let act = $state<ActiveSession | null>(null);
  let actif = $state('');
  let finRepos = $state<number | null>(null);
  let info = $state<Exercise | null>(null);
  let pr = $state<string[]>([]);

  let idx = $derived(act?.template.exercices.findIndex((e) => e.exercice_id === exoId) ?? -1);
  let ex = $derived(idx >= 0 ? act!.template.exercices[idx] : undefined);
  /** Les exercices du superset de celui-ci (un seul s'il n'est pas en superset). */
  let groupe = $derived(act && idx >= 0 ? groupeDe(act.template.exercices, idx).map((i) => act!.template.exercices[i]) : []);
  let superset = $derived(groupe.length > 1);
  let fini = $derived(!!act && groupe.every((g) => act!.series.filter((s) => s.exercice_id === g.exercice_id).length >= g.series.length));

  $effect(() => {
    const id = exoId;
    actif = id;
    getActive().then((a) => {
      if (!a) { location.hash = '#/demarrer'; return; }
      act = a;
      if (a.finRepos && a.finRepos > Date.now()) finRepos = a.finRepos;
      setCurrent(id);
    });
  });

  async function activer(id: string, defiler = true) {
    if (actif === id) return;
    actif = id;
    void setCurrent(id);
    if (!defiler) return;
    await tick();
    document.querySelector(`[data-exo="${id}"]`)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  function valide(i: number, a: ActiveSession, battus: string[]) {
    act = a;
    if (battus.length) pr = battus;
    const exos = a.template.exercices;
    const suite = apresSerie(exos, i, exos.map((e) => a.series.filter((x) => x.exercice_id === e.exercice_id).length), exos.map((e) => e.series.length));
    if (suite.repos && exos[i].repos_s > 0) repos(Date.now() + exos[i].repos_s * 1000);
    // Superset : l'exercice suivant du tour passe en avant, sur la même page.
    if (suite.suivant != null && suite.suivant !== i) void activer(exos[suite.suivant].exercice_id);
  }

  function repos(endAt: number | null) {
    finRepos = endAt;
    setRest(endAt).catch(() => undefined);
  }

  const versListe = () => { setCurrent(null); location.hash = '#/en-cours'; };
  const indexDe = (id: string) => act!.template.exercices.findIndex((e) => e.exercice_id === id);
</script>

<div class="topbar"><button class="icon" onclick={versListe} aria-label="Retour à la liste">←</button>
  {#if superset}<h1>Superset</h1>
  {:else if ex?.exercice}<button class="nom" onclick={() => (info = ex!.exercice!)}><h1>{ex.exercice.nom} <span class="i" aria-hidden="true">ⓘ</span></h1></button>
  {:else}<h1>Exercice</h1>{/if}</div>

{#if act && ex}
  {#each groupe as g (g.exercice_id)}
    <BlocExo {act} ex={g} titre={superset} actif={!superset || g.exercice_id === actif}
      oninfo={() => (info = g.exercice ?? null)} onactiver={() => activer(g.exercice_id, false)}
      onvalide={(a, b) => valide(indexDe(g.exercice_id), a, b)} onplus={(a) => (act = a)} />
  {/each}

  {#if finRepos}
    <RestTimer endAt={finRepos} onchange={repos} />
  {:else if ex.repos_s > 0}
    <button class="ghost block" onclick={() => repos(Date.now() + (groupe.at(-1)?.repos_s ?? ex!.repos_s) * 1000)}>⏱ Lancer le repos</button>
  {/if}

  <p class="legende muted small"><span class="pt pile"></span>prévu <span class="pt mieux"></span>mieux <span class="pt moins"></span>moins <span class="pt zero"></span>0</p>

  <button class="block" onclick={versListe}>{fini ? 'Exercice suivant' : 'Passer / autre exercice'}</button>
{/if}

{#if info}<ExoInfo ex={info} onclose={() => (info = null)} />{/if}
{#if pr.length}<PrPopup labels={pr} onclose={() => (pr = [])} />{/if}

<style>
  .nom { all: unset; cursor: pointer; flex: 1; min-width: 0; }
  .nom h1 { margin: 0; }
  .i { font-size: .6em; color: var(--muted); vertical-align: middle; }
  .legende { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; margin: 12px 2px 12px; }
  .pt { width: 10px; height: 10px; border-radius: 50%; display: inline-block; margin-left: 6px; }
  .pt.pile { background: var(--ok); } .pt.mieux { background: var(--mieux); } .pt.moins { background: var(--moins); } .pt.zero { background: var(--zero); }
</style>
