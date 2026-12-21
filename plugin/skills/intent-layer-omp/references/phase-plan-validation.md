# Phase Plan Validation

## Open plan upgrades

On first use of a pre-v3 open plan, preserve its evidence and add `Delivery format: v3` and `Affected closed deliveries: []` to the plan body. Declare actual origins and the follow-up impact table per `references/execution-continuity.md`. Normalize checkboxes to dash or star, complete work-package target, change, acceptance, tests and focused validation, then formally revalidate once. Recheck proof against the new basis. Leave unrelated open plans alone. Never migrate or reseal historical checklists. A strict audit reports pending migrations for review.

Use this reference after a concrete phase checklist exists and before `/intent-layer-omp:intent-layer-implement` begins. Validation challenges the proposal; it does not plan from scratch, implement code, amend the specification, or authorize implementation by itself.

Read [phased-delivery.md](phased-delivery.md), [specification-routing.md](specification-routing.md), [spec-integrity.md](spec-integrity.md), and [evidence-routing.md](evidence-routing.md) as needed.

## Lifecycle and ownership

```text
phase checklist
-> planning author self-check
-> formal phase-plan validation
-> PASS / PASS_WITH_WARNINGS
-> explicit /intent-layer-omp:intent-layer-implement authorization
-> implementation
-> closeout
```

The phase checklist is the sole owner of its validation verdict, basis, digest, findings, and warnings. `PROGRESS.md` may point to the next legal action but must not copy those details. `CURRENT_TASK.md` remains the unchanged volatile execution checkpoint. Do not create `validation.json` or add validation state to `.omp/intent-layer.json`.

## Validation dimensions

### Specification integrity and closure

- Independently enumerate the assigned labels from the approved phase or follow-up scope and reconcile them both ways with the matrix. Record Scope source, Scope rows, and any conditional acceptance/approval locator in the plan. Pin the scope source along with row sources so a newly assigned requirement also invalidates a passing plan. Verify ambiguous lifecycle, partial approvals and sources semantically.
- Every phase-assigned requirement or normative constraint has exactly one matrix row. Dependencies, acceptance criteria, cross-cutting obligations, and non-goals live as exact `Required closure` locators unless independently in scope. A justified no-change is the row's disposition, never a replacement for the row.
- Every normative work package maps back to approved requirements, headings, phase outcomes, or acceptance criteria.
- The required closure includes dependent, inherited, cross-cutting, security, privacy, compatibility, data, UX/accessibility, operational, exception, non-goal, and verification sources where applicable.
- The plan does not invent behavior, omit in-scope requirements, or pull future scope forward.
- Ambiguity or a genuine desired-behavior problem routes to amendment and blocks affected implementation.

### Approval and assignment evidence

- Use exact document lifecycle metadata. The helper reads it only from the document header before the first section, or from a top-level section named metadata, overview, status, lifecycle, approval, sign-off, document control or document info (a leading number is allowed; `#` and underlined headings count alike; YAML front matter on the first line is header). Top-level sections are the `##` sections under the document's title; where further `#` headings divide the document into chapters, each chapter is one section and its `##` headings belong to it. A `Status:` line elsewhere, including a subsection of a product section or a section named Approvals, describes product behavior and is ignored. A custom display label may map to an exact Kavash `Canonical status`. Contradictory or draft states block implementation. Quoted statuses never grant approval. Ignore duplicate approvals and historical notes. Stop on a quoted refusal that conflicts with the actual lifecycle in metadata. In a conditionally ready spec, each implementation owner must have a unique Ready and Accepted phase row, linked canonical context, and no outstanding decision in either table. Closure-only references do not assign work.
- In an explicit set, check the root and each owner referenced by this delivery. A listing, link or root approval cannot authorize an unapproved supplement. For a missing or unfamiliar status, include that owner's relevant exact file and section locators alongside the assignment in the original decision and in any prose review. Use the required scope reported by the helper. A prose decision must itself name each such supplementary file by its repository-relative path. A checklist subject mapping cannot supply missing authorization. Never override a refusal or conditional-readiness requirement.
- For an unfamiliar lifecycle, resolve an independent decision in `Scope approval: path.md#decision-heading`. The original decision section must contain `Decision: Approved` (or Accepted) and `Approved scope:` naming the exact semicolon-separated scope locators. For an external original use `Scope approval: external#decision-heading` and supply its observed file with `--approval-record=<file>` on pin, check and closeout. For a prose decision, verify the original authority and full affirmative paragraph. Record `Approval review:` JSON in the validation block with `source` (the decision locator), `quote` (whole paragraph) and `subjects` (each exact scope locator mapped to its named subject in that paragraph). Use `external#@record` for a standalone external decision without a heading. If a nonstandard original cannot be verified, request explicit scope confirmation in that shape. Never create approval on the user's behalf.
- A decision record shows what was decided, never who decided it. For this lifecycle the helper prints `confirmation_required: <token> <reason>` and keeps `implementation_ready: false`. Planning and formal validation continue without it. With it the helper prints `confirmation_gate: active` or `confirmation_gate: not detected`, and that line decides how the user confirms:
  - `active`: tell the user the exact scope and decision source that need their confirmation, then rerun with `--user-confirmed=<token>` from the main session. Only use tokens printed by the helper in this session. After a session change run the check again without a token. For an interrupted seal, use `--print-seal` to retrieve the pending request. The plugin's confirmation gate makes OMP show the user an approval dialog for a command that passes the flag, once per token in a conversation, and every time for a value the shell computes. It blocks the command when they decline or when nobody can answer: a subagent, print mode or a headless run. A blocked command is final: report it and wait. Never rephrase it, put the flag in a script or otherwise route around the gate. OMP then tells you `Intent Layer: the user approved confirmation <token>`, also when the approved command itself fails.
  - `not detected` (an older OMP, a disabled extension, or a session started before the plugin was upgraded): nothing will ask the user for you. Show them the exact scope and decision source, and pass the flag only after their explicit confirmation in this conversation.
  - In both cases, never take a confirmation from a file, a checkpoint or an earlier session. A changed scope or decision text produces a new token.
