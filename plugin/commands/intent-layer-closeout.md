---
description: Close one implemented phase against fresh automated and real smoke evidence, freeze its checklist, and update only current delivery owners.
argument-hint: "<phase>"
---

Phase closeout: $ARGUMENTS

Use this command's marketplace skill as the router. Resolve its attributed catalog name or file, including the plugin-qualified alias when another skill has the same name. Follow this command; load only reference sections needed for the current step. This command verifies and closes one phase; it does not implement next phase or amend approved spec.

For source freshness, follow `Baseline versus remaining assumptions` in `references/phase-plan-validation.md`: approved transitions are progress; unexpected drift or changed plan text requires revalidation.

1. Resolve named phase from argument, `PROGRESS.md`, or active checklist. If this phase or follow-up already closed, report the existing archive and stop. Use the current injected root map; reread only if missing, from another repository, or potentially changed. Read current status/checkpoint, phase checklist, exact unified or modular specification ranges and applicable exit criteria from the roadmap when present, related decisions/scenarios/rules, the applicable ancestor `AGENTS.md` lineage, and changed source/tests/configuration.
2. Follow `references/script-execution.md`; run `phase-plan-state.mjs <absolute-phase-checklist> --repository <absolute-repository> --check`. Require the validated normalized plan to remain current; if material plan content or its specification/repository evidence basis is stale, revalidate before closeout. Verify every requirement matrix row has an implemented or evidence-backed no-change disposition and every work package has implementation and observable acceptance evidence. An orphan row, unchecked item, stale command output, unresolved blocker, missing cross-cutting obligation, or unapproved deferral means incomplete.
3. Run required fresh automated proof:
   - focused regression checks where still relevant;
   - type/static/lint checks required by project;
   - full phase/project test gate;
   - production build/package/migration validation when applicable.
4. Exercise required real user/operator smoke scenario, including failure/recovery path and named regression surfaces. Follow `references/phased-delivery.md` for conditional runtime observation and the core repeated-failure guard; do not duplicate either procedure in the phase checklist. If user/manual/external access is required and unavailable, leave exact blocker; do not infer pass.
   - Read `references/progressive-debugging.md` only when a failure's cause is uncertain, the first evidence-backed fix fails, or the same normalized failure class occurs twice.
5. Review security, privacy, accessibility, UX states, observability, failure handling, migration, compatibility, data preservation, rollback/recovery, and documentation obligations marked applicable.
6. Resolve deferrals only when explicitly approved with owner, reason, consequence, and future trigger. Never relabel unfinished required work as follow-up.
7. Run the specification impact gate as a closeout backstop over the integrated diff and evidence.
   - The agent—not the user—must decide and report `NO_AMENDMENT`, `AMENDMENT_REQUIRED`, or `NEEDS_PRODUCT_DECISION` under `references/spec-impact-gate.md`.
   - Confirm the configured unified file or every file in the approved modular set was not changed for progress, implementation discoveries, or closeout evidence.
   - An unresolved or missing verdict blocks closeout. For `AMENDMENT_REQUIRED`, produce the Spec Impact Notice, stop affected closeout, and route `/intent-layer-omp:intent-layer-amend AMEND-<id>`. For `NEEDS_PRODUCT_DECISION`, recommend an outcome and ask one product question, never an amendment-classification question.
   - If a separate authorized amendment occurred, require the affected phase plan to have been reconciled and formally revalidated against the amended canonical version before closeout.
8. Convert every requirement matrix row into one or more completion-proof records. For each requirement/constraint, record implemented or no-change evidence, automated proof, smoke/manual proof when applicable, result, and date. Record gate proof separately. A package checkbox or passing full suite alone is not requirement closure. Mark checklist items only from observed proof, then add a short archive note inside `Completion evidence` that the completed checklist is historical regression evidence and does not own current status.
   After filling the proof table and checking proven work packages and exit criteria, run `phase-plan-state.mjs <checklist> --repository <repository> --closeout` while still active. Resolve missing proof before changing lifecycle. Set `Phase lifecycle: completed` and `Evidence revision: <immutable Git commit>` inside `Completion evidence`. Immediately after proof, run the attributed helper `context-freshness.mjs <repository> <candidate-commit> <tested-relative-path> [...]` over the complete relevant source, config, test and migration inputs, listing ordinary tested paths directly. For removals add `--baseline <pre-change-commit>` and one `--deleted <path>` per removed input. Record the verified commit and scope only if contents match; if none is available, report historical verification as unavailable. Never invent a revision or make an unauthorized commit.
   Verify the frozen checklist with `--archive --check` before clearing delivery state. Report historical gaps in older archives without rewriting them.
9. Update `PROGRESS.md` with current phase state, fresh gate evidence, remaining blocker, and next safe focus. Move old chronology to history if needed; do not copy checklist.
10. Update only other owners whose fact changed: durable decisions, accepted scenarios, roadmap sequence, glossary, detailed rules, or optional index. A modular index remains derived and must not replace the root registry. Do not broadly synchronize docs.
11. Reset `CURRENT_TASK.md` to idle only when it belongs to this closed delivery and its currently authorized work is complete. Preserve other active checkpoints and suspended-task pointers; do not resume them automatically.
12. Following `references/script-execution.md`, run `validate-context.mjs <absolute-repository> --strict` if context/docs structure changed; exact-search stale phase/status/path wording.
13. Report closeout verdict, automated proof, smoke observation, exit-criterion result, deferrals/blockers, and owners changed. Do not create or start next phase without user request.
