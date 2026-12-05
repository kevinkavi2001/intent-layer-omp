# Generic Spec-First Document System

Use this reference when a project follows specification -> intent setup -> phase file -> implementation -> phase closeout. The model is generic; preserve each repository's established filenames and product terminology.

## Goal

Give coding agents enough verified intent to act safely without loading every document or duplicating code facts that LSP, graph tools, tests, and source inspection already provide.

## Full baseline for a new spec-first project

When a new project has an approved canonical specification and no existing equivalent delivery system, create or reconcile:

```text
.omp/
  AGENTS.md
  RULES.md
  intent-layer.json         # optional document profile, spec root, equivalent-owner, or absence-waiver declarations
  rules/                    # optional on-demand routers

docs/
  AGENTS.md
  SPEC.md                   # conventional unified root; pre-existing and never rewritten by setup
  SPEC_INDEX.md             # optional heading/task router into a large unified file
  ROADMAP.md                # phase sequencing summary derived from approved spec
  PROGRESS.md               # current snapshot only
  CURRENT_TASK.md           # overwriteable volatile checkpoint
  SESSION_START.md          # interruption/compaction/handoff recovery
  RULES.md                  # detailed stable engineering guardrails
  DESIGN.md                 # conditional mutable visual-design owner
  DECISIONS.md              # durable rationale; never an unauthorized spec amendment
  SCENARIOS.md              # acceptance/regression verification catalog
  GLOSSARY.md               # term lookup/index; cannot redefine the spec
  PHASE{N}_IMPLEMENTATION_CHECKLIST.md  # one active phase, created on demand
  history/
    PROGRESS_ARCHIVE.md      # chronology excluded from routine loading
```

Do not create a second file beside an established equivalent. Record the actual owners in `.omp/AGENTS.md` and `docs/AGENTS.md`.

The approved specification may instead be a Kavash-compatible modular root such as `docs/spec/SPEC.md` plus every file declared in its module registry. That root and its modules are pre-existing; setup never creates or migrates them. The root manifest is already the canonical module index.

`SPEC_INDEX.md`, `SCENARIOS.md`, `GLOSSARY.md`, and `history/PROGRESS_ARCHIVE.md` may stay absent in a genuinely small project until useful. A comprehensive unified specification normally justifies `SPEC_INDEX.md`. A modular set needs a separate index only when a derived task-oriented view materially improves retrieval. User-visible multi-step behavior normally justifies `SCENARIOS.md`.
`DESIGN.md` is also conditional. Preserve an established design system, mockups, or equivalent owner. Create it only when the approved spec, repository, or user calls for a separate mutable visual-design artifact; a project having a UI is not sufficient reason.

## Document profiles, specification profiles, equivalents, and absence waivers

The default `full` document profile remains appropriate for serious spec-first projects with phases, durable decisions, recovery needs, and several document roles. A genuinely small project may use the `small` document profile while retaining at least the current snapshot, overwriteable checkpoint, and detailed rules owners. Add roadmap, decisions, recovery, docs routing, scenarios, glossary, index, and history only when their distinct responsibilities exist.

Use the canonical `.omp/intent-layer.json` template in [configuration template](templates/configuration.md). The configuration may declare a small document profile, non-default `specificationRoot`, established equivalent filenames, or controlled per-owner absence waivers. Keep the template canonical instead of copying another example here.

Allowed `documentProfile` values are `full` and `small`. The legacy `profile` field remains accepted during v2.x and must match `documentProfile` when both exist. The separate specification profile is unified or modular and is inferred from the configured root; Intent Layer never selects or stores that choice as duplicate truth. Read [specification-routing.md](specification-routing.md) for the exact boundary.

Equivalence keys may name a required/default owner or an optional owner such as `docs/DESIGN.md`, `docs/GLOSSARY.md`, `docs/SCENARIOS.md`, or `docs/SPEC_INDEX.md`; values are repository-relative replacement files. Every declared replacement must exist and be routed from `.omp/AGENTS.md` or the docs ownership map. Do not declare an equivalent merely to silence validation, and do not keep both files as competing owners.

