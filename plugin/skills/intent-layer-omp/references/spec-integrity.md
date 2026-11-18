# Approved Specification Integrity

This reference mirrors the state-versus-motion and amendment conditions used by Kavash Spec Kit. Apply it whenever Intent Layer reads, indexes, plans from, audits, or proposes a change to a canonical specification. Use `references/spec-impact-gate.md` for the operational evidence review, agent-owned verdict, user-facing Spec Impact Notice, and approval-gated selected-workflow handoff.

## Lifecycle states

- `Discovery draft`: material decisions remain; not safe for general implementation.
- `Conditionally ready`: only named phases/components are safe; listed blockers protect the rest.
- `Approved`: readiness gate passed and authorized user/reviewer accepted canonical desired state.

Implementation completion is not a specification lifecycle state. A coordinated modular set has one lifecycle state and one spec-set version across its root and every declared module.

## Immutable during ordinary work

An approved unified specification or any file in an approved modular specification set must not be edited by:

- `/intent-layer-omp:intent-layer-setup`;
- `/intent-layer-omp:intent-layer-phase`;
- `/intent-layer-omp:intent-layer-implement`;
- `/intent-layer-omp:intent-layer-closeout`;
- `/intent-layer-omp:intent-layer-update-docs`;
- `/intent-layer-omp:intent-layer-recover`;
- delegated builders or reviewers;
- routine bug fixes, refactors, tests, releases, or documentation sync.

These workflows may read the configured root, build an optional non-canonical `SPEC_INDEX.md`, and link exact unified headings/requirement IDs or modular module IDs/paths plus exact headings/requirement IDs.

Never add or update these inside an approved specification file:

- current execution tracking;
- implementation updates since a phase/version;
- completed/current tasks;
- phase percentages or checkboxes;
- blockers or next actions;
- test, deployment, smoke, or release results;
- recent architecture work;
- implementation discoveries or deviations.

Those belong in progress, phase, decision, issue, release, or history artifacts.

## Visual design boundary

The approved unified specification or owning modular module owns normative UX behavior: flows, navigation outcomes, interaction states, validation, data shown, accessibility, responsive/device constraints, supported devices, permissions, and acceptance criteria.

An established design system, `DESIGN.md`, mockups, or another designated source may own mutable colors, typography, spacing, tokens, styling, detailed layouts, motion treatment, wireframes, and visual assets.

Intent Layer preserves an existing design owner. It creates `docs/DESIGN.md` only when the approved spec, repository, or user calls for a separate mutable visual-design artifact and no equivalent exists; a project having a UI is not enough.

A cosmetic design change may update only the design owner. A change to normative UX requires explicit spec amendment. Design artifacts must not own implementation progress, blockers, test history, or phase completion.

## Classify disagreement first

When code or delivery files disagree with the spec:

| Class | Action |
|---|---|
| Code defect | Keep approved behavior; fix code when authorized |
| Harmless internal implementation choice | No amendment; record only if durably important |
| Missing or ambiguous requirement | Stop affected work and prepare amendment |
| Changed product decision | Prepare amendment and obtain explicit authorization |
| Outdated normative external fact | Re-research, assess impact, amend if behavior changes |
| Stale derived doc | Fix derived doc to match spec; do not edit spec |

Do not silently rewrite the spec to match accidental code.

## Amendment proposal

A legitimate amendment must contain:

| Field | Required content |
|---|---|
| Amendment ID | Stable local identifier |
| Trigger | Discovery, defect, external change, or user request |
| Current canonical rule | Exact requirement or section affected |
| Proposed rule | Replacement text or precise behavioral change |
| Rationale | Why approved behavior should change |
| Alternatives | Serious options considered and why rejected |
| Consequences | User, technical, cost, security, privacy, and operational effects |
| Impact surface | Requirements, phases, APIs, data, migrations, UX, tests, docs, delivery artifacts |
| Rollout/compatibility | Transition, backward compatibility, rollback, recovery |
| Authorization | User or reviewer who must approve |

## Authorized amendment procedure

This is the bundled default when no external specification workflow is selected. Resolve and name the workflow before approving the exact amendment; follow project authority when it selects another available workflow. Apply only the displayed, approved diff and listed files. Revised scope requires a revised proposal and approval.

1. Stop only work materially affected by unresolved amendment.
2. Inspect spec, code, tests, research, and downstream delivery artifacts.
3. Prepare proposal and focused canonical diff.
4. Obtain explicit authorization. Silence, implementation convenience, or phase command invocation is not authorization.
5. Replace affected canonical text in a dedicated revision. Do not append historical patch-note sections.
6. Increment version/approval metadata according to repository convention.
7. Preserve historical rationale in decision owner, ADR, review record, or version control.
8. Review every affected phase, roadmap entry, API, data migration, security boundary, UX flow, scenario, test, and delivery artifact.
9. Re-run structural validation, semantic readiness gate, and current external research checks.
10. Resume affected implementation only after amended specification is approved or explicitly conditionally ready.

For a coordinated modular set, the authorized revision must also:

1. Identify every affected module, dependency, requirement, phase, verification path, cross-link, and companion delivery artifact.
2. Update affected canonical text, registry ownership or dependencies, and traceability together.
3. Increment the root spec-set version and write the same version and lifecycle state to every declared module, even when some module text is otherwise unchanged.
4. Validate from the root manifest.
5. Keep the full coordinated edit reviewable together. Commit, publish or push only under separate explicit authorization. If interrupted, compare each approved preimage and intended result before resuming.

Never leave a modular set with mixed versions or lifecycle states.

When authorization is denied, retain approved spec and treat contrary code as defective or out of scope.

## Setup behavior

If Intent Layer setup receives an approved unified file or modular set containing implementation-status sections such as `Current Execution Tracking` or `Implementation Updates Since...`:

1. Do not silently edit it.
2. Report integrity conflict.
3. Propose moving execution content to proper delivery owners through an authorized amendment/cleanup.
4. Continue creating non-conflicting context files when safe.
5. Mark specification integrity as a blocker for implementation readiness when current canonical truth is ambiguous.

## Relationship to Kavash Spec Kit

When Kavash Spec Kit is selected by the repository/user and authorized for the work, its `references/spec-integrity.md`, `references/spec-profiles.md`, readiness gate, and `check_spec.py` govern specification profile selection, finalization, full modular validation, migration, and amendment. Intent Layer does not replace or weaken that workflow. It parses only the routing subset described in `references/specification-routing.md`, so it must report limited routing validation when Kavash did not run. This bundled summary lets Intent Layer preserve the same boundary without requiring Kavash at runtime.
