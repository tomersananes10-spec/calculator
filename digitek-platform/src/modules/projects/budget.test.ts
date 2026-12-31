import { test, expect } from 'vitest'
import { projectBudget } from './budget'
import type { ProjectArtifacts } from './types'

const ref = (over: Partial<{ grand_total: number | null; is_draft: boolean }>) =>
  ({ id: 'x', name: 'n', updated_at: 'd', ...over })

test('projectBudget sums calculation totals, ignoring null and drafts', () => {
  const a: ProjectArtifacts = {
    calculations: [
      ref({ grand_total: 620000 }),
      ref({ grand_total: null }),
      ref({ grand_total: 310000, is_draft: true }),
    ],
    briefs: [], implPlans: [], tenders: [],
  }
  expect(projectBudget(a)).toBe(620000)
})

test('projectBudget of an empty project is 0', () => {
  const empty: ProjectArtifacts = { calculations: [], briefs: [], implPlans: [], tenders: [] }
  expect(projectBudget(empty)).toBe(0)
})
