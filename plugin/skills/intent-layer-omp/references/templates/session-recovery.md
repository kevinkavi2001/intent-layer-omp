# `docs/SESSION_START.md`

````markdown
# Session Recovery

For a read-only request, report drift and the next action without any writes, including progress, checkpoints, checklists and generated files. After a partial write, compare the actual diff and each affected owner with the authorized change before retrying. Resume only missing authorized steps.

Use after interruption, compaction, handoff, or unclear repository state. Routine tasks follow `.omp/AGENTS.md`.

## Recovery sequence

1. Confirm process working directory is intended repository/worktree. Ignore absolute clone paths in old notes.
2. Read `PROGRESS.md` for current phase, focus, blocker, and validation baseline.
3. Read `CURRENT_TASK.md`. If active, match its delivery/goal/scope to the latest request, recover original authorization and verify named files before resuming. Read-only requests never resume unrelated edits. Before a task switch, preserve its checkpoint in the open checklist's `Completion evidence` under `Suspended execution`, and retain only a progress pointer until that task is requested again.
4. Inspect current working-tree/repository state with available tools.
5. Read the applicable ancestor `AGENTS.md` lineage, including the nearest node.
6. Load one targeted owner:
   - Approved behavior: resolve `{specification-root}`; use optional `SPEC_INDEX.md` and an exact heading range in unified mode, the exact relevant `specificationFiles` owners and sections in explicit mode, or the root registry and exact declared module heading/requirement IDs in modular mode.
   - Phase sequence: relevant `ROADMAP.md` phase.
   - Durable rationale: search `DECISIONS.md`.
   - Verification flow: affected `SCENARIOS.md` scenario.
   - Engineering guardrail: relevant `RULES.md` section.
7. Route current-code questions by capability: current source/configuration for present facts, repository-wide code graph intelligence for structural relationships, native LSP for point-level language facts, and exact search for literals/stale wording. Use configured durable memory only for historical rationale.
8. For an active phase, inspect checklist headings and read global guardrails, validation, current package/rows, unmet dependencies and unresolved gates. Omit completed-package detail unless needed. Run smallest relevant validation before trusting uncertain checkpoint.

## Long-session checkpoint

Save the checkpoint at the boundaries in the installed skill at `skill://{verified-intent-layer-skill-name}/references/execution-continuity.md`. Use these fields:

```text
Status: active
Phase:
Work package:
Current step:
Goal:
Scope and non-goals:
Working files:
Decisions made:
Validation completed:
Blockers:
Next exact action:
```

## Before completion

- Re-read changed source and active checkpoint.
- Run targeted validation, then required phase/full gate.
- Search exact superseded wording.
- Update only changed canonical owners.
- Reset `CURRENT_TASK.md` to idle only for the completed active task. Keep suspended-task pointers; do not automatically resume them.
````
