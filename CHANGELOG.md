# Changelog

## Unreleased

- 2.4.0-dev.14 groups historical closeout findings by checklist. Use `--verbose` for full details. Token budget advisories are separate from structural warnings. Full-history audits recognize exact legacy row annotations in unchanged historical checklists and report documented Git-ignored local prerequisites and generated outputs for review. Plain and bold guide labels preserve normal path detection. Both candidate locations are checked for tracked deletions, with separate ignore checks for files and directories. Delivery and seal requirements are unchanged.

- 2.4.0-dev.13 reports missing backticked paths in completed checklists for review when the recorded Git revision ignored them and history shows no tracked deletion. The audit checks committed ignore rules in isolation. Active references, broken links and proof checks remain strict.

- 2.4.0-dev.12 lets a follow-up cite an unsealed historical checklist with intact validation and unchanged Git history after a recorded decision and user confirmation. The helper separates confirmations and notices by role (`affected_origin` or `prerequisite`). Prerequisites and verified dev.2 closeouts still require their existing proof. Completed records stay frozen.

- 2.4.0-dev.11 rejects numerical test-failure summaries while accepting observations about numbered errors and repeated actions. Validate baseline declarations on open plans, preserve sealed history and flag unverified exclusions and reference-only files for manual review. Recognize populated current-progress rows and nested sections.

- 2.4.0-dev.10 accepts negative-path test observations, keeps existing v3 seals verifiable without reinterpreting historical prose and rejects future validation before implementation. Preflight and active checks report `utc_today`.
- Recognize populated Markdown progress headings and bold fields in existing projects. Separate unchanged `Reference only` examples from tested inputs and check baseline and proof drift. Update OMP test shutdown, cleanup retries and diagnostics.

- 2.4.0-dev.9 uses exact decision records for supplementary owners without standard approval metadata. Quoted notes cannot grant approval. A quoted refusal conflicting with current approval still blocks delivery. Apply the existing progress-owner check before writes.
- Validate multiline work packages and justified impact exclusions. Include explicit non-goal exclusions in the proof basis, reject contradictory pass records, and use UTC for proof creation. Historical verification is independent of the current calendar day.
- Resume a pending v2 seal only with its original matching proof and authorization. Preserve frozen archives. Upgrade local and CI validators together before using the new fields. OMP test fixtures retry Windows cleanup and report residual locks.

- 2.4.0-dev.8 introduces v3 closeouts with outcome-first proof, date and tested-file checks. Existing sealed v1/v2 archives retain their original verification. On first use of an open checklist, add the v3 format and affected origins, reconcile impact, checkboxes and work packages, then revalidate. Other open plans remain review notes until used.
- Support explicit project-specific specification sets, displaced root guides, safer checkpoint mappings, junction-based invocation and current versus planned command checks.
- Share delegation and closeout procedures, preserve read-only recovery, support inline operation, narrow routine context loading and block unreported confirmation tokens. Document OMP 19.7.0 installation and session refresh.

- 2.4.0-dev.7 adds the confirmation gate, the plugin's first OMP extension: a command that passes `--user-confirmed` now raises an approval dialog for the user, once per token in a conversation, and is blocked when declined or when nobody can answer. The helper reports `confirmation_gate: active` or `not detected`, and without the gate the commands still require the user's confirmation in the conversation. Restart OMP after upgrading so the extension loads; verified on OMP 19.4.4. Assignment lists accept ranges such as `REQ-1 through REQ-5`. A top-level `Approval` or `Sign-off` section, underlined headings and YAML front matter are understood when reading the document lifecycle; in a document divided into several `#` chapters, a `##` section under a later chapter no longer counts as document metadata.
- 2.4.0-dev.6 corrects the dev.5 delivery gate. A Kavash phase takes its requirements from Requirement Traceability, review quotes and assignment lists match complete requirement IDs, and lifecycle is read only from document metadata. A scope approval record or a legacy prerequisite of unverified origin needs the user's confirmation in the session (`--user-confirmed=<token>`). The deleted-archive audit is one history pass. Open plans on a specification with a Requirement Traceability table need formal revalidation. A specification whose only status line sits outside its header or a top-level metadata section now counts as having no machine-readable approval and needs a decision record.
- 2.4.0-dev.5 verifies delivery approval, readiness and scope, protects active instructions and archived work, and improves strict auditing, recovery and proof reuse.

- 2.4.0-dev.4 checks Git history before checklist writes, enforces delivery prerequisites, binds closeout proof to the validated plan and tested files, and improves OMP recovery and on-demand templates.
- 2.4.0-dev.3 strengthens phase scope, archive integrity, closeout recovery, custom checklist audits and scoped OMP skill/rule handoffs. Existing open plans need formal revalidation. Legacy archives stay historical.

