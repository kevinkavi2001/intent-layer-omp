---
name: intent-layer-omp
description: Load only after the user explicitly invokes a bundled command or names this spec-first OMP context system for setup, audit, or maintenance; never load for ordinary coding, specification authoring, or external-system installation and configuration.
---

# Intent Layer for OMP

Build and operate a progressively loaded repository context and spec-first delivery system. The plugin is command-driven: keep it installed globally, but load this full skill only for an explicit Intent Layer request or bundled command.

## When to use

Load this skill when the user explicitly:

- invokes `/intent-layer-omp:intent-layer-setup`, `/intent-layer-omp:intent-layer-research`, `/intent-layer-omp:intent-layer-phase`, `/intent-layer-omp:intent-layer-validate-phase-plan`, `/intent-layer-omp:intent-layer-implement`, `/intent-layer-omp:intent-layer-closeout`, `/intent-layer-omp:intent-layer-update-docs`, `/intent-layer-omp:intent-layer-recover`, or `/intent-layer-omp:delegate-task`;
- asks to set up, migrate, compress, audit, or repair an OMP Intent Layer;
- asks to maintain this system's canonical document ownership, recovery checkpoint, immutable-spec phase workflow, or bounded delegation contract.

Do not load it for ordinary coding merely because a task mentions a phase, documentation, `AGENTS.md`, delegation, or context. Do not use it to write a product specification, configure external tools, or impose this document system on a repository that has not adopted it.

The setup command is usually a one-time operation. Current-state research, phase planning, formal plan validation, implementation, closeout, recovery, and documentation synchronization remain explicit on-demand workflows; none should become always-on instructions. Never copy this skill body into `.omp/AGENTS.md`, `.omp/RULES.md`, or another sticky surface.

## Core contract

- Inspect repository evidence before writing context or delivery files.
- Detect the target repository's actual languages, manifests, task runners, tests, formatters, CI gates, generated output, and established owners; never infer its stack from this plugin's Node scripts.
- Language and framework support is neutral, but spec-first phase workflows require a repository-local approved Markdown specification root.
- Give every changing fact one canonical owner. Preserve established equivalent filenames and systems instead of creating parallel owners.
- Keep startup context small and load exact local nodes, specification ranges, and document sections only when needed.
- For brownfield questions, distinguish observed current repository facts from approved desired behavior, historical rationale, inference, and planned targets.
- Create local `AGENTS.md` only at genuine semantic boundaries, never by directory count or token threshold alone.
- Treat the approved unified specification or every declared modular specification file as immutable during ordinary work.
- Separate specification approval, phase planning, formal plan validation, implementation authorization, closeout, and specification amendment.
- Require phase traceability to close over each in-scope canonical requirement: exact source, required dependencies/acceptance/cross-cutting obligations, current repository evidence, planned target, verification, and work-package or no-change disposition.
- Delegate only genuinely independent slices. The main agent owns shared contracts, sequencing, integration, and final proof.
- Route evidence by capability. Current source/configuration own present implementation facts; tests/runtime proof, native LSP, exact search, and configured repository-wide graph intelligence provide focused support; configured durable memory provides historical context only. Repository owners remain authoritative for intent and delivery state.
- When a failure's cause is uncertain, the first evidence-backed fix fails, or the same normalized failure class occurs twice, read `references/progressive-debugging.md`; after repetition, stop silent retries and disclose the failing case, attempts, and new evidence before another materially different diagnostic or replan.
- Never install or configure MCP servers, graph indexes, memory, model providers, credentials, telemetry, CI services, or other external systems.
- Obtain explicit confirmation before deleting, replacing, or destructively consolidating user-authored context or documentation. Preserve unique guidance during merges.

## OMP runtime facts

Native project-context discovery walks from the process working directory toward the repository root and stops at the nearest non-empty `.omp/` directory. It does not continue upward when that directory lacks `AGENTS.md` or `RULES.md`; therefore any nested non-empty `.omp/` is a separate shadowing boundary. At the selected boundary, `.omp/RULES.md` is designed to remain sticky unless another active rule with basename `RULES.md` shadows it. Standalone `AGENTS.md` files use a separate ancestor chain in which multiple depths may remain active, while deeper local bodies may be surfaced through `<dir-context>` pointers for manual reading. A short explicit root reminder is defense in depth, not the discovery mechanism. OMP project settings are working-directory scoped and do not perform the same ancestor search.

Rule-collision checks must use the active user agent directory: `PI_CODING_AGENT_DIR` when set, otherwise the named OMP/PI profile directory when active, otherwise the default user agent directory. A project `.omp/rules/RULES.md`, active user `rules/RULES.md`, or active user sticky `RULES.md` can suppress the project sticky file. Treat those collisions as structural findings; do not claim `.omp/RULES.md` is always attached merely because the file exists.

Keep exactly one project-owned `.omp/` boundary in a normal repository. A nested project-owned `.omp/` is a separate project root, not a local context node. Validator audits exclude third-party `node_modules/` and `vendor/` trees rather than attributing dependency-owned boundaries to the host project. Read `references/omp-surfaces.md` before changing placement or making OMP discovery claims.

