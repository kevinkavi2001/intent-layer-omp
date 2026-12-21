# Spec-First Phased Delivery

Use this reference after a canonical specification exists. It connects stable approved intent to bounded implementation without turning the spec into a progress log.

## 1. Ownership boundary

| Information | Owner |
|---|---|
| Approved user behavior, technical contracts, constraints, phase outcomes, acceptance criteria | Canonical spec or spec set |
| Current phase, focus, blockers, latest meaningful gate | Established progress or project system |
| Current in-progress goal, files, validation, next action | Overwriteable task checkpoint |
| One phase's requirement-to-implementation matrix, executable work packages, formal validation result, tests, evidence, exit criteria | Phase implementation file |
| Durable internal rationale | Established decision log, ADRs, issue history, or version control |
| Mutable visual expression | Established design system or design artifact |

Never copy changing completion state into `.omp/AGENTS.md`, `.omp/RULES.md`, or an approved spec.

## 2. Spec handoff gate

Before creating a phase file:

1. Resolve canonical spec path or set.
2. Resolve the configured root and resolve unified, explicit or modular storage. For explicit sets, use `specificationFiles` and exact file/section locators. In modular mode, follow the root registry rather than filenames.
3. Confirm lifecycle state and version when recorded. A modular set must use one shared state and version.
4. Identify exact requested phase, source headings, acceptance criteria, and stable requirement IDs when present.
5. Confirm implementation authorization is separate from spec approval.
6. Identify unresolved decisions and deferrals affecting this phase.
7. Retrieve each in-scope item's required closure: referenced dependencies, acceptance criteria, invariants, cross-cutting obligations, and applicable non-goals. Follow canonical links; do not plan from an ID or phase summary alone.
8. Reconcile current code, tests, configuration, and named symbols where they constrain targets, compatibility, migration, proof, ownership, or work ordering.

Allowed phase inputs:

- Approved specification.
- Explicitly conditionally-ready specification for the named scope.
- Approved amendment affecting the phase.

Do not plan blocked scope from a discovery draft as though behavior were settled.

### Profile-aware traceability

For a unified specification, cite the configured root plus exact heading or requirement IDs.

For a modular set, cite the declared module ID or repository-relative module path plus exact heading or requirement IDs. Phase planning normally reads the delivery module, affected domain/cross-cutting modules, and relevant traceability rows. Apply the same format to roadmap rows, scenarios, glossary pointers, decisions affected by an amendment, and design ownership references.

The root manifest is already the canonical module index. A separate task index is optional and non-canonical; it must not repeat or replace the registry.

## 3. One phase file at a time

Create the implementation file immediately before its phase. This limits speculative details and lets the plan use current source evidence.

Preserve the repository's existing phase/plan convention. If none exists, use:

```text
docs/PHASE{N}_IMPLEMENTATION_CHECKLIST.md
```

A phase file is a delivery artifact. It may own work-package checkboxes and completion evidence. The progress owner points to the active phase and summarizes state; it must not duplicate the detailed checklist.

Do not pre-create every future phase file. Distant phases remain in the approved spec until the user starts them.

## 4. Phase planning algorithm

### A. Define outcome and boundaries

Extract:

- observable user or operator outcome;
- entry conditions and dependencies;
- in-scope and out-of-scope behavior;
- concrete deliverable and exit criteria.

If these require a new product choice, use spec amendment instead of silently deciding.

### B. Inspect current implementation

Read only relevant:

- root and local context;
- public interfaces and schemas;
- implementation entry points;
- tests and fixtures;
- build, CI, deployment, or migration configuration;
- current phase prerequisites.

Code is evidence about current state. It does not override approved desired behavior.

Keep current repository evidence distinct from planned targets. A path or symbol that the phase intends to create is not evidence that it exists now. When the specification names an outdated implementation symbol, preserve the canonical intent, record the observed current equivalent or absence, and send the discrepancy through formal validation rather than silently rewriting either side.

### C. Build the requirement implementation matrix

Create one row for every in-scope canonical requirement or constraint:

```text
Requirement/constraint -> exact canonical source -> required closure
  -> current repository evidence -> planned target -> verification
  -> work package or evidence-backed no-change disposition
```

Use stable local labels tied to exact headings when canonical IDs do not exist; never invent canonical IDs. Every row must map to work or a proven no-change/not-applicable disposition. Every work package must cite its rows. Missing closure, orphan rows, orphan packages, duplicate ownership, and planned-as-current claims are plan defects.

### D. Set shared contracts first

Name cross-package contracts that multiple work packages need:

- API/request/response schema;
- domain interface or type;
- database migration or storage format;
- event/topic contract;
- component boundary;
- configuration or permission surface;
- generated-client source.

