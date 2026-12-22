<script lang="ts">
  // Poignée au-dessus du menu : on la glisse vers le haut, toute la page monte et laisse voir l'autre espace.
  import { accueilDe, autre, doitBasculer, NOM_ESPACE, type Espace } from '../lib/espace';

  let { espace, feuille = null, ondrag }: { espace: Espace; feuille?: HTMLElement | null; ondrag?: (actif: boolean) => void } = $props();
  let cible = $derived(autre(espace));

  let depart: { y: number; t: number; scroll: number } | null = null;
  let dernier = { y: 0, t: 0 };
  let vitesse = 0;

  function poser(dy: number, anime: boolean) {
    if (!feuille) return;
    feuille.style.transition = anime ? 'transform .32s cubic-bezier(.2,.8,.2,1)' : 'none';
    feuille.style.transform = dy ? `translateY(${dy}px)` : '';
  }
  function figer(on: boolean, scroll = 0) {
    if (!feuille) return;
    feuille.classList.toggle('glisse', on);
    const ecran = feuille.firstElementChild as HTMLElement | null;
    if (ecran) ecran.style.marginTop = on ? `${-scroll}px` : '';
  }

  function aller() { location.hash = accueilDe(cible); window.scrollTo(0, 0); }

  function bas(e: PointerEvent) {
    depart = { y: e.clientY, t: e.timeStamp, scroll: window.scrollY };
    dernier = { y: e.clientY, t: e.timeStamp }; vitesse = 0;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    figer(true, depart.scroll);
    ondrag?.(true);
  }
  function bouge(e: PointerEvent) {
    if (!depart) return;
    const dt = Math.max(1, e.timeStamp - dernier.t);
    vitesse = (e.clientY - dernier.y) / dt;
    dernier = { y: e.clientY, t: e.timeStamp };
    poser(Math.min(0, e.clientY - depart.y), false);
  }
  function haut(e: PointerEvent) {
    if (!depart) return;
    const dy = Math.min(0, e.clientY - depart.y);
    const h = window.innerHeight;
    const scroll = depart.scroll;
    depart = null;
    if (doitBasculer(dy, vitesse, h)) {
      poser(-h, true);
      setTimeout(() => { aller(); poser(0, false); figer(false); ondrag?.(false); }, 330);
    } else {
      poser(0, true);
      setTimeout(() => { figer(false); window.scrollTo(0, scroll); ondrag?.(false); }, 330);
    }
  }
  function clavier(e: KeyboardEvent) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aller(); } }
</script>

<button class={{ poignee: true, glass: true, coach: espace === 'coach' }} aria-label={`Glisser vers le haut : ${NOM_ESPACE[cible].toLowerCase()}`}
  onpointerdown={bas} onpointermove={bouge} onpointerup={haut} onpointercancel={haut} onkeydown={clavier}>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 14 6-6 6 6"/></svg>
  <span>{NOM_ESPACE[cible]}</span>
</button>

<style>
  .poignee { position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(max(6px, calc(env(safe-area-inset-bottom) - 14px)) + 96px); z-index: 11;
    display: flex; align-items: center; gap: 8px; padding: 9px 22px; border-radius: 99px; color: var(--text); font-weight: 700;
    font-size: 13px; text-transform: uppercase; letter-spacing: .06em; touch-action: none; user-select: none; -webkit-user-select: none; cursor: grab; }
  .poignee svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round;
    animation: monte 1.6s ease-in-out infinite; }
  @keyframes monte { 50% { transform: translateY(-3px); } }
  @media (prefers-reduced-motion: reduce) { .poignee svg { animation: none; } }
</style>
