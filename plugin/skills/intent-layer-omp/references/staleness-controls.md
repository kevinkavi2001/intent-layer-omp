# Context and Delivery Freshness Controls

Use these controls when creating or maintaining an OMP Intent Layer.

## Separate facts by volatility

| Fact | Owner | Update policy |
|---|---|---|
| Stable repository purpose, map, owners, invariants | `.omp/AGENTS.md` | Change only with architecture or workflow |
| Non-negotiable sticky policy | `.omp/RULES.md` under the OMP `RULES@project` identity; separate from user `RULES` | Keep short; change rarely; validate active user/profile and project rule surfaces |
| Area ownership and local contracts | Nearest semantic `AGENTS.md` | Change with area contract |
| Approved product and technical behavior | Canonical spec or spec set | Change only through authorized amendment |
| Current phase, focus, blockers, latest material gate | One status owner | Replace stale facts; do not append transcripts |
| In-progress goal, files, decisions, validation, next action | One task checkpoint | Overwrite at checkpoints; reset on completion |
| Phase sequence, milestone summary, dependencies | `docs/ROADMAP.md` or established equivalent | Change when approved sequencing changes; never own current status |
| Specification routing | Configured root; optional `docs/SPEC_INDEX.md` when useful | Reconcile after authorized amendment; never duplicate a modular registry |
| Detailed stable engineering guardrails | `docs/RULES.md` or established equivalent | Change when engineering policy changes; load on demand |
| Durable implementation rationale | `docs/DECISIONS.md` or established equivalent | Add only decisions worth future recovery; never bypass spec amendment |
| Acceptance/regression flows | `docs/SCENARIOS.md` when useful | Keep linked to approved spec; label future behavior |
| Term lookup | `docs/GLOSSARY.md` when useful | Follow approved terminology; cannot redefine spec |
| Mutable visual expression | Established design system, `docs/DESIGN.md`, mockups, or equivalent | Change for cosmetic design decisions; never redefine normative UX or own current status |
| Recovery sequence | `docs/SESSION_START.md` when needed | Stable process only; never copy current state |
| Historical chronology | `docs/history/` or established archive | Exclude from routine loading |
| Phase requirement matrix, work packages, formal validation verdict/digest/bases, tests, completion evidence | One phase implementation file | Create immediately before phase; formally validate before implementation; revalidate after material plan/evidence-basis change; freeze after closeout |

Do not copy changing status into root, sticky rules, named rule routers, README, an approved unified file or modular module, or recovery guide. Link to the owner.

## Approved spec protection

During ordinary implementation, never edit an approved unified specification or any file in an approved modular set to record:

- completed or current tasks;
- phase percentages or blockers;
- validation or release results;
- implementation discoveries;
- accidental code deviations;
- recent architecture work.

When observable behavior must change, stop affected work and follow the spec's amendment authorization. Unaffected work may continue when dependencies permit.

## Phase freshness

Create one phase file immediately before that phase. Reconcile it with current source and tests at creation time. Do not fully detail every future phase in advance.

A phase file may own:

- requirement-to-implementation matrix and required canonical closure;
- bounded work packages and dependencies;
- file ownership and delegation waves;
- formal pre-implementation validation verdict, normalized plan digest, findings, warnings, evidence bases, and revalidation triggers;
- phase tests and smoke procedures;
- completion evidence and exit-criterion checks.

The progress owner points to the current phase and summarizes state. It must not duplicate the requirement matrix, formal validation block, work-package checklists, or evidence rows.

Before implementation, follow [script-execution.md](script-execution.md), run `phase-plan-state.mjs <absolute-phase-file> --repository <absolute-repository> --check`, and semantically verify that the specification and repository evidence bases are still current. Revalidate after unexpected material drift in canonical scope/version, source structure, contracts, paths, symbols, dependencies, ownership, commands, matrix disposition, or other plan-bearing content. Apply the approved-transition exception in `phase-plan-validation.md`: intentional work-package changes do not invalidate their own pre-change baseline. A repository commit change alone is not sufficient reason when named evidence remains current. Permitted digest-safe updates are checkbox state, values on existing `- Evidence:` fields, completion-evidence rows, fenced suspension records, and the closeout archive note inside `Completion evidence`.

## Delegation freshness

Keep one routing sentence in `.omp/AGENTS.md`; full mechanics remain in installed `/intent-layer-omp:delegate-task` command and `references/delegation-workflow.md`.

Child implementation details stay in `agent://<id>`. Do not paste child transcripts into docs. Promote only:

- observed completion evidence to the phase file;
- only the delegated package's relevant matrix rows and exact canonical closure to a child assignment;
- current phase/focus/blocker changes to the status owner;
- durable implementation decisions to the decision owner;
- requirement changes through authorized spec amendment.

## Automated checks