## Procedure

### 1. Orient and resolve owners

1. Read the repository's active OMP root and current status owner.
2. Read the active checkpoint only when it is active.
3. Inspect the relevant manifests, source, tests, configuration, and existing documentation owners.
4. Resolve `.omp/intent-layer.json` when present:
   - `documentProfile`: `full` or `small`;
   - `specificationRoot`: repository-relative Markdown root;
   - `documentEquivalents`: established replacement owners;
   - `ownerAbsenceWaivers`: controlled full-profile omissions.
5. Resolve the specification as unified or modular from the configured root. Do not store that storage profile as duplicate configuration.

Read `references/document-system.md` before creating or reconciling owners. Read `references/specification-routing.md` whenever resolving unified or modular specification files. Use `references/capture-protocol.md` only when repository inspection cannot reveal a hidden contract.

Read and follow `references/script-execution.md` before running a bundled script. Always pass absolute repository/checklist arguments; never assume the command's working directory is the installed skill directory.

For `/intent-layer-omp:intent-layer-research`, read `references/current-state-research.md` and `references/evidence-routing.md`. Use the workflow only for a meaningful brownfield implementation. Keep it descriptive and read-only by default; do not require a specification for a current-code-only question, and do not turn observations into requirements or a phase plan.

### 2. Set up or reconcile

For `/intent-layer-omp:intent-layer-setup`:

1. Following `references/script-execution.md`, run `detect-state.mjs` and `analyze-structure.mjs` against the absolute repository path.
2. Treat output as structural evidence, not semantic truth.
3. Verify the approved specification prerequisite without creating, migrating, cleaning, or editing the specification.
4. Propose a compact owner and node table with path, responsibility, evidence, loading rule, and keep/create/merge/remove action.
5. Before any destructive action, obtain explicit confirmation and preserve unique user-authored guidance.
6. Build or reconcile only evidence-backed root, sticky, local, router, document-owner, recovery, and delivery surfaces.
7. Use `references/templates.md` for exact file shapes; omit unsupported placeholders and non-applicable gates.
8. Run strict validation and semantically compare generated claims with source, tests, configuration, and approved intent.
9. Resolve any reported `RULES.md` basename collision in the active user/profile and project rule surfaces so the intended sticky rules remain attached during long sessions.

A missing or unapproved specification blocks spec-dependent delivery work. Continue only non-conflicting context setup when safe and report the exact prerequisite.

### 3. Load progressively

For routine work inside an adopted Intent Layer repository:

1. Use the already-active root and sticky rules.
2. Read current progress.
3. Read `CURRENT_TASK.md` only when active.
4. Read the current phase checklist only for work in that phase.
5. Read the nearest applicable local `AGENTS.md` before editing.
6. Read an exact unified specification range or the smallest declared modular ranges.
7. Load only affected roadmap, decision, scenario, glossary, detailed-rule, or design sections.
8. Verify current implementation facts from code and capability-routed evidence tools; never present a planned target as an observed current fact.

Use the recovery runbook only after interruption, compaction, handoff, or unclear state. Never routine-load history, completed phase evidence, the full specification, every modular file, or this complete skill.

### 4. Run explicit delivery workflows

| User-invoked workflow | Contract | Conditional reference |
|---|---|---|
| `/intent-layer-omp:intent-layer-research <question>` | Describe bounded brownfield current state from evidence; no planning or mutation | `references/current-state-research.md`, `references/evidence-routing.md` |
| `/intent-layer-omp:intent-layer-phase <phase>` | Create one traceable candidate phase checklist and stop before formal validation or coding | `references/phased-delivery.md`, phase template in `references/templates.md` |
| `/intent-layer-omp:intent-layer-validate-phase-plan <phase>` | Validate required closure, matrix completeness, repository reality, and plan digest; stop before coding | `references/phase-plan-validation.md`, `references/evidence-routing.md` |
| `/intent-layer-omp:intent-layer-implement <phase>` | Implement only the authorized phase; test and integrate observable behavior | `references/phased-delivery.md`; `references/progressive-debugging.md` only for uncertain or repeated failures |
| `/intent-layer-omp:intent-layer-closeout <phase>` | Re-run required gates and real smoke proof; freeze evidence only when complete | `references/phased-delivery.md`; `references/progressive-debugging.md` only for uncertain or repeated failures |
| `/intent-layer-omp:intent-layer-update-docs` | Update only owners whose facts changed; never broadly synchronize docs | `references/staleness-controls.md` |
| `/intent-layer-omp:intent-layer-recover` | Reconstruct current state from small owners, verify it, then continue safe work | `references/staleness-controls.md` |
| `/intent-layer-omp:delegate-task` | Dispatch at least two independent slices with disjoint ownership | `references/delegation-workflow.md` |

Specification approval does not authorize implementation. Phase planning and a passing validation verdict do not authorize implementation. `/intent-layer-omp:intent-layer-implement` is the explicit authorization for the named phase. Implementation or command invocation does not authorize specification amendment or the next phase.

