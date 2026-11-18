---
description: Research a brownfield repository's current implementation state without planning, implementing, or changing canonical intent.
argument-hint: "<current-state-question>"
---

Research request: $ARGUMENTS

Use this command's marketplace skill as the router. Resolve its attributed catalog name or file, including the plugin-qualified alias when another skill has the same name. Follow this command; load only reference sections needed for the current step. This is descriptive, read-only research by default. It does not authorize specification edits, phase planning, implementation, external-tool configuration, or adoption of generated documentation.

1. Confirm the target is a meaningful existing implementation. If the repository is empty, scaffold-only, or effectively greenfield, report that current-state research has little evidence to recover and stop rather than inventing architecture.
2. Resolve repository instructions and existing owners. Read the smallest relevant root/local context, manifests, source, tests, configuration, migrations, task runners, CI, and established documentation. Resolve the configured specification only when the question depends on approved intent; do not require a specification for purely descriptive code research.
3. State the bounded research questions before broadening inspection. Separate:
   - directly observed present behavior and structure;
   - inferred relationships that require confirmation;
   - approved desired behavior from canonical specification sources;
   - historical rationale from version history or configured durable memory.
4. Route each question through `references/evidence-routing.md`. Use current source/configuration as primary evidence for present facts; use tests, runtime proof, native LSP, exact search, and configured code-graph capabilities as focused supporting evidence. Use durable memory only for historical context. Cross-check only when evidence is incomplete, stale, contradictory, security-sensitive, destructive, or high-blast-radius.
5. Cover only relevant evidence classes: entry points and boundaries, dependency/call/data flow, public contracts, persistence/migrations, tests and gates, security/trust boundaries, operations/configuration, and known drift from approved intent.
6. Do not run mutating provider operations, regenerate documentation, create decisions, alter indexes, configure external tools, or normalize the repository. Do not turn observations into requirements or an implementation plan.
7. Verify claim accuracy, freshness, and coverage. Do not run adoption validation or create missing Intent Layer owners for this research-only workflow. Return a compact evidence-backed report containing scope, observed facts with paths/symbols, unresolved uncertainties, any current-versus-approved drift, and the next safe workflow. Keep it in the command response unless the user explicitly authorizes a repository write. An established non-canonical research convention may choose the authorized artifact's location and shape, but never supplies write authorization. Label any authorized artifact `NON-CANONICAL CURRENT-STATE EVIDENCE` and never make it a competing source of truth.
