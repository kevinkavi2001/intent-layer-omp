# Context-Clean Subagent Delegation

If the task tool or verified builder is unavailable, or subagents are disabled (including task.maxRecursionDepth = 0), work inline within authorization. If an independent reviewer is mandatory, report the missing reviewer and leave that gate open.

Use this reference only for work with at least two genuinely independent implementation slices. OMP already provides fresh child sessions, batched tasks, background execution, `agent://` artifacts, `history://` transcripts, peer messaging, optional isolation, and project-defined agents.

## Peer messaging across OMP versions

Inspect the tools exposed in the current session. On newer OMP (source-checked on 18.10.4), use `write` with path `agent://<recipient-id>` and the message as content. On older OMP exposing `hub`, including the supported 18.1.18 baseline, use that tool's advertised send operation. OMP 18.1.18 automatically adds `hub` to ordinary children even when omitted from agent frontmatter. Plan mode or restricted sessions can disable messaging; return the exact question or blocker when no permitted channel is available.

Children address their parent's roster ID (`Main` for the top-level parent). Parents inspect the host's resumability result before sending corrections. Messaging can revive a resumable parked child, including a kept-alive isolated worker whose workspace still exists. Verify whether the result is parked or finalized and whether changes have landed in the parent's working tree. If non-resumable or delivery fails, correct inline or dispatch a replacement with the prior result, current files, remaining acceptance and unchanged ownership. Never keep retrying a dead ID or change isolation configuration to revive it.

## Goals

- Keep detailed implementation context out of the main agent.
- Preserve one controller for intent, contracts, dependency order, and integration.
- Gain real parallelism without concurrent edits to shared files.
- Keep validation evidence concise and recoverable.

## Non-goals

- Mandatory TDD ordering.
- One commit per subtask.
- A new progress ledger.
- A reviewer after every trivial edit.
- Mandatory worktrees or isolation.
- Recursive delegation.
- Automatic MCP, graph, memory, provider, or credential setup.

## Roles

### Main agent

Owns:

- user intent and authorized scope;
- canonical spec interpretation;
- top-level decomposition and dependency graph;
- requirement-matrix closure and exact canonical-source routing;
- shared APIs, schemas, data contracts, and architecture;
- file ownership and wave boundaries;
- result integration and conflict resolution;
- reviewer selection;
- phase gate, smoke scenario, and final report.

Never outsource top-level planning to a blank child. If every slice needs one missing interface, define or implement that prerequisite first.

### `intent-layer-builder`

Owns one authorized bounded slice:

- inspect current target and project context;
- implement named behavior;
- add or update slice tests;
- self-review;
- run permitted focused validation or return the exact checks deferred to the parent;
- return concise status.

Does not own shared architecture, product decisions, integration, project-wide docs, or child delegation.

## Delegation gate

Delegate only when all are true:

- two or more slices can start with current information for initial fan-out; one replacement may finish a previously authorized wave under unchanged scope, acceptance and ownership when its earlier worker is non-resumable;
- slices have settled interfaces;
- each parallel writer owns disjoint files, even when symbols differ;
- each slice has observable acceptance and focused proof;
- parent can integrate results after the wave.

Keep work inline when:

- only one slice exists;
- work is tightly sequential;
- most edits touch one central file;
- contract design remains unresolved;
- coordinating agents would exceed implementation complexity.

## Wave construction

1. List work packages and dependencies.
2. Pull shared prerequisites into main-agent work or a prior single-owner package.
3. Group ready nodes with disjoint files into one wave.
4. Cap normal writing wave at 2 to 4 agents. Wider fan-out requires real independent subsystems.
5. Follow the advertised task schema. Batch where `tasks[]` exists, otherwise send separate assignments with the required shared constraints. Check builder provenance, `steps` and `solutionSpace` as directed by `references/delegation-procedure.md`.
6. Integrate and check wave before dispatching dependents.

Example:

```text
Main: settle request/response contract
  -> Wave 1
       A: server implementation + server tests
       B: client adapter + client tests
       C: documentation example in owned docs file
  -> Main: integrate and run contract check
  -> Wave 2
       D: end-to-end behavior using integrated surfaces
  -> Main: project gate + smoke
```

## File ownership

A wave must have one writer per file or symbol region. Treat these as shared by default:

- public schemas and interfaces;
- package manifests and lockfiles;
- central route, dependency-injection, or plugin registries;
- generated outputs and generation sources;
- database schema and migration ordering;
- progress/checkpoint/phase files;
- barrel exports or common index files;
- broad test fixtures.

Main agent can retain them or assign exactly one writer while dependents wait. Never tell several children to "update whatever is needed."

Without configured isolation, parallel writes are safe only on disjoint files. With configured isolation, merge conflicts remain an integration risk; isolation does not make overlapping ownership valid.

## Batch contract

Use shared context once for genuinely shared constraints and contracts. Do not include wave-wide requirement rows; each task receives only its own rows and closure:

```text
# Goal
The observable phase or task outcome.

# Constraints
Project rules, exact canonical references, non-goals, forbidden edits, risk boundaries.

# Contract
Settled interfaces, ownership map, dependency state, validation expectations.
```

Use these sections in the advertised `task` string or ordered `steps` array, sending exactly one of those fields. Put all four sections and the worker's constraints together in steps[0] before any later milestone:

