<script lang="ts">
  // Recadrage d'une photo avant envoi : choisir un format, déplacer au doigt, zoomer (pincer ou curseur).
  import { untrack } from 'svelte';
  import { cadre, borner, zoneSource, ZOOM_MAX, type Vue } from '../lib/crop';

  let { fichier, onfini }: { fichier: Blob; onfini: (b: Blob | null) => void } = $props();

  const FORMATS: [string, number | null][] = [['Original', null], ['Carré', 1], ['4:5', 4 / 5], ['16:9', 16 / 9]];
  const url = untrack(() => URL.createObjectURL(fichier)); // le fichier ne change pas pendant le recadrage
  let img = $state<HTMLImageElement | null>(null);
  let iw = $state(0), ih = $state(0);
  let format = $state<number | null>(null);
  let largeur = $state(Math.min(420, (typeof window !== 'undefined' ? window.innerWidth : 360) - 40));
  let vue = $state<Vue>({ x: 0, y: 0, zoom: 1 });
  let c = $derived(iw ? cadre(largeur, format, iw, ih) : { w: largeur, h: largeur });
  let s = $derived(iw ? Math.max(c.w / iw, c.h / ih) * vue.zoom : 1);

  function centrer() {
    const z = 1, sc = Math.max(c.w / iw, c.h / ih);
    vue = borner({ x: (c.w - iw * sc) / 2, y: (c.h - ih * sc) / 2, zoom: z }, c, iw, ih);
  }
  function charge(e: Event) {
    const i = e.currentTarget as HTMLImageElement;
    iw = i.naturalWidth; ih = i.naturalHeight; centrer();
  }
  function choisirFormat(f: number | null) { format = f; queueMicrotask(centrer); }

  /** Zoom autour d'un point du cadre (le centre par défaut). */
  function zoomer(z: number, px = c.w / 2, py = c.h / 2) {
    const s0 = s, v = vue;
    const nz = Math.min(ZOOM_MAX, Math.max(1, z));
    const s1 = Math.max(c.w / iw, c.h / ih) * nz;
    vue = borner({ x: px - ((px - v.x) * s1) / s0, y: py - ((py - v.y) * s1) / s0, zoom: nz }, c, iw, ih);
  }

  const doigts = new Map<number, { x: number; y: number }>();
  let pince = 0;
  function bas(e: PointerEvent) { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); pince = 0; }
  function bouge(e: PointerEvent) {
    const avant = doigts.get(e.pointerId);
    if (!avant) return;
    doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (doigts.size === 2) {
      const [a, b] = [...doigts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pince) zoomer(vue.zoom * (d / pince));
      pince = d;
      return;
    }
    vue = borner({ x: vue.x + e.clientX - avant.x, y: vue.y + e.clientY - avant.y, zoom: vue.zoom }, c, iw, ih);
  }
  function haut(e: PointerEvent) { doigts.delete(e.pointerId); pince = 0; }
  function molette(e: WheelEvent) { e.preventDefault(); zoomer(vue.zoom * (e.deltaY < 0 ? 1.1 : 0.9)); }

  function valider() {
    if (!img || !iw) return onfini(null);
    const z = zoneSource(vue, c, iw, ih);
    const k = Math.min(1, 1600 / Math.max(z.sw, z.sh));
    const cv = document.createElement('canvas');
    cv.width = Math.round(z.sw * k); cv.height = Math.round(z.sh * k);
    cv.getContext('2d')!.drawImage(img, z.sx, z.sy, z.sw, z.sh, 0, 0, cv.width, cv.height);
    cv.toBlob((b) => onfini(b), 'image/jpeg', 0.9);
  }
  $effect(() => () => URL.revokeObjectURL(url));
</script>

<div class="fond" role="dialog" aria-modal="true" aria-label="Recadrer la photo">
  <strong class="t">Recadrer</strong>
  <div class="cadre" style={`width:${c.w}px;height:${c.h}px`} onpointerdown={bas} onpointermove={bouge} onpointerup={haut} onpointercancel={haut}
    onwheel={molette} role="presentation">
    <img bind:this={img} src={url} alt="À recadrer" onload={charge} draggable="false"
      style={`width:${iw * s}px;height:${ih * s}px;transform:translate(${vue.x}px,${vue.y}px)`} />
    <span class="grille" aria-hidden="true"></span>
  </div>
  <div class="chips">{#each FORMATS as [l, f]}<button class={{ on: format === f }} onclick={() => choisirFormat(f)}>{l}</button>{/each}</div>
  <input type="range" min="1" max={ZOOM_MAX} step="0.01" value={vue.zoom} aria-label="Zoom" oninput={(e) => zoomer(+(e.currentTarget as HTMLInputElement).value)} />
  <div class="row actions">
    <button class="ghost" onclick={() => onfini(null)}>Annuler</button>
    <button onclick={valider}>Valider</button>
  </div>
</div>

<style>
  .fond { position: fixed; inset: 0; z-index: 50; background: rgba(0, 0, 0, .92); display: flex; flex-direction: column; align-items: center;
    justify-content: center; gap: 14px; padding: 20px; color: #fff; }
  .t { font-family: 'Barlow Condensed', sans-serif; font-size: 24px; text-transform: uppercase; }
  .cadre { position: relative; overflow: hidden; border-radius: 6px; touch-action: none; background: #000; cursor: grab; max-width: 100%; }
  .cadre img { position: absolute; left: 0; top: 0; max-width: none; user-select: none; -webkit-user-drag: none; pointer-events: none; }
  .grille { position: absolute; inset: 0; pointer-events: none; border: 2px solid rgba(255, 255, 255, .85);
    background: linear-gradient(90deg, transparent 33%, rgba(255,255,255,.3) 33%, rgba(255,255,255,.3) calc(33% + 1px), transparent calc(33% + 1px), transparent 66%, rgba(255,255,255,.3) 66%, rgba(255,255,255,.3) calc(66% + 1px), transparent calc(66% + 1px)),
      linear-gradient(transparent 33%, rgba(255,255,255,.3) 33%, rgba(255,255,255,.3) calc(33% + 1px), transparent calc(33% + 1px), transparent 66%, rgba(255,255,255,.3) 66%, rgba(255,255,255,.3) calc(66% + 1px), transparent calc(66% + 1px)); }
  input[type='range'] { width: min(420px, 100%); padding: 0; border: 0; background: none; accent-color: var(--accent); }
  .actions { width: min(420px, 100%); } .actions button { flex: 1; }
</style>
