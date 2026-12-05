# Evidence and Tool-Capability Routing

Use this reference for current-state research, phase planning, plan validation, implementation, recovery, or closeout when more than one repository-evidence capability is available.

## Authority by question

| Question | Primary authority | Supporting evidence |
|---|---|---|
| What must the product do? | Approved specification or explicitly ready named scope | Authorized amendments and accepted decisions that point back to the specification |
| What is implemented now? | Current source and configuration | Reproducible tests/runtime observations, LSP, text/AST search, and current code-intelligence results |
| What depends on this symbol or contract? | Current repository evidence checked with the narrowest capable structural tools | LSP references, code graph paths, search, tests, build/configuration evidence |
| Why was it implemented this way? | Contemporaneous decision records and version history | Configured durable memory and history-capable repository tools |
| What work is active now? | Phase checklist, progress owner, and `CURRENT_TASK.md` according to their ownership | Memory may aid recall but never overrides repository execution owners |

Current code can be defective, tests can encode stale intent, graph indexes can be incomplete, and memory can be obsolete. Report conflicts and uncertainty instead of turning the table into a blind ranking.

## Capability routing

| Capability | Use for | Do not use for |
|---|---|---|
| Repository-wide code graph intelligence | Architecture, callers/callees, dependency paths, impact or blast radius, data flow, routes, contracts, communities, cross-file structural context, and likely affected tests | Desired product behavior, current delivery status, or unverified negative/exhaustive claims |
| Native LSP | Live diagnostics, definitions, references, type-aware navigation, and point-level symbol operations | Broad architecture or historical rationale when it cannot establish them |
| Native text or structural search | Exact literals, filenames, requirement IDs, headings, configuration keys, and stale wording | Semantic completeness without reviewing the matches |
| Native mutation, testing, Git, and review tools | Repository editing/refactoring and behavioral proof through the project's normal workflow | Duplicating a provider's read-only structural query without a reason |
| Configured durable memory | Prior decisions, lessons, failed approaches, preferences, conventions, and historical project knowledge | Present implementation facts, approved desired behavior, or exact active-task state |

Use one capability for one question by default. Cross-check when evidence is incomplete, stale, contradictory, security-sensitive, destructive, or high-blast-radius. Before editing consequential code, read the relevant current source even when a graph or LSP supplied the location.

## Capability discovery and fallback

- Follow repository and user instructions for configured providers.
- Discover supported operations; do not assume tool names such as `recall`, `reflect`, `impact`, or `callers` exist.
- Check index freshness, repository identity, generation, and scope coverage when the provider exposes those signals.
- Treat missing provider capabilities as normal. Fall back to source, tests, configuration, LSP, and search.
- Never install, enable, disable, configure, or replace an external provider as part of Intent Layer work.

## Mutation boundary

Use code-intelligence and memory providers read-only by default. Do not explicitly:

- generate or adopt wikis, documentation, skills, summaries, indexes, or ADRs;
- edit code or configuration through a provider merely to duplicate native repository tools;
- retain, learn, promote, or delete memory;
- change provider settings, credentials, hooks, or indexes.

Such writes require separate authorization and must reconcile with the repository's canonical owner map. User-configured automatic memory retention remains an external runtime behavior; Intent Layer does not change it.

## Compact evidence record

For consequential claims record only:

```text
Claim or assumption:
Evidence class:
Source path/symbol/test/tool result:
Freshness or coverage limitation:
Confidence or unresolved conflict:
```

Do not paste raw logs or rapidly changing graph topology into stable documents.

## Domain skills and workspace rules

Use OMP's effective descriptions for the current task, directory and role. Read the matching skill or rule body by its advertised identifier. Honor project evidence order, nested instructions and existing graph, memory and LSP boundaries. From a subtree, follow a required project rule by its explicit source path only when it applies to this role and profile. If access or applicability is unresolved, return the exact route to the parent. Keep disabled, manual-only and role-restricted routes within their native policy.

In setup or audit, verify explicit routes against the effective catalog or a permitted read. Pass each confirmed result to validate-context.mjs as `--available-route=skill://name` or `--missing-route=rule://name` (either scheme works for either flag). Scope results to the context being audited. Static checks report unverified routes. Mark optional references on their own line with `Optional routes:`. Never enumerate provider caches or load every skill to perform this check.
