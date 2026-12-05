# OMP Intent Layer Templates

Copy only sections supported by repository evidence. Preserve established equivalent owners. These defaults target a new spec-first project with a comprehensive approved specification.
All path and command placeholders are evidence gates. Resolve them from target repository's languages, manifests, task runners, CI, and existing instructions. Never substitute a familiar ecosystem by default.

Intent Layer never creates, selects, migrates, or rewrites the configured unified specification or modular set. It reads and routes the specification supplied by the user's specification workflow.

## Root `.omp/AGENTS.md`

````markdown
# {Project} Agent Entry Point

{Stable one-sentence purpose.} This compact map is OMP startup context.

## Working directory

- Treat active process working directory or isolated workspace as authoritative.
- Start OMP at the repository root when relying on root `.omp/rules/` routers or `.omp/commands/` commands; these directories are working-directory scoped. From a subtree, read exact routed files when relevant; never create nested `.omp/` copies as a workaround.
- Never jump to a hardcoded clone or sibling project.
- Do not edit generated output, vendored dependencies, caches, build artifacts, or secrets.

## Progressive context loading

1. Read `docs/PROGRESS.md` for current phase, focus, blocker, and latest material validation.
2. If `docs/CURRENT_TASK.md` is active, match its delivery/goal/scope to the latest request and verify named files and original authorization before resuming. A checkpoint never authorizes unrelated edits; suspend existing work before an authorized task switch.
3. Read current `docs/PHASE{N}_IMPLEMENTATION_CHECKLIST.md` only when task belongs to that phase. For recovery, inspect headings and read global guardrails, validation, current package/rows, unmet dependencies and unresolved gates; omit completed-package detail unless needed. Planning, formal validation and closeout still cover the whole required scope.
4. Before editing, manually read the applicable ancestor `AGENTS.md` lineage, including the nearest node.
5. Resolve `{specification-root}`. Use `docs/SPEC_INDEX.md` and an exact heading range in unified mode, or the root registry and exact declared module headings/requirement IDs in modular mode.
6. Load only affected roadmap phase, decision topic, scenario, glossary entry, detailed rule section, or design source.
7. Use `docs/SESSION_START.md` only for interruption, compaction, handoff, or unclear state.

Do not load complete documentation set for routine work.

## Canonical owners

| Information | Owner |
|---|---|
| Approved product and technical behavior | `{configured unified file or modular root and declared modules}` |
| Spec heading/task navigation | `{configured root; optional docs/SPEC_INDEX.md}` |
| Phase sequencing and milestone summary | `docs/ROADMAP.md` |
| Current phase, focus, blocker, latest gate | `docs/PROGRESS.md` |
| Volatile active execution checkpoint | `docs/CURRENT_TASK.md` |
| Stable detailed engineering guardrails | `docs/RULES.md` |
| Durable accepted rationale | `docs/DECISIONS.md` |
| Acceptance/regression verification flows | `docs/SCENARIOS.md` |
| Term lookup and spec pointers | `docs/GLOSSARY.md` |
| Phase work/evidence | `docs/PHASE{N}_IMPLEMENTATION_CHECKLIST.md` |
| Archived chronology | `docs/history/` |
| Mutable visual design | `{design-owner-or-not-applicable}` |

The configured unified file or every file in the approved modular set is immutable during ordinary setup, planning, implementation, closeout, recovery, and documentation sync. Change canonical requirements only through explicitly authorized specification amendment.

For any unexpected implementation change, the agent compares the exact change with approved intent and decides `NO_AMENDMENT`, `AMENDMENT_REQUIRED`, or `NEEDS_PRODUCT_DECISION`. Continue clear non-amendment work without asking the user to classify it. Stop only affected amendment work, recommend the product outcome when uncertain, and route an exact proposal through `/intent-layer-omp:intent-layer-amend`.

## Repository map

List only major boundaries needed to choose a starting area. Discover the actual ancestor AGENTS.md lineage for target paths on demand; omit exhaustive local-node inventories.

| Area | Responsibility | Local context |
|---|---|---|
| `{path}/` | {responsibility} | `{path}/AGENTS.md` |
| `docs/` | Canonical intent and delivery artifacts | `docs/AGENTS.md` |

## Stable invariants

- {Cross-project behavior, trust, data, compatibility, or lifecycle contract.}
- {A second proven invariant only when it prevents serious mistakes.}

## Tool boundaries

- When a configured provider is needed, read its exact managed region in standalone root `AGENTS.md` if present; OMP loads this root map instead of that file at the same depth. Preserve provider content there and avoid copying it here.

