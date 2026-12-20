<script lang="ts">
  import { formatChrono } from '../domain/pace';

  let { endAt, onend, onchange }: { endAt: number; onend?: () => void; onchange?: (endAt: number | null) => void } = $props();

  let now = $state(Date.now());
  let sonne = false;
  let reste = $derived(Math.max(0, (endAt - now) / 1000));

  function bip() {
    try {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = 880; g.gain.value = 0.2;
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.25);
      o.onended = () => ctx.close();
    } catch { /* pas de son possible */ }
  }

  $effect(() => {
    void endAt;
    sonne = false;
    now = Date.now();
    const t = setInterval(() => {
      now = Date.now();
      if (!sonne && now >= endAt) {
        sonne = true;
        navigator.vibrate?.(400);
        bip();
        onend?.();
      }
    }, 250);
    return () => clearInterval(t);
  });
</script>

<div class={{ timer: true, card: true, fini: reste === 0 }}>
  <span class="muted small">Repos</span>
  <span role="timer" class="temps">{formatChrono(reste)}</span>
  <span class="row">
    <button class="icon" onclick={() => onchange?.(endAt - 15_000)} aria-label="Moins 15 secondes">−15</button>
    <button class="icon" onclick={() => onchange?.(endAt + 15_000)} aria-label="Plus 15 secondes">+15</button>
    <button class="icon" onclick={() => onchange?.(null)} aria-label="Arrêter le repos">✕</button>
  </span>
</div>

<style>
  .timer { display: flex; align-items: center; justify-content: space-between; position: sticky; bottom: calc(env(safe-area-inset-bottom) + 8px); }
  .temps { font-size: 32px; font-weight: 800; font-variant-numeric: tabular-nums; }
  .fini .temps { color: var(--ok); }
</style>
