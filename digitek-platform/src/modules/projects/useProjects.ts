import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { Project, ProjectArtifacts, ArtifactRef } from './types'

/** Total number of linked artifacts across all four module types. */
export function projectArtifactCount(a: ProjectArtifacts): number {
  return a.calculations.length + a.briefs.length + a.implPlans.length + a.tenders.length
}

type Row = Record<string, unknown>
const s = (v: unknown): string => (typeof v === 'string' ? v : '')
const toRefs = (rows: Row[] | null, nameKey: string): ArtifactRef[] =>
  (rows ?? []).map(r => ({
    id: s(r.id),
    name: s(r[nameKey]) || '(ללא שם)',
    status: typeof r.status === 'string' ? r.status : undefined,
    grand_total: typeof r.grand_total === 'number' ? r.grand_total : null,
    is_draft: typeof r.is_draft === 'boolean' ? r.is_draft : undefined,
    updated_at: s(r.updated_at),
  }))

/** List + create projects for the current user (owner-only via RLS). */
export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { reload() }, [])

  async function reload() {
    setLoading(true)
    try {
      const { data } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false })
      setProjects((data as Project[]) ?? [])
    } catch {
      setProjects([])
    } finally {
      setLoading(false)
    }
  }

  async function createProject(name: string, ministry?: string): Promise<Project> {
    const uid = (await supabase.auth.getUser()).data.user?.id
    const { data, error } = await supabase
      .from('projects')
      .insert({ name, ministry: ministry ?? null, user_id: uid })
      .select('*')
      .single()
    if (error) throw error
    const created = data as Project
    setProjects(prev => [created, ...prev])
    return created
  }

  return { projects, loading, createProject, reload }
}

/** One project + its linked artifacts from the five module tables. */
export function useProject(id: string) {
  const [project, setProject] = useState<Project | null>(null)
  const [artifacts, setArtifacts] = useState<ProjectArtifacts>({
    calculations: [], briefs: [], implPlans: [], tenders: [],
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => { if (id) load(id) }, [id])

  async function load(pid: string) {
    setLoading(true)
    try {
      const [proj, calc, brief, impl, tend] = await Promise.all([
        supabase.from('projects').select('*').eq('id', pid).single(),
        supabase.from('calculations').select('id, name, grand_total, is_draft, updated_at').eq('project_id', pid),
        supabase.from('briefs').select('id, title, status, updated_at').eq('project_id', pid),
        supabase.from('implementation_plans').select('id, title, is_draft, grand_total, updated_at').eq('project_id', pid),
        supabase.from('tenders').select('id, title, updated_at').eq('project_id', pid),
      ])
      setProject((proj.data as Project) ?? null)
      setArtifacts({
        calculations: toRefs(calc.data as Row[] | null, 'name'),
        briefs: toRefs(brief.data as Row[] | null, 'title'),
        implPlans: toRefs(impl.data as Row[] | null, 'title'),
        tenders: toRefs(tend.data as Row[] | null, 'title'),
      })
    } catch {
      /* keep defaults */
    } finally {
      setLoading(false)
    }
  }

  return { project, artifacts, loading }
}