- Route evidence questions by capability: current source/configuration for present facts, repository-wide graph intelligence for structural relationships, native LSP for point-level language facts, exact search for literals and paths, native OMP tools for mutation/testing/Git/review, and configured durable memory for historical rationale.
- Read only the applicable ancestor-node lineage for each target, including intermediate nodes. A nearest node refines rather than erases parent constraints. Give fresh workers the effective root and relevant ancestor paths.
- Start from a named file, symbol, or area; broaden only when targeted evidence cannot safely answer the task.
- Prefer symbol, range, or structural context over full-source reads. Reuse unchanged session evidence; re-read after changes or when another range is needed.
- Summarize relevant tool evidence and cite paths or ranges instead of pasting large code or raw logs.
- Before changing an exported, public, or shared symbol, inspect references or impact with available symbol-aware tooling; use semantic rename when available.
- Repository docs remain canonical for approved intent and delivery state.
- Configured durable memory cannot override repository owners.
- Intent Layer never installs or configures code-graph, memory, model, credential, telemetry, or external-service systems.

## Workflow routing

- `/intent-layer-omp:intent-layer-setup [canonical-specification-root]` sets up or reconciles Intent Layer surfaces and remains routed for future audits.
- `/intent-layer-omp:intent-layer-research <question>` describes current brownfield implementation without planning or mutation.
- `/intent-layer-omp:intent-layer-phase <phase>` creates one phase checklist; no implementation.
- `/intent-layer-omp:intent-layer-validate-phase-plan <phase>` validates checklist readiness; no implementation authorization.
- `/intent-layer-omp:intent-layer-implement <phase>` implements authorized phase work with tests.
- `/intent-layer-omp:intent-layer-amend [change-or-amendment-id]` decides spec impact, proposes first, and applies only an exactly approved amendment; it never implements product code.
- `/intent-layer-omp:intent-layer-closeout <phase>` verifies exit criteria and freezes evidence.
- `/intent-layer-omp:intent-layer-update-docs` updates changed canonical owners only.
- `/intent-layer-omp:intent-layer-recover` restores interrupted session context.
- `/intent-layer-omp:delegate-task` handles two or more independent slices; main agent retains shared contracts, integration, and final validation.

## Validation

```text
{focused-gate}
{full-gate}
```
````

Keep root preferably under 2,000 approximate tokens. Detailed command bodies stay installed and on demand.

## Sticky `.omp/RULES.md`

```markdown
# Project Sticky Rules

- Work only in active repository or isolated workspace; never use a hardcoded clone path.
- Before editing, read the applicable ancestor `AGENTS.md` lineage, including the nearest node and active checkpoint when present.
- Match checkpoint identity and recoverable authorization to the current request before resuming or replacing it; preserve unrelated active work in its open checklist before switching.
- Preserve {most critical trust/data/compatibility boundary}.
- Treat the configured approved unified file or every file in the approved modular set as immutable outside explicitly authorized amendment.
- For an unexpected change, compare exact implementation evidence with approved intent. Continue clear `NO_AMENDMENT` work; for `AMENDMENT_REQUIRED` or `NEEDS_PRODUCT_DECISION`, stop only affected work and route `/intent-layer-omp:intent-layer-amend` without asking the user to classify spec impact.
- Do not edit generated output, expose secrets, add future-phase scope, or perform unrelated refactors.
- Never suppress configured checks or weaken or delete tests merely to make validation pass; fix the cause or report a verified configuration or contract conflict.
- Run targeted validation after edits and required full gate before phase closeout or release.
```

Keep preferably under 700 approximate tokens. Do not place delegation mechanics, current status, architecture manual, full tool policy, or copied spec text here.

After creating or reconciling this file, run strict validation and follow the context-verification procedure in `references/omp-surfaces.md`. Record actual prompt loading only when the audited RPC session or an existing inspection extension supplies evidence; otherwise mark it unverified. On OMP 18.1.18+, project sticky identity is `RULES@project`; user sticky identity is `RULES`. They coexist. Regular rules with those exact extensionless names may collide. Resolve only verified conflicts, preserving user policy.

## Optional `.omp/intent-layer.json`

Create this file only when the repository uses a non-default specification root, the `small` document profile, established equivalent owner filenames, or a justified full-document-profile per-owner absence waiver. Remove unused properties.

```json
{
  "documentProfile": "full",
  "specificationRoot": "docs/spec/SPEC.md",
  "documentEquivalents": {
    "docs/DECISIONS.md": "docs/ADR.md"
  },
  "ownerAbsenceWaivers": {
    "docs/SESSION_START.md": "Recovery is owned by the external operations runbook."
  }
}
```