Following [script-execution.md](script-execution.md), run `validate-context.mjs <absolute-repository> --strict` for setup/adoption audits or changes to context structure, owners, routing, or links. Research and status/evidence-only updates do not require an adoption audit. It checks:

- missing OMP root, duplicate backups, and nested OMP boundaries;
- hardcoded machine paths and broken relative Markdown links;
- stale backticked repository paths and missing declared package/task-runner commands when mechanically inspectable;
- changing status copied into stable surfaces;
- local nodes not routed from root or a parent node;
- repeated substantial instruction lines;
- suggested context budgets, reported as non-blocking advisories;
- missing root delegation route, required recovery/update/closeout routes, or delegation mechanics in sticky rules;
- overlapping status/checkpoint/roadmap/phase/history ownership;
- approved spec execution-status sections and missing useful spec index for a comprehensive spec.
- invalid, conflicting, or stale equivalent-owner and controlled absence-waiver declarations.
- unsafe or missing configured specification roots, malformed modular registries, missing declared modules, or delivery-state headings in any declared canonical file;
- modular phase/scenario/glossary references that omit module ID/path or exact heading/requirement IDs;
- conflicting legacy `profile` and `documentProfile` values.

Strict mode fails on errors and structural warnings. Review notes and token advisories do not affect the exit code. Repeated historical closeout gaps are grouped by unsealed legacy checklist. Add `--verbose` for details when investigating a specific record. An unchanged, unsealed historical checklist with intact validation may show an annotated requirement ID as a review note if its exact row and package assignments still match. This cannot satisfy a prerequisite or authorize any change to the checklist.

Use full Git history for history-dependent audits (GitHub Actions checkout with `fetch-depth: 0`). A shallow checkout cannot establish past deletions or unchanged historical checklists. Report that limitation and recheck with full history before changing a guide or interpreting legacy warnings.

In `AGENTS.md` or `RULES.md`, use `Generated output:` or `Local prerequisite:` immediately before the backticked path. Bold labels are supported. Prefer `./` for guide-relative paths. A missing single directory can use the guide’s committed ignore rule. Ambiguous multi-part paths need committed ignore rules at both locations. Tracking or deletion at either location prevents an exemption. Verify local prerequisites before running the dependent task. Never create dummy files to silence a finding.

For a completed checklist, a missing backticked path ignored by committed rules at its evidence or baseline revision may appear as `REVIEW: Unverified historical path`. Check independent historical evidence if the claim matters. A local copy cannot prove past existence. Keep the archive frozen. Deleted tracked paths, broken Markdown links and current references retain their normal checks.

For modular mode, the script reports `specification_integrity_scope: intent-layer-routing-only`. This does not prove set-wide dependencies, versions, lifecycle state, links, global requirement IDs, or traceability. For modular validation beyond routing, follow the authorized workflow in `specification-routing.md` and record which checks ran.

Automation cannot verify semantic truth. After code, phase, permission, provider, public API, or architecture changes, search active context for exact old terms and compare claims with source and canonical docs.

## Long-session checkpoint

Save the checkpoint at the boundaries in `execution-continuity.md`. Use these fields:

Use all 11 canonical fields in order: Status, Phase, Work package, Current step, Goal, Scope and non-goals, Working files, Decisions made, Validation completed, Blockers, and Next exact action.

```text
Status: active
Phase:
Work package:
Current step:
Goal:
Scope and non-goals:
Working files:
Decisions made:
Validation completed:
Blockers:
Next exact action:
```

Keep durable decisions in their owner, current project state in the status owner, phase evidence in the phase file, and execution state in the checkpoint. Never paste chat transcripts or raw tool logs.

## Future benchmark protocol

Before changing retrieval or loading policy based on intuition, benchmark representative repositories and tasks. Record:

- startup and per-turn injected bytes/tokens across the complete configured stack;
- whether the first correct implementation location, applicable local node, and canonical requirement were retrieved;
- stale-path and ownership findings, including false positives and false negatives;
- recovery success after compaction or a fresh session;
- number of unnecessary full-document/file reads before a correct edit;
- validation and task outcome.

Compare the same tasks before and after the change. Treat repository size, language, layout, and installed tools as dimensions, not as proof that one policy is universally better.

## Completion review

1. Re-read changed source and active context.
2. Run focused validation, integrated phase gate, and real smoke scenario when applicable.
3. Search for superseded names, commands, paths, phases, and status wording.
4. Record exact phase evidence and close every requirement-matrix row with implementation/no-change and test/smoke proof.
5. Seal the completed checklist and verify the frozen archive with the closeout command.
6. Update only the canonical owners and pointers whose facts changed. Preserve unrelated progress.
7. Reset only a checkpoint whose delivery identity matches the verified checklist. Preserve other active and suspended work.
8. Leave next phase untouched until requested.