- Publish development payload `2.4.0-dev.2`, keeping OMP 18.1.18 adapters while verifying native integration on 18.22.2. Correct child LSP write-check versus tool availability, required `solutionSpace`, and non-resumable isolated-worker correction handling.
- Resolve requirement definitions independently of cross-references, support heading-qualified IDs and explicit/table definitions, and reject duplicate canonical-ID matrix ownership without forbidding distinct constraints under one heading.
- Block closeout on every unchecked mandatory plan item. Keep post-gate administrative steps as numbered prose, preserve completed archives, and document scoped migration/revalidation for older open checklists.
- Match checkpoints to current requests and authorization; preserve interrupted delivery state in the earlier open checklist, resume only requested work, and define bounded recovery reads, applicable instruction ancestry and follow-up impact records without a parallel progress system.
- Support approved durable amendment review records with exact diff/digest/preimages and original approval provenance; never treat an editable approval assertion as consent.
- Correct Bun file execution and conservatively classify unresolved Bun/Yarn binaries. Query Git before fallback ignore traversal and reuse an invocation directory inventory across audit passes.
- Repair recovery-template fence nesting and nested `.omp/` boundary guidance. Keep generated reference routes pointed at the attributed installed skill instead of nonexistent project-local reference files.
- Add tool-enabled model evaluations for read-only recovery, capability routing, task suspension, real compaction, bounded reads and isolated-result corrections, plus an explicitly labelled offline harness smoke test. Isolate synthetic evaluation settings/credentials and require an explicit live model with cost/time limits.

- Resolve file-backed skill URLs with native `realpath` before passing physical helper paths to Node; verify all five CLI helpers from an installed plugin path containing spaces/apostrophes and validate a similarly quoted target path. Wait for RPC process closure on failures so temporary fixture cleanup does not race a running OMP process.
- Keep literal checkbox and evidence-like changes inside fenced plan examples digest-bearing, while preserving ordinary execution-evidence updates. Existing plans containing those literal lines require revalidation under the corrected digest. Accept escaped pipes and aligned separators in phase requirement matrices without shifting their work-package mappings.

- Preserve the OMP 18.1.18 messaging fallback while supporting newer `write agent://<id>` messaging; correct additive child-tool guidance and document the schema-dependent `solutionSpace` field. Clarify working-directory-scoped rule/command discovery and structural versus observed prompt verification, and complete the root example's workflow routes and specification-impact gate.
- Honor explicit agent-directory overrides that resemble invalid legacy profile paths, using the same profile-name validation for selected profiles and inherited-directory detection; add regression coverage without changing valid-profile inheritance.
- Separate the OMP integration fixture's user home from its project root so native project context and inspection extensions are actually discovered on current OMP.

- Fix verified follow-up review findings: fence-aware spec/status checks shared by both helpers, reference-link validation preserving phase reference scope, conservative handling of unquoted Make/Just prose, all GNU make default boundary filenames, common Unix absolute-root detection, empty project-agent body warnings, and reuse of fresh injected root context. Preserve Kavash's unnumbered registry-heading contract and OMP's source-defined profile validation.

Development package version: `2.4.0-dev.9`. This identifies the current development contents separately from tagged release `2.3.0`.

- Complete the twelve OMP compatibility and reliability fixes against OMP 18.1.18: scope-specific sticky identities, explicit routing for hidden provider-managed root guidance, unique nonempty validation fields, direct installed helper execution, a compact conditional skill router, separate planned/current/historical paths, scoped command inspection, nonempty required owners and checkpoint state, baseline-preserving approved transitions, workflow-specific verification, per-child traceability, and a bundled amendment route when no external workflow is selected.
- Add regression coverage and model-free native OMP probes for effective context, sticky coexistence/collisions, disabled rules, and direct skill URL execution with the complete helper dependency closure. Unsupported commands and unavailable historical revisions remain explicitly unverified for semantic review.

- Warn and fall back to default-profile directory resolution for malformed OMP profile environment values instead of crashing context helpers; retain strict-validation failure and state-review diagnostics. Reuse one Git ignore/tracking snapshot per detection or validation run.

- Fix review-confirmed Markdown and command-example false positives, Kavash underscore-ID routing, profile/config-directory resolution, tracked output/vendor traversal, duplicate phase structures, local-agent metadata checks, helper CLI consistency and checklist containment. Keep raw script materialization only as a fidelity-checked fallback, document child LSP gating and prompt-level enforcement, align digest/closeout guidance, and isolate live discovery across Windows and POSIX environments.
- Add an agent-owned specification-impact gate with `NO_AMENDMENT`, `AMENDMENT_REQUIRED`, and `NEEDS_PRODUCT_DECISION` verdicts; add an approval-gated amendment command that loads hidden Kavash only after explicit authorization, applies focused canonical changes, reconciles only affected downstream owners, invalidates affected phase plans, and rechecks drift at closeout.
- Make phase matrix/work-package parsing fence-aware, close ignored-boundary, fallback-ignore, empty-root, heading, and validator false-positive gaps, and add regression coverage for the protected behavior.
- Align proportional-debugging and current repeated-failure-guard guidance, document phase-discovery and fallback-ignore limits, verify complete validator and phase-state helper materialization plus live builder-agent discovery, and prevent unit-fixture temp-directory leaks.
- Keep the required workflow route contract aligned by routing setup in both the root template and setup procedure; refine Make/Just freshness checks to reject missing explicit targets or recipes with positional arguments without treating ordinary prose as commands; and exclude third-party `node_modules/` and `vendor/` trees from host-owned boundary findings while retaining ignored project-output checks.

