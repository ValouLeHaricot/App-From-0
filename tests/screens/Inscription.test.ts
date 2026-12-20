import { it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

vi.mock('../../src/data/profiles', () => ({
  signUp: vi.fn(() => Promise.reject({ message: 'invitation_invalide' })),
}));

import Inscription from '../../src/screens/Inscription.svelte';
import { signUp } from '../../src/data/profiles';

it("affiche l'erreur d'invitation et réactive le bouton", async () => {
  render(Inscription);
  await fireEvent.input(screen.getByLabelText('Mail'), { target: { value: 'a@x.fr' } });
  await fireEvent.input(screen.getByLabelText('Mot de passe'), { target: { value: 'secret123' } });
  await fireEvent.input(screen.getByLabelText("Code d'invitation"), { target: { value: 'FAUX' } });
  const btn = screen.getByRole('button', { name: 'Créer mon compte' });
  await fireEvent.click(btn);
  expect(signUp).toHaveBeenCalledWith('a@x.fr', 'secret123', 'FAUX');
  await waitFor(() => expect(screen.getByText("Code d'invitation invalide.")).toBeInTheDocument());
  expect(btn).not.toBeDisabled();
});
