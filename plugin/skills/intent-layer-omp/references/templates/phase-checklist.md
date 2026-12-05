# Phase implementation checklist

Default to `docs/PHASE{N}_IMPLEMENTATION_CHECKLIST.md` for numbered work or `docs/phases/CHANGE-<id>.md` for a named follow-up. Use the delivery ID in the title and body. For a follow-up, record the originating requirements/amendment, affected prior work and dependencies under Canonical scope. Follow an established equivalent convention when present. Create one phase at a time.

````markdown
# Phase {N}: {Name} - Implementation Checklist

> Deliverable: {observable user/operator outcome}

Planning note: This file owns Phase {N} execution and evidence. It does not own global current status; see `PROGRESS.md`. It cannot change approved behavior.

Baseline revision: {immutable Git commit for pre-change evidence, or unavailable with reason}

Scope source: {exact canonical phase assignment heading or section locator; separate multiple with semicolons}
Scope rows: {comma-separated row labels independently enumerated from that assignment}
Scope approval: {accepted scope and approval locator for conditional or nonstandard lifecycle}
Prerequisite checklists: []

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
Tested inputs: pending
Tested input digest: pending
Proof basis: pending
Integrated spec impact: pending
Applied amendment: pending
Archive seal: pending

For closeout record the resolved integrated verdict `NO_AMENDMENT` against current intent. Set Applied amendment to `none` or the amendment ID and canonical revision, matching the formal validation block's `Validated amendment:`, with separate `Amendment approval:` locator and `Revalidated plan digest:` matching the current passing plan. Use the closeout command for the proof basis and seal procedure. During closeout, use the exact matrix label or exit ID in column one. Record observed implementation evidence, automated and smoke proof (or `N/A - specific reason` for an inapplicable method), `PASS` and ISO date. Convert every requirement matrix row and every mandatory exit gate into proof rows. Every unfenced plan checkbox is mandatory; use ordinary numbered prose for administrative steps performed after the gate. Do not infer a pass from a completed package checkbox. A fenced suspended checkpoint may live under `### Suspended execution` here without changing approved plan text; it never counts as completion proof.

| Requirement/gate | Implemented or no-change evidence | Automated proof | Smoke/manual proof | Result | Date |
|---|---|---|---|---|---|
| {initially empty} | | | | | |
````

For a delivery prerequisite, replace the empty array with exact repository-relative checklist paths. At closeout use `Tested inputs: {"paths":["src/file","tests/file"],"deleted":[]}` with the actual checked files and planned removals. Keep the files exact even if the approved checks run repository-wide. Use the closeout command to bind the evidence to its tested scope and validated plan.