## 2.3.0 - 2026-09-01

- Add proportionally triggered runtime observation for renderable/executable artifacts, progressive hypothesis-based debugging only for uncertain or high-risk failures, and a two-occurrence repeated-failure circuit breaker without automatic agent or document fan-out.
- Keep fenced phase-checklist examples digest-bearing, consolidate fence parsing, and test temporary skill-resource materialization with its complete script dependency closure.
- Correct validator and repository-layout documentation, avoid reporting absent sticky-rule candidates as actively shadowed, and harden project-ancestor path containment.
- Document and runtime-test conservative nested `.omp/` detection, and record the stricter `needs-review` state classification for sticky-rule and changing-status findings.

## 2.2.0 - 2026-08-30

- Generalize active graph, durable-memory, and formatter/linter guidance to provider-neutral capabilities while preserving exact recognized compatibility-marker behavior.
- Add `/intent-layer-omp:intent-layer-research` for bounded, read-only brownfield current-state analysis with explicit evidence authority and mutation boundaries.
- Add `/intent-layer-omp:intent-layer-validate-phase-plan`, a normalized plan-digest helper, and a required pre-implementation `PASS`/`PASS_WITH_WARNINGS` gate owned by the phase checklist.
- Add requirement-closure retrieval, a current-versus-planned implementation matrix, exact canonical re-reading per work package, relevant-row-only delegation, and requirement-level closeout proof.
- Add structural and behavior coverage for missing closure, orphan requirements/packages, stale symbols, planned-versus-current evidence, stale plan digests, and absent test proof.
- Make the global plugin command-driven instead of broadly model-selected: ordinary coding no longer matches the skill merely through phase, documentation, `AGENTS.md`, delegation, or context wording.
- Compress the runtime skill while preserving explicit setup, delivery, recovery, specification-integrity, and delegation routes.
- Require explicit confirmation before destructive reconciliation of user-authored context or documentation.
- Add repeatable OMP model routing and skill-on/skill-off behavior evaluation cases through `npm run eval:skill`.
- Make marketplace-prefixed workflow commands the single supported command surface, restore argument hints, and add live OMP command-discovery verification.
- Add installation-independent bundled-script execution with absolute target paths and OMP skill-resource fallback.
- Detect active profile/user `RULES.md` collisions that can shadow project sticky rules, and reject every non-empty nested `.omp/` project boundary.
- Keep matrix dispositions digest-bearing, distinguish the narrow evidence-only update channels, and require explicit revalidation after any plan reclassification.
- Honor optional document-owner equivalents, fenced modular-registry examples, nested ignore behavior, and CJK-aware/direct-versus-inclusive source estimates.

## 2.1.0 - 2026-07-24

- Add first-class unified and coordinated modular specification routing compatible with Kavash Spec Kit v3.2.2.
- Persist non-default canonical roots through `specificationRoot` and rename the Intent Layer owner-set choice to `documentProfile`, while accepting the legacy `profile` field during v2.x.
- Parse the Kavash modular marker and exact module registry for safe routing, missing-module checks, declared-set protection, and profile-aware detection output.
- Protect every declared modular file from execution-status drift while no longer treating unrelated files as approved requirements merely because they are named `PRD.md` or `SPECIFICATION.md`.
- Make progressive loading, phase traceability, recovery, closeout, documentation updates, and amendment guidance work with both specification profiles.
- Keep modular validation boundaries explicit: Intent Layer checks routing integrity and recommends Kavash's checker when installed instead of recreating it.
- Add optional derived modular task indexes and report specification profile, file count, and integrity scope.

## 2.0.2 - 2026-07-22

- Align all active, idle, recovery, and implementation checkpoint guidance on the same 11-field schema, with tests that detect future drift.
- Document native `.omp/AGENTS.md` and `.omp/RULES.md` nearest-ancestor discovery separately from working-directory-scoped project settings.
- Add a canonical `.omp/intent-layer.json` template and list the optional file in every hierarchy tree.
- Add controlled per-owner absence waivers for the full profile, including required reasons, protected core owners, conflict checks, and stale-waiver detection.
- Clarify that provider-generated wiki, documentation, and skill output is supporting material unless deliberately adopted into the canonical owner system.

## 2.0.1 - 2026-07-22

- Correct OMP concurrency and context-file loading guidance; command argument hints were removed at that time.
- Add `.omp/intent-layer.json` for verified equivalent owners and a genuinely small project profile.
- Honor repository and nested `.gitignore` rules, using Git when available with a dependency-free fallback.
- Validate stale backticked paths in canonical delivery documents and reject `alwaysApply` on rule routers.
- Preserve exact recognized provider community-marker blocks while continuing to validate human root instructions.
- Add child-tool allowlist and combined-context budget guidance, richer task checkpoint fields, and future benchmark criteria.
- Remove the redundant builder `eval` tool and clarify the dual role of `docs/AGENTS.md`.