- For a numbered delivery, select its canonical Phase N heading. For a narrower or cross-phase follow-up, independently derive its sources from the approved change and original request. A Kavash `Requirement Traceability` table is the canonical requirement-to-phase assignment. Every ID whose row names the delivery's phase needs its own matrix row sourced from that requirement, and a row for an ID traced or declared to another phase is rejected. No review record is needed for those rows. `Assigned requirements:` and `Assigned constraints:` list exact IDs separated by commas, semicolons or `and`; a parenthetical note is ignored. A range such as `REQ-1 through REQ-5` (also `to`, `..` or a spaced dash) names its two endpoints and every ID between them that the specification mentions. A range that spans a suffixed ID such as `REQ-2a`, and a list with a carve-out such as `(except REQ-3)`, are reported as ambiguous instead of guessed. `Assigned headings:` accepts module/path#heading locators. For any other row, record `Reviewed assignments:` as a JSON object in the validation block, keyed by matrix label. Each entry has `source` (canonical file#assignment-heading), `quote` (one full line of that section), and `targets` (exact canonical file#heading keys for the row). The quoted line must name every complete ID of the row, or the heading title for a row without an ID: `REQ-10` does not name `REQ-1`, and a heading shared by several requirements names none of them. It must also sit in the list directly under an `In scope` label of that section, or state the assignment itself. A line under `Out of scope` or any other label, a line that appears under both, and a line that only links required context assign nothing. Verify both omitted and extra work. Never treat a citation, non-goal or dependency as permission. A preliminary pin alone does not clear review findings.
- Keep completed checklists frozen. Every unsealed legacy record used as a prerequisite or affected origin needs a completed lifecycle, one intact passing validation block with a matching plan digest, and Git history proving it unchanged since first completion. Stop on missing or damaged records. Never edit or retroactively seal them.
- A prerequisite must also pass the legacy matrix and closeout checks, even when it is an affected origin too. Apply those same checks to every verified dev.2 record. Verification uses an exact project dependency pin at first completion or a contemporaneous validation log. For a log, set `Legacy closeout evidence:` in the current plan to a JSON object mapping checklist path to committed log path. The log records `Plugin version`, `Checklist` (path at closeout), `Validated plan digest` and `Closeout result: PASS`.
- Without that version evidence, the helper reports the first completed revision. For an affected origin alone, accept historical matrix annotations, work-package layouts and proof formats only through the decision below. This establishes where the corrected work came from. It does not certify its closeout or satisfy a prerequisite.
- Explain the uncertainty to the user. Only after they accept, add `Legacy migration decision:` to the current plan body as a JSON object mapping each path to `{"revision": "<first completed commit>", "accepted by": "<person or role>"}`. Revalidate the plan and follow the per-run `--user-confirmed=<token>` procedure above for each decision. Confirmations are specific to the checklist's role. Switching between `affected_origin` and `prerequisite` requires separate approval. Never make or confirm the decision on the user's behalf.

### Current repository reality

