<script lang="ts">
  // Champ date homogène sur iPhone, Android et ordinateur : la date s'affiche en français
  // (« lun. 21 déc. 2026 ») et le vrai sélecteur natif, invisible, couvre toute la case.
  let { value = $bindable(''), label, id, vide = 'Choisir une date' }:
    { value?: string; label: string; id?: string; vide?: string } = $props();

  // L'année n'est affichée que si ce n'est pas l'année en cours (place limitée sur téléphone).
  const AVEC_AN = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const SANS_AN = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  let texte = $derived.by(() => {
    if (!value) return vide;
    const [y, m, d] = value.split('-').map(Number);
    if (!y || !m || !d) return vide;
    return (y === new Date().getFullYear() ? SANS_AN : AVEC_AN).format(new Date(y, m - 1, d));
  });
</script>

<span class="df">
  <span class={{ txt: true, vide: !value }} data-testid="date-affichee">{texte}</span>
  <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="2.5" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></svg>
  <input type="date" {id} aria-label={label} bind:value />
</span>

<style>
  .df { position: relative; display: flex; align-items: center; gap: 8px; width: 100%; min-width: 0; height: 46px; padding: 0 12px;
    border-radius: 12px; border: 1px solid var(--border); background: var(--surface); color: var(--text); }
  .txt { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 16px; }
  .txt.vide { color: var(--muted); }
  .ic { width: 20px; height: 20px; flex: none; fill: none; stroke: var(--muted); stroke-width: 1.8; stroke-linecap: round; }
  /* Le sélecteur natif reste cliquable sur toute la case mais n'est pas visible. */
  input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; margin: 0; padding: 0; border: 0;
    min-width: 0; -webkit-appearance: none; appearance: none; cursor: pointer; }
  input::-webkit-calendar-picker-indicator { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  .df:focus-within { outline: 2px solid var(--accent); outline-offset: 1px; }
</style>
