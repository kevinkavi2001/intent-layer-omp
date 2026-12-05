# `docs/AGENTS.md`

This file has two intentional roles: it is the semantic local `AGENTS.md` node for work under `docs/`, and it is the canonical router that defines document ownership. Keep those roles aligned in one file instead of creating a second docs-policy owner.

```markdown
# Documentation Context

`docs/` separates approved desired state, stable guardrails, current delivery state, volatile task state, and historical evidence. Routine work loads only needed owners.

## Ownership

| Document | Owns | Routine loading rule |
|---|---|---|
| `{specification-root}` | Approved unified behavior or modular manifest | Immutable in ordinary work; use as routing entry. |
| `{declared modular modules}` | Approved semantic-domain behavior in modular mode | Immutable in ordinary work; load only affected exact ranges. |
| `SPEC_INDEX.md` | Optional non-canonical task map into unified headings or modular ranges | Use only when it materially improves targeted lookup. |
| `ROADMAP.md` | Phase sequencing, milestone summary, spec pointers | Read relevant phase only; no current status. |
| `PROGRESS.md` | Current phase, focus, blocker, latest material validation | Read at task start; replace stale snapshot. |
| `CURRENT_TASK.md` | Volatile checkpoint and next exact action | Read only when active; overwrite and reset. |
| `SESSION_START.md` | Recovery after interruption/compaction/handoff | Do not load routinely. |
| `RULES.md` | Stable detailed engineering guardrails | Read for broad, architecture-, security-, or rules-sensitive work. |
| `DECISIONS.md` | Durable accepted rationale and supersession | Search by topic/date; add only durable decisions. |
| `SCENARIOS.md` | Acceptance/regression flows and proof mapping | Read affected scenarios only. |
| `GLOSSARY.md` | Term lookup and spec pointers | Read affected terms only. |
| `DESIGN.md` or established design source | Mutable visual expression: colors, typography, spacing, tokens, styling, detailed layouts, motion, and assets | Read only for affected UI/visual work; never treat as normative behavior. |
| `PHASE*_IMPLEMENTATION_CHECKLIST.md` | One phase's work, tests, evidence, closeout | Read current/affected phase; never use as global status. |
| `history/` | Archived chronology and frozen historical material | Never load routinely. |

## Editing rules

- One changing fact, one owner. Link instead of copying.
- The configured unified file or approved modular set changes only through explicitly authorized amendment defined by Intent Layer spec-integrity rules or installed Kavash Spec Kit.
- The agent decides specification impact from evidence; it does not ask the user whether an amendment is required. Route approved-impact proposals through `/intent-layer-omp:intent-layer-amend`.
- `SPEC_INDEX.md`, roadmap, scenarios, and glossary cannot contradict or redefine the specification. A modular index must not repeat the root registry.
- The configured unified file or owning modular module owns normative UX behavior; `DESIGN.md` or established design source owns only mutable visual expression and cannot redefine flows, data shown, accessibility, permissions, supported devices, or acceptance criteria.
- Update `PROGRESS.md` only for material phase/focus/blocker/capability/latest-gate change.
- Put transient files, decisions under consideration, validation, and next action in `CURRENT_TASK.md`.
- Update phase checkbox/evidence only after implementation and proof exist.
- Update `DECISIONS.md` only for durable rationale; never use it to bypass spec amendment.
- Search exact old term/status after renames, amendments, phase changes, or contract changes.
- Do not broadly rewrite unaffected docs for synchronization.

## Recovery

Use `SESSION_START.md` only when state is unclear. It points to small owners first.
```

For a comprehensive spec-first project, `docs/AGENTS.md` is justified because the docs area has complex ownership.
