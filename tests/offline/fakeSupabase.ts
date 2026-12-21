import { vi } from 'vitest';

/** Faux client Supabase : enregistre les écritures, peut simuler une coupure réseau. */
export const net = { online: true, calls: [] as { table: string; op: string; payload: unknown }[], reject: null as null | ((payload: unknown) => boolean) };

function builder(table: string) {
  const res = (op: string, payload: unknown) => {
    if (!net.online) return Promise.resolve({ data: null, error: new TypeError('Failed to fetch') });
    if (net.reject?.(payload)) return Promise.resolve({ data: null, error: { code: '22003', message: 'numeric field overflow' }, status: 400 });
    net.calls.push({ table, op, payload });
    return Promise.resolve({ data: null, error: null });
  };
  return {
    upsert: (payload: unknown) => res('upsert', payload),
    update: (payload: unknown) => ({ eq: (_c: string, v: unknown) => res('update', { ...(payload as object), id: v }) }),
    delete: () => ({ eq: (_c: string, v: unknown) => res('delete', { id: v }) }),
  };
}

function bucket(name: string) {
  const res = (op: string, payload: unknown) => {
    if (!net.online) return Promise.resolve({ data: null, error: new TypeError('Failed to fetch') });
    net.calls.push({ table: `storage:${name}`, op, payload });
    return Promise.resolve({ data: {}, error: null });
  };
  return {
    upload: (path: string, _blob: unknown, opts: unknown) => res('upload', { path, opts }),
    remove: (paths: string[]) => res('remove', paths),
  };
}

export const fakeModule = {
  supabase: { from: vi.fn((t: string) => builder(t)), storage: { from: (b: string) => bucket(b) } },
  must: <T>(r: { data: T; error: unknown }) => { if (r.error) throw r.error; return r.data; },
  myId: async () => 'u1',
  configured: true,
};
