---
description: Set up or reconcile generic spec-first OMP context, complete docs ownership, recovery, phase delivery, and delegation without changing the spec or configuring external systems.
argument-hint: "[canonical-specification-root]"
---

Setup context: $ARGUMENTS

Use this command's marketplace skill as the router. Resolve its attributed catalog name or file, including the plugin-qualified alias when another skill has the same name. Follow this command; load only reference sections needed for the current step. This command creates repository guidance and delivery structure; it never implements product features or creates, selects, migrates, or writes the product specification.

Hard boundary: if no approved specification exists, do not create `docs/SPEC.md` or any replacement specification. Report the missing prerequisite and continue only non-conflicting context setup when safe.

1. Inspect before writing.
   - Start with effective root/sticky guidance and state/structure inventories. Inspect owner names, headings, manifest and registry first. Read exact ranges or representative source/tests only to resolve an ownership, readiness or setup decision. Expand a module, phase file, history or specialty owner only when that decision needs it.
   - Identify actual languages, package/workspace layout, test framework, static-analysis/format/build/migration/package commands, and generated/vendor locations from evidence. Never infer JavaScript, TypeScript, npm, Rust, Python, or another ecosystem from plugin implementation or examples.
   - Follow `references/script-execution.md`; run `detect-state.mjs` and `analyze-structure.mjs` with the absolute active-repository path. Node runs plugin tooling only; target project may use any language.
   - Treat script findings as structural hints. For declared skill/rule routes use the scoped verification in `references/evidence-routing.md`. Verify that the effective root explicitly routes applicable shadowed provider instructions (including graph and memory) to their actual file or section.

2. Verify specification prerequisite and integrity.
   - Resolve the canonical root from the argument, existing `.omp/intent-layer.json`, or conventional `docs/SPEC.md`. Record a non-default root as `specificationRoot`.
   - Infer unified or modular storage from the root. In modular mode, follow the exact marker and module registry to identify every canonical file.
   - Inspect root lifecycle/version and the phase or ownership headings needed for setup. Use declared module metadata and targeted samples where necessary. Reserve complete requirement coverage for named phase validation.
   - Do not create, choose, migrate, split, combine, rewrite, clean up, append to, or synchronize the approved unified file or modular set.
   - Flag execution-status sections, implementation updates, blockers, checklists, test history, or other motion mixed into any approved specification file.
   - Missing or unapproved canonical specification is a readiness blocker. Continue non-conflicting structure setup only when safe.
   - Requirement cleanup/change needs separate explicitly authorized amendment.

3. Identify one canonical owner for every role.
   - Approved desired behavior.
   - Spec navigation.
   - Phase sequence/milestone summary.
   - Current delivery state.
   - Volatile task checkpoint.
   - Recovery process.
   - Detailed stable engineering guardrails.
   - Durable decisions.
   - Acceptance/regression scenarios.
   - Glossary/term navigation.
   - Phase requirement matrix, formal plan validation, execution, and evidence.
   - Mutable visual design when applicable.
   Keep normative UX behavior in the approved spec. Let an established design source or conditional `docs/DESIGN.md` own only mutable colors, typography, spacing, tokens, styling, detailed layouts, motion treatment, wireframes, and assets.
   - Historical chronology.
   Never create a second owner beside a valid equivalent.
   - Use the default `full` document profile for serious phased/spec-first work. Use the `small` document profile only for a genuinely small repository whose absent roles have no distinct responsibility.
   - When using the small document profile, a non-default specification root, established replacement filenames, or a justified full-document-profile absence waiver, record them in `.omp/intent-layer.json` with `documentProfile`, `specificationRoot`, `documentEquivalents`, and `ownerAbsenceWaivers` as applicable. The legacy `profile` field remains accepted during v2.x but must match `documentProfile` when both exist. Verify every replacement exists and is routed. Require a 10-240 character reason for each waived known non-core owner, never waive current progress/checkpoint/detailed-rules roles, never combine a waiver with an equivalent, and remove a waiver when its owner appears.

4. Propose compact hierarchy before applying.
   Show path, responsibility, evidence, routine loading rule, and `keep`, `create`, `merge`, or `remove`. Create local `AGENTS.md` only for real semantic boundaries; never generated, ignored, vendor, cache, dependency, or build directories.
   - Obtain explicit confirmation before deleting, replacing, or destructively consolidating user-authored context or documentation. Preserve unique guidance during merges.

