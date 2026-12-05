# `docs/RULES.md`

```markdown
# Engineering Rules

Stable detailed guardrails. Product behavior belongs in the configured unified file or owning modular module; current status belongs in `PROGRESS.md`.

## Scope and workflow

- Make smallest coherent change satisfying authorized task.
- Preserve user changes; avoid unrelated refactors and future-phase scaffolding.
- Read the applicable ancestor `AGENTS.md` lineage before editing.
- Preserve accurate comments, update or remove stale comments, and add comments only for non-obvious constraints or reasoning.
- Keep compact `CURRENT_TASK.md` checkpoint for multi-step work.

## Architecture and trust

- {Detailed proven boundary and implementation consequences.}
- {Untrusted boundary validation rule.}
- {Sensitive data/secrets ownership rule.}

## Runtime/lifecycle/data

- {Lifecycle invariant.}
- {Migration/compatibility/data-loss rule.}

## Testing and validation

- Add/update narrowest test defending changed observable behavior.
- {Contract changes require corresponding validation/tests.}
- Run `{focused gate}` after source changes and `{full gate}` before closeout/release.
- Record fresh material full-gate evidence in `PROGRESS.md`; never preserve stale green claims.

## Documentation

- One changing fact, one owner.
- Approved specification files change only through authorized amendment.
- For unexpected behavior, the agent decides `NO_AMENDMENT`, `AMENDMENT_REQUIRED`, or `NEEDS_PRODUCT_DECISION`; only the affected latter cases stop.
- Update `DECISIONS.md` only for durable decisions.
- Search exact stale wording after rename, status change, contract change, or amendment.
- Do not turn progress/checkpoint files into chat logs.

## Tool compatibility

- Use LSP/source/tests and already-configured graph tools for code facts.
- Do not duplicate tool-derived symbol maps into docs.
- Durable memory never overrides repository canonical owners.
- Intent Layer does not configure MCP, graph, memory, providers, or credentials.
```

Detailed rules load on demand. Do not copy full sections into sticky `.omp/RULES.md`.
