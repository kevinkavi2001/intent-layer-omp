# Intent Layer Capture Protocol

Use this when repository inspection cannot fully reveal hidden contracts.

## Capture order

Work leaf-first, then summarize upward:

1. Well-understood utilities and helpers
2. Domain modules with clear ownership
3. Integration, provider, data, and trust boundaries
4. Complex legacy or core logic
5. Tests and operational gates that reveal real contracts
6. Root `.omp/AGENTS.md` and shared parent context
7. Sticky `.omp/RULES.md` only after true non-negotiables are known

Do not start by writing a large root file. Good parent context summarizes understood child facts.

## Questions to answer from evidence first

### Purpose and scope

- What does this area own?
- What is explicitly out of scope?
- Which downstream code relies on it?

### Entry points

- Where does execution enter?
- Which files define public API, route, command, component, adapter, job, or migration?
- Which files are generated or runtime-loaded indirectly?

### Contracts and invariants

- What must always be true?
- Which boundary must never be bypassed?
- What validation, authorization, persistence, lifecycle, provider, or compatibility rules apply?
- What could cause data loss, security risk, broken migration, or expensive mistakes?

### Change patterns

- How is a new endpoint, provider, component, job, migration, adapter, or test added?
- Which files must change together?
- Which files must never have concurrent writers?
- What tests catch common failures?

### Delivery and phases

- Which artifact owns approved behavior?
- Which artifact owns current phase state?
- Where should one phase implementation file live?
- What makes a phase deliverable observable?
- Which exit criteria and smoke scenarios prove it complete?
- Which shared contracts must land before independent work can run?

### Anti-patterns

- What mistakes do agents or new maintainers repeat?
- What shortcut seems safe but breaks real behavior?
- Which imports, dependencies, edits, or trust shortcuts are forbidden?
- Which implementation discovery requires spec amendment instead of code improvisation?

### Pitfalls

- What looks unused but is runtime-loaded?
- What looks deprecated but still handles active behavior?
- What state, cache, queue, generated artifact, or migration order is surprising?
- Which central file, lockfile, registry, schema, or fixture creates parallel-write risk?

## Summarization rules

When creating parent nodes:

1. Summarize child nodes, not raw code.
2. Move shared facts to the lowest common ancestor.
3. Prefer tables for architecture maps.
4. Link to deeper nodes instead of duplicating detail.
5. Keep root context stable across phases and implementation waves.
6. Keep `.omp/RULES.md` short enough to remain useful as sticky context.
7. Route delegation once from root; keep mechanics in the installed command.
8. Keep current state, task state, and phase evidence in their own owners.

## Quality checklist for each node

- [ ] Purpose appears in first two lines.
- [ ] Ownership and non-ownership are clear.
- [ ] Entry points are specific files or directories.
- [ ] Contracts are concrete, not vague warnings.
- [ ] Anti-patterns come from real risk.
- [ ] Related links are relative and valid.
- [ ] Node avoids duplicated ancestor text.
- [ ] Node avoids current phase and progress details.
- [ ] Node is preferably under 4,000 approximate tokens.

## Example transformation

Raw evidence:

```text
This area owns provider routing. Boundary handlers sometimes import vendor clients directly, which skips retries and usage accounting. Every provider call must go through established provider router. Tests fake internal provider contract, not vendor clients.
```

Intent node:

```markdown
# Provider Routing

Owns provider selection, retries, and usage accounting. Does not own route validation.

## Contracts

- All provider calls go through `{provider-router}`.
- Boundary handlers must not import vendor clients directly.
- Tests fake `{provider-contract}`; do not mock vendor clients directly.

## Anti-pattern

Do not bypass routing for a one-off endpoint; that skips retries and usage accounting.
```
