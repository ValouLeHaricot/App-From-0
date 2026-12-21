import { mount, unmount } from 'svelte';
import ImageCrop from '../components/ImageCrop.svelte';

/** Ouvre l'écran de recadrage. Renvoie la photo recadrée, ou null si on annule. Les vidéos passent telles quelles. */
export function recadrer(f: File): Promise<File | null> {
  if (!f.type.startsWith('image/')) return Promise.resolve(f);
  return new Promise((ok) => {
    const cible = document.createElement('div');
    document.body.appendChild(cible);
    const app = mount(ImageCrop, {
      target: cible,
      props: {
        fichier: f,
        onfini: (b: Blob | null) => {
          void unmount(app);
          cible.remove();
          ok(b ? new File([b], 'photo.jpg', { type: 'image/jpeg' }) : null);
        },
      },
    });
  });
}
