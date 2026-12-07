# Specification Impact Gate

Use this gate during implementation, recovery, documentation review, and closeout whenever requested or observed work may differ from approved intent. The agent owns the classification. Do not ask the user to decide whether documentation mechanics require an amendment.

## Required evidence

Inspect the smallest sufficient evidence set:

1. The exact approved unified heading or modular module heading and requirement IDs that own the behavior.
2. The requested change and current implementation, tests, configuration, migration, or runtime evidence.
3. Applicable acceptance criteria, architecture, security, privacy, accessibility, data, compatibility, external-contract, phase-scope, and design-owner boundaries.
4. Relevant settled decisions and project rules without treating them as substitutes for the canonical specification.

Do not classify from a task summary, visual size, line count, or implementation convenience. When a proposal spans categories, use the strictest applicable treatment.

## Verdicts

Return exactly one verdict for each distinct change:

| Verdict | Use when | Action |
|---|---|---|
| `NO_AMENDMENT` | The change is a code defect correction, harmless internal choice, execution-state update, cosmetic expression with unchanged normative behavior, or stale derived-document correction | Continue the authorized work without asking the user to classify it. Update only the actual owner when needed. |
| `AMENDMENT_REQUIRED` | The change adds, removes, or alters approved product behavior, workflow, navigation outcome, data shown, validation, permissions, accessibility, supported-device/responsive behavior, architecture boundary, security/privacy boundary, data semantics/lifecycle, external contract, compatibility, quality budget, phase scope, or acceptance criterion | Stop only affected work. Prepare a focused amendment proposal and obtain explicit authorization before editing canonical intent. |
| `NEEDS_PRODUCT_DECISION` | Evidence cannot establish which product outcome, policy, risk, or tradeoff the authorized owner wants | Stop only affected work. State the recommended outcome and likely amendment consequence, then ask one concrete product question. Never ask the user to classify whether a spec amendment is needed. |

Examples:

- Moving or reordering controls is `NO_AMENDMENT` when action, visibility, workflow, keyboard order, accessibility, responsive behavior, permissions, emphasis, and acceptance remain unchanged.
- The same visual edit is `AMENDMENT_REQUIRED` when it changes primary-action priority, keyboard/focus order, availability, navigation, destructive-action safety, responsive behavior, or an explicit layout contract.
- A refactor preserving every observable and contractual outcome is `NO_AMENDMENT`.
- Implementation that contradicts approved behavior is a code defect unless the product owner accepts a changed outcome; code never becomes intent merely because it exists.

## Spec Impact Notice

For `AMENDMENT_REQUIRED` or `NEEDS_PRODUCT_DECISION`, report this compact schema:

```text
Spec impact verdict: NO_AMENDMENT | AMENDMENT_REQUIRED | NEEDS_PRODUCT_DECISION
Confidence: high | medium | low
Change: <precise observed or proposed change>
Classification: <canonical boundary category>
Canonical source: <spec path/module plus exact heading or requirement IDs>
Evidence: <code/test/config/runtime locators>
Reason: <why the verdict follows>
Affected work: <what stops and what may continue>
Recommended action: <concrete next action>
Amendment: none | AMEND-<stable-id>
Affected owners: <spec and downstream paths/systems, or none>
Question: none | <one product question, never an amendment-classification question>
```

For a clear `NO_AMENDMENT`, continue without interruption and include only a concise verdict in the next normal progress or completion report when it materially helps review.

## Amendment proposal and authorization

Only `/intent-layer-omp:intent-layer-amend` performs this section. Detection-only workflows such as implementation, recovery, documentation review, and closeout stop after the Spec Impact Notice with a stable amendment ID and affected canonical locators, then route that command. They do not draft the canonical diff, ask for amendment approval, or load Kavash.

For `AMENDMENT_REQUIRED`, prepare the complete proposal required by `references/spec-integrity.md` plus a focused canonical diff. List every file and canonical locator that would change, including mechanically required modular version/lifecycle synchronization. Separately list downstream owners that may need changes.

Return the exact proposal in chat unless the user authorizes saving it at an established review location. For resumed or partially applied amendments, use the proposal, approval and preimage checks in the amendment command.

