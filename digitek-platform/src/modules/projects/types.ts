export type ProjectStatus = 'active' | 'completed' | 'archived'

export interface Project {
  id: string
  name: string
  ministry: string | null
  status: ProjectStatus
  created_at: string
  updated_at: string
}

/** A linked artifact (calculation / brief / impl-plan / tender) shown in a project. */
export interface ArtifactRef {
  id: string
  name: string
  status?: string
  grand_total?: number | null
  is_draft?: boolean
  updated_at: string
}

export interface ProjectArtifacts {
  calculations: ArtifactRef[]
  briefs: ArtifactRef[]
  implPlans: ArtifactRef[]
  tenders: ArtifactRef[]
}
