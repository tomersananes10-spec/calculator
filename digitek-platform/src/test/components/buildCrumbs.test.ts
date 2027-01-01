import { describe, it, expect } from 'vitest'
import { buildCrumbs } from '../../components/nav/buildCrumbs'

describe('buildCrumbs', () => {
  it('root → single home crumb, no back', () => {
    const r = buildCrumbs('/')
    expect(r.crumbs).toEqual([{ label: 'מרכז ידע' }])
    expect(r.back).toBeUndefined()
  })

  it('level-1 → home link + current, no back', () => {
    const r = buildCrumbs('/tenders')
    expect(r.crumbs).toEqual([{ label: 'מרכז ידע', href: '/' }, { label: 'מכרזים' }])
    expect(r.back).toBeUndefined()
  })

  it('detail → back points to parent, not home', () => {
    const r = buildCrumbs('/tenders/abc-123')
    expect(r.crumbs.map(c => c.label)).toEqual(['מרכז ידע', 'מכרזים', 'הליך'])
    expect(r.back).toEqual({ label: 'חזרה למכרזים', href: '/tenders' })
  })

  it('detail with titleOverride', () => {
    const r = buildCrumbs('/tenders/abc-123', 'אפיון BI')
    expect(r.crumbs.at(-1)).toEqual({ label: 'אפיון BI' })
  })

  it('unmapped route → home only', () => {
    const r = buildCrumbs('/nope/xyz')
    expect(r.crumbs).toEqual([{ label: 'מרכז ידע' }])
    expect(r.back).toBeUndefined()
  })
})
