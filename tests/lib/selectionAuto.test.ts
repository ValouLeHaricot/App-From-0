import { it, expect, afterEach, vi } from 'vitest';
import { installerSelectionAuto } from '../../src/lib/selectionAuto';

let fin = () => {};
afterEach(() => { fin(); document.body.innerHTML = ''; vi.useRealTimers(); });

it('un champ de chiffres : tout son contenu est sélectionné au toucher', () => {
  fin = installerSelectionAuto();
  document.body.innerHTML = '<input inputmode="decimal" value="62,5" />';
  const i = document.querySelector('input')!;
  i.focus();
  expect([i.selectionStart, i.selectionEnd]).toEqual([0, 4]);
});

it('la sélection est reposée juste après (iPhone), et le relâchement ne l’efface pas', () => {
  vi.useFakeTimers();
  fin = installerSelectionAuto();
  document.body.innerHTML = '<input inputmode="numeric" value="10" />';
  const i = document.querySelector('input')!;
  i.focus();
  i.setSelectionRange(2, 2);
  vi.runAllTimers();
  expect([i.selectionStart, i.selectionEnd]).toEqual([0, 2]);
  const up = new MouseEvent('mouseup', { cancelable: true });
  i.dispatchEvent(up);
  expect(up.defaultPrevented).toBe(true);
});

it('un champ de texte (nom, recherche) garde le curseur', () => {
  fin = installerSelectionAuto();
  document.body.innerHTML = '<input value="Squat" />';
  const i = document.querySelector('input')!;
  i.setSelectionRange(5, 5);
  i.focus();
  expect([i.selectionStart, i.selectionEnd]).toEqual([5, 5]);
});
