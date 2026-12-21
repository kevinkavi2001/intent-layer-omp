# Execution Continuity

For a read-only request, report drift and the next action without any writes, including progress, checkpoints, checklists and generated files. After a partial write, compare the actual diff and each affected owner with the authorized change before retrying. Resume only missing authorized steps.

Read only the applicable section when resuming, switching delivery tasks, or recovering a large plan. A checkpoint describes execution state; it is never implementation authorization.

## Match the requested task

Before resuming or overwriting `CURRENT_TASK.md`, compare its delivery ID, goal, scope and next action with the latest user request. A review, question or unrelated request does not authorize resuming its edits. Preserve existing implementation authorization when the original user instruction and named delivery scope are recoverable; do not ask again merely because the session changed. A passing gate or an editable checkpoint alone cannot supply missing authorization.

Use the existing 11-field checkpoint schema. Put the exact checklist path/delivery ID and bounded authorization reference in `Scope and non-goals`; identify the current package in `Work package`. Resolve repository-relative paths in the current worktree. Never follow a checkpoint to an old clone.

## Save state at material boundaries

Update the checkpoint immediately after an integrated work package, a material decision, a verification outcome that changes the next action, or a new blocker. Save it before known handoffs, planned compaction and risky multi-file work. Automatic compaction may occur between tool calls, so recovery depends on the latest recorded boundary.

## Guard delivery state by identity

Before writing either progress or checkpoint, compare the active checklist path or delivery ID in both owners with the delivery authorized by the current request. Resolve both owners in the current worktree. If they disagree, reconcile them from verified phase and authorization evidence before changing active focus. Closing a different delivery can record its completed status in an existing history or milestone section while preserving the unrelated active focus and checkpoint. Recheck both owners immediately before writing. Preserve unexpected changes and verify the transition again.

## Suspend before switching

When the user requests an urgent follow-up while another delivery task is active:

1. Preserve the earlier task's exact 11-field checkpoint in a fenced `text` block under `### Suspended execution` inside that open checklist's `Completion evidence`. Include the original authorization's session/message locator and validated plan digest beside the block. This records suspended execution, not completion proof or a changed plan.
2. Point to the suspended checklist/section from the current progress owner. Do not copy its checkpoint there. Verify the saved record before replacing the active checkpoint. Never write into a completed checklist.
3. Activate the explicitly requested task only after its own authorization and readiness checks. Update active focus and checkpoint for the same delivery while preserving the verified suspension pointer. If interrupted between writes, use the authorized suspension and matching request to reconcile both owners. Preserve both owners during unrelated read-only planning or research.
4. After the interruption is delivered, retain the suspended pointer until that task is requested again. Do not automatically restart it or the next phase.
5. On an authorized resume, verify the suspended files, approval scope, plan gate and remaining assumptions, restore the checkpoint with current facts, mark the suspension record as resumed, and remove its current-progress pointer. Never treat old proof as freshly rerun.

Use an established task record for standalone work without a phase checklist. If no authorized owner can preserve its state, keep the active checkpoint and report the precise switching blocker instead of discarding it. A user request to switch does not authorize destructive loss of earlier state.

Suspension records use the existing checklist as their sole owner. Do not create a second progress system or load every suspended record routinely.

## Bounded plan recovery

After interruption, compaction or handoff, locate the checklist through progress/checkpoint pointers and inspect its headings first. Read global scope guardrails and applicable shared contracts, the validation block, current package, its exact matrix rows/closure, unmet prerequisites and unresolved exit gates. Fetch canonical ranges missing from the current context. Do not routinely reload completed packages and accumulated proof tables.

Initial planning, formal validation, material replanning and final closeout still review complete required coverage. Targeted recovery is not permission to omit a global constraint. Reuse unchanged visible evidence; broaden when dependencies, conflicting state or missing proof require it. Keep checkpoint pointers and a concise next action rather than another copy of the plan.

## Applicable instruction ancestry

For each target, read every applicable ancestor `AGENTS.md` from the effective root down to the target directory, including intermediate semantic nodes. Reuse contents already visible at the same revision. Read only that lineage, not sibling nodes. The nearest node refines inherited guidance; it does not erase parent constraints. Preserve the host/user instruction precedence and explicitly routed provider guidance.

Parents supply the effective root path, relevant ancestor-node paths, applicable skill/rule identifiers and any consequential effective user instruction missing from a child. Preserve those pointers on recovery only while the remaining task depends on them. Fresh workers verify that lineage themselves; automatic context omission or a `<dir-context>` pointer is not proof that those bodies were read.

## Follow-up impact record

In the plan body declare `Affected closed deliveries: []` separately from prerequisite checklists. List each affected origin by repository-relative checklist path. Verify seals and stop on missing or damaged records. For unsealed legacy origins with intact validation and unchanged Git history, follow the evidence and user decision rules in [phase-plan-validation.md](phase-plan-validation.md). A prerequisite always needs its closeout proof, even when listed in both fields. Only where work predates adoption and never had a checklist, use a specific entry such as `"pre-adoption: export module"`. Check its origin against source, tests or history. Never substitute this for an unavailable checklist.

For a non-empty list or any `CHANGE-*` delivery, including changes absorbed into a numbered phase, add this exact H2 and table outside validation and completion. Cite every listed entry verbatim alongside supporting locators in the first evidence cell. Cover all four surfaces. Use `N/A - specific reason` in inapplicable cells. The affected origins and supporting evidence are always required.

```markdown
## Follow-up impact

| Surface | Current evidence | Change or regression check | Delivery disposition |
|---|---|---|---|
| Canonical requirements and affected origins | {verbatim origins and supporting locators} | {approved amendment or defect correction} | {delivery or justified exclusion} |
| Actual consumers and shared contracts | Source, references, config, runtime-loaded callers | Named consumer changes and regression proof | Package or evidence-backed no-change |
| Stored data and external contracts | Format/schema/migration/provider evidence | Compatibility, transition and recovery | Applicable work or specific reason |
| Open delivery plans and future dependencies | Exact plans/roadmap entries and changed assumptions | Revalidate materially affected open plans; inspect future dependencies | Invalidate / preserve with reason |
```

On reuse of an open plan, reconcile this record before assigning work; invalidate only changed assumptions and revalidate the owner before implementation. Focus on affected dependencies, use already-configured graph/LSP/search capabilities, and verify consequential results against source. Record freshness/coverage limits and explicitly resolve plausible missing-consumer risks. The table routes work; it is not a copied code graph or a second requirements specification. Changes to its planned scope require revalidation; observed transitions belong in execution evidence. Preserve completed checklists and existing phase numbers.
