<script lang="ts">
  import { onMount } from 'svelte';
  import { creerDetecteur, codeValide } from '../lib/scanner';

  let { oncode, onfermer }: { oncode: (code: string) => void; onfermer: () => void } = $props();
  let video = $state<HTMLVideoElement>();
  let etat = $state<'demarrage' | 'scan' | 'sans-camera'>('demarrage');
  let saisie = $state('');

  onMount(() => {
    let flux: MediaStream | null = null;
    let fini = false;
    let minuterie: ReturnType<typeof setTimeout> | undefined;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('pas de caméra');
        flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        if (fini || !video) { flux.getTracks().forEach((t) => t.stop()); return; }
        video.srcObject = flux;
        await video.play();
        const det = await creerDetecteur();
        etat = 'scan';
        const boucle = async () => {
          if (fini || !video) return;
          try {
            const r = await det.detect(video);
            const c = r.map((x) => x.rawValue).find(codeValide);
            if (c) { navigator.vibrate?.(60); oncode(c); return; }
          } catch { /* image pas prête */ }
          minuterie = setTimeout(boucle, 180);
        };
        boucle();
      } catch { etat = 'sans-camera'; }
    })();
    return () => { fini = true; clearTimeout(minuterie); flux?.getTracks().forEach((t) => t.stop()); };
  });

  function valider() { const c = saisie.replace(/\s/g, ''); if (codeValide(c)) oncode(c); }
</script>

<div class="scan" role="dialog" aria-label="Scanner un code-barres">
  <div class="cadre">
    <!-- svelte-ignore a11y_media_has_caption -->
    <video bind:this={video} playsinline muted class={{ cache: etat === 'sans-camera' }}></video>
    {#if etat === 'scan'}<span class="viseur" aria-hidden="true"></span>{/if}
    {#if etat === 'sans-camera'}<p class="muted center sans">Caméra indisponible</p>{/if}
  </div>
  <div class="row saisie">
    <input inputmode="numeric" placeholder="Code-barres" aria-label="Code-barres" bind:value={saisie} onkeydown={(e) => e.key === 'Enter' && valider()} />
    <button onclick={valider} disabled={!codeValide(saisie.replace(/\s/g, ''))}>OK</button>
  </div>
  <button class="ghost block" onclick={onfermer}>Fermer</button>
</div>

<style>
  .scan { position: fixed; inset: 0; z-index: 50; display: flex; flex-direction: column; gap: 12px; padding: max(16px, env(safe-area-inset-top)) 16px 24px;
    background: rgba(0, 0, 0, .92); }
  .cadre { position: relative; flex: 1; min-height: 0; border-radius: 20px; overflow: hidden; background: #000; display: grid; place-items: center; }
  video { width: 100%; height: 100%; object-fit: cover; }
  video.cache { display: none; }
  .viseur { position: absolute; left: 12%; right: 12%; top: 38%; height: 24%; border: 3px solid var(--accent); border-radius: 14px;
    box-shadow: 0 0 0 100vmax rgba(0, 0, 0, .35); }
  .sans { color: #fff; }
  .saisie input { flex: 1; min-width: 0; }
</style>
