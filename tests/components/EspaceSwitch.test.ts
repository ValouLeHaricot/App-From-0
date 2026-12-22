import { it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import EspaceSwitch from '../../src/components/EspaceSwitch.svelte';

beforeEach(() => { location.hash = '#/'; });

it('depuis l’espace perso, la poignée mène à l’espace coach (au clavier aussi)', async () => {
  render(EspaceSwitch, { espace: 'perso' });
  const b = screen.getByRole('button', { name: 'Glisser vers le haut : espace coach' });
  await fireEvent.keyDown(b, { key: 'Enter' });
  expect(location.hash).toBe('#/coach');
});

it('depuis l’espace coach, elle ramène à mon espace', async () => {
  render(EspaceSwitch, { espace: 'coach' });
  expect(screen.getByRole('button', { name: 'Glisser vers le haut : mon espace' })).toBeInTheDocument();
});
