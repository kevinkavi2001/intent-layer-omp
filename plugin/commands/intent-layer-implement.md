---
description: Implement one explicitly authorized and formally validated phase with bounded traceability, tests, integration, and proof without mutating approved intent.
argument-hint: "<phase>"
---

Phase implementation: $ARGUMENTS

Use this command's marketplace skill as the router. Resolve its attributed catalog name or file, including the plugin-qualified alias when another skill has the same name. Follow this command; load only reference sections needed for the current step. This command authorizes implementation of the named phase only; it does not authorize specification amendment or the next phase.

1. Use the current injected root map; reread it only if missing, from another repository, or potentially changed. Load targeted context: `PROGRESS.md`, active `CURRENT_TASK.md`, requested phase or follow-up checklist, applicable roadmap entry when present, affected decisions/scenarios/glossary/rules, applicable mutable design source, and nearest local `AGENTS.md`.
2. Enforce the formal readiness gate before any product-code edit.
   - Follow `references/script-execution.md`; run `phase-plan-state.mjs <absolute-phase-checklist> --repository <absolute-repository> --check`.
   - Require `PASS` or `PASS_WITH_WARNINGS`, a matching normalized plan digest, no unresolved blocking findings, and still-current specification/repository evidence bases.
   - Revalidate when canonical scope/version, source structure, contracts, paths, symbols, dependencies, ownership, commands, or plan content changed materially outside an approved transition. Follow `Baseline versus remaining assumptions` in `references/phase-plan-validation.md`: planned renames/deletions preserve pre-change evidence; record observed transitions and verify remaining assumptions. A commit hash change alone is not a blocker.
   - A failed, missing, or stale gate blocks implementation. Return the exact next action; do not silently self-validate and continue in the same command.
3. Verify implementation entry conditions, complete matrix closure, work packages, ownership, validation commands, smoke scenario, and exit criteria. Every in-scope matrix row must map to work or an evidence-backed no-change disposition; every work package must cite rows. In modular mode, every canonical source must include a declared module ID or path plus exact heading or requirement IDs.
4. Before starting each work package, use that package's exact canonical source and `Required closure` text; reuse already-read ranges with the same revision/hash while visible, and read any missing or changed sections; do not rely on the matrix summary, a prior model summary, or memory. Compare its pre-change `Current repository evidence` and recorded approved transitions with current source/configuration and focused capability-routed evidence. Verify assumptions still needed by this package. Unexpected drift blocks affected work and requires revalidation; approved implementation progress alone does not.
5. Overwrite checkpoint using all 11 canonical fields in order: Status, Phase, Work package, Current step, Goal, Scope and non-goals, Working files, Decisions made, Validation completed, Blockers, and Next exact action. Keep under 100 lines.
6. Own integration centrally.
   - Main retains phase interpretation, shared schemas/interfaces/migrations, dependency order, central manifests/registries, integration, and final validation.
   - Complete shared prerequisites before dependent waves.
   - Keep sequential or tightly coupled work inline.
7. Delegate only when at least two work packages are genuinely independent.
   - Follow `/intent-layer-omp:delegate-task` using the advertised task schema and verified plugin builder.
   - Give each builder only the matrix rows and exact canonical closure relevant to its package, plus settled contracts and disjoint target ownership. Do not pass the full specification, full matrix, or unrelated packages.
   - Children inspect named sources and current targets, self-review and report assigned proof. The parent runs deferred checks after the wave.
8. Integrate each wave before dependents. Send corrections to the same child using the available peer-messaging mechanism from `/intent-layer-omp:delegate-task` while context remains; centralize conflicts and shared-file edits.
9. Implement phase tests. Each matrix row must identify observable verification. Tests defend behavior, boundary, invariant, transition, precedence, migration, compatibility, or plausible failure; do not add tests for plumbing/source text/incidental defaults.
   - Read `references/progressive-debugging.md` only when a failure's cause is uncertain, the first evidence-backed fix fails, or the same normalized failure class occurs twice. Direct failures follow the shortest reproduce-fix-verify path without a hypothesis quota.
10. Review proportionally after integration.
    - Every child self-reviews.
    - General reviewer for integrated public-contract, lifecycle, architecture, multi-file, or high-blast-radius risk.
    - Security reviewer for auth, authorization, secrets, crypto, sensitive storage, permissions, trust boundaries, provider access, or destructive data.
    - No reviewer fan-out for trivial edits.
11. Verify the integrated phase: run focused checks during work, the required project/phase automated gate, the real user/operator smoke flow and required failure/recovery path, regression surfaces, and every exit criterion from observed evidence. Follow `references/phased-delivery.md` for conditional runtime observation and the core repeated-failure guard; do not duplicate either procedure in the phase checklist.
12. Apply the specification impact gate before making any unexpected change and again after integration.
    - The agent—not the user—must decide and report `NO_AMENDMENT`, `AMENDMENT_REQUIRED`, or `NEEDS_PRODUCT_DECISION` under `references/spec-impact-gate.md`.
    - For clear `NO_AMENDMENT`, continue without interrupting the user: fix a code defect to approved behavior, implement a harmless internal choice, update an established cosmetic design owner when authorized, or repair a stale derived owner as applicable.
    - For `AMENDMENT_REQUIRED`, stop only affected work and produce the complete Spec Impact Notice with a stable `AMEND-<id>` and affected canonical locators. Do not draft or apply the canonical diff, ask for amendment approval, load Kavash, or edit canonical intent in this command. Route the user to `/intent-layer-omp:intent-layer-amend AMEND-<id>`.
    - For `NEEDS_PRODUCT_DECISION`, state the recommended product outcome and likely amendment consequence, then ask one concrete product question. Never ask the user to decide whether a spec amendment is needed.
    - Never edit the approved unified specification or any file in an approved modular set during this command.
13. Update evidence, not history noise. After validation, edit the phase checklist only through digest-safe channels: checkbox state, existing `- Evidence:` values, and rows in the `Completion evidence` table. A matrix disposition or any other plan-bearing field change is a material reclassification: stop, return the plan to validation, and require a fresh explicit implementation invocation after it passes. Never self-validate and continue in this command. Update only material current snapshot in `PROGRESS.md`; do not copy the checklist or validation verdict. Update decisions/scenarios/rules/glossary/roadmap/design owner only if their owned fact changed and the specification still permits it. Keep checkpoint current until all authorized implementation/proof possible in-session is complete.
14. If every exit criterion has fresh evidence, follow closeout steps, including the active `--closeout` proof gate before marking completed and the archive check afterward. Convert every matrix row into requirement-level proof records before resetting checkpoint. Closeout also permits a short archive note inside `Completion evidence`, which is excluded from the digest; never use that section to alter planned requirements. If required manual/external proof remains, leave phase explicitly incomplete with exact blocker and next action; `/intent-layer-omp:intent-layer-closeout` completes later.
15. Report changed files, focused/integrated tests, smoke observation, requirement-row and exit-criteria state, concerns, and approved deferrals. Do not begin the next phase.