Allowed document profiles are `full` and `small`. The legacy `profile` field remains accepted during v2.x and must match `documentProfile` when both exist. `specificationRoot` is a repository-relative Markdown path; omit it only for conventional `docs/SPEC.md`. Do not store `unified` or `modular` here. Equivalence keys may be known required/default or optional owner paths. Equivalent values are repository-relative files that exist and are routed. Waiver keys are limited to known default non-core owners; optional roles need no waiver. Waivers are valid only with the full document profile, require a 10-240 character reason, and cannot waive `docs/CURRENT_TASK.md`, `docs/PROGRESS.md`, or `docs/RULES.md`. Do not combine a waiver and equivalent for the same owner. Remove a waiver when the owner appears.

## Local `<area>/AGENTS.md`

```markdown
# {Area} Context

{What this area owns and explicitly does not own.}

## Entry points

| Path | Responsibility | Key constraint |
|---|---|---|
| `{file-or-subdir}` | {purpose} | {non-obvious contract} |

## Cross-layer contracts

- {Files or symbols that must change together.}
- {Forbidden import, trust shortcut, or lifecycle bypass.}

## Edit pattern

1. {Established ordered change pattern.}
2. {Contract/migration update when applicable.}
3. {Focused behavioral test.}

## Focused validation

| Change | Command or scenario |
|---|---|
| {surface} | `{command}` |
```

Create only at a genuine semantic boundary.

## `docs/AGENTS.md`

This file has two intentional roles: it is the semantic local `AGENTS.md` node for work under `docs/`, and it is the canonical router that defines document ownership. Keep those roles aligned in one file instead of creating a second docs-policy owner.

```markdown
# Documentation Context

`docs/` separates approved desired state, stable guardrails, current delivery state, volatile task state, and historical evidence. Routine work loads only needed owners.

## Ownership

| Document | Owns | Routine loading rule |
|---|---|---|
| `{specification-root}` | Approved unified behavior or modular manifest | Immutable in ordinary work; use as routing entry. |
| `{declared modular modules}` | Approved semantic-domain behavior in modular mode | Immutable in ordinary work; load only affected exact ranges. |
| `SPEC_INDEX.md` | Optional non-canonical task map into unified headings or modular ranges | Use only when it materially improves targeted lookup. |
| `ROADMAP.md` | Phase sequencing, milestone summary, spec pointers | Read relevant phase only; no current status. |
| `PROGRESS.md` | Current phase, focus, blocker, latest material validation | Read at task start; replace stale snapshot. |
| `CURRENT_TASK.md` | Volatile checkpoint and next exact action | Read only when active; overwrite and reset. |
| `SESSION_START.md` | Recovery after interruption/compaction/handoff | Do not load routinely. |
| `RULES.md` | Stable detailed engineering guardrails | Read for broad, architecture-, security-, or rules-sensitive work. |
| `DECISIONS.md` | Durable accepted rationale and supersession | Search by topic/date; add only durable decisions. |
| `SCENARIOS.md` | Acceptance/regression flows and proof mapping | Read affected scenarios only. |
| `GLOSSARY.md` | Term lookup and spec pointers | Read affected terms only. |
| `DESIGN.md` or established design source | Mutable visual expression: colors, typography, spacing, tokens, styling, detailed layouts, motion, and assets | Read only for affected UI/visual work; never treat as normative behavior. |
| `PHASE*_IMPLEMENTATION_CHECKLIST.md` | One phase's work, tests, evidence, closeout | Read current/affected phase; never use as global status. |
| `history/` | Archived chronology and frozen historical material | Never load routinely. |

## Editing rules

- One changing fact, one owner. Link instead of copying.
- The configured unified file or approved modular set changes only through explicitly authorized amendment defined by Intent Layer spec-integrity rules or installed Kavash Spec Kit.
- The agent decides specification impact from evidence; it does not ask the user whether an amendment is required. Route approved-impact proposals through `/intent-layer-omp:intent-layer-amend`.
- `SPEC_INDEX.md`, roadmap, scenarios, and glossary cannot contradict or redefine the specification. A modular index must not repeat the root registry.
- The configured unified file or owning modular module owns normative UX behavior; `DESIGN.md` or established design source owns only mutable visual expression and cannot redefine flows, data shown, accessibility, permissions, supported devices, or acceptance criteria.
- Update `PROGRESS.md` only for material phase/focus/blocker/capability/latest-gate change.
- Put transient files, decisions under consideration, validation, and next action in `CURRENT_TASK.md`.
- Update phase checkbox/evidence only after implementation and proof exist.
- Update `DECISIONS.md` only for durable rationale; never use it to bypass spec amendment.
- Search exact old term/status after renames, amendments, phase changes, or contract changes.
- Do not broadly rewrite unaffected docs for synchronization.

## Recovery

Use `SESSION_START.md` only when state is unclear. It points to small owners first.
```

For a comprehensive spec-first project, `docs/AGENTS.md` is justified because the docs area has complex ownership.