Keep a shared contract main-agent-owned or give it one work package whose dependents wait. Never let siblings concurrently edit the same contract.

### E. Create work packages

Each package must be independently understandable:

```text
Target: exact files/symbols and explicit non-goals
Change: ordered requirements and settled dependencies
Acceptance: observable result, tests, focused validation
Traceability: exact matrix rows and canonical closure implemented by this package
```

Include file ownership. Packages in the same wave must not overlap. A package may contain multiple files when they form one cohesive slice.

Avoid microscopic task inflation. One function per agent is not a goal; independent outcomes are.

### F. Draw dependency waves

Use a small DAG:

```text
Prerequisite contract
  -> Wave 1: independent packages
  -> integration check
  -> Wave 2: dependents
  -> full gate and smoke
```

Parallelism comes from real independence. Do not delegate a prerequisite and its consumers in the same wave.

### G. Define tests and proof

For each package, name focused tests defending observable behavior, boundaries, invariants, transitions, precedence, or real failures.

For the phase, name:

- integrated automated gate;
- migration or compatibility check when applicable;
- real user/operator smoke scenario;
- expected observation;
- rollback or recovery for risky changes.

Do not require TDD ordering unless project policy requires it. Tests still must exist for newly introduced phase behavior.

### Runtime observation for observable artifacts

When correctness only appears at runtime—such as a UI, SVG, chart, animation, game, or observable script—run it in its natural execution environment and inspect the actual output and errors yourself. An uninspected capture is not proof.

One clean observation is sufficient. Re-run or re-render only after changing the artifact. Pure prose, configuration, or logic with appropriate behavioral tests needs no rendering.

## 5. Formal validation and implementation gate

`/intent-layer-omp:intent-layer-phase` creates or reconciles the phase checklist and stops with `NOT_VALIDATED`. `/intent-layer-omp:intent-layer-validate-phase-plan` separately checks canonical closure, matrix completeness, current repository reality, and execution quality, then records `PASS`, `PASS_WITH_WARNINGS`, or `FAIL` plus a normalized plan digest. `/intent-layer-omp:intent-layer-implement` is separate user authorization. `/intent-layer-omp:intent-layer-closeout` is separate evidence-based completion when implementation spans sessions or manual proof remains.

Before editing:

- following [script-execution.md](script-execution.md), `phase-plan-state.mjs <absolute-phase-checklist> --repository <absolute-repository> --check` succeeds;
- formal status is `PASS` or `PASS_WITH_WARNINGS`, with no blocking findings;
- the specification and repository evidence bases remain materially current;
- all entry conditions pass;
- no phase-blocking decision remains;
- every matrix row and work package has complete bidirectional mapping;
- shared contracts and ownership are clear;
- each package has acceptance and proof;
- required tools and validation commands are available;
- task checkpoint is active.

For each package use the exact canonical text and required closure. Reuse already-read ranges while their recorded source revision or content hash still matches and their full text remains in session context. Fetch missing, changed or compacted-away ranges before editing. The matrix is a routing and accountability device, not a substitute for canonical text. Material plan changes—including any matrix disposition change—and unexpected source drift require revalidation. Approved source transitions preserve the baseline: follow `Baseline versus remaining assumptions` in [phase-plan-validation.md](phase-plan-validation.md). Permitted digest-safe updates are unfenced work-package checkbox state, values on existing unfenced `- Evidence:` fields, completion-evidence rows, fenced suspension records, and closeout lifecycle/revision metadata inside `Completion evidence`. Literal examples in fenced plan content remain part of the approved digest.

## 6. Delegated execution

Main agent performs sequential and shared work. Use `/intent-layer-omp:delegate-task` for a wave containing two or more independent slices.

Pass each builder only its relevant matrix rows, exact canonical source/closure locators, settled contracts, targets, and verification. Do not send the full matrix or specification. Builders read exact missing sections in their own session; the parent can reuse unchanged evidence.

After each wave:

1. Read concise child results.
2. Resolve `NEEDS_CONTEXT` or `BLOCKED` before dependents start.
3. Send corrections to the same agent only when the host reports it resumable. For a finalized non-resumable isolated worker, correct inline or dispatch a replacement with current files and remaining acceptance as defined by `/intent-layer-omp:delegate-task`.
4. Integrate outputs centrally.
5. Run the wave integration check.
6. Update checkpoint with next exact action.

Do not treat child `DONE` as phase completion. Parent still owns integrated behavior.

## 7. Change discovered during implementation

Apply [spec-impact-gate.md](spec-impact-gate.md) before making an unexpected change and again after integration. The agent decides `NO_AMENDMENT`, `AMENDMENT_REQUIRED`, or `NEEDS_PRODUCT_DECISION`; it never delegates amendment classification to the user.

