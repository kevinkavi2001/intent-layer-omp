# Root `.omp/AGENTS.md`

````markdown
# {Project} Agent Entry Point

{Stable one-sentence purpose.} This compact map is OMP startup context.

## Working directory

- Treat active process working directory or isolated workspace as authoritative.
- Start OMP at the repository root when relying on project-local routers or custom commands; these directories are working-directory scoped. From a subtree, read exact routed files when relevant; never create nested `.omp/` copies as a workaround.
- Never jump to a hardcoded clone or sibling project.
- Do not edit generated output, vendored dependencies, caches, build artifacts, or secrets.

## Progressive context loading

1. For phase work, use the current phase, focus, blocker, and validation from `docs/PROGRESS.md`. Reuse fresh visible evidence. A small isolated edit needs only its applicable instructions, target and focused proof.
2. If `docs/CURRENT_TASK.md` is active, match its delivery/goal/scope to the latest request and verify named files and original authorization before resuming. A checkpoint never authorizes unrelated edits; suspend existing work before an authorized task switch.
3. Read current `docs/PHASE{N}_IMPLEMENTATION_CHECKLIST.md` only when task belongs to that phase. For recovery, inspect headings and read global guardrails, validation, current package/rows, unmet dependencies and unresolved gates; omit completed-package detail unless needed. Planning, formal validation and closeout still cover the whole required scope.
4. Before editing, manually read the applicable ancestor `AGENTS.md` lineage, including the nearest node.
5. Resolve `{specification-root}`. Use `docs/SPEC_INDEX.md` and an exact heading range in unified mode, the exact relevant `specificationFiles` owners and sections in explicit mode, or the root registry and exact declared module headings/requirement IDs in modular mode.
6. Load only affected roadmap phase, decision topic, scenario, glossary entry, detailed rule section, or design source.
7. Use `docs/SESSION_START.md` only for interruption, compaction, handoff, or unclear state.

Do not load complete documentation set for routine work.

## Canonical owners

| Information | Owner |
|---|---|
| Approved product and technical behavior | `{configured root plus explicit files or registered modules}` |
| Spec heading/task navigation | `{configured root; optional docs/SPEC_INDEX.md}` |
| Phase sequencing and milestone summary | `docs/ROADMAP.md` |
| Current phase, focus, blocker, latest gate | `docs/PROGRESS.md` |
| Volatile active execution checkpoint | `docs/CURRENT_TASK.md` |
| Stable detailed engineering guardrails | `docs/RULES.md` |
| Durable accepted rationale | `docs/DECISIONS.md` |
| Acceptance/regression verification flows | `docs/SCENARIOS.md` |
| Term lookup and spec pointers | `docs/GLOSSARY.md` |
| Phase work/evidence | `docs/PHASE{N}_IMPLEMENTATION_CHECKLIST.md` |
| Archived chronology (if present) | {existing history directory} |
| Mutable visual design | `{design-owner-or-not-applicable}` |

The approved specification is immutable, including every declared module, during ordinary setup, planning, implementation, closeout, recovery, and documentation sync. Change canonical requirements only through explicitly authorized specification amendment.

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

- {Route each displaced root guide by exact path for the tasks it governs. Omit absent or redundant routes.}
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
