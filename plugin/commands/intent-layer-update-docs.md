---
description: Update only canonical documentation owners affected by a meaningful change while preserving immutable approved specification and progressive disclosure.
argument-hint: "[change]"
---

Documentation update: $ARGUMENTS

Use this command's marketplace skill as the router. Resolve its attributed catalog name or file, including the plugin-qualified alias when another skill has the same name. Follow this command; load only reference sections needed for the current step.

1. Inspect changed source/tests/configuration and identify each changed fact. Resolve its one canonical owner before editing docs.
2. Treat the approved unified specification or every file in an approved modular set as immutable. This command never performs a spec amendment. If changed implementation may conflict with approved behavior, apply `references/spec-impact-gate.md`; the agent decides the verdict and routes `AMENDMENT_REQUIRED` to `/intent-layer-omp:intent-layer-amend`, rather than asking the user to classify it or synchronizing canonical requirements to code.
3. Update only affected owners:
   - `PROGRESS.md`: material current phase/focus/blocker/capability/latest full-gate evidence.
   - `CURRENT_TASK.md`: update only for the matching authorized delivery. Reset only after its archive verifies. Preserve unrelated or suspended work.
   - Current phase checklist: item status and exact evidence only after proof.
   - `DECISIONS.md`: durable accepted rationale only; include amendment ID/version if approved behavior changed separately.
   - `SCENARIOS.md`: accepted verification flow/test mapping only when source spec supports it.
   - `ROADMAP.md`: phase scope/order/outcome/exit pointers only when approved delivery sequence changed.
   - `SPEC_INDEX.md`: optional non-canonical heading/task mapping after separately authorized spec amendment or index drift. In modular mode, use task/topic, module ID, path, heading or requirement IDs, and related owner without repeating the root registry.
   - `GLOSSARY.md`: term lookup after approved terminology change.
   - `DESIGN.md` or established design source: mutable cosmetic visual expression only; normative UX changes require a separate authorized spec amendment.
   - `docs/RULES.md`, root/local `AGENTS.md`, sticky rules, or routers: only stable workflow/architecture/policy/routing facts.
   - `history/`: old chronology moved out of routine context when needed.
4. Never copy current status into root map, sticky rules, roadmap, recovery guide, README, scenario catalog, glossary, design source, or any approved specification file.
5. Never copy full phase checklist into progress, full specification requirements into roadmap/index/scenarios, raw test logs into docs, or tool/memory output into canonical owners.
6. Search exact superseded names, paths, commands, headings, phases, statuses, and requirement wording across active context.
7. Following `references/script-execution.md`, run `validate-context.mjs <absolute-repository> --strict` when intent structure or links changed. Semantically compare edited claims against the configured unified file or modular set, source, and tests.
8. Report owners changed, why each owned fact changed, validation evidence, and any unresolved contradiction. No broad documentation rewrite.