```text
# Target
Exact files and symbols. Explicit non-goals.

# Change
Ordered behavior and implementation requirements. Inputs already settled.

# Acceptance
Observable result. Required tests and focused validation. Short return contract.

# Traceability
Only this slice's requirement-matrix rows, exact canonical source locators, required-closure locators, planned target, and verification. Never include the full matrix or unrelated specification sections.
```

When the advertised `task` schema exposes `solutionSpace` (as in OMP 18.10.4), include it as a sibling of `task` on each item, not as another heading inside the task string. For example, `"solutionSpace": "Approved behavior, interfaces, and target ownership are fixed; local implementation choices remain open."` Describe the actual open choices rather than task size. With `auto` thinking enabled, this description replaces the task prompt as classifier input. OMP 18.22.2 requires it; omission is invalid. Older optional implementations may fall back to the prompt. Omit it only on hosts that do not advertise it, including OMP 18.1.18.

Do not paste source files, the full specification, or unrelated matrix rows. Fresh children re-read named exact canonical sources and closure, then inspect current source and the applicable ancestor `AGENTS.md` lineage. Large shared background may be placed in `local://` with or without task batching; reference it instead of duplicating text. Batching shares the task contract, while `local://` is useful for a larger reusable background artifact.

## Child context protocol

Every child must:

1. Use the effective root path supplied by the parent. Read it unless the current contents are visible. OMP can omit project context files from worker sessions.
2. Follow named truth owners relevant to its slice.
3. Read the applicable ancestor `AGENTS.md` lineage, including the nearest node before editing.
4. Inspect current target code and tests.
5. Follow already-configured project capability routing. Use source/configuration for current facts, repository-wide graph intelligence for structural questions, native LSP for point-level language facts, exact search for literals/paths, native tools for mutation/testing/Git/review, and configured durable memory only for historical rationale.
6. Use only tools actually available in its child session. Frontmatter selects built-ins; MCP, extension, and custom tools are additive by default, subject to parent/session restrictions and configuration. The allowlist does not exclude them. Plan-mode/restricted sessions can suppress additive capabilities. On OMP 18.22.2, `task.enableLsp` gates automatic LSP formatting/diagnostics during edits, not the on-demand tool itself. Verify actual child tools rather than infer absence from this setting; older hosts may differ. Supply a project-approved exact CLI/search fallback only when needed, or retain capability-dependent work in the parent.
7. Never install or configure MCP or memory.
8. Work only named targets.
9. Run permitted focused validation or hand exact deferred checks to the parent.
10. Return at most 12 lines:

```text
Status: DONE | DONE_WITH_CONCERNS | READY_FOR_VERIFICATION | NEEDS_CONTEXT | BLOCKED
Files changed: <paths or none>
Validation: <exact command or scenario and result>
Concerns: <none or concise risk/context request>
```

### Status semantics

- `DONE`: all slice acceptance met and focused proof passed.
- `READY_FOR_VERIFICATION`: host-deferred proof awaits parent execution.
- `DONE_WITH_CONCERNS`: slice complete, but named integration risk remains.
- `NEEDS_CONTEXT`: a decision, contract, or ownership answer is missing.
- `BLOCKED`: tooling, dependency, conflict, or prerequisite prevents completion.

A child must not use `DONE` after skipped or failed required validation.

## Result handling

1. Consume delivered summaries first.
2. Open `agent://<id>` only for failure, concern, missing evidence, or detailed integration need.
3. Do not read every `history://` transcript.
4. Send precise corrections to the same child only when resumable, using the mechanism above. Otherwise correct inline or dispatch a replacement from current files and remaining acceptance; a finalized isolated child's readable transcript is not evidence of a live workspace.
5. If child changed out-of-scope files, do not normalize the drift silently. Reconcile ownership before integration.

## Review routing

Every builder self-reviews. Add specialist review once after integration when risk warrants it:

- General reviewer: public contracts, multi-file behavior, lifecycle, architecture boundaries, migrations, or large blast radius.
- Security reviewer: authentication, authorization, secrets, sensitive data, crypto, permissions, providers, destructive operations, or trust boundaries.
- Domain-specific project reviewer: use when repository instructions name one.

Do not automatically run two reviewers after every slice. Reviewers supplement, not replace, parent validation.

## Integration gate

Before claiming completion, main agent must:

- verify outputs respect shared contracts and file ownership;
- resolve every non-`DONE` status;
- run and attribute any deferred slice checks, then run integrated automated checks;
- exercise the real requested behavior or phase smoke scenario;
- verify phase or task exit criteria;
- convert every assigned requirement row into observed completion proof during closeout;
- seal and verify the completed checklist before updating canonical delivery owners from observed evidence;
- after archive verification, reset only the matching completed delivery checkpoint and preserve other active or suspended work;
- leave next phase untouched unless user requests it.

## Optional OMP settings

OMP's `task.enableLsp` defaults to `false`. On OMP 18.22.2 it suppresses automatic LSP formatting and diagnostics on writes/edits; an exposed `lsp` tool remains usable on demand. Parent/session restrictions still apply. Older hosts may gate more broadly, so verify the effective child capability. Do not recommend enabling this setting merely to obtain the tool, and never change it automatically.

This plugin never changes user configuration. For users who want conservative fan-out, these are optional:

```text
omp config set task.maxConcurrency 4
omp config set task.maxRecursionDepth 1
```

OMP resizes task concurrency during the active session; no restart is required after changing `task.maxConcurrency`. Keep isolation at the user's chosen mode. A Git repository and supported backend are required for isolated execution.