- Continue clear code-defect corrections, harmless internal choices, execution-state updates, cosmetic expression, and stale derived-document repairs without interruption when they preserve approved normative behavior.
- Stop only affected `AMENDMENT_REQUIRED` work, produce the Spec Impact Notice with a stable amendment ID, and route `/intent-layer-omp:intent-layer-amend AMEND-<id>`. The detection workflow does not draft the canonical diff or ask for amendment approval.
- For `NEEDS_PRODUCT_DECISION`, recommend a product outcome and state its likely amendment consequence, then ask one concrete product question.
- Keep unrelated opportunities out of the phase and report them separately.

Never edit an approved spec to match an accidental implementation choice.

### Changes after closeout

Resolve the affected requirement IDs and actual consumers through current source, tests, configuration, stored data and available graph/LSP references. Follow dependencies in either direction across any number of phases. Check future roadmap dependencies without drafting their checklists. A phase number records origin; it never determines impact or delivery order.

For every correction to completed work, including one absorbed by an existing open phase, use the bounded impact record in `execution-continuity.md`: exact requirements/origins, consumers/contracts, data transitions, regression surfaces, affected open plans/future dependencies and justified exclusions. This lives in the chosen checklist, not in a second code graph. Preserve unrelated active execution through its suspension procedure before switching tasks.

- Classify a feature addition, removal or behavior change through the amendment command. With exact approval, update the current canonical requirements wherever they live. A defect against existing approved intent skips amendment.
- Freeze every completed checklist, including its verification results, original spec basis and digest. Historical inspection may use `phase-plan-state.mjs <checklist> --repository <repository> --archive --check`. An unsealed legacy record cannot pass seal verification. For historical attribution, run the follow-up's check and use the legacy rules in [phase-plan-validation.md](phase-plan-validation.md). Record any user-approved migration decision in the follow-up only. Keep prerequisite checks in force.
- A legacy checklist with missing lifecycle is read-only until its state is established from closeout/progress and history. Only an independently confirmed open legacy plan may be marked active and revalidated.
- Choose one delivery owner for the change. Use an existing open phase only when its approved scope covers the change or a scope amendment explicitly adds it. List materially affected open checklists in the proposed downstream edits. When authorized, set their validation status to `NOT_VALIDATED`, record the changed assumption and require revalidation before further implementation. Preserve passing plans whose assumptions still hold. For an immediate change outside those scopes, propose one uniquely named follow-up, for example `CHANGE-export-format`. Preserve existing phase numbers and order. After the user requests planning, create its checklist under the established convention or `docs/phases/CHANGE-<id>.md`. Resolve this ID or exact path through the same phase, validation, implementation, recovery and closeout commands as a numbered phase.
- Reuse an existing follow-up for the same request on retry. Check its ID, requirement/amendment, affected origins and dependencies before editing. Avoid replacing an active checkpoint for unrelated work. Record delivery order in the existing roadmap/progress owners as applicable. When an open delivery must wait for the follow-up, add its exact checklist path to that delivery's `Prerequisite checklists` during the authorized update. Include only affected code, migrations, callers, regression cases and proof in the new matrix. Keep unaffected work out of its scope.
- Validate the follow-up and obtain explicit implementation authorization naming the follow-up. The implementation command checks its current digest; the user need not quote it. Close it with its own evidence. A change can touch code written in many completed phases without reopening any of them.

## 8. Phase closeout

Close only from fresh evidence:

1. Verify every requirement matrix row has an implemented or evidence-backed no-change disposition and every work-package acceptance condition.
2. Verify fresh focused and integrated evidence using the closeout command. Rerun checks when inputs, environment, scope or evidence changed or cannot be verified.
3. Verify the required phase smoke scenario under the same freshness rule.
4. Run the specification impact gate over the integrated diff and evidence; unresolved or missing verdicts block closeout.
5. Verify migration, security, accessibility, observability, failure, and recovery obligations.
6. Convert every matrix row to requirement-level proof containing implementation/no-change evidence, automated proof, smoke/manual proof when applicable, result, and date. Record gates separately; a package checkbox or green full suite alone is not closure.
7. Resolve or explicitly authorize deferrals.
8. Record the current proof basis, seal the completed checklist and verify its archive with the closeout command. Preserve pre-change locators tied to `Baseline revision`.
9. Match the verified archive to the current delivery using [execution-continuity.md](execution-continuity.md). On retry finish only outstanding bookkeeping.
10. Update only changed delivery owners. Preserve unrelated active focus and suspended pointers.
11. Reset only this delivery's active checkpoint to idle; preserve unrelated active or suspended work and do not resume it automatically.
12. Do not begin or pre-plan next phase without user request.

A phase is incomplete when any required exit criterion lacks evidence, even if source code compiles.
