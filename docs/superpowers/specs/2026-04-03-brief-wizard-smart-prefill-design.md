# Brief Wizard Smart Pre-fill Design Spec

Date: 2026-04-03 | Status: Approved

## Problem

Wizard shows empty fields. Users must type everything from scratch. The wizard should pre-fill smart contextual defaults.

## Solution

On NEW brief creation: pre-fill all steps based on cluster + specialization.
On returning to existing brief: load saved state (auto-save). Template never re-applies.

## Architecture

New file: src/data/briefTemplates.ts
Exports: getBriefTemplate(cluster, spec): Partial<WizardState>

Called in BriefGenerator.tsx -> handleStartNew():
  template = getBriefTemplate(cluster, spec)
  prefilledState = merge(INITIAL_STATE, template, {identification: {selectedCluster, selectedSpecialization}})
  saveBrief(id, prefilledState)

## Fields Covered

Step 2: businessProblem, existingSystems, mainGaps -> cluster template + spec.description
Step 3: notes -> generic by cluster type
Step 4: general, requestedDeliverables, expectedBenefits, targetAudience -> cluster + activities
Step 5: deliverables[] -> spec.activities[].deliverables[]
Step 6: workPackages[] -> spec.activities[]
Step 7: timeline.phases -> INITIAL_STATE (unchanged)
Step 8: checkboxes/SLA -> INITIAL_STATE (unchanged)
Step 9: kpis, successCriteria -> cluster template

## Derivation Logic

deliverables = spec.activities.flatMap(a => a.deliverables.map(d => ({
  id: d.id, name: d.name,
  selected: mandatory/recommended = true,
  quantity: 1, notes: optional -> note
})))

workPackages = spec.activities.map(a => ({
  id: a.id, name: a.name, size: medium, description: empty, quantity: 1
}))

requested deliverables text = activities numbered list

## Cluster Templates

### 1 - Service Design (digital)
businessProblem: UX improvement needed. current service leads to abandonment and support calls.
general: vendor researches users, identifies gaps, designs new accessible experience per govt standards.
benefits: satisfaction, fewer support calls, WCAG AA, world-class service
target: citizens, public employees, businesses
kpis: on-time launch, SUS>70, 25% support reduction, 90% task completion
success: deliverables approved, user-tested, implemented

### 2 - Content (digital)
businessProblem: outdated content, not plain-language, not adapted to digital platforms.
general: produce professional content with plain language and accessibility.
benefits: clear accessible content, fewer calls, brand boost, accessibility law
target: citizens, public employees, internal audience
kpis: on-time delivery, legal approval, internal satisfaction >80%
success: all deliverables approved and embedded

### 3 - Process Change (digital)
businessProblem: inefficient processes, bottlenecks, manual work, unclear responsibilities.
general: map, analyze, improve processes. design future state and implementation plan.
benefits: faster processing, fewer errors, clear ownership, lower ops costs
target: managers and internal staff
kpis: 30% process time cut, 40% error reduction, employee satisfaction >75%
success: processes approved, implemented, KPIs measured after 90 days

### 4 - Product Management (digital)
businessProblem: unclear ownership, poor prioritization, mismatch with user needs.
general: full product lifecycle from definition through stakeholder mapping to SLA oversight.
benefits: clear ownership, smart prioritization, user-serving product, clear metrics
target: product managers, dev teams, stakeholders
kpis: MVP on time, SLA compliance, stakeholder satisfaction >80%
success: product launched, metrics measured, stakeholders approved

### 5 - Data (digital)
businessProblem: collecting data but not extracting insights. poor infrastructure and quality.
general: improve data analytics capability. design infrastructure, BI tools, data culture.
benefits: data-driven decisions, transparency, less manual work, growth infra
target: managers, analysts, operational staff
kpis: report time reduced, 80% dashboard usage, data quality >95%
success: infra operational, dashboards live, users trained

### 6 - Cloud Infra & Migration (tech)
businessProblem: legacy On-Prem, high costs, no scalability, poor availability.
general: plan, migrate, implement cloud infra with business continuity.
benefits: lower costs, scalability, HA, security compliance
target: IT team, infra managers, system users
kpis: migration < 4h downtime, 20% cost reduction, 99.9% uptime
success: all systems migrated, tested, approved

### 7 - Training & Implementation (tech)
businessProblem: new system deployed but low adoption, high support, reduced efficiency.
general: develop materials, conduct training, ensure high adoption.
benefits: high adoption, fewer support calls, skilled staff, faster ROI
target: ministry staff, managers, internal trainers
kpis: 90% trained, test score >75%, 40% support reduction
success: all groups trained, materials approved

### 8 - Analysis & Development (tech)
businessProblem: need custom software to support business processes.
general: analyze, spec, develop, test and install software solution.
benefits: full coverage, stable system, full docs, efficiency gains
target: ministry staff, managers, end users
kpis: on-time launch, UAT passed, zero critical bugs in 30 days, docs approved
success: system launched, UAT passed, handed to maintenance

### 9 - Databases (tech)
businessProblem: legacy DBs, poor performance, not supporting growing volumes.
general: plan, upgrade/migrate DB infrastructure ensuring data integrity.
benefits: better query performance, large volume support, security, lower licensing
target: DBA, developers, infra team
kpis: zero data loss, 30% perf improvement, rollback tested
success: DB live in production, tested, approved

### 10 - Tech Innovation (tech)
businessProblem: challenge with no standard solution. need innovative vendor.
general: open to innovative proposals. org presents problem, vendors propose solutions.
benefits: unique solution, competitive advantage, scale potential
target: managers, tech team, end users
kpis: functional POC, predefined business metrics, scalable
success: solution proven, approved, ready to scale

### 11 - Information Security (tech)
businessProblem: must verify systems are secure. regulatory and pre-launch requirement.
general: comprehensive security testing: scans, manual testing, detailed findings report.
benefits: find vulnerabilities before exploitation, compliance, public trust, launch readiness
target: security team, IT managers
kpis: all critical/high findings fixed, clean retest report
success: all Critical/High findings fixed and confirmed

### 12 - 3rd Party Cloud Integration (tech)
businessProblem: purchased 3rd-party solution needs govt cloud integration.
general: plan, build, support 3rd-party integration. architect, provision, test.
benefits: full integration, security compliance, trained team, full docs
target: IT team, infra managers, solution vendor
kpis: acceptance tests passed, uptime >=99.5% first 2 weeks, operation guide approved
success: integration live, team trained, docs delivered

## Merge Strategy

Final State = INITIAL_STATE + getBriefTemplate() + {identification}
- Arrays: template replaces INITIAL_STATE empty arrays
- timeline.phases: INITIAL_STATE defaults remain
- management: INITIAL_STATE defaults remain

## Files Changed

- src/data/briefTemplates.ts (NEW)
- src/pages/BriefGenerator.tsx (MODIFIED: call getBriefTemplate in handleStartNew)

## Out of Scope

- No UI changes
- No reset-to-defaults button
- No LLM generation
- Template does NOT apply when opening existing brief
