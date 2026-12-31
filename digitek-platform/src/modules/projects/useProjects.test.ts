import { test, expect } from 'vitest'
import { projectArtifactCount } from './useProjects'
import type { ProjectArtifacts } from './types'

test('projectArtifactCount sums all four artifact arrays', () => {
  const a: ProjectArtifacts = {
    calculations: [
      { id: '1', name: 'c', updated_at: 'x' },
      { id: '2', name: 'c2', updated_at: 'x' },
    ],
    briefs: [{ id: '3', name: 'b', updated_at: 'x' }],
    implPlans: [],
    tenders: [{ id: '4', name: 't', updated_at: 'x' }],
  }
  expect(projectArtifactCount(a)).toBe(4)
})

test('projectArtifactCount of an empty project is 0', () => {
  const empty: ProjectArtifacts = { calculations: [], briefs: [], implPlans: [], tenders: [] }
  expect(projectArtifactCount(empty)).toBe(0)
})
