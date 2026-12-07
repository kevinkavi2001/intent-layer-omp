---
description: Delegate two or more independent implementation slices while keeping architecture, integration, and final validation in the main agent.
argument-hint: "<work>"
---

Delegation request: $ARGUMENTS

Use this command's marketplace skill as the router. Resolve its attributed catalog name or file, including the plugin-qualified alias when another skill has the same name. Follow this command; load only reference sections needed for the current step.

## Controller contract

Main agent owns top-level scope, project intent, shared contracts, dependency graph, file ownership, integration, review routing, and final validation. Subagents implement bounded slices; they do not decide product behavior or redesign shared architecture.

1. Load only enough project context to control the work.
   - Use current injected root instructions; read `.omp/AGENTS.md` only if absent, from another repository, or potentially changed. Read current status, active checkpoint, relevant phase checklist, the docs router when present, and applicable local nodes/rules/scenarios. Resolve the configured specification root; load exact unified ranges through an index when useful or exact modular ranges through the root registry.
   - Follow repository-configured capabilities through `references/evidence-routing.md`. Repository owners remain authoritative for intent/state. Do not install or configure code-graph, memory, model, credential, telemetry, or external-service systems.

2. Before inline work or dispatch, establish the user's implementation authorization. For a numbered phase, named follow-up or any slice belonging to a phase, enforce the implementation command's active lifecycle, passing `phase-plan-state.mjs <checklist> --repository <repository> --check`, current evidence and scope. Direct delegation cannot authorize or reopen phase work. For standalone work, require a separately authorized bounded task. Determine whether delegation is valid.
   - Need at least two genuinely independent runnable slices for initial fan-out. One replacement is allowed to finish a previously authorized wave when a completed worker is non-resumable, with the same scope, acceptance and ownership; this never authorizes new work.
   - Do not delegate a shared prerequisite every slice needs; complete it in the main agent first.
   - Do not delegate the top-level plan, architecture interpretation, or integration.
   - If work is small, sequential, or shares files heavily, implement inline instead.
   - Never delegate approved-spec edits or amendment authorization.

3. Build dependency waves.
   - Usually 2 to 4 writing agents per wave.
   - Assign non-overlapping files or symbols in each wave.
   - Shared schemas, contracts, registries, lockfiles, central manifests, and integration files remain main-agent-owned unless a wave has exactly one owner and dependents wait.
   - Start a later wave only after its prerequisites are integrated and validated.

4. Inspect the current `task` schema and agent catalog. Verify the effective `intent-layer-builder` belongs to this marketplace package using the discovered definition path or provider attribution. A project/user definition may win a name collision. When the catalog exposes only a name and description, resolve the winning definition through the active agent roots (nearest OMP project, user, enabled OMP extensions, marketplace in precedence order). Check frontmatter names even when filenames differ. If the winner is shadowed or cannot be established, keep authorized work inline.
   - With `tasks[]`, dispatch one batch per wave. With a single-task schema, issue individual calls using the advertised fields and carry the necessary shared constraints in each assignment. Where `steps` replaces `task`, put the complete assignment (Target, Change, Acceptance and Traceability, including task-specific constraints) together in steps[0]. Use later steps only for bounded milestones after the child already has its full contract and omit `task`. Provide `solutionSpace` at the advertised level when present. Use only supported fields.
   - Verify required child capabilities. Agent frontmatter selects built-ins; MCP, extension, and custom tools remain additive by default, subject to parent/session restrictions and configuration. An allowlist does not exclude them. Use an approved exact CLI fallback or retain capability-dependent work in the parent when necessary.

When supported, shared `context` contains only genuinely shared contracts and constraints, never the wave's matrix rows. It must use:

```text
# Goal
<phase or task outcome>

# Constraints
<project rules, exact spec or phase references, non-goals, forbidden edits>

# Contract
<shared interfaces already settled, ownership boundaries, validation expectations>

```

Use these sections in the advertised `task` string or `steps` array:

```text
# Target
<exact files and symbols; explicit non-goals>

# Change
<ordered behavior and implementation requirements; dependencies already satisfied>

# Acceptance
<observable result, tests or focused checks, short status contract>

# Traceability
<only this task's requirement rows and exact canonical closure; never the full matrix or full specification>
```

When the advertised `task` schema exposes `solutionSpace` (as in OMP 18.10.4), supply it beside `task` in every item:

```json
{
  "agent": "intent-layer-builder",
  "task": "<the four-section task body above>",
  "solutionSpace": "Approved behavior, interfaces, and target ownership are fixed; local implementation choices remain open."
}
```

Describe the actual assignment's open choices, not its size. With `auto` thinking enabled, this text becomes the classifier input. Current OMP 18.22.2 requires the field in its advertised task schema; omission is invalid. Older optional implementations may fall back to the prompt. Omit it only on hosts whose schema does not expose it, including the 18.1.18 baseline.

Supply the effective root instruction path and relevant ancestor-node paths in Constraints, with the exact applicable skill:// or rule:// identifiers and any consequential effective parent instruction omitted from the child prompt. Do not paste source files, the full specification, or unrelated matrix rows. Children start fresh, re-read each named exact canonical source/closure, and inspect current workspace, repository context, and the applicable ancestor `AGENTS.md` lineage themselves.

5. Require every child to:
   - work only its named target;
   - avoid child delegation;
   - self-review its change;
   - run assigned focused validation when the child execution contract permits it. Otherwise return `READY_FOR_VERIFICATION` and the exact pending checks for the parent;
   - report in at most 12 lines:

```text
Status: DONE | DONE_WITH_CONCERNS | READY_FOR_VERIFICATION | NEEDS_CONTEXT | BLOCKED
Files changed: <paths or none>
Validation: <exact command or scenario and result>
Concerns: <none or concise risk/context request>
```

6. Consume results economically.
   - Read concise delivered summaries first.
   - Full output remains at `agent://<id>`; open it only for failures, concerns, or missing evidence.
   - Do not read every `history://` transcript.
    - For a correction, first inspect the host's resumability result. Message the same resumable agent: on newer OMP, `write` to `agent://<child-id>` with exact feedback as content; on older OMP exposing `hub` (including 18.1.18), use its advertised send operation. A kept-alive isolated worker can take corrections while its workspace is live. Verify integration into the parent's checkout after release/finalization. A disposed isolated workspace cannot be revived from a transcript. When non-resumable or messaging fails, correct inline or dispatch a replacement with the prior result, current files, remaining acceptance and unchanged ownership. Never retry messaging a known non-resumable ID or change isolation settings to revive it.

7. Integrate and verify.
   - Check wave outputs against shared contracts and file ownership.
   - Resolve conflicts centrally.
   - Run conditional general or security review only when change risk warrants it.
   - Run every deferred slice check against the integrated files and attribute its result to the parent before accepting the slice. Run integrated tests and a real smoke scenario covering the requested outcome.
   - Update established phase/progress/checkpoint owners from evidence, preserve immutable spec, then reset only the matching delivery checkpoint after archive verification. Preserve unrelated active and suspended work.

No mandatory worktrees, commit-per-slice, mandatory TDD, progress ledger, or review subagent after every trivial edit. Use configured isolation when available and useful; without isolation, parallel writes are allowed only on disjoint files.
