---
name: intent-layer-omp
description: Load only after the user explicitly invokes a bundled command or names this spec-first OMP context system for setup, audit, or maintenance; never load for ordinary coding, specification authoring, or external-system installation and configuration.
---

# Intent Layer for OMP

Canonical protection applies to the configured root and every additional `specificationFiles` owner or registered module. For an explicit set use `references/specification-routing.md`, including during amendments.

Never copy this skill body into sticky project context.

## Shared contract

- Inspect repository instructions and current source before changing context. Detect the target stack from its own manifests, tests, configuration, and CI.
- Before a delivery write, run `validate-context.mjs <repository> --owners-only` with the checklist path, active instruction paths and extra basenames (see `references/script-execution.md`). Stop on destination or history conflicts.
- One fact, one canonical owner. Preserve established equivalent owners. Obtain explicit confirmation before deleting, replacing, or destructively consolidating user-authored context or documentation. Preserve unique guidance during merges.
- Approved specifications are immutable outside an exactly authorized amendment. Specification approval, plan validation, implementation authorization, and amendment authorization are separate.
- Keep context small: exact specification ranges, applicable local nodes, and affected owner sections. Reuse unchanged session evidence. Current source owns implementation facts; repository owners own intent/state; configured durable memory supplies historical context.
- Match checkpoints to current requests and authority before resuming or overwriting. Read the applicable ancestor-node lineage. Load only the needed `references/execution-continuity.md` section for task switching, bounded recovery or follow-up impact.
- Read matching enabled OMP skills/rules on demand for the active role. Follow workspace instructions, target runtime and authorization. User authorization bounds the task; effective project rules govern local work. Report competing sources and their consequence, pause only unresolved work, and pass the decision to workers. Rules cannot grant permissions, waive proof or authorize amendments.
- Never install or configure MCP, graph, memory, models, credentials, telemetry, or external systems. Discover existing capabilities and follow project routing; missing tools use an available fallback or a precise blocker.
- Parent owns shared contracts, sequencing, integration, and final proof. Delegate only independent slices with disjoint files; children never delegate.
- An uncertain cause, a first failed evidence-backed fix, or a repeated normalized failure triggers `references/progressive-debugging.md`; stop silent repeated retries and disclose evidence before another attempt.

## Orient once

Use the injected root and sticky context. For small scoped edits, reuse visible instructions and evidence. For phase work, check current status and an active checkpoint. Read applicable local nodes before editing. Read `.omp/intent-layer.json` for documentProfile, specificationRoot, documentEquivalents, ownerAbsenceWaivers and checklists.

Supported runtime baseline: OMP 18.1.18 or newer; recheck discovery on upgrades. Read `references/omp-surfaces.md` only for setup or discovery questions. At the same depth `.omp/AGENTS.md` shadows standalone `AGENTS.md`; needed provider-managed guidance requires an explicit targeted route. OMP uses separate project/user sticky identities.

## Workflow routing

For closed work, read Changes after closeout in `references/phased-delivery.md`. Follow-ups use phase commands. The invoked command owns its procedure. Read only the applicable heading.

| Command | Conditional detail |
|---|---|
| `/intent-layer-omp:intent-layer-setup` | `references/document-system.md` for owner reconciliation; pick only the needed file shapes from `references/templates.md`; `references/omp-surfaces.md` for runtime placement |
| `/intent-layer-omp:intent-layer-research` | `references/current-state-research.md` when scoping substantial brownfield research; no specification or adoption prerequisite |
| `/intent-layer-omp:intent-layer-phase` | `references/templates/phase-checklist.md`; `references/phased-delivery.md` only for unresolved planning mechanics |
| `/intent-layer-omp:intent-layer-validate-phase-plan` | `references/phase-plan-validation.md` for gate fields, closure, and revalidation |
| `/intent-layer-omp:intent-layer-implement` | Authorized named phase only; `references/phased-delivery.md` for applicable execution details; current passing gate required |
| `/intent-layer-omp:intent-layer-amend` | `references/spec-impact-gate.md` and `references/spec-integrity.md` for the exact proposal and selected amendment workflow |
| `/intent-layer-omp:intent-layer-closeout` | Closeout section of `references/phased-delivery.md` when needed; no next-phase authorization |
| `/intent-layer-omp:intent-layer-update-docs` | `references/staleness-controls.md` only for affected-owner freshness questions |
| `/intent-layer-omp:intent-layer-recover` | Bounded plan recovery in `references/execution-continuity.md` after interruption, compaction, handoff, or unclear state |
| `/intent-layer-omp:delegate-task` | `references/delegation-workflow.md` for task dispatch and result handling |

Additional conditional resources:

- `references/specification-routing.md` for modular or non-default roots.
- `references/spec-impact-gate.md` for `NO_AMENDMENT`, `AMENDMENT_REQUIRED` or `NEEDS_PRODUCT_DECISION`.
- `references/spec-integrity.md` for lifecycle and approved amendments. Use Kavash only when selected and authorized.
- `references/evidence-routing.md` for graph, LSP, search, runtime and memory selection.
- `references/capture-protocol.md` for hidden contracts; `references/node-examples.md` for local node decisions.
- `references/script-execution.md` before first helper execution. Use native realpath or trusted attribution and execute original files.

## Verification by workflow

- Setup/adoption audits: run `validate-context.mjs <absolute-repository> --strict`, resolve actual structural findings, and compare generated claims with evidence.
- Research: verify factual claims, freshness, and coverage only. Missing Intent Layer files are not research failures; never create them to satisfy a validator.
- Documentation updates, recovery, implementation, amendment, and closeout: run context validation only when context structure, owners, routing, or links changed, or an audit was requested. A status/evidence-only update needs focused verification of those facts.
- Implementation and closeout: run `phase-plan-state.mjs <absolute-checklist> --repository <absolute-repository> --check`. Verify canonical closure and remaining assumptions. Approved planned changes advance execution; unexpected drift or a plan change requires revalidation. For closeout proof, follow the closeout command once checks have run.
- Missing canonical intent blocks spec-dependent work. Report the actual modular validation scope.

For setup/audits, use the effective-prompt check in `references/omp-surfaces.md`. Report `effective_prompt: unverified` when unavailable. Token estimates measure source volume. Prefer root about 2,000 tokens, sticky about 700, router about 1,500, local node about 4,000, checkpoint under 100 lines.

## Attribution

OMP adaptation of Crafter Station's MIT-licensed Intent Layer. Bounded delegation draws on Superpowers; approved-spec boundaries on Kavash Spec Kit; proportional observation and diagnosis on Fablize.