`ownerAbsenceWaivers` is an owner-to-reason object for a full-document-profile repository that intentionally omits one known default non-core role. Optional roles need no waiver. Each reason must contain 10-240 characters. The three core owners, `docs/CURRENT_TASK.md`, `docs/PROGRESS.md`, and `docs/RULES.md`, cannot be waived. A role cannot have both an equivalent and a waiver. A waiver is stale and must be removed if the default owner later appears. The small document profile already makes non-core owners conditional, so it cannot use absence waivers.

The configuration keys affect Intent Layer validation, not OMP settings. However, placing this file in a previously absent `.omp/` makes that directory nonempty and can select a new OMP project-context boundary. Keep it at the intended repository root; never create a nested `.omp/` merely for this file.

## Canonical ownership

| Artifact | Owns | Must not own |
|---|---|---|
| `.omp/AGENTS.md` | Compact startup map, loading order, owner paths, stable cross-project invariants, command routes | Current status, full architecture manual, tool tutorials |
| `.omp/RULES.md` | Small non-negotiable set intended to remain sticky in long sessions; project identity `RULES@project` coexists with user `RULES`; check actual regular-rule identity conflicts | Delegation mechanics, phase details, broad engineering handbook |
| `docs/AGENTS.md` | Documentation ownership and targeted loading/editing rules | Product behavior or current phase status |
| Configured specification root | Approved desired product and technical behavior in unified mode; canonical manifest and global routing in modular mode | Progress, blockers, test history, implementation updates |
| Declared modular modules | Approved non-overlapping semantic requirements and contracts | Progress, mixed lifecycle/version state, undeclared ownership |
| `docs/SPEC_INDEX.md` | Optional task/topic -> exact unified heading or modular module/range map | Independent requirements, a second module registry, or implementation status |
| `docs/ROADMAP.md` | Delivery sequence, milestone summary, phase pointers, dependencies | Current status or behavior that contradicts the spec |
| `docs/PROGRESS.md` | Current phase, focus, blocker, latest material validation, next safe action | Full chronology, chat transcript, detailed phase checklist |
| `docs/CURRENT_TASK.md` | Current multi-step execution goal, files, decisions made, validation, blocker, next exact action | Durable decisions, historical progress, raw tool output |
| `docs/SESSION_START.md` | Recovery order after interruption, compaction, or handoff | Routine startup context or current status copy |
| `docs/RULES.md` | Stable detailed engineering, architecture, trust, testing, and documentation guardrails | Current phase, product requirements already owned by spec |
| `docs/DESIGN.md` or established design source | Mutable colors, typography, spacing, tokens, styling, detailed layouts, motion treatment, wireframes, and visual assets | Normative UX behavior, accessibility requirements, acceptance criteria, or implementation status |
| `docs/DECISIONS.md` | Durable accepted rationale and supersession history | Silent changes to approved requirements, transient choices |
| `docs/SCENARIOS.md` | Executable acceptance/regression flows and test/smoke mapping | Unapproved product behavior or implementation status |
| `docs/GLOSSARY.md` | Concise term lookup and spec-location pointers | Requirements, current implementation claims, competing definitions |
| Phase implementation checklist | One phase's requirement matrix, required closure, work packages, formal validation verdict/digest/bases, tests, evidence, closeout | New product requirements or global current status |
| `docs/history/` | Archived chronology and frozen historical evidence | Routine loading or current truth |

## Routine loading path

For normal implementation:

1. OMP loads `.omp/AGENTS.md` and sticky `.omp/RULES.md`.
2. Read `docs/PROGRESS.md`.
3. Read `docs/CURRENT_TASK.md` only when active.
4. Read current phase checklist when task belongs to that phase.
5. Read the applicable ancestor `AGENTS.md` lineage, including the nearest node before editing.
6. In unified mode, use `docs/SPEC_INDEX.md` when useful and load exact headings. In modular mode, use the root registry and load only affected declared modules and exact headings or requirement IDs.
7. Load only affected `ROADMAP.md` phase, `DECISIONS.md` topic, `SCENARIOS.md` flow, `GLOSSARY.md` term, `docs/RULES.md` section, or established design source.
8. Inspect current source, tests, configuration, LSP, and already-configured graph tools for implementation facts.

Never load all docs for routine work.

## Recovery loading path

Use `docs/SESSION_START.md` only after interruption, compaction, handoff, or unclear repository state:

