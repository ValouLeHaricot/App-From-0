/**
 * Toucher un champ de chiffres (reps, kg, durée, grammes…) sélectionne tout son contenu : on tape directement la nouvelle valeur.
 * Sur iPhone, la sélection est posée juste après le focus, sinon le toucher la remplace par un curseur.
 */
const CHIFFRES = new Set(['numeric', 'decimal']);

export function estChampChiffres(el: EventTarget | null): el is HTMLInputElement {
  return el instanceof HTMLInputElement && (CHIFFRES.has(el.inputMode) || CHIFFRES.has(el.getAttribute('inputmode') ?? '') || el.type === 'number');
}

function toutSelectionner(el: HTMLInputElement) {
  if (document.activeElement !== el || !el.value) return;
  try { el.setSelectionRange(0, el.value.length); } catch { el.select(); }
}

export function installerSelectionAuto(doc: Document = document): () => void {
  const auFocus = (e: FocusEvent) => {
    const el = e.target;
    if (!estChampChiffres(el)) return;
    toutSelectionner(el);
    setTimeout(() => toutSelectionner(el), 0);
    // Le relâchement du doigt (ou de la souris) qui a donné le focus ne doit pas effacer la sélection.
    el.addEventListener('mouseup', (m) => m.preventDefault(), { once: true });
  };
  doc.addEventListener('focusin', auFocus);
  return () => doc.removeEventListener('focusin', auFocus);
}