## `docs/PROGRESS.md`

```markdown
# Delivery Progress

Current status only. Historical chronology belongs in `history/PROGRESS_ARCHIVE.md`.

## Snapshot

- Current phase: {phase identifier and state}
- Current focus: {one bounded next outcome}
- Active blocker: {none or exact blocker/owner}
- Active phase file: `{path-or-none}`
- Last reviewed: {YYYY-MM-DD}

## Latest validated baseline

Fresh evidence from {YYYY-MM-DD}:

- `{command}` - {concise observed result}
- {Manual smoke scenario} - {observed result}

Release/phase gate: `{full-command}`. Replace evidence only after fresh run.

## Phase status

| Phase | Outcome | Status |
|---|---|---|
| {N} | {short outcome} | {not started / active / blocked / complete} |

## Implemented capability baseline

- {Short stable capability summary only when useful for orientation.}

## Next safe work

1. {One concrete action or phase-file pointer.}
2. {One critical boundary or non-goal.}
```

Keep current. Move chronology out instead of appending session history.

## `docs/CURRENT_TASK.md`

Idle:

```markdown
# Current Task

Status: idle

No active multi-step task. When starting one, replace this file using all 11 canonical fields in order: Status, Phase, Work package, Current step, Goal, Scope and non-goals, Working files, Decisions made, Validation completed, Blockers, and Next exact action.
```

Active:

```markdown
# Current Task

Status: active
Phase: {phase identifier or none}
Work package: {package identifier or none}
Current step: {short step name}
Goal: {bounded outcome}
Scope and non-goals: {exact delivery/checklist identity, bounded authorization session/message reference, boundary}
Working files: {paths/symbols}
Decisions made: {settled internal choices or none}
Validation completed: {exact commands/scenarios and results}
Blockers: {none or exact blocker}
Next exact action: {one action}
```

Keep under 100 lines. Overwrite stale details. No transcript, raw logs, durable product decisions, or completed-task history.

## `docs/SESSION_START.md`

````markdown
# Session Recovery

Use after interruption, compaction, handoff, or unclear repository state. Routine tasks follow `.omp/AGENTS.md`.

## Recovery sequence

1. Confirm process working directory is intended repository/worktree. Ignore absolute clone paths in old notes.
2. Read `PROGRESS.md` for current phase, focus, blocker, and validation baseline.
3. Read `CURRENT_TASK.md`. If active, match its delivery/goal/scope to the latest request, recover original authorization and verify named files before resuming. Read-only requests never resume unrelated edits. Before a task switch, preserve its checkpoint in the open checklist's `Completion evidence` under `Suspended execution`, and retain only a progress pointer until that task is requested again.
4. Inspect current working-tree/repository state with available tools.
5. Read the applicable ancestor `AGENTS.md` lineage, including the nearest node.
6. Load one targeted owner:
   - Approved behavior: resolve `{specification-root}`; use optional `SPEC_INDEX.md` and an exact heading range in unified mode, or the root registry and exact declared module heading/requirement IDs in modular mode.
   - Phase sequence: relevant `ROADMAP.md` phase.
   - Durable rationale: search `DECISIONS.md`.
   - Verification flow: affected `SCENARIOS.md` scenario.
   - Engineering guardrail: relevant `RULES.md` section.
7. Route current-code questions by capability: current source/configuration for present facts, repository-wide code graph intelligence for structural relationships, native LSP for point-level language facts, and exact search for literals/stale wording. Use configured durable memory only for historical rationale.
8. For an active phase, inspect checklist headings and read global guardrails, validation, current package/rows, unmet dependencies and unresolved gates. Omit completed-package detail unless needed. Run smallest relevant validation before trusting uncertain checkpoint.

## Long-session checkpoint

Before compaction, handoff, or risky multi-file step, overwrite `CURRENT_TASK.md` with:

```text
Status: active
Phase:
Work package:
Current step:
Goal:
Scope and non-goals:
Working files:
Decisions made:
Validation completed:
Blockers:
Next exact action:
```

## Before completion

- Re-read changed source and active checkpoint.
- Run targeted validation, then required phase/full gate.
- Search exact superseded wording.
- Update only changed canonical owners.
- Reset `CURRENT_TASK.md` to idle only for the completed active task. Keep suspended-task pointers; do not automatically resume them.
````

## `docs/SPEC_INDEX.md` for a unified specification