5. Build or reconcile OMP context.
   - `.omp/AGENTS.md`: stable purpose, targeted loading order, canonical-owner table, map, invariants, tool boundaries, workflow routes, validation, and a compact instruction that the agent—not the user—decides spec impact and routes amendment cases.
   - `.omp/RULES.md`: short non-negotiables intended to remain sticky, including immutable approved specification files and the compact `NO_AMENDMENT`/`AMENDMENT_REQUIRED`/`NEEDS_PRODUCT_DECISION` gate; no detailed workflow mechanics. Verify that no active `RULES.md` basename collision shadows it.
   - `<area>/AGENTS.md`: local ownership, entry points, contracts, edit order, focused checks.
   - `.omp/rules/*.md`: optional short on-demand routers; never duplicate requirements/status.
   - Ordinary project rules, commands, prompts, and extensions are working-directory scoped, unlike ancestor-discovered root/sticky context. When root routers or project-local commands are used, add a compact root note to start OMP at the repository root; subtree sessions must explicitly read needed routed files or restart at the root for local commands. Never create nested `.omp/` copies as a workaround.
   - Mark new plugin-authored routing rules with `<!-- intent-layer:router -->` below their frontmatter. Preserve independent project rules. Never set `alwaysApply: true` on a router; that loads its full body every turn.
   - If standalone root `AGENTS.md` contains a recognized exact provider-managed marker pair, preserve that region as externally managed and continue reconciling human-authored text outside it.

6. Build or reconcile docs ownership for the declared document profile.
   For a serious new spec-first project with no equivalents, the `full` document profile defaults to:
   - `docs/AGENTS.md`
   - existing immutable configured specification root
   - every module declared by the root manifest in modular mode
   - `docs/SPEC_INDEX.md` for a comprehensive unified spec or as an optional derived task index when modular retrieval materially benefits
   - `docs/ROADMAP.md`
   - `docs/PROGRESS.md`
   - `docs/CURRENT_TASK.md`
   - `docs/SESSION_START.md`
   - `docs/RULES.md`
   - `docs/DECISIONS.md`
   - `docs/SCENARIOS.md` when user/operator flows warrant it
   - `docs/GLOSSARY.md` when domain terminology warrants it
   - `docs/DESIGN.md` only when the approved spec, repository, or user calls for a separate mutable visual-design owner and no established equivalent exists
   - `docs/history/PROGRESS_ARCHIVE.md` when chronology exists
   - later `docs/PHASE{N}_IMPLEMENTATION_CHECKLIST.md`, created only by phase command.

   The `small` document profile requires `CURRENT_TASK`, `PROGRESS`, and detailed rules roles, using defaults or declared equivalents. Add the remaining full-profile owners only when their responsibilities exist.

   In unified mode, derive roadmap/index/scenario/glossary pointers from exact headings or requirement IDs. In modular mode, cite module ID or repository-relative path plus exact heading or requirement IDs. The root manifest already owns the module registry; any separate task index is derived and non-canonical and must not repeat that registry. Keep progress current-only, checkpoint overwriteable, recovery stable, history non-routine, and detailed rules on demand. Preserve an established design system, mockups, or equivalent owner; never create `DESIGN.md` merely because a project has a UI. Normative flows, data shown, accessibility, responsive/device constraints, permissions, and acceptance remain in the owning specification file.

7. Route workflows once in root.
   - `/intent-layer-omp:intent-layer-setup` for future setup audits or deliberate reconciliation
   - `/intent-layer-omp:intent-layer-research`
   - `/intent-layer-omp:intent-layer-phase`
   - `/intent-layer-omp:intent-layer-validate-phase-plan`
   - `/intent-layer-omp:intent-layer-implement`
   - `/intent-layer-omp:intent-layer-amend`
   - `/intent-layer-omp:intent-layer-closeout`
   - `/intent-layer-omp:intent-layer-update-docs`
   - `/intent-layer-omp:intent-layer-recover`
   - `/intent-layer-omp:delegate-task` for at least two independent slices; main retains shared contracts, integration, final proof.
   Do not copy mechanics into sticky/local files.
   Root validation examples and phase gates must use only commands observed in target manifests, task runners, CI, or established instructions. Keep placeholders or omit a gate when repository evidence does not identify it.

8. Respect external-system boundary.
   Never install, enable, disable, or configure MCP servers, graph tools, memory, model providers, credentials, telemetry, CI services, or other external systems. Existing project instructions may route future agents to systems user configured separately.

9. Validate.
   - When standalone root `AGENTS.md` contains applicable human or provider guidance (with or without a known marker), preserve it and add an explicit targeted route from `.omp/AGENTS.md`; same-depth precedence hides the standalone root. Follow the context-verification procedure in `references/omp-surfaces.md`: check structural routing and both sticky scopes, inspect the audited RPC session's `get_state.systemPrompt` or an existing extension's `ctx.getSystemPrompt()` when available, and otherwise report `effective_prompt: unverified`. Source-volume estimates are not effective-prompt measurements; load provider guidance only for relevant work.
   - Follow `references/script-execution.md`; run `validate-context.mjs <absolute-repository> --strict`.
   - Confirm output reports `document_profile`, `specification_root`, `specification_profile`, `specification_files`, and the integrity scope.
   - When Kavash Spec Kit is already installed, recommend running its `check_spec.py` against the resolved root. Do not install Kavash or claim its deep modular validation ran when only Intent Layer's routing parser ran.
   - Resolve valid findings.
   - Semantically compare owners, paths, commands, headings, phase references, scenarios, terms, rules, and claims with the approved unified file or modular set, source, tests, and configuration.
   - Report created/changed files, owner map, spec-integrity status, structural evidence, and unresolved blockers.
