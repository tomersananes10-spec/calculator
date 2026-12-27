import { supabase as main } from './supabase'

/**
 * Eligibility DB client — NOT a separate Supabase client anymore.
 *
 * Previously a second `createClient(...)` with its own GoTrueClient on the same
 * auth storage key as the main client → two GoTrueClients contend on the browser
 * auth lock (navigator.locks), freezing LIBA↔module transitions. See CLAUDE.md 25.12.
 *
 * Now a thin Proxy over the single main client:
 *   - `.from` / `.rpc` → scoped to the `eligibility` Postgres schema (carries the
 *                        main session JWT, RLS preserved).
 *   - everything else (`.auth`, `.storage`, …) → delegated to the main client.
 */
export const supabase = new Proxy(main, {
  get(target, prop, receiver) {
    if (prop === 'from' || prop === 'rpc') {
      const db = target.schema('eligibility')
      return (db[prop as 'from' | 'rpc'] as (...args: unknown[]) => unknown).bind(db)
    }
    return Reflect.get(target, prop, receiver)
  },
}) as typeof main