```markdown
# Specification Index

`{specification-root}` is the comprehensive approved unified reference. Do not load it in full for routine work. Search the heading below and read only that range plus directly linked decisions/scenarios.

| Task or topic | Specification section | Related owner |
|---|---|---|
| {product purpose} | `{exact heading}` | `{scenario/decision if applicable}` |
| {architecture/data/API/security domain} | `{exact heading}` | `{rules/local node}` |
| Phase {N} intended behavior | `{exact phase heading}` | `ROADMAP.md` Phase {N} |

Changing state lives elsewhere:

- Current phase/focus/blocker/latest validation: `PROGRESS.md`
- Active checkpoint: `CURRENT_TASK.md`
- Phase sequencing: `ROADMAP.md`
- Durable rationale: `DECISIONS.md`
- Acceptance/regression flows: `SCENARIOS.md`

If a specification symbol/path seems stale, verify source with LSP or already-configured graph tools. Do not edit the approved file without authorized amendment.
```

Create for a large or multi-domain unified spec. Regenerate heading map after authorized amendment, not routine implementation.

## Optional `docs/SPEC_INDEX.md` for a modular specification

The root manifest is already the canonical module registry. Create this derived task index only when it materially improves retrieval:

```markdown
# Modular Specification Task Index

Canonical ownership remains in `{specification-root}`. This file is a derived routing aid and must not repeat or replace the registry.

| Task or topic | Module ID | Path | Heading or requirement IDs | Related owner |
|---|---|---|---|---|
| {task} | `{module-id}` | `{repository-relative module path}` | `{exact heading or IDs}` | `{scenario/decision/rule/local node}` |
```

## `docs/ROADMAP.md`

```markdown
# Delivery Roadmap

Delivery sequence and milestone summary. Approved behavior remains in the configured unified file or owning modular module; current status remains in `PROGRESS.md`.

## At a glance

| Phase | Goal | Observable outcome | Spec source |
|---|---|---|---|
| {N} | {short goal} | {user/operator outcome} | `{unified heading/IDs or module ID/path + heading/IDs}` |

## Phase {N}: {Name}

- Goal: {delivery goal}
- Dependencies: {prior phases/contracts}
- Outcome: {observable result}
- Spec source: `{unified root + exact heading/IDs, or module ID/path + exact heading/IDs}`
- Exit-criterion source: `{unified root + exact heading/IDs, or module ID/path + exact heading/IDs}`
- Explicit non-goals: {later phases or excluded scope}

## Sequencing rules

- Do not treat roadmap as current status.
- Reordering is allowed only when approved dependencies and behavior remain intact.
- Scope, behavior, data, compatibility, security, or acceptance changes require spec amendment first.
- Create detailed phase checklist only immediately before that phase.
```

Roadmap summarizes and links. Avoid duplicating full requirements and exit criteria.

## `docs/RULES.md`

```markdown
# Engineering Rules

Stable detailed guardrails. Product behavior belongs in the configured unified file or owning modular module; current status belongs in `PROGRESS.md`.

## Scope and workflow

- Make smallest coherent change satisfying authorized task.
- Preserve user changes; avoid unrelated refactors and future-phase scaffolding.
- Read the applicable ancestor `AGENTS.md` lineage before editing.
- Preserve accurate comments, update or remove stale comments, and add comments only for non-obvious constraints or reasoning.
- Keep compact `CURRENT_TASK.md` checkpoint for multi-step work.

## Architecture and trust

- {Detailed proven boundary and implementation consequences.}
- {Untrusted boundary validation rule.}
- {Sensitive data/secrets ownership rule.}

## Runtime/lifecycle/data

- {Lifecycle invariant.}
- {Migration/compatibility/data-loss rule.}

## Testing and validation

- Add/update narrowest test defending changed observable behavior.
- {Contract changes require corresponding validation/tests.}
- Run `{focused gate}` after source changes and `{full gate}` before closeout/release.
- Record fresh material full-gate evidence in `PROGRESS.md`; never preserve stale green claims.

## Documentation

- One changing fact, one owner.
- Approved specification files change only through authorized amendment.
- For unexpected behavior, the agent decides `NO_AMENDMENT`, `AMENDMENT_REQUIRED`, or `NEEDS_PRODUCT_DECISION`; only the affected latter cases stop.
- Update `DECISIONS.md` only for durable decisions.
- Search exact stale wording after rename, status change, contract change, or amendment.
- Do not turn progress/checkpoint files into chat logs.

## Tool compatibility

- Use LSP/source/tests and already-configured graph tools for code facts.
- Do not duplicate tool-derived symbol maps into docs.
- Durable memory never overrides repository canonical owners.
- Intent Layer does not configure MCP, graph, memory, providers, or credentials.
```

Detailed rules load on demand. Do not copy full sections into sticky `.omp/RULES.md`.

## `docs/DESIGN.md` (conditional)

Create only when the approved spec, repository, or user calls for a separate mutable visual-design owner and no established design system, mockup set, or equivalent owner already exists. A project having a UI is not sufficient reason by itself.

