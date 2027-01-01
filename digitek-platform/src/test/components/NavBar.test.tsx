import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { NavBar } from '../../components/nav/NavBar'
import { NavTitleProvider } from '../../components/nav/NavTitleContext'

describe('NavBar', () => {
  it('renders breadcrumbs and back button for a detail route', () => {
    render(
      <MemoryRouter initialEntries={['/tenders/abc']}>
        <NavTitleProvider><NavBar /></NavTitleProvider>
      </MemoryRouter>
    )
    expect(screen.getByText('מכרזים')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /מרכז ידע/ })).toBeInTheDocument()
    expect(screen.getByText('→ חזרה למכרזים')).toBeInTheDocument()
  })

  it('hides back button on a level-1 route', () => {
    render(
      <MemoryRouter initialEntries={['/tenders']}>
        <NavTitleProvider><NavBar /></NavTitleProvider>
      </MemoryRouter>
    )
    expect(screen.queryByText(/→ חזרה/)).not.toBeInTheDocument()
  })
})
