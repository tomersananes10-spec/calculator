import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useImplPlans } from '../hooks/useImplPlans'
import { ImplPlanBuilder } from '../modules/impl-plan/ImplPlanBuilder'
import { ImplPlanList } from '../modules/impl-plan/ImplPlanList'
import { emptyPlanState } from '../modules/impl-plan/types'
import type { ImplPlanState } from '../modules/impl-plan/types'

type View = 'list' | 'builder'

export function ImplPlanPage() {
  const { createPlan, savePlan } = useImplPlans()
  const [searchParams, setSearchParams] = useSearchParams()
  const [view, setView] = useState<View>('list')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [initialState, setInitialState] = useState<ImplPlanState | undefined>(undefined)
  const [bootstrapped, setBootstrapped] = useState(false)

  // Knowledge Hub deep-link: ?journey_step_id=…&name=…&ministry=…
  useEffect(() => {
    if (bootstrapped) return
    const journeyStepId = searchParams.get('journey_step_id')
    if (!journeyStepId) return
    setBootstrapped(true)
    const name = searchParams.get('name') ?? 'טיוטה ללא שם'
    const ministry = searchParams.get('ministry') ?? ''
    const prefilled: ImplPlanState = {
      ...emptyPlanState(),
      meta: { ...emptyPlanState().meta, title: name, ministry },
    }
    void createPlan({ journey_step_id: journeyStepId })
      .then(plan => {
        setActiveId(plan.id)
        setInitialState(prefilled)
        setView('builder')
        void savePlan(plan.id, prefilled, { title: name })
        const params = new URLSearchParams(searchParams)
        params.delete('journey_step_id'); params.delete('name'); params.delete('ministry')
        setSearchParams(params, { replace: true })
      })
      .catch(() => { /* fall back to list */ })
  }, [searchParams, bootstrapped, createPlan, savePlan, setSearchParams])

  function handleNew() {
    const fresh = emptyPlanState()
    setInitialState(fresh)
    setActiveId(crypto.randomUUID())
    setView('builder')
    // persist in background (non-blocking)
    createPlan()
      .then(plan => { setActiveId(plan.id); return savePlan(plan.id, fresh) })
      .catch(() => { /* works locally even if Supabase is down */ })
  }

  function handleOpen(id: string) {
    setActiveId(id)
    setInitialState(undefined)
    setView('builder')
  }

  function handleClose() {
    setActiveId(null)
    setView('list')
  }

  return (
    <>
      {view === 'list' && <ImplPlanList onOpen={handleOpen} onNew={handleNew} />}
      {view === 'builder' && activeId && (
        <ImplPlanBuilder planId={activeId} initialState={initialState} onClose={handleClose} />
      )}
    </>
  )
}
