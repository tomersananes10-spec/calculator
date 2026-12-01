import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { ImplPlanRecord, ImplPlanState } from '../modules/impl-plan/types'

// פרסיסטנס לתכניות יישום — בדפוס useBriefs (טבלה implementation_plans,
// state JSONB, is_draft, journey_step_id). פר-משתמש דרך RLS.
export function useImplPlans() {
  const [plans, setPlans] = useState<ImplPlanRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchPlans() }, [])

  async function fetchPlans() {
    setLoading(true)
    try {
      const { data } = await supabase
        .from('implementation_plans')
        .select('*')
        .order('updated_at', { ascending: false })
      setPlans((data as ImplPlanRecord[]) ?? [])
    } catch {
      setPlans([])
    } finally {
      setLoading(false)
    }
  }

  async function createPlan(opts?: { journey_step_id?: string | null }): Promise<ImplPlanRecord> {
    const insertPayload: Record<string, unknown> = {
      title: 'טיוטה ללא שם',
      state: {},
      user_id: (await supabase.auth.getUser()).data.user?.id,
    }
    if (opts?.journey_step_id) insertPayload.journey_step_id = opts.journey_step_id
    const { data, error } = await supabase
      .from('implementation_plans')
      .insert(insertPayload)
      .select()
      .single()
    if (error) throw error
    const record = data as ImplPlanRecord
    setPlans(prev => [record, ...prev])
    return record
  }

  async function savePlan(
    id: string,
    state: ImplPlanState,
    opts?: { title?: string; grandTotal?: number; currentStep?: number },
  ): Promise<void> {
    const title = opts?.title || state.meta.title || 'טיוטה ללא שם'
    const { error } = await supabase
      .from('implementation_plans')
      .update({
        state,
        title,
        ministry: state.meta.ministry || null,
        grand_total: opts?.grandTotal ?? 0,
        current_step: opts?.currentStep ?? 0,
      })
      .eq('id', id)
    if (error) throw error
    setPlans(prev =>
      prev.map(p =>
        p.id === id ? { ...p, state, title, updated_at: new Date().toISOString() } : p,
      ),
    )
  }

  async function loadPlan(id: string): Promise<ImplPlanRecord | null> {
    const { data } = await supabase
      .from('implementation_plans')
      .select('*')
      .eq('id', id)
      .single()
    return (data as ImplPlanRecord) ?? null
  }

  async function deletePlan(id: string): Promise<void> {
    const { error } = await supabase.from('implementation_plans').delete().eq('id', id)
    if (error) throw error
    setPlans(prev => prev.filter(p => p.id !== id))
  }

  return { plans, loading, createPlan, savePlan, loadPlan, deletePlan, fetchPlans }
}
