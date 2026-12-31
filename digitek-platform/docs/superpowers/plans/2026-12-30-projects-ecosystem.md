# Projects Ecosystem (Phase 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Introduce a first-class cross-module `project` container so a brief, TAKAM calculation, implementation plan and tender for one initiative live together, surfaced in a real "Project 360" page.

**Architecture:** One `projects` table (owner-only RLS) + nullable `project_id` backlink on `calculations`/`briefs`/`tenders`/`implementation_plans`/`journeys`. A `useProjects` hook reads projects and their linked artifacts. `/projects` and `/projects/:id` replace the hardcoded stub with the Mockup-A "Pipeline Hub" layout. The TAKAM save flow gains a "save to project" picker. Phases 2–3 (other modules' pickers, create-in-context deep-links, journey→project auto-creation) are separate plans.

**Tech Stack:** React 19 + TS + Vite, react-router v7, Supabase (PostgREST + RLS), CSS Modules + theme.css, vitest (pure logic), Playwright (visual/live).

**Spec:** [docs/superpowers/specs/2026-12-30-projects-ecosystem-design.md](../specs/2026-12-30-projects-ecosystem-design.md)

## Global Constraints
- All responses/UI in Hebrew, RTL, font Heebo, **theme CSS vars only** (no hardcoded colors).
- `project_id` is **nullable** everywhere — existing rows must stay valid (zero breakage). Save-to-project is **optional** ("ללא פרויקט").
- RLS **owner-only** (pattern of `calculations`): a user sees/edits only their own projects.
- Migration file: `supabase/migrations/060_projects.sql`; applied to **digitek-dev** via Supabase MCP `apply_migration`.
- `npx tsc --noEmit` must pass after every task. Every UI change includes mobile (390px) CSS + Playwright check.
- Follow existing patterns: hooks like `useBriefs`/`useImplPlans`, deep-links via `useSearchParams`, routes in `App.tsx`.

## Review Focus
- **Projectless rows (nullable backlink):** opening `/projects` with legacy calculations/briefs that have `project_id IS NULL` must simply omit them — never error. → Task 2 test.
- **Deleted project:** `ON DELETE SET NULL` must leave the artifacts intact and projectless, not cascade-delete them. → Task 1 SQL verification.
- **Empty project:** a project with zero linked artifacts renders the pipeline with all stages "טרם נפתח", no NaN budget. → Task 4 rollup test (sum of [] = 0).
- **Cross-user isolation:** RLS must block reading another user's project/artifacts. → Task 1 SQL verification (impersonated select returns 0).
- **Budget rollup with drafts/missing totals:** calculations with `grand_total` null or `is_draft` should not poison the sum. → Task 4 test.

---

### Task 1: Migration — `projects` table + backlinks + RLS

**Files:**
- Create: `supabase/migrations/060_projects.sql`
- Apply: digitek-dev (Supabase MCP `apply_migration`)

**Interfaces:**
- Produces: table `public.projects(id uuid pk, user_id uuid, name text, ministry text, status text, created_at, updated_at)`; column `project_id uuid NULL` on `calculations`, `briefs`, `tenders`, `implementation_plans`, `journeys`.

- [ ] **Step 1: Write the migration** — `projects` table (`status` CHECK `active|completed|archived` default `active`, `user_id` FK `auth.users` ON DELETE CASCADE); `ALTER TABLE … ADD COLUMN IF NOT EXISTS project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL` on the five tables; partial index `… (project_id) WHERE project_id IS NOT NULL` each; RLS enable + 4 owner-only policies on `projects` (`auth.uid() = user_id`, mirroring `calculations`); `updated_at` trigger reusing the existing trigger function.
- [ ] **Step 2: Apply to digitek-dev** via `apply_migration`. Expected: success, no error.
- [ ] **Step 3: Verify structure + RLS** via `execute_sql`: (a) `projects` exists; (b) all five `project_id` columns exist and are nullable; (c) FK `confdeltype = 'n'` (SET NULL) on each; (d) insert a project as user A, impersonate user B → select returns 0 rows (isolation).
- [ ] **Step 4: Commit** `git add supabase/migrations/060_projects.sql && git commit -m "feat(projects): migration 060 — projects table + project_id backlinks + RLS"`

### Task 2: `useProjects` hook + types

**Files:**
- Create: `src/modules/projects/types.ts`, `src/modules/projects/useProjects.ts`
- Test: `src/modules/projects/useProjects.test.ts` (pure helpers only)

**Interfaces:**
- Produces:
  - `interface Project { id: string; name: string; ministry: string | null; status: 'active'|'completed'|'archived'; created_at: string; updated_at: string }`
  - `interface ProjectArtifacts { calculations: ArtifactRef[]; briefs: ArtifactRef[]; implPlans: ArtifactRef[]; tenders: ArtifactRef[] }` where `ArtifactRef = { id: string; name: string; status?: string; grand_total?: number|null; is_draft?: boolean; updated_at: string }`
  - `useProjects(): { projects: Project[]; loading: boolean; createProject(name: string, ministry?: string): Promise<Project>; reload(): void }`
  - `useProject(id: string): { project: Project|null; artifacts: ProjectArtifacts; loading: boolean }` — fetches the project + its linked rows from the five tables filtered by `project_id = id`.

- [ ] **Step 1: Write failing test** `useProjects.test.ts` for the pure helper `projectArtifactCount(a: ProjectArtifacts): number` — asserts sum of the four arrays' lengths; empty → 0.
- [ ] **Step 2: Run** `npx vitest run src/modules/projects/useProjects.test.ts` → FAIL (not defined).
- [ ] **Step 3: Implement** `types.ts`, the hooks (Supabase `.from(...).select().eq('project_id', id)` per table; `createProject` inserts with `user_id = auth user`), and `projectArtifactCount`. Legacy `project_id IS NULL` rows are simply not returned by the `.eq` filter (Review Focus: projectless rows).
- [ ] **Step 4: Run** vitest → PASS; `npx tsc --noEmit` → clean.
- [ ] **Step 5: Commit** `feat(projects): useProjects/useProject hooks + types`

### Task 3: Projects list page (`/projects`) replaces stub

**Files:**
- Rewrite: `src/pages/ProjectsPage.tsx` (remove hardcoded `PROJECTS`)
- Create: `src/modules/projects/Projects.module.css`

**Interfaces:**
- Consumes: `useProjects` (Task 2).

- [ ] **Step 1: Implement** `ProjectsPage` — header + "＋ פרויקט חדש" (inline create via `createProject`), grid of project cards (name, ministry, status chip, artifact count, `updated_at`), each linking to `/projects/:id`. Empty state when no projects. Theme vars only; mobile 390px.
- [ ] **Step 2: tsc** `npx tsc --noEmit` → clean.
- [ ] **Step 3: Playwright** (BYPASS, local) — `/projects` renders list from DB (seed one project via SQL), create-new adds a card, mobile 390px, 0 console errors.
- [ ] **Step 4: Commit** `feat(projects): real /projects list page (replaces stub)`

### Task 4: Project 360 page (`/projects/:id`) — Pipeline Hub (Mockup A)

**Files:**
- Create: `src/pages/ProjectDetailPage.tsx`, `src/modules/projects/ProjectPipeline.tsx`, `src/modules/projects/budget.ts`
- Modify: `src/App.tsx` (add route `/projects/:id`)
- Test: `src/modules/projects/budget.test.ts`

**Interfaces:**
- Consumes: `useProject` (Task 2).
- Produces: `projectBudget(a: ProjectArtifacts): number` — sum of linked calculations' `grand_total` ignoring null and `is_draft`.

- [ ] **Step 1: Write failing test** `budget.test.ts`: `projectBudget` over calculations `[{grand_total:620000},{grand_total:null},{grand_total:310000,is_draft:true}]` → `620000`; empty artifacts → `0` (Review Focus: empty project, drafts/missing totals).
- [ ] **Step 2: Run** vitest → FAIL.
- [ ] **Step 3: Implement** `budget.ts`; `ProjectPipeline.tsx` (5 stage cards per Mockup A — brief/takam/impl-plan/suppliers/tender — each: icon, linked-artifact value-or-"—", status pill done/active/empty, "פתח" link when linked else "צור" placeholder (no-op in Phase 1, wired in Phase 2)); `ProjectDetailPage` (header + KPI tiles using `projectBudget` and `projectArtifactCount` + `<ProjectPipeline>`); route in `App.tsx`. CSS extends `Projects.module.css`. Theme vars; mobile.
- [ ] **Step 4: Run** vitest → PASS; `npx tsc --noEmit` → clean.
- [ ] **Step 5: Playwright** (BYPASS) — seed a project with 1 calc + 1 brief via SQL; `/projects/:id` shows pipeline (2 stages linked, 3 empty), budget = seeded total, mobile 390px, 0 errors.
- [ ] **Step 6: Commit** `feat(projects): Project 360 pipeline page (mockup A)`

### Task 5: Save-to-project picker in TAKAM

**Files:**
- Modify: `src/modules/takam-calculator/useCalculationHistory.ts` (accept `projectId` on save), `src/modules/takam-calculator/TakamCalculator.tsx` (picker in save flow)
- Create: `src/modules/projects/ProjectPicker.tsx` + CSS (reusable across modules in Phase 2)

**Interfaces:**
- Consumes: `useProjects` (Task 2). `ProjectPicker` props: `{ value: string|null; projectNameHint: string; onChange(projectId: string|null): void }` — dropdown of existing projects + "＋ צור חדש: {hint}" + "ללא פרויקט"; creating uses `createProject`.
- Produces: calculation rows saved with `project_id` set when chosen.

- [ ] **Step 1: Implement** `ProjectPicker` (prefill create label from `state.project`); wire into TAKAM save (store selected `project_id` through `useCalculationHistory.save`, default `null`). Selecting "צור חדש" creates the project then attaches.
- [ ] **Step 2: tsc** → clean.
- [ ] **Step 3: Playwright** (BYPASS) — on save, picker shows existing projects + prefilled create option; choosing a project then opening `/projects/:id` shows the calc in the pipeline's TAKAM stage; "ללא פרויקט" saves projectless (Review Focus); mobile 390px.
- [ ] **Step 4: Commit** `feat(projects): save-to-project picker in TAKAM calculator`

---

## Self-Review notes
- **Spec coverage:** §5 schema → Task 1; hooks → Task 2; `/projects` list (replaces stub) → Task 3; Project 360 pipeline + budget rollup → Task 4; save picker (TAKAM only, per Phase 1) → Task 5. §6 phases 2–3 (brief/aiml/impl-plan pickers, create-in-context, journey→project) are **out of this plan** by design.
- **Review Focus coverage:** projectless rows (T2), deleted project SET NULL (T1), empty project + drafts (T4), cross-user isolation (T1), budget with nulls (T4).
- **Deferred to Phase 2:** the pipeline "צור" buttons are placeholders here; they become real create-in-context deep-links (`?project_id=…`) in Phase 2 along with pickers in the other modules.
