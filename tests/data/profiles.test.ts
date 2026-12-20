import { it, expect, vi } from 'vitest';
import { frMessage } from '../../src/lib/errors';

vi.mock('../../src/lib/supabase', () => ({
  supabase: {
    rpc: async () => ({ data: true, error: null }),
    auth: { signUp: async () => ({ data: { user: { id: 'x', identities: [] }, session: null }, error: null }) },
  },
  must: <T>(r: { data: T; error: unknown }) => { if (r.error) throw r.error; return r.data; },
  myId: async () => 'u1',
}));

import { signUp } from '../../src/data/profiles';

it('mail déjà utilisé alors que la confirmation par mail est active', async () => {
  const err = await signUp('a@x.fr', 'secret123', 'CODE').catch((e) => e);
  expect(frMessage(err)).toBe('Un compte existe déjà avec ce mail.');
});