```markdown
# Visual Design

Mutable visual expression only. Approved normative UX behavior remains in the configured unified file or owning modular module.

## Scope and sources

- Applies to: {surfaces/components}
- Existing authoritative design sources: {design system, mockups, assets, or none}
- Related normative spec sections: {unified heading/IDs or modular module ID/path + heading/IDs}

## Visual direction and preferences

- Direction and tone: {reviewable visual preference}
- Color and tokens: {palette/token rules}
- Typography: {families, scale, weight, line-height}
- Spacing and layout treatment: {grid, density, rhythm}
- Component styling: {shape, elevation, states, icon treatment}
- Motion treatment: {duration, easing, reduced-motion behavior}
- Assets: {authoritative paths or sources}

## Ownership boundary

- This file may change cosmetic expression without a spec amendment.
- The configured unified file or owning modular module continues to own flows, navigation outcomes, interaction states, validation, data shown, accessibility, responsive/device constraints, permissions, and acceptance criteria.
- If a visual change alters any normative behavior, stop and use the authorized spec-amendment workflow.
- Do not record implementation progress, task checklists, validation history, or current blockers here.
```

Preserve an established equivalent filename or external design system. Create a short pointer instead of duplicating authoritative design details when another source already owns them.

## `docs/DECISIONS.md`

```markdown
# Decisions Log

Durable product, architecture, security, rollout, and workflow rationale. Approved behavior remains in the configured unified file or owning modular module.

## Usage

- Add one meaningful decision per entry.
- Record decision, rationale, status, impact, and affected owners.
- Mark supersession; do not erase history.
- A decision changing approved behavior requires authorized spec amendment first.

## {YYYY-MM-DD} - {Decision title}

- Decision: {accepted choice}
- Why: {rationale and rejected serious alternative}
- Status: {proposed / applied / superseded by date/title}
- Spec impact: {none; or approved amendment ID/version}
- Consequences: {compatibility/security/cost/operations}
- Affected owners: `{paths or systems}`
```

Transient choices remain in `CURRENT_TASK.md`. Trivial code details remain in code.

## `docs/SCENARIOS.md`

```markdown
# Acceptance and Regression Scenarios

Scenarios operationalize approved behavior. They do not create requirements or prove implementation status.

## Scenario {ID}: {Outcome}

- Lifecycle: {approved current behavior / future Phase N}
- Spec source: `{unified heading/requirement IDs or modular module ID/path + exact heading/requirement IDs}`
- Automated proof: `{test path/name or none}`
- Manual smoke: {required / not required}

Starting state:

1. {Precondition.}

Flow:

1. {Actor trigger.}
2. {System response.}
3. {Observable result.}

Failure/recovery:

1. {Applicable failure.}
2. {Expected controlled behavior/recovery.}
```

If scenario conflicts with spec, scenario is stale. Future scenario is never evidence behavior exists.

## `docs/GLOSSARY.md`

```markdown
# Project Glossary

Quick term lookup. Canonical meaning remains in a linked unified heading or modular module heading.

## {Term}

{One concise non-normative explanation.}

Canonical source: `{unified root + heading/ID, or module ID/path + exact heading/ID}`
```

No requirements, phase status, or current code claims.

## `docs/history/PROGRESS_ARCHIVE.md`

```markdown
# Progress Archive

Historical chronology excluded from routine context. Current status lives in `../PROGRESS.md`; detailed phase evidence lives in frozen phase checklists and version control.

## {Date range}

- {Concise historical milestone.}
- {Meaningful validation or migration outcome.}
```

Do not append routine session logs.

## Phase implementation checklist

Default to `docs/PHASE{N}_IMPLEMENTATION_CHECKLIST.md` for numbered work or `docs/phases/CHANGE-<id>.md` for a named follow-up. Use the delivery ID in the title and body. For a follow-up, record the originating requirements/amendment, affected prior work and dependencies under Canonical scope. Follow an established equivalent convention when present. Create one phase at a time.

````markdown
# Phase {N}: {Name} - Implementation Checklist

> Deliverable: {observable user/operator outcome}

Planning note: This file owns Phase {N} execution and evidence. It does not own global current status; see `PROGRESS.md`. It cannot change approved behavior.

Baseline revision: {immutable Git commit for pre-change evidence, or unavailable with reason}

Scope source: {exact canonical phase assignment heading or section locator; separate multiple with semicolons}
Scope rows: {comma-separated row labels independently enumerated from that assignment}
Scope approval: {accepted scope and approval locator for conditional or nonstandard lifecycle}

Canonical scope:

- Specification root/profile: `{specification-root}` - `{unified|modular}` - version/status {metadata}
- Spec sources: {unified exact headings/IDs, or modular module IDs/paths + exact headings/IDs}
- Roadmap entry: {exact owner and heading when present}
- Related decisions: {links/topics}
- Related scenarios: {IDs}
- Detailed engineering rules: {sections}
- Mutable visual design source: {established owner or not applicable}

