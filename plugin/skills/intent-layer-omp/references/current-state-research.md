# Current-State Repository Research

Use this workflow to answer what an existing repository currently does and how it is structured. It is descriptive brownfield research, not specification authoring, future-state planning, implementation, or automatic documentation generation.

Read [capture-protocol.md](capture-protocol.md) for evidence questions and [evidence-routing.md](evidence-routing.md) for authority and tool selection.

## Routing guard

A repository is brownfield when existing implementation evidence materially constrains the task: substantive source, runtime behavior, tests, configuration, contracts, compatibility, migrations, or an existing subsystem must be understood.

A directory or Git repository is not enough. Treat an empty repository, inconsequential scaffold, or product with no meaningful implementation baseline as effectively greenfield. Stop the current-state workflow and route desired-state discovery to the repository's authorized specification-engineering workflow. Use Kavash when it is the selected workflow; Intent Layer does not require it.

Do not require a formal research phase for narrow work whose relevant current state is already clear.

## Scope and question

Before gathering evidence, state:

- the factual question;
- repository, subsystem, or behavior boundary;
- why current reality is consequential or uncertain;
- what would make the research sufficiently complete;
- known exclusions.

Broaden only when targeted evidence cannot safely answer the question.

## Evidence classes

Classify each consequential finding as one of:

1. **Current implementation fact** — verified in current source or configuration.
2. **Current observed/tested behavior** — reproduced or directly demonstrated by tests/runtime evidence.
3. **Current contract/invariant** — an interface or behavior on which current code depends.
4. **Current convention/pattern** — a repeated repository practice that may not be normative.
5. **Historical rationale** — a supported explanation from decisions, memory, or version history.
6. **Stale/conflicting evidence** — current sources disagree.
7. **Unknown/unresolved** — available evidence does not establish a reliable answer.
8. **Potential requirement gap** — existing behavior needs a desired-state decision; it is not automatically a requirement.

## Procedure

1. Apply the routing guard and define the bounded research question.
2. Read active repository instructions and relevant current owners without requiring an approved specification.
3. Inspect primary source, tests, configuration, manifests, entry points, and runtime/build mechanisms.
4. Use repository-wide code intelligence selectively for structural discovery when already configured; verify consequential results against current source.
5. Use configured durable memory or version history only when rationale materially affects the answer and current evidence cannot explain it.
6. Identify boundaries, entry points, data flow, persistence, contracts, dependencies, failure behavior, security/privacy boundaries, verification mechanisms, and contradictions only as relevant to scope.
7. Classify findings, cite concrete evidence, state coverage limits, and resolve conflicts where possible.
8. Return a factual result and stop before normative decisions, checklist creation, or implementation.

## Prohibited transformations

During research do not:

- recommend refactors or replacement technologies unless separately requested;
- convert current behavior into desired behavior;
- modify an approved specification or create an amendment automatically;
- create implementation work packages;
- implement code;
- treat memory, generated documentation, or a graph index as more authoritative than current repository evidence;
- install/configure evidence systems;
- create a second code graph, memory store, or canonical research owner.

## Output and persistence

Return the result in the command response by default. Persist a substantial multi-session research artifact only when necessary and the user explicitly authorizes that repository write. An established non-canonical working-artifact convention may determine the authorized path and shape, but it is not authorization. Label the artifact `NON-CANONICAL CURRENT-STATE EVIDENCE`, include scope and review date, and let `CURRENT_TASK.md` point to it rather than copying the findings.

The artifact must not own requirements, phase status, roadmap truth, durable rules, or current implementation indefinitely. Do not create a permanent `RESEARCH.md` or `CURRENT_STATE.md` merely for convenience.

When an approved specification exists, findings may identify implementation drift or a suspected specification defect but must not rewrite desired behavior. Route requirement-affecting conclusions through [spec-integrity.md](spec-integrity.md).

When no specification exists, hand relevant non-normative evidence to the authorized specification workflow. That workflow verifies material evidence, resolves desired-state decisions, and owns its own discovery ledger and readiness gate.
