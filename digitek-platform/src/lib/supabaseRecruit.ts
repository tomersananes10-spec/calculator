import { supabase as main } from './supabase'

/**
 * Recruit DB client — NOT a separate Supabase client anymore.
 *
 * Previously this created a second `createClient(...)` with its own GoTrueClient
 * on the same auth storage key as the main client. Two GoTrueClients contend on
 * the browser auth lock (navigator.locks), which froze every LIBA↔recruit
 * transition on `getSession()` ("טוען..." forever). See CLAUDE.md 25.12.
 *
 * Now it's a thin Proxy over the single main client:
 *   - `.from` / `.rpc`  → scoped to the `recruit` Postgres schema (carries the
 *                         main session's JWT, so RLS keeps working).
 *   - everything else (`.auth`, `.storage`, …) → delegated to the main client.
 *
 * The recruit module keeps using `supabase.from/.rpc/.storage/.auth` unchanged.
 */
export const supabase = new Proxy(main, {
  get(target, prop, receiver) {
    if (prop === 'from' || prop === 'rpc') {
      const db = target.schema('recruit')
      return (db[prop as 'from' | 'rpc'] as (...args: unknown[]) => unknown).bind(db)
    }
    return Reflect.get(target, prop, receiver)
  },
}) as typeof main