### Durable approval recovery

For a multi-session or coordinated amendment, offer one bounded review record at an established review location, or `docs/reviews/AMEND-<id>.md` when none exists. List that path and its purpose in the proposal's downstream scope before approval. Approval of a scope that explicitly includes this record authorizes creating it; no second persistence prompt is needed. Without that authorization, keep the proposal read-only in chat.

The record holds the exact approved diff, original text/hashes, proposal digest, selected workflow, canonical/downstream file list, original user-approval session/message locator and exact approval text. Record applied, pending and conflicting hunks during execution. Link to this record from the active checkpoint rather than duplicating it.

On recovery, compare the proposal digest, original approval source and current preimages or already-applied results. Retrieve the original approval turn from its OMP session/transcript when compacted out of active context. A record's editable claim of approval alone is never consent. If original approval cannot be verified, stop affected writes and identify precisely what is missing; preserve unrelated authorized work. Never reconstruct an approved diff from an amendment ID or summary.

Before approval, resolve the repository/user-selected workflow and check availability. If none is selected, name the bundled `spec-integrity.md` Authorized amendment procedure as the default. If a selected external workflow is unavailable, report that and offer the bundled route before obtaining approval; never substitute workflows after approval. Then ask exactly one approval question in this form:

```text
Approve AMEND-<id> exactly as shown, including the listed files, and authorize <selected workflow> to apply it?
```

The user may approve another already-selected specification workflow instead. Silence, implementation authorization, a phase command, or a general request to continue is not amendment authorization. Approval must identify the displayed amendment unambiguously and authorize its listed scope. If scope changes after approval, show a revised diff and obtain new approval.

## Selected workflow and optional Kavash handoff

For the approved bundled route, apply the Authorized amendment procedure in [spec-integrity.md](spec-integrity.md), including coordinated metadata, exact scope, and semantic readiness review. No external skill is required. Full external checker results must never be claimed from Intent Layer routing checks.

This handoff occurs only inside `/intent-layer-omp:intent-layer-amend`. Do not load Kavash merely to classify a change. After the user explicitly approves the amendment and authorizes Kavash:

1. Read the exact resolved Kavash skill URI and provider/source named in the approval. On recovery or a provider change, verify the original identity before reading. Request a new selection if it changed. Its hidden/model-invocation policy does not prevent this user-authorized handoff.
2. Identify the installed skill's protected-scope amendment route (currently `Amendment of protected scope`, referencing its spec-integrity section 5). Check the actual instructions when labels differ. Use only that route. Never select new-specification, rewrite, modernization, audit-with-corrections, or codebase-synchronization mode for this handoff.
3. Resolve its referenced resources relative to the Kavash skill root.
4. Apply only the approved canonical diff and required metadata/coordinated-set changes. Preserve unrelated user edits and specification structure.
5. Run Kavash validation when available and perform semantic review. If the skill or checker is unavailable, do not install it or claim it ran; stop and report the exact unavailable capability unless the user explicitly selects another amendment workflow.

## Downstream reconciliation

After the canonical amendment is valid, update only downstream owners included in the approved impact surface:

- `.omp/AGENTS.md` or local `AGENTS.md` only for stable routing, ownership, entry-point, edit-order, or local-contract changes.
- `.omp/RULES.md` or detailed `RULES.md` only for genuinely stable non-negotiable engineering, architecture, trust, lifecycle, or validation changes.
- Decisions, scenarios, roadmap, glossary, design owner, phase checklist, and derived indexes only when their owned facts changed.
- Never copy product requirements into project instructions or execution status into the specification.

Run Intent Layer strict context validation when context or documentation changed. Use the Changes after closeout section of `phased-delivery.md` to route corrections and approved amendments. Revalidate materially affected open plans and require a fresh explicit implementation invocation. Amendment approval never authorizes product implementation.

## Closeout backstop

Before phase closeout, inspect the integrated diff and evidence and run this gate again. A missing verdict, unresolved `AMENDMENT_REQUIRED`, or unresolved `NEEDS_PRODUCT_DECISION` blocks closeout. This second pass catches drift missed during an individual work package; it does not excuse skipping the gate when the change is first discovered.
