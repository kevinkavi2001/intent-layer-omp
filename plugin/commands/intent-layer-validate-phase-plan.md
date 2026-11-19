---
description: Formally validate one phase checklist against requirement closure and current repository reality without implementing it.
argument-hint: "<phase>"
---

Phase-plan validation: $ARGUMENTS

Use this command's marketplace skill as the router. Resolve its attributed catalog name or file, including the plugin-qualified alias when another skill has the same name. Follow this command; load only reference sections needed for the current step. This command validates readiness only. It does not authorize implementation, amend canonical intent, or edit product code.

1. Resolve one concrete phase checklist, its configured specification root/profile, applicable roadmap entry if present, related canonical sources, repository instructions, and the current source/tests/configuration named by the plan. Reject an ambiguous or missing phase file. Apply the same gate to a named follow-up. Inspect lifecycle before writing a verdict. A completed checklist is historical and cannot be revalidated for new implementation.
2. Follow `references/script-execution.md` and run `phase-plan-state.mjs <absolute-phase-checklist> --repository <absolute-repository>` to compute the current normalized plan digest. Treat the digest as change detection only, never as semantic proof.
3. Validate canonical scope and required closure.
   - Resolve every in-scope requirement/constraint and all dependencies, acceptance criteria, cross-cutting obligations, and applicable non-goals needed to implement it safely. After checking the current text and dependencies, run the same helper with `--print-basis`. Record its single `Canonical section hashes` line in the validation block. Review changed rows before refreshing their hashes. Put those closure-source locators in that requirement/constraint row's `Required closure`; do not create separate rows for closure sources unless they are independently in-scope requirements or constraints.
   - Require exactly one matrix row for every in-scope requirement/constraint. That row must have an exact canonical locator and a work-package or evidence-backed no-change disposition. No-change is a disposition inside the row, never an alternative to creating the row.
   - Fail on missing closure, orphan matrix rows, invented IDs, duplicated ownership, or a planned target that cannot be traced to canonical scope.
4. Validate current repository reality using `references/evidence-routing.md`.
   - Verify named files, symbols, interfaces, migrations, tests, commands, and ownership against current source/configuration and focused LSP/search/graph evidence.
   - Keep `Current repository evidence` descriptive and separate from `Planned target`; a future file or symbol is not current evidence.
   - Record immutable pre-change `Baseline revision` when available. After partial execution, follow `Baseline versus remaining assumptions` in `references/phase-plan-validation.md`: verify approved transitions and remaining assumptions without rewriting baseline observations merely to match completed work.
   - Fail when stale symbols, nonexistent current paths, outdated contracts, or materially changed repository structure make a work package unsafe or incorrect.
5. Validate execution quality: settled shared contracts, complete dependency order, non-overlapping wave ownership, observable acceptance, focused tests, integrated gates, real smoke and failure/recovery proof, regression surfaces, closeout criteria, and only relevant traceability rows for each delegated package. For follow-ups, challenge the impact record's consumers, stored-data transitions, affected open plans and justified exclusions against current evidence; report tool coverage limits. Fail when a changed or risk-bearing requirement lacks named test evidence, when a required manual/smoke proof is absent, or when a no-test/not-applicable claim lacks a canonical or repository-evidence reason. Every unfenced plan checkbox is mandatory; use ordinary prose for post-gate administrative steps.
6. Record exactly one verdict in the checklist's `Phase plan validation` section:
   - `PASS` when complete and implementation-ready;
   - `PASS_WITH_WARNINGS` when ready with explicit non-blocking cautions;
   - `FAIL` when any blocking finding remains.
   Fill status, validated plan digest, specification basis, repository evidence basis, blocking findings, non-blocking warnings, validation date, and revalidation triggers. The checklist is the sole owner of this result; do not create a parallel validation file or duplicate it into `PROGRESS.md`.
7. After editing the validation block, rerun the same absolute-path command with `--check`. A passing state check confirms one internally consistent validation block and matching normalized plan content; it cannot prove that the specification or repository evidence is semantically current. If status is `FAIL`, run without `--check` and confirm `implementation_ready: false`.
   Each validation field must appear exactly once with a nonempty value; duplicates or conflicting values invalidate the gate.
8. If an approved change made the plan stale, revise and revalidate the affected rows against the existing approval. If canonical intent itself is missing, ambiguous or contradictory, record `FAIL` and route the unresolved decision through the spec impact gate; do not repair the specification here. If the plan alone is deficient, record precise findings so `/intent-layer-omp:intent-layer-phase` can revise it.
9. Report verdict, checklist path, digest state, blocking findings, warnings, and the next legal action. Stop before implementation. A passing validation still requires the user to invoke `/intent-layer-omp:intent-layer-implement` explicitly.
