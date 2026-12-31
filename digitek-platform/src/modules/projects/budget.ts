import type { ProjectArtifacts } from './types'

/** Sum of linked calculations' grand_total, ignoring nulls and drafts. */
export function projectBudget(a: ProjectArtifacts): number {
  return a.calculations.reduce(
    (sum, c) => sum + (!c.is_draft && typeof c.grand_total === 'number' ? c.grand_total : 0),
    0,
  )
}