For a follow-up, include the bounded impact record from `skill://{verified-intent-layer-skill-name}/references/execution-continuity.md`: affected requirements/origins, actual consumers/contracts, stored-data transitions, regression proof, affected open plans and future dependencies, with evidence-backed exclusions. Resolve the installed skill's actual attributed catalog name. This is plan-bearing traceability, not a second graph or status owner.

## 0. Scope guardrails

- [ ] In scope: {bounded approved behavior}
- [ ] Non-goals: {future phases/exclusions}
- [ ] Preserve: {existing product/security/data/compatibility invariants}
- [ ] Spec integrity: missing/changed product decisions require authorized amendment before affected work.

## 1. Entry conditions and baseline

- [ ] Prior dependencies and migrations complete.
- [ ] Relevant current code, tests, local `AGENTS.md`, spec ranges, roadmap phase, decisions, scenarios, rules, and applicable design source inspected.
- [ ] Pre-change focused/full baseline recorded when useful.
- [ ] Shared contracts and file ownership settled.

## 2. Shared contracts and integration points

| Contract | Owner | Consumers | Required before wave |
|---|---|---|---|
| {schema/interface/data rule} | {main agent or one work package} | {dependents} | {wave} |

## 3. Requirement implementation matrix

Every in-scope requirement or constraint must have one row. `Required closure` names the dependencies, acceptance criteria, cross-cutting obligations, and non-goals that must travel with the canonical item. `Current repository evidence` records observed pre-change facts, tied to `Baseline revision` when available. Planned execution may intentionally replace them; verify resulting behavior through completion evidence rather than rewriting the baseline. `Planned target` records the future implementation destination and must never be presented as current evidence. Use `N/A - no repository implementation yet` when that is the observed baseline; never invent a current symbol.

| Requirement/constraint | Exact canonical source | Required closure | Current repository evidence | Planned target | Verification | Work package/disposition |
|---|---|---|---|---|---|---|
| {ID or stable local label} | `{root/module + exact heading/ID}` | {dependency/acceptance/cross-cutting/non-goal locators} | `{observed path/symbol/test/config, or N/A with reason}` | `{planned path/symbol/behavior}` | `{test/scenario/gate}` | `{WP-ID, or no-change with proof}` |

Matrix rules:

- Write each canonical source and closure as `module-id#heading-slug`, `repository/path.md#REQ-1`, a Markdown section link, or a named module/path with an exact heading or requirement ID. Separate multiple locators with semicolons. Use `N/A - <specific reason>` for empty closure. Record the helper-generated section hashes once in the validation block.

- Required closure comes from the canonical source graph, not from a summary or remembered phase title.
- Every row maps to one or more work packages or has an evidence-backed no-change/not-applicable disposition.
- Every work package cites the rows it implements. No orphan requirement row and no orphan work package is allowed.
- Canonical requirement text remains in the specification. The matrix stores exact locators and implementation traceability, not a copied shadow specification.

## 4. Execution graph

```text
Main prerequisite: {shared contract or none}
  -> Wave 1: WP-1 || WP-2
  -> Integration check
  -> Wave 2: WP-3
  -> Full gate and smoke
```

## 5. Work packages

### WP-1: {Bounded outcome}

- [ ] Implementation complete.
- Requirement rows: {exact matrix row IDs/labels implemented by this package}
- Dependencies: {none or IDs}
- File ownership: `{exact paths/symbols}`
- Target/non-goals: {scope}
- Change: {ordered behavior and implementation requirements}
- Acceptance: {observable result}
- Tests: {behavior/boundary/invariant/transition/failure}
- Focused validation: `{command/scenario}`
- Evidence: {fill only after proof}

{Repeat. Work packages in one wave must not overlap ownership.}

## 6. Cross-cutting obligations

- [ ] Security/privacy: {work or not applicable with reason}
- [ ] Accessibility/UX states: {work or not applicable with reason}
- [ ] Visual-design alignment: {design source and review method, or not applicable with reason}
- [ ] Observability/operations: {work or not applicable with reason}
- [ ] Error handling/recovery: {work or not applicable with reason}
- [ ] Migration/compatibility/data preservation: {work or not applicable with reason}
- [ ] Documentation owners/scenarios: {only affected owners}

## 7. Automated validation

- [ ] Focused tests: `{commands}`
- [ ] Type/static checks: `{commands}`
- [ ] Full test suite/phase gate: `{commands}`
- [ ] Production build/package check: `{command or not applicable}`

## 8. Real smoke validation