1. Confirm active working directory/worktree.
2. Read `PROGRESS.md`.
3. Read active `CURRENT_TASK.md` and verify named files still match.
4. Inspect working-tree state with available repository tools.
5. Read the applicable ancestor context lineage.
6. Load one targeted truth source through a unified index/range or modular manifest/module range, `ROADMAP.md`, `DECISIONS.md`, or `SCENARIOS.md`.
7. Run smallest check that proves uncertain state.

Recovery never trusts an old absolute path or stale checkpoint blindly.

## Specification immutability

The configured unified specification or the root and every declared module in a modular set are immutable during ordinary setup, phase planning, implementation, testing, closeout, documentation sync, and recovery. Intent Layer may read and index them but must not rewrite them.

A specification change is allowed only through the authorized amendment protocol in `references/spec-integrity.md`. Modular amendments also update affected modules, dependencies, cross-links, traceability, and shared version/lifecycle state as one revision. Progress, implementation discoveries, checkboxes, test results, and recent architecture work never qualify as amendments.


## Visual design boundary

The approved spec owns normative UX behavior: flows, navigation outcomes, interaction states, validation, data shown, accessibility, responsive/device constraints, supported devices, permissions, and acceptance criteria.

An established design system, `DESIGN.md`, mockups, or another designated source may separately own mutable colors, typography, spacing, tokens, component styling, detailed layouts, motion treatment, wireframes, and visual assets.

- Discover and preserve an existing design owner; never create a competing `DESIGN.md`.
- Create `docs/DESIGN.md` only when a separate mutable visual owner is requested or established by the approved spec/repository and no equivalent exists.
- A cosmetic change may update only the design owner.
- A change to normative UX requires explicit spec amendment before affected implementation.
- Never put current progress, checklists, test history, or blockers in the design owner.

## Roadmap boundary

`ROADMAP.md` is a delivery view, not an alternate product specification.

- Summarize each approved phase with goal, observable outcome, dependencies, and exact unified heading/IDs or modular module plus heading/IDs.
- Do not copy detailed requirements.
- Reordering delivery may update the roadmap only when approved spec dependencies and behavior remain intact.
- Scope, behavior, compatibility, security, data, or acceptance changes require spec amendment first.
- Current completion state remains in `PROGRESS.md`.

## Decision boundary

`DECISIONS.md` records durable rationale:

- internal architecture choice preserving approved behavior;
- accepted rollout or workflow decision;
- authorized spec amendment rationale and impact;
- supersession of an earlier decision.

It must not be used to bypass spec approval. A decision that changes observable behavior, security posture, data semantics, compatibility, or acceptance criteria requires amendment before affected implementation.

## Scenario boundary

`SCENARIOS.md` converts approved requirements into executable verification flows. Every scenario should name:

- lifecycle: approved current behavior or explicitly future phase;
- source unified heading/requirement IDs or modular module ID/path plus heading/requirement IDs;
- actor, starting state, trigger, steps, expected result, failure/recovery path;
- automated test mapping when present;
- manual smoke mapping when necessary.

If scenario and spec disagree, spec wins and scenario is stale. Never treat a future scenario as evidence that behavior exists.

## Glossary boundary

`GLOSSARY.md` is a lookup aid. Each entry should include term, concise meaning, and canonical unified heading or modular module plus heading. It cannot introduce requirements or override the specification. Update it only after an authorized terminology change.

## Phase checklist lifecycle

1. Create `docs/PHASE{N}_IMPLEMENTATION_CHECKLIST.md` immediately before Phase N.
2. Retrieve required canonical closure and derive one matrix row per in-scope item from approved spec, roadmap, decisions, scenarios, current code, and project rules. Keep current evidence distinct from planned targets.
3. Formally validate canonical closure, matrix completeness, current repository reality, and execution quality. Store verdict, normalized plan digest, evidence bases, findings, warnings, and revalidation triggers only here.
4. Mark it active through `PROGRESS.md`; do not duplicate the matrix or validation block there.
5. Require a current `PASS` or `PASS_WITH_WARNINGS` plus matching digest before implementation, then load any missing or changed canonical closure for each work package.
6. Update checkbox/evidence only after code and validation prove it.
7. Close by converting every matrix row to requirement-level implementation/no-change, automated, and smoke/manual proof; then record phase gates, deferrals, and exit criteria.
8. Set `Phase lifecycle: completed` and an immutable `Evidence revision` in its `Completion evidence` section, then freeze the checklist as historical regression evidence. Do not treat it as current status.
9. Create next phase checklist only after user requests next phase.

