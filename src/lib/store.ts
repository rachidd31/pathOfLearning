// Document store over Supabase (one `docs` table, see supabase/migrations).
// Returns null when Supabase isn't configured: the app then keeps everything in localStorage.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

type Snap = { id: string; exists: boolean; data: () => any };
const snap = (path: string, data: any): Snap => ({ id: path.split('/').pop() || path, exists: data != null, data: () => data });
const parentOf = (path: string) => path.split('/').slice(0, -1).join('/');

export type DocStore = {
  doc: (path: string) => { get: () => Promise<Snap>; set: (v: unknown) => Promise<void>; delete: () => Promise<void> };
  collection: (path: string) => { get: () => Promise<{ docs: Snap[] }> };
};

let client: SupabaseClient | null = null;

export async function connectStore(): Promise<{ db: DocStore; uid: string } | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  client = client || createClient(url, key);
  let { data: { session } } = await client.auth.getSession();
  if (!session) { const r = await client.auth.signInAnonymously(); if (r.error) return null; session = r.data.session; }
  const uid = session!.user.id;
  const sb = client;
  const db: DocStore = {
    doc: (path) => ({
      get: async () => { const { data, error } = await sb.from('docs').select('data').eq('path', path).maybeSingle(); if (error) throw error; return snap(path, data ? data.data : null); },
      set: async (v) => { const { error } = await sb.from('docs').upsert({ path, collection: parentOf(path), owner: uid, data: v, updated_at: new Date().toISOString() }); if (error) throw error; },
      delete: async () => { const { error } = await sb.from('docs').delete().eq('path', path); if (error) throw error; }
    }),
    collection: (path) => ({
      get: async () => { const { data, error } = await sb.from('docs').select('path,data').eq('collection', path).limit(500); if (error) throw error; return { docs: (data || []).map((r) => snap(r.path, r.data)) }; }
    })
  };
  return { db, uid };
}
