# Intent Node Examples

Examples use language-neutral placeholders. Replace every `{...}` value only after inspecting target repository's language, build system, package layout, and validation commands. Never copy example paths or commands blindly.

## Root OMP project context

````markdown
# Atlas Billing

Multi-package billing system for subscriptions, invoice generation, and payment-provider reconciliation.

Start OMP at the repository root when relying on root `.omp/rules/` or `.omp/commands/`; they are working-directory scoped. From a subtree, read exact routed files when relevant and do not create nested `.omp/` copies.

## Canonical owners

- Approved behavior: `{configured unified specification or modular root and declared modules}`
- Current delivery status: `docs/PROGRESS.md`
- Active task checkpoint: `docs/CURRENT_TASK.md`
- Phase implementation files: `docs/PHASE{N}_IMPLEMENTATION_CHECKLIST.md`
- Architecture decisions: `{decision-owner}`
- Persistent data model: `{schema-or-model-owner}`

Approved specs are read-only during ordinary implementation. If status files disagree, trust current status owner and report drift before editing.

For any unexpected implementation change, compare the exact change with approved intent and decide `NO_AMENDMENT`, `AMENDMENT_REQUIRED`, or `NEEDS_PRODUCT_DECISION`. Continue clear non-amendment work; stop only affected amendment work and route an exact proposal through `/intent-layer-omp:intent-layer-amend`. Canonical requirements change only through explicitly authorized amendment.

## Architecture map

| Area | Purpose | Local context |
|---|---|---|
| `{public-api-area}/` | Public API and request validation | `{public-api-area}/AGENTS.md` |
| `{background-work-area}/` | Async billing and reconciliation jobs | `{background-work-area}/AGENTS.md` |
| `{data-area}/` | Data model and migrations | `{data-area}/AGENTS.md` |
| `{client-area}/` | User-facing checkout flow | `{client-area}/AGENTS.md` or none |

## Workflow routing

- Use `/intent-layer-omp:intent-layer-setup [canonical-specification-root]` for initial setup or future context audits.
- Use `/intent-layer-omp:intent-layer-research <question>` for bounded, read-only brownfield current-state research.
- Use `/intent-layer-omp:intent-layer-phase <phase>` to create one traceable phase implementation file.
- Use `/intent-layer-omp:intent-layer-validate-phase-plan <phase>` to establish readiness without authorizing implementation.
- Use `/intent-layer-omp:intent-layer-implement <phase>` to implement one authorized phase.
- Use `/intent-layer-omp:intent-layer-amend [change-or-amendment-id]` to propose a canonical change and apply only the exactly authorized amendment; amendment approval never authorizes implementation.
- Use `/intent-layer-omp:intent-layer-closeout <phase>` to verify phase exit criteria and freeze evidence.
- Use `/intent-layer-omp:intent-layer-update-docs` to update only affected canonical owners.
- Use `/intent-layer-omp:intent-layer-recover` to restore context after interruption or handoff.
- Use `/intent-layer-omp:delegate-task` for two or more independent slices; main agent owns shared contracts, integration, and final validation.

## Common commands

```text
{static-analysis-command}
{focused-test-command}
{schema-or-migration-validation-command}
{build-or-package-command}
```

Copy actual commands from repository manifests, task runners, CI configuration, or established project instructions. Omit non-applicable gates.

## Global conventions

- External provider calls go through established provider boundary; callers do not import vendor clients directly.
- Public inputs are validated before domain logic.
- Persistent model changes include repository's required migration and focused proof.
````

## Child node for a service

```markdown
# Billing API

Owns public billing operations and input validation. Does not own background invoice settlement; see `{background-work-node}`.

## Entry points

- `{application-entry}` - application construction and middleware/interceptor order
- `{public-operation-registration}` - public route, RPC, command, or handler registration
- `{contract-definitions}` - request and response contracts

## Contracts and invariants

- Every public operation validates input through `{contract-definitions}` before calling domain logic.
- Boundary handlers map domain failures through `{error-mapping-owner}`; they do not expose raw provider failures.
- Authentication context comes from established trust boundary; handlers do not re-parse credentials independently.

## Edit pattern

To add a public operation:

1. Update request and response contracts in `{contract-definitions}`.
2. Add domain operation through established service/module boundary.
3. Register operation in `{public-operation-registration}`.
4. Add focused success and validation-failure tests using repository's test framework.

## Anti-patterns

- Do not import vendor client directly; use established provider boundary.
- Do not skip validation for internal-looking operations.

## Pitfalls

- `{legacy-entry}` still handles retry traffic.
- Some tests depend on initialization/interceptor order in `{application-entry}`.
```

## Child node for a stateful client subsystem

```markdown
# Checkout Client

Owns checkout flow and client-side state. Does not own pricing rules; authoritative totals come from billing service.

## Entry points

- `{checkout-entry}` - route, screen, view, or command-flow container
- `{checkout-state-owner}` - state machine/reducer/workflow for plan, payment, and confirmation
- `{billing-client-boundary}` - billing API or service adapter

## Contracts and invariants

- Client never computes final price; it displays authoritative returned totals.
- Payment credential/token creation happens only in `{payment-boundary}`.
- State transitions go through `{checkout-state-owner}`.

## Edit pattern

To add a checkout step:

1. Add state and transitions to `{checkout-state-owner}`.
2. Add user-facing step through established client pattern.
3. Wire it through `{checkout-entry}`.
4. Add state-transition tests before broad interface tests.

## Anti-patterns

- Do not duplicate service response contracts in client code.
- Do not bypass state owner with independent flags or parallel state.
```

## Bad node: too structural

```markdown
# Utilities

This directory has utility files.

Files:
- `{date-helper}`
- `{string-helper}`
- `{collection-helper}`
```

Why bad:

- No ownership or non-ownership.
- No contracts, pitfalls, or edit patterns.
- Repeats directory listing tools can discover.

## Bad node: changing delivery state

```markdown
# API Context

We are currently 60% through Phase 3. Boundary tests passed yesterday. Next task is retry handling.
```

Why bad:

- Local context should remain stable across phases.
- Current phase belongs in progress owner.
- Work-package evidence belongs in phase file.
- Volatile next action belongs in checkpoint.

## Bad sticky rules: duplicated workflow

```markdown
# Rules

When delegating, create three agents, use this exact task JSON, inspect every transcript, run two reviewers...
```

Why bad:

- Sticky rules should remain short.
- Parallel width must follow real independence, not fixed number.
- Detailed delegation belongs in installed `/intent-layer-omp:delegate-task`.

## Compression pattern

Before:

```markdown
The Account Service owns user accounts. It handles registration, authentication, profile updates, preferences, and notifications. It uses the repository's primary application language and persistent data layer. It has several folders including public operations, domain services, repositories, migrations, and tests.
```

After:

```markdown
Owns accounts: registration, authentication, profile, preferences, and notifications.

Entry points:
- `{public-operations-area}/` - public operations
- `{domain-operations-area}/` - domain logic

Invariant: password and token logic goes through `{authentication-boundary}`; data repositories never hash or verify secrets directly.
```

## Principles

1. Inspect target language and tools before writing commands or paths.
2. Purpose before structure.
3. Contracts before trivia.
4. Real anti-patterns over hypothetical warnings.
5. Relative links over duplicated text.
6. Stable intent over current progress.
7. Compression over explanation.