## Progress and archive lifecycle

`PROGRESS.md` remains a short current snapshot. When chronology accumulates:

1. Move old narrative to `docs/history/PROGRESS_ARCHIVE.md`.
2. Keep only current phase, focus, blocker, latest baseline, capability summary when useful, and next safe work.
3. Never load archive during routine startup.
4. Prefer version control and frozen phase checklists for detailed historical evidence.

## Detailed rules versus sticky rules

`.omp/RULES.md` survives every turn, so keep it minimal. `docs/RULES.md` may contain detailed stable engineering guardrails and loads only for broad, architecture-sensitive, security-sensitive, or rules-relevant work.

Do not copy the same full rule into both. Sticky file holds concise invariant; detailed file owns explanation and implementation consequences.

## On-demand routers

Create `.omp/rules/*.md` only when descriptions improve discovery of large sources. Useful routers:

- product/spec router -> unified index and exact range, or modular root registry and exact module range;
- roadmap router -> relevant phase only;
- documentation router -> `docs/AGENTS.md` ownership rules;
- architecture/security router -> relevant local node and `docs/RULES.md` section.

Router bodies remain short. They point; they do not duplicate truth.

## Context-rot controls

- One fact, one owner.
- Root map preferably under 2,000 approximate tokens.
- Sticky rules preferably under 700 approximate tokens.
- Current checkpoint under 100 lines.
- Progress snapshot short enough to read every task start.
- Comprehensive unified spec indexed when useful; modular set routed from its manifest; neither is routine-loaded whole.
- Historical chronology excluded from routine path.
- Exact stale-term search after renames, status changes, contract changes, or amendments.
- Structural validation plus semantic comparison with source and canonical docs.
- No broad documentation rewrite after normal code changes; update owners only.

## Externally managed root blocks

An already-configured provider may place generated routing inside a recognized exact marker pair in a standalone root `AGENTS.md`. Preserve only the recognized marker-managed region as external content. Intent Layer validation ignores that body for ownership, stale-path, and duplication checks, but continues validating all human-authored content outside it. Because `.omp/AGENTS.md` shadows standalone root `AGENTS.md` at the same depth, add a capability-specific route to the exact preserved region and verify effective OMP loading. Never infer a provider-managed region from prose or broad headings, never ignore or replace the entire root file, and report unmatched or duplicate recognized markers.

## Tool and memory compatibility

Intent Layer owns repository intent and delivery state. Tools own evidence:

| System | Proper role | Non-conflict rule |
|---|---|---|
| LSP | Live definitions, references, diagnostics, safe symbol operations | Do not duplicate symbol inventories into docs |
| Code graph or MCP analysis | Cross-file callers, dependencies, flows, impact, architecture evidence | Use when already configured; Intent Layer never installs/configures it |
| Text/AST search | Exact literals, stale wording, structural code shapes | Search results are evidence, not durable docs by default |
| Test/build/browser/debug tools | Behavioral proof | Record concise material evidence, never raw logs |
| Durable memory | Cross-session knowledge and preferences | Cannot override repository canonical owners; do not mirror every doc into memory |
| `CURRENT_TASK.md` | Exact repository checkpoint | Remains useful even when memory exists; no memory configuration is created |

Follow project instructions for any already-configured code-intelligence or memory provider. Provider operations that audit agent configuration or verify documented paths and symbols may supply evidence, but they are neither mandatory dependencies nor canonical owners. Generic templates must not require a specific graph, MCP, linter, formatter, or memory provider.

Provider operations that generate wikis, documentation, skills, community summaries, exports, ADRs, or similar material are mutating operations. Treat their output as supporting evidence by default. They must not independently own requirements, current status, decisions, or engineering policy, and must not create a parallel canonical documentation system. They become canonical only after deliberate user adoption and reconciliation into the existing owner map.

Measure the combined startup and per-turn context from all active systems, including `.omp/AGENTS.md`, sticky rules, graph orientation, MCP instructions, memory, and other extensions. Reduce duplicated workflow prose before cutting canonical repository intent. Do not publish a fixed context-size estimate without measuring the actual configured stack.
