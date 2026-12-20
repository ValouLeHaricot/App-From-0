import { it, expect } from 'vitest';
import { frMessage } from '../../src/lib/errors';

it('code invitation invalide', () => {
  expect(frMessage({ message: 'invitation_invalide' })).toBe("Code d'invitation invalide.");
  expect(frMessage({ message: 'Database error saving new user' })).toBe("Code d'invitation invalide.");
});
it('mail déjà pris', () => {
  expect(frMessage({ message: 'User already registered' })).toBe('Un compte existe déjà avec ce mail.');
});
it('mauvais identifiants', () => {
  expect(frMessage({ message: 'Invalid login credentials' })).toBe('Mail ou mot de passe incorrect.');
});
it('réseau coupé ou base en pause', () => {
  expect(frMessage(new TypeError('Failed to fetch'))).toBe('Pas de connexion au serveur. Vérifie ton réseau, ou la base est peut-être en pause.');
  expect(frMessage(new TypeError('Load failed'))).toBe('Pas de connexion au serveur. Vérifie ton réseau, ou la base est peut-être en pause.');
});
it('erreur inconnue', () => {
  expect(frMessage({ message: 'autre chose' })).toBe('Une erreur est survenue. Réessaie.');
  expect(frMessage(undefined)).toBe('Une erreur est survenue. Réessaie.');
});
it('mot de passe trop court', () => {
  expect(frMessage({ message: 'Password should be at least 6 characters.' })).toBe('Le mot de passe doit faire au moins 6 caractères.');
});
