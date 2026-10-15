---
name: intent-layer-omp
description: Load only after the user explicitly invokes a bundled command or names this spec-first OMP context system for setup, audit, or maintenance; never load for ordinary coding, specification authoring, or external-system installation and configuration.
---

# Intent Layer for OMP

Use only for an explicit Intent Layer setup, audit, maintenance request, or bundled command. Never load for ordinary coding, specification authoring, or external-system installation and configuration. Never copy this skill body into sticky project context.

## Shared contract

- Inspect repository instructions and current source before changing context. Detect the target stack from its own manifests, tests, configuration, and CI.
- One fact, one canonical owner. Preserve established equivalent owners. Obtain explicit confirmation before deleting, replacing, or destructively consolidating user-authored context or documentation. Preserve unique guidance during merges.
- Approved specifications are immutable outside an exactly authorized amendment. Specification approval, plan validation, implementation authorization, and amendment authorization are separate.
- Keep context small: exact specification ranges, applicable local nodes, and affected owner sections. Reuse unchanged session evidence. Current source owns implementation facts; repository owners own intent/state; configured durable memory supplies historical context.
- Never install or configure MCP, graph, memory, models, credentials, telemetry, or external systems. Discover existing capabilities and follow project routing; missing tools use an available fallback or a precise blocker.
- Parent owns shared contracts, sequencing, integration, and final proof. Delegate only independent slices with disjoint files; children never delegate.
- An uncertain cause, a first failed evidence-backed fix, or a repeated normalized failure triggers `references/progressive-debugging.md`; stop silent repeated retries and disclose evidence before another attempt.

## Orient once

Use the already-active root and sticky context. Read the current status owner and only an active checkpoint; read the relevant local nodes before editing. Resolve `.omp/intent-layer.json` when present: `documentProfile`, `specificationRoot`, `documentEquivalents`, and `ownerAbsenceWaivers`. Infer unified/modular storage from the specification root.

Supported runtime baseline: OMP 18.1.18 or newer; recheck discovery on upgrades. Read `references/omp-surfaces.md` only for setup or discovery questions. At the same depth `.omp/AGENTS.md` shadows standalone `AGENTS.md`; needed provider-managed guidance requires an explicit targeted route. OMP uses separate project/user sticky identities.

## Workflow routing

The invoked command owns its procedure. Do not preload its whole reference list. Read a reference only for the condition below, selecting its relevant heading rather than the whole document. References elaborate commands; they do not add another authorization gate.

| Command | Conditional detail |
|---|---|
| `/intent-layer-omp:intent-layer-setup` | `references/document-system.md` for owner reconciliation; `references/templates.md` only for file shapes being created; `references/omp-surfaces.md` for runtime placement |
| `/intent-layer-omp:intent-layer-research` | `references/current-state-research.md` when scoping substantial brownfield research; no specification or adoption prerequisite |
| `/intent-layer-omp:intent-layer-phase` | Phase checklist section of `references/templates.md`; `references/phased-delivery.md` only for unresolved planning mechanics |
| `/intent-layer-omp:intent-layer-validate-phase-plan` | `references/phase-plan-validation.md` for gate fields, closure, and revalidation |
| `/intent-layer-omp:intent-layer-implement` | Authorized named phase only; `references/phased-delivery.md` for applicable execution details; current passing gate required |
| `/intent-layer-omp:intent-layer-amend` | `references/spec-impact-gate.md` and `references/spec-integrity.md` for the exact proposal and selected amendment workflow |
| `/intent-layer-omp:intent-layer-closeout` | Closeout section of `references/phased-delivery.md` when needed; no next-phase authorization |
| `/intent-layer-omp:intent-layer-update-docs` | `references/staleness-controls.md` only for affected-owner freshness questions |
| `/intent-layer-omp:intent-layer-recover` | Recovery section of `references/staleness-controls.md` after interruption, compaction, handoff, or unclear state |
| `/intent-layer-omp:delegate-task` | `references/delegation-workflow.md` for task dispatch and result handling |

Additional conditional resources:

- `references/specification-routing.md`: resolving a non-default or modular specification root.
- `references/spec-impact-gate.md`: possible deviation from approved intent. Agent decides `NO_AMENDMENT`, `AMENDMENT_REQUIRED`, or `NEEDS_PRODUCT_DECISION`; continue clear non-amendment work, stop affected amendment work, ask only an unresolved product question.
- `references/spec-integrity.md`: lifecycle, approved amendment, or coordinated modular revision. Kavash is optional; follow the repository-selected workflow and never load it without authorization.
- `references/evidence-routing.md`: selecting among available graph, LSP, search, runtime, or memory capabilities.
- `references/capture-protocol.md`: repository evidence cannot reveal a hidden contract.
- `references/node-examples.md`: judging whether a semantic local node is useful.
- `references/script-execution.md`: before first bundled-helper execution. Resolve installed paths with native `realpath` or trusted skill attribution, then run the original files with Node; do not read/transcribe executable source routinely.

## Verification by workflow

- Setup/adoption audits: run `validate-context.mjs <absolute-repository> --strict`, resolve actual structural findings, and compare generated claims with evidence.
- Research: verify factual claims, freshness, and coverage only. Missing Intent Layer files are not research failures; never create them to satisfy a validator.
- Documentation updates, recovery, implementation, amendment, and closeout: run context validation only when context structure, owners, routing, or links changed, or an audit was requested. A status/evidence-only update needs focused verification of those facts.
- Implementation and closeout: run `phase-plan-state.mjs <absolute-checklist> --repository <absolute-repository> --check`. Verify canonical closure and remaining assumptions. Approved planned changes advance execution; unexpected drift or a plan change requires revalidation. Record fresh requirement-level proof; never claim structural checks establish semantic correctness.
- Missing or ambiguous canonical intent blocks only spec-dependent work. Kavash's optional checker can validate a modular set more deeply; otherwise report routing-only validation and perform semantic review.

During setup/audits, follow the context-verification procedure in `references/omp-surfaces.md`: run structural checks, then inspect the audited RPC session's `get_state.systemPrompt` or an existing extension's `ctx.getSystemPrompt()` when available. Otherwise report `effective_prompt: unverified`. `estimate-tokens.mjs` measures source volume, not combined runtime context with imports, loaded references, graph guidance, memory, and extensions. Do not reload the full stack during normal edits. Prefer root about 2,000 tokens, sticky about 700, router about 1,500, local node about 4,000, checkpoint under 100 lines.

## Attribution

OMP adaptation of Crafter Station's MIT-licensed Intent Layer. Bounded delegation draws on Superpowers; approved-spec boundaries on Kavash Spec Kit; proportional observation and diagnosis on Fablize. Detailed workflows remain in the conditional references.
