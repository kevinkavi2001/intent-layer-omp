---
description: Decide specification impact, prepare a focused amendment, and after exact approval coordinate the selected specification workflow and affected owners without implementing product code.
argument-hint: "[change-or-amendment-id]"
---

Specification amendment: $ARGUMENTS

Use the installed `intent-layer-omp` skill plus `references/spec-impact-gate.md`, `references/spec-integrity.md`, `references/specification-routing.md`, `references/document-system.md`, and `references/script-execution.md`. This is an approval-gated amendment workflow. It never implements product code, and its initial proposal pass is read-only.

1. Resolve the configured specification root/profile, lifecycle/version, declared modular set, exact affected canonical locators, current phase/checkpoint, relevant decisions/rules/scenarios/design owner, and the smallest sufficient code/test/configuration/migration/runtime evidence.
2. Apply `references/spec-impact-gate.md`. The agent—not the user—must return exactly one verdict for each distinct change: `NO_AMENDMENT`, `AMENDMENT_REQUIRED`, or `NEEDS_PRODUCT_DECISION`.
3. For `NO_AMENDMENT`, explain the classification briefly, identify the actual mutable owner or code correction, and stop without editing the specification. Do not ask whether the user wants a spec amendment.
4. For `NEEDS_PRODUCT_DECISION`, recommend one outcome and state its likely amendment consequence. Ask one concrete product question. Do not ask the user to classify the documentation treatment.
5. For `AMENDMENT_REQUIRED`, inspect the complete impact surface and present the Spec Impact Notice, complete amendment proposal, focused canonical diff, exact affected files/locators, mechanically required modular metadata changes, and separately identified downstream owners. Do not write any file during this proposal pass.
6. Ask: `Approve AMEND-<id> exactly as shown, including the listed files, and authorize Kavash Spec Kit to apply it?` The user may explicitly select another installed specification workflow instead. Command invocation, phase authorization, silence, or a generic request to continue is not approval.
7. Apply an amendment only when the current conversation contains the exact displayed proposal and the user's unambiguous approval of its ID and scope. If the requested scope differs, present a revised proposal and wait for new approval.
8. After Kavash is explicitly authorized, read `skill://kavash-spec-kit` and follow only its `Explicit amendment of an approved specification` route. Do not use its rewrite, modernization, audit-with-corrections, or codebase-synchronization routes. If Kavash is unavailable, do not install it or claim it ran; stop unless the user explicitly selected another available amendment workflow.
9. Apply only the approved canonical sections and required metadata. In modular mode, update affected canonical text, registry/dependencies/cross-links/traceability when applicable, and the shared version/lifecycle state across every declared module as one revision. Preserve unrelated content and user edits.
10. After canonical validation succeeds, update only approved downstream owners whose stable facts changed. Update `AGENTS.md` or `RULES.md` only for their own routing, ownership, architecture, trust, lifecycle, policy, or validation contracts; never duplicate product requirements into instructions.
11. Run Kavash validation when available, semantic readiness review, and Intent Layer `validate-context.mjs <absolute-repository> --strict` when context/docs changed. Report each validation scope accurately.
12. Mark affected phase plans stale. Reconcile and formally revalidate them before implementation, then require a fresh `/intent-layer-omp:intent-layer-implement <phase>` invocation. This command and amendment approval never authorize implementation.
13. Report verdict, approved amendment ID/scope, files changed, validation, downstream owners changed, stopped work, and exact next command. If approval is denied, retain approved intent and identify contrary code as defective or out of scope.