- [ ] Starting state: {setup}
- [ ] User/operator flow: {steps}
- [ ] Expected observation: {result}
- [ ] Failure/recovery path: {steps/result}
- [ ] Regression surfaces: {existing behavior that must remain}

## Exit criteria

- [ ] EXIT-1: {first mandatory behavioral or verification gate}
- [ ] EXIT-2: {next mandatory gate; enumerate all applicable gates with unique IDs}

## 9. Closeout

1. Require proof for every matrix row, work package, mandatory checkbox and exit criterion; automated and real smoke gates must pass. An external/manual blocker leaves the phase incomplete.
2. Resolve applicable cross-cutting obligations, approved deferrals and specification impact. Change canonical intent only through a separate authorized amendment.
3. Run the active closeout gate before marking lifecycle completed, then verify the frozen archive.
4. Update only changed delivery owners from observed proof. Reset the active checkpoint after archive verification; retain suspended-task pointers and do not resume them automatically.
5. Do not start the next phase without user request.

## 10. Phase plan validation

Status: NOT_VALIDATED
Validated plan digest: pending
Specification basis: pending
Canonical section hashes: pending
Repository evidence basis: pending
Blocking findings: pending
Non-blocking warnings: pending
Validated at: pending
Revalidation triggers: canonical scope/version change; material source, contract, path, symbol, dependency, ownership, command, or plan-content change

Run `/intent-layer-omp:intent-layer-validate-phase-plan` after author-side checklist review and before `/intent-layer-omp:intent-layer-implement`. A `PASS` or `PASS_WITH_WARNINGS` verdict establishes readiness only; the user must still explicitly invoke implementation. Any material plan-content edit, including a matrix disposition change, requires revalidation. Approved planned changes do not invalidate the pre-change baseline; compare remaining assumptions and expected transitions as defined in `skill://{verified-intent-layer-skill-name}/references/phase-plan-validation.md`. Permitted digest-safe updates are checkbox state, values on existing `- Evidence:` fields, completion-evidence rows, fenced suspension records, and the closeout archive note inside `Completion evidence`.

## Completion evidence

Phase lifecycle: active
Evidence revision: pending
Integrated spec impact: pending
Applied amendment: pending
Archive seal: pending

For closeout record the resolved integrated verdict `NO_AMENDMENT` against current intent. Set Applied amendment to `none` or the amendment ID and canonical revision, matching the formal validation block's `Validated amendment:`, with separate `Amendment approval:` locator and `Revalidated plan digest:` matching the current passing plan. Seal the completed evidence with `--print-seal` and verify it with `--archive --check`. During closeout, use the exact matrix label or exit ID in column one. Record observed implementation evidence, automated and smoke proof (or `N/A - specific reason` for an inapplicable method), `PASS` and ISO date. Convert every requirement matrix row and every mandatory exit gate into proof rows. Every unfenced plan checkbox is mandatory; use ordinary numbered prose for administrative steps performed after the gate. Do not infer a pass from a completed package checkbox. A fenced suspended checkpoint may live under `### Suspended execution` here without changing approved plan text; it never counts as completion proof.

| Requirement/gate | Implemented or no-change evidence | Automated proof | Smoke/manual proof | Result | Date |
|---|---|---|---|---|---|
| {initially empty} | | | | | |
````

After closeout, set `Phase lifecycle: completed` and `Evidence revision: <immutable implementation commit>` inside `Completion evidence`. If Git evidence is unavailable, record `Evidence revision: unavailable - <specific reason>` and verify historical locators manually. Do not create a commit without authorization. Add a short archive note inside `Completion evidence`: completed checklist is historical regression evidence and does not own current status. Keep it in that section so a later closeout check does not invalidate the plan digest.

## Optional `.omp/rules/<domain>.md` router

```markdown
---
description: Route {domain} tasks to exact canonical context without loading full documents.
---

<!-- intent-layer:router -->

For {domain} work:

1. Read `docs/PROGRESS.md` and active phase checklist.
2. Resolve the configured specification root. Use `docs/SPEC_INDEX.md` for an exact unified range when useful, or the root registry for exact declared modular ranges.
3. Read relevant `docs/RULES.md`, `DECISIONS.md`, `SCENARIOS.md`, or local `AGENTS.md` section.
4. Verify current code facts with source/LSP/already-configured graph tools.

Do not duplicate requirements or current status here.
```

## Node proposal table

```markdown
| Path | Source volume | Responsibility evidence | Existing overlap | Action |
|---|---:|---|---|---|
| `{public-boundary-area}` | ~31k | Public boundary and validation contracts | Root duplicates details | keep and compress |
| `{shared-helper-area}` | ~7k | Simple shared helpers | Parent sufficient | no node |
```

Token volume is an inspection hint. It never overrides ignored/generated status or requirement for real semantic boundary.