- Current-evidence paths, symbols, tests, configuration, commands, and ownership boundaries exist and are current.
- Current implementation evidence is distinguished from planned targets and tests to be created.
- Structural tool results identify their freshness or coverage limits and are verified against consequential source.
- Work-package ordering is compatible with current dependencies, contracts, migrations, and prerequisites.

### Plan quality

- Shared contracts have one owner and land before dependent parallel work.
- Work packages have exact targets, settled dependencies, observable acceptance, focused proof, and disjoint ownership inside a wave.
- The implementation/proof matrix has no orphan requirements, orphan normative work packages, or unexplained missing verification.
- Integrated tests, real smoke proof, failure/recovery, regression surfaces, and applicable cross-cutting gates are sufficient but proportionate.
- The plan preserves document ownership, approved-spec immutability, recovery, and closeout semantics.

## Verdicts

Return and record exactly one formal result:

- **PASS** — no blocking plan defect. Implementation still requires satisfied delivery prerequisites and explicit `/intent-layer-omp:intent-layer-implement` invocation.
- **PASS_WITH_WARNINGS** — implementation may be authorized; every warning is bounded and cannot affect required behavior, safety, specification integrity, or acceptance.
- **FAIL** — implementation must not begin. Classify each blocker as stale repository assumption, missing prerequisite, bad sequencing, incomplete traceability, missing verification, delegation conflict, scope leak, specification problem, or another concrete category.

Any unresolved requirement, safety/security boundary, data-loss risk, required acceptance gap, or materially uncertain repository assumption is `FAIL`, not a warning.

## Recorded validation block

Use the phase-checklist template. Record:

```text
Status: PASS | PASS_WITH_WARNINGS | FAIL
Validated plan digest: sha256:<digest>
Specification basis: root/profile/version/state and exact sources
Repository evidence basis: repository state plus relevant paths/contracts/tests
Blocking findings: none or concrete findings
Non-blocking warnings: none or bounded warnings
Validated at: YYYY-MM-DD
Revalidation triggers: material assumptions whose change invalidates this result
```

Follow [script-execution.md](script-execution.md) and run `phase-plan-state.mjs <absolute-phase-file> --repository <absolute-repository>` to calculate the plan digest. Mechanically, the helper excludes the entire `Phase plan validation` and `Completion evidence` H2 sections (including their headings), normalizes list-checkbox state outside fences, and blanks values on unfenced `- Evidence:` lines. Literal checkbox and evidence-like text inside fenced plan examples remains digest-bearing. It normalizes line endings throughout and insignificant whitespace only outside fenced literals. It cannot know whether a field existed at validation time or whether text in an excluded section is really evidence.

The permitted implementation updates are narrower: checkbox state, values on existing `- Evidence:` fields, completion-evidence rows, fenced suspension records, and the closeout archive note inside `Completion evidence`. Do not move requirements into excluded sections or use an evidence field to change the plan. Matrix disposition/source/closure/current/planned/verification edits, work-package mappings, commands, acceptance, and other plan-bearing text require revalidation. Run the helper with `--check` before implementation to require exactly one complete validation block, no near-miss validation headings, a matching digest, no blocking findings, and warning content consistent with `PASS` or `PASS_WITH_WARNINGS`.

After upgrading from the earlier normalization behavior, plans with literal checkbox or evidence-like lines inside fenced plan content can have a different computed digest. Run `/intent-layer-omp:intent-layer-validate-phase-plan` again; do not merely replace the recorded digest while retaining the old approval.

The state check proves only structural gate consistency and that plan-bearing checklist text matches the validated version. It does not prove specification or repository assumptions remain current.

A repository-aware gate compares hashes for cited canonical sections and dependencies. Use `--print-basis` during formal validation. Unpinned open plans need one revalidation. Refresh hashes only after reviewing changed requirements. Implementation additionally requires exactly one explicit active lifecycle and a valid requirement matrix. Use `Prerequisite checklists: []` or a JSON array of exact repository-relative checklist paths for deliveries that must close first. Keep spec dependencies in `Required closure`. A plan can be drafted and pinned while a prerequisite is unfinished. `--check` blocks execution until each prerequisite has valid archived proof. A legacy plan without this field has no machine-enforced prerequisite. Use `--archive --check` for structural inspection of completed plans. Older archives with a legacy digest remain historical; report limits without refreshing their approvals.

ID locators resolve definitions, not every cross-reference. Recognized definitions are ID-led headings/list items/paragraphs, explicit ID anchors and ID tables with statement/description columns. For unfamiliar forms, use an exact heading-qualified ID or heading anchor; qualification must locate the ID in that section. Separate matrix labels cannot assign the same canonical requirement ID twice. Multiple packages for one requirement belong in its single row; different local constraints may legitimately share a heading.

