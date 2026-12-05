# `docs/CURRENT_TASK.md`

Idle:

```markdown
# Current Task

Status: idle

No active multi-step task. When starting one, replace this file using all 11 canonical fields in order: Status, Phase, Work package, Current step, Goal, Scope and non-goals, Working files, Decisions made, Validation completed, Blockers, and Next exact action.
```

Active:

```markdown
# Current Task

Status: active
Phase: {phase identifier or none}
Work package: {package identifier or none}
Current step: {short step name}
Goal: {bounded outcome}
Scope and non-goals: {exact delivery/checklist identity, bounded authorization session/message reference, boundary}
Working files: {paths/symbols}
Decisions made: {settled internal choices or none}
Validation completed: {exact commands/scenarios and results}
Blockers: {none or exact blocker}
Next exact action: {one action}
```

Keep under 100 lines. Overwrite stale details. No transcript, raw logs, durable product decisions, or completed-task history.