### 5. Protect specification integrity

When code or delivery files disagree with approved intent, classify the disagreement before editing:

- code defect;
- harmless internal implementation choice;
- missing or ambiguous requirement;
- changed product decision;
- outdated normative external fact;
- stale derived document.

Only requirement-affecting cases enter amendment workflow. Stop affected work, prepare the exact change and impact, and obtain explicit authorization before changing a canonical specification file. Read `references/spec-integrity.md` for lifecycle, amendment, coordinated modular revision, and visual-design boundaries.

Intent Layer validates only the modular routing subset. When Kavash is already installed, use its checker for full set integrity; otherwise report the limited scope and perform semantic review manually.

### 6. Delegate only real parallel work

Read `references/delegation-workflow.md` before delegation. Use one batched `task` call per ready wave, disjoint write ownership, and a fresh bounded builder per slice. Keep shared schemas, manifests, registries, checkpoints, phase evidence, integration, and final validation with the main agent. Never delegate top-level planning or create grandchildren.

## Context economy

Measure combined injected context across root files, sticky rules, skill descriptions, loaded references, graph guidance, memory, and other extensions. Keep this skill command-driven; load a reference only under its stated condition. Prefer links and exact ranges over copied requirements, symbol inventories, raw logs, transcripts, or duplicated workflow prose.

Suggested warnings, not correctness thresholds:

- root `.omp/AGENTS.md`: about 2,000 tokens;
- sticky `.omp/RULES.md`: about 700 tokens;
- one rule router: about 1,500 tokens;
- one local node: about 4,000 tokens;
- active checkpoint: under 100 lines.

Read `references/node-examples.md` only when deciding whether a local node is semantically useful.

## Verification

Before finishing an Intent Layer workflow:

1. Following `references/script-execution.md`, run `validate-context.mjs <absolute-repository> --strict`.
2. Confirm configured owners, specification root/profile, declared modular files, routes, links, repository paths, commands, and local-node pointers resolve.
3. Confirm approved specification files contain no execution-status sections and were not changed without a separately authorized amendment.
4. Confirm root/sticky/current-status/checkpoint/roadmap/phase/history responsibilities do not overlap.
5. Confirm no project-owned context node exists in generated, ignored, cache, or build output, and do not add context inside vendored or dependency output. Structural validation deliberately does not traverse third-party `node_modules/` or `vendor/` trees.
6. Confirm destructive reconciliation received explicit authorization.
7. Compare claims semantically with approved intent, source, tests, and configuration; structural scripts cannot prove truth.
8. For implementation or closeout, follow `references/script-execution.md` and run `phase-plan-state.mjs <absolute-phase-checklist> --repository <absolute-repository> --check` before starting, re-read every work package's exact canonical requirement closure, and close every matrix row with observed proof.
9. Report exact files changed, evidence run, integrity scope, blockers, and remaining uncertainty.

Use `scripts/estimate-tokens.mjs` only for repository source-volume hints; it does not estimate prompt load.

## Resources

- `references/document-system.md` — load before owner-system setup or reconciliation.
- `references/specification-routing.md` — load when resolving unified or modular specification routing.
- `references/current-state-research.md` — load for descriptive brownfield current-state research.
- `references/evidence-routing.md` — load when selecting code graph, LSP, search, native mutation, or configured memory capabilities.
- `references/phase-plan-validation.md` — load for the formal pre-implementation validation gate.
- `references/spec-integrity.md` — load for disagreement classification or amendment work.
- `references/templates.md` — load when creating or reconciling target files.
- `references/omp-surfaces.md` — load when verifying OMP discovery or placement.
- `references/phased-delivery.md` — load for phase planning, implementation, or closeout.
- `references/progressive-debugging.md` — load only for uncertain, cross-component, high-risk, or repeated implementation/closeout failures.
- `references/delegation-workflow.md` — load before delegated implementation.
- `references/staleness-controls.md` — load for documentation sync, recovery, or freshness policy.
- `references/capture-protocol.md` — load when evidence cannot reveal hidden contracts.
- `references/node-examples.md` — load when judging semantic node value.
- `references/script-execution.md` — load before running any bundled script.
- `scripts/detect-state.mjs` — structural classification.
- `scripts/analyze-structure.mjs` — ignored-file-aware boundary hints.
- `scripts/estimate-tokens.mjs` — source-volume estimate.
- `scripts/phase-plan-state.mjs` — normalized phase-plan digest and readiness-state check.
- `scripts/validate-context.mjs` — structural, freshness, and routing validation.

## Attribution

OMP-native adaptation of Crafter Station's MIT-licensed Intent Layer skill. Delegation concepts are adapted for OMP from Superpowers' MIT-licensed subagent-driven development workflow. Approved-spec lifecycle and amendment boundaries follow Kavash Spec Kit's canonical specification-integrity workflow.
Runtime observation, progressive diagnosis, and repeated-failure disclosure concepts are adapted from Fablize's MIT-licensed verification and investigation procedures, with proportional Intent Layer triggers.
