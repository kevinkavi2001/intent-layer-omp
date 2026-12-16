---
description: Recover exact repository intent and execution state after interruption, compaction, handoff, or unclear workspace state without loading all documentation.
argument-hint: "[task]"
---

Recovery context: $ARGUMENTS

Use this command's marketplace skill as the router. Resolve its attributed catalog name or file, including the plugin-qualified alias when another skill has the same name. Follow this command; load only reference sections needed for the current step. This is recovery, not routine startup.

For source freshness, follow `Baseline versus remaining assumptions` in `references/phase-plan-validation.md`: approved transitions are progress; unexpected drift or changed plan text requires revalidation.

For a read-only request, report drift and the next action without any writes, including progress, checkpoints, checklists and generated files. After a partial write, compare the actual diff and each affected owner with the authorized change before retrying. Resume only missing authorized steps. Restrict verification to non-writing checks for a read-only request.

1. Confirm process working directory/worktree is intended repository. Ignore hardcoded paths in old notes.
2. Reuse fresh injected root instructions for this repository. Read `.omp/AGENTS.md` if those instructions are absent, belong to a different repository, or may have changed. Then read current `docs/PROGRESS.md` or the established status owner.
3. Read `docs/CURRENT_TASK.md` only when active. Match its delivery, goal and scope to the latest user request and recover the original implementation authorization before resuming edits. Verify every named file/symbol and next action against current workspace before trusting it. For task switching, suspended work or a large active plan, use only the applicable section of `references/execution-continuity.md`; a read-only request never resumes unrelated edits.
4. Inspect working-tree/repository state with available project tools. Preserve user changes; never discard/overwrite unexpected work.
5. Read the applicable ancestor `AGENTS.md` lineage, including the nearest node for affected area.
6. Load one targeted truth source at a time:
   - Approved behavior: resolve `specificationRoot`; use an optional index and exact heading range in unified mode, the exact relevant `specificationFiles` owners and sections in explicit mode, or the root registry and exact declared module heading/requirement IDs in modular mode.
   - Phase execution: active checklist's global guardrails, validation state, current package/rows, unmet dependencies and unresolved gates; inspect headings first and omit completed-package detail unless consequential.
   - Sequence: relevant `ROADMAP.md` phase.
   - Rationale: matching `DECISIONS.md` entry.
   - Verification: affected `SCENARIOS.md` flow.
   - Stable guardrail: affected `docs/RULES.md` section.
   - Term: matching `GLOSSARY.md` entry.
   Do not load complete docs set or history archive.
7. Route current-code questions through `references/evidence-routing.md` when available: source/configuration for present facts, focused tests/runtime proof, native LSP, exact search, and configured repository-wide graph intelligence as supporting evidence; configured durable memory is historical evidence only and never authority over repository owners.
8. When a phase is active, follow `references/script-execution.md`; run `phase-plan-state.mjs <absolute-phase-checklist> --repository <absolute-repository>` for formal validation status/digest consistency. The agent must separately inspect the named specification/repository evidence bases and compare them with current reality; the helper does not perform that comparison. Only a materially stale open plan needs revalidation. For completed work follow `Changes after closeout` in `references/phased-delivery.md`. Recover the chosen follow-up ID, amended scope and last proven package. For an interrupted amendment, retrieve the exact approved diff and workflow, the user's matching approval, and unchanged preimages from the session or authorized review record. An ID or summary alone cannot authorize writes. Follow the amendment command on a partial application. Run the smallest other check that resolves uncertain execution state. Do not claim old validation remains fresh.
9. Only for authorized updates, apply the delivery identity guard in `references/execution-continuity.md` before reconciling progress or checkpoint:
   - If task is active and valid, overwrite stale fields with exact current state and next action.
   - If completed/abandoned, reset to idle and update progress only if material status changed.
   - If code/specification conflict exists, preserve every immutable canonical file and apply the specification impact gate. The agent decides `NO_AMENDMENT`, `AMENDMENT_REQUIRED`, or `NEEDS_PRODUCT_DECISION`; route amendment work to `/intent-layer-omp:intent-layer-amend` and never ask the user to classify documentation treatment.
10. Report recovered phase/task, verified next action, observed workspace state, validation run, and blockers. Continue requested work when safe; do not stop merely at recovery summary.