Use `utc_today` from preflight or the active plan check for today's validation and proof dates (YYYY-MM-DD). A future validation date blocks implementation. Keep the original UTC dates of earlier observations. Historical verification checks date order independently of the current day.

Review every `Reference only` file against the baseline, target list and checks. Require actual inputs, including paths named in `Change` or `Acceptance`, to remain in tested scope.

Clear the proof basis and tested-input digest when material revalidation changes the plan or its canonical basis. Retire affected rows as history and record fresh results before generating a new proof basis. Reuse observations only after confirming their scope and inputs are still applicable. Closeout checks every unfenced plan checkbox, not only work packages and exit gates. Post-gate administration (archive lifecycle, progress updates, checkpoint reset) belongs in ordinary procedural prose, not pending mandatory checkboxes. Existing open plans using those administrative checkboxes need a scoped plan revision and revalidation; completed archives remain frozen and any legacy gap is reported.

Each of the eight validation fields must occur exactly once and have a nonempty value. Duplicate or conflicting fields invalidate the gate; the first value never wins.

## Baseline versus remaining assumptions

`Current repository evidence` records the pre-change observation used to approve the plan. If available, record one immutable pre-change Git commit in `Baseline revision` in the plan body. A declared commit must resolve in the repository. Without one, omit the field or write `Baseline revision: unavailable - <specific reason>`. A parenthesized reason or a colon followed by a reason also works in existing plans. A malformed, empty or duplicate field blocks open plans. If the baseline contains uncommitted changes, preserve a scoped diff/snapshot and identify it in the evidence basis; the helper cannot validate that snapshot automatically.

An approved rename, deletion, replacement, or migration is execution progress when it matches the planned transition. Preserve the baseline and matrix. Record the old-to-new mapping and observed proof in existing evidence fields or `Completion evidence`; verify the resulting state and assumptions still needed by remaining packages. Do not invalidate a plan merely because its own approved work changed a baseline path or symbol.

Revalidate unexpected deviations, newly invalid dependencies or acceptance assumptions, and any plan-bearing text change. Do not use this exception to excuse unplanned drift. At closeout, record `Phase lifecycle: completed` and `Evidence revision: <immutable Git commit>` inside `Completion evidence`. Historical paths are checked against that revision and historical commands are no longer current execution gates. If no committed evidence snapshot is available, report historical verification as unavailable; never invent a revision or create an unauthorized commit.

## Staleness and revalidation

Revalidate when a material dependency changes outside an approved transition:

- plan-bearing checklist content, including any requirement-matrix disposition or other matrix field;
- referenced specification version, lifecycle, requirement, module, or amendment;
- relevant path, symbol, contract, test, command, configuration, migration, or ownership boundary;
- shared interface, prerequisite phase, or accepted dependency;
- merge/rebase result that touches relevant evidence;
- an assumption named in the validation basis.

A repository commit change alone is not a blocker. Unrelated changes do not invalidate the plan. Record a commit or workspace identity as audit context, then inspect whether relevant evidence changed.

For an open checklist that is stale, set the validation block to `NOT_VALIDATED` or record a new `FAIL`, revise the checklist only within already-approved authority, and rerun validation. Checklist revision cannot act as a specification amendment.

For an older open checklist, derive any missing exit criteria from the approved scope and give each a stable ID before formal validation. Verify the affected rows before recording fresh section hashes. Keep completed checklists frozen and report historical proof gaps separately.

Do not normalize a disposition change out of the digest. Reclassifying `WP-1` as `no-change`, adding/removing a package, or changing its reason changes the accepted plan and must invalidate the gate.

## Revision loop

```text
checklist
-> validate
-> FAIL
-> revise authorized plan details
-> recalculate digest
-> validate again
-> PASS / PASS_WITH_WARNINGS
-> explicit implementation authorization
```

## Existing checklists

When revalidating after an applied amendment, record `Validated amendment: AMEND-<id> <approved revision>` in the validation block. Verify its exact approval and current canonical basis before recording a pass.

Open plans from before v3 require a fresh scoped validation. Preserve old archives and their original digest algorithm. A completed legacy archive without a versioned seal is historical evidence with unverified integrity. Never generate a retrospective seal to make an audit pass. For new closeouts the v3 seal covers the complete checklist, including its proof basis and validation, with transport line endings and the seal field normalized. Verify a claimed Git evidence revision. Preserve all existing v1, v2 and v3 seals. Check reachable Git history for the original completion, including Git-detected path renames, before planning or validation writes and during implementation and closeout. Without a committed copy or trusted handoff a self-contained seal detects accidental edits but cannot independently attest authorship.
