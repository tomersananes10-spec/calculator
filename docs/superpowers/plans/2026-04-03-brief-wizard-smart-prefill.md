# Brief Wizard Smart Pre-fill — Implementation Plan

For agentic workers: REQUIRED SUB-SKILL: superpowers:executing-plans

**Goal:** Pre-fill all wizard steps with cluster/specialization-aware defaults when creating a new brief.

**Architecture:** New file briefTemplates.ts exports getBriefTemplate(cluster, spec). Called in BriefGenerator.handleStartNew before saveBrief. Template never re-runs on existing briefs.

**Tech Stack:** TypeScript, React. No new dependencies.

---

## File Map

- CREATE: digitek-platform/src/data/briefTemplates.ts  — all template data + derivation
- MODIFY: digitek-platform/src/pages/BriefGenerator.tsx — call getBriefTemplate in handleStartNew

---

## Task 1: Create briefTemplates.ts

**Files:** Create digitek-platform/src/data/briefTemplates.ts

- [ ] Step 1: Create the file — see full code in Task 1 code block below
- [ ] Step 2: npx tsc --noEmit — expect no errors
- [ ] Step 3: git add + commit

### Full file content for briefTemplates.ts:

See Task 1 code block: the file exports getBriefTemplate(cluster, spec) which:
1. Looks up CLUSTER_TEMPLATES[cluster.id] for base content (12 entries)
2. Derives deliverables from spec.activities[].deliverables[]
3. Derives workPackages from spec.activities[]
4. Builds requestedDeliverables as a numbered text list
5. Returns Partial<WizardState>

---

## Task 2: Modify BriefGenerator.tsx

**Files:** Modify digitek-platform/src/pages/BriefGenerator.tsx

- [ ] Step 1: Add import: import { getBriefTemplate } from '../data/briefTemplates'
- [ ] Step 2: Replace handleStartNew with template-aware version
- [ ] Step 3: npx tsc --noEmit — expect no errors
- [ ] Step 4: Manual smoke test
- [ ] Step 5: git add + commit
