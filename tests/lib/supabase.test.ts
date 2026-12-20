import { it, expect, vi } from 'vitest';

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ auth: { getSession: async () => ({ data: { session: null }, error: null }) } }),
}));

import { myId, storedUserId } from '../../src/lib/supabase';

it("hors ligne avec un jeton expiré, l'utilisateur reste reconnu grâce à la session gardée", async () => {
  localStorage.setItem('sb-abcd-auth-token', JSON.stringify({ access_token: 'x', user: { id: 'u9' } }));
  expect(storedUserId()).toBe('u9');
  expect(await myId()).toBe('u9');
  localStorage.clear();
  expect(storedUserId()).toBeNull();
  await expect(myId()).rejects.toThrow('Non connecté');
});
