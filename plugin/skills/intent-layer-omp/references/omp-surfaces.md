# OMP Intent and Delivery Surfaces

## Discovery facts

Supported baseline: OMP 18.1.18 or newer. Recheck these behaviors on upgrades; older versions may use different rule identities.

- Native project-context discovery walks from the process working directory toward the repository root and stops at the nearest non-empty `.omp/` directory. If that selected directory lacks `AGENTS.md` or `RULES.md`, discovery does not continue upward to find the missing file.
- At the selected boundary, `.omp/RULES.md` is sticky under identity `RULES@project`; user sticky `RULES.md` has identity `RULES`. Both coexist. Ordinary rules use extensionless basenames, so a regular `RULES@project.md` or `.mdc` can collide with project sticky context; a regular `RULES.md` or `.mdc` can collide with user sticky context. Disabled rules are omitted. Verify effective discovery before changing any rule.
- Named rule descriptions are cataloged; bodies load on demand.
- Project `.omp/skills/` discovery scans every ancestor toward the repository root, closest first; this differs from the nearest-boundary context walk.
- Ordinary project `.omp/rules/`, `.omp/commands/`, `.omp/prompts/`, and `.omp/extensions/` discovery uses only the session working directory's `.omp/`, without an ancestor walk. Their user/installed-plugin sources are separate.
- Skills and commands load on invocation or task match after discovery.
- Project `.omp/agents/*.md`, user agents, and installed plugin agents can supply task workers.
- Standalone `AGENTS.md` files are a separate ancestor chain: multiple depths may remain active as OMP loads upward from the session working directory.
- Deeper `<area>/AGENTS.md` nodes can be surfaced through `<dir-context>` pointers. Their bodies are not automatically injected merely because an agent edits below them. A root reminder to read the applicable ancestor-node lineage is useful defense in depth, not a prerequisite for OMP to discover the pointer.
- Native OMP project settings are separate from context discovery: they are working-directory scoped, use the current working directory's `.omp/`, and do not search ancestors.
- Installed plugin commands and agents need not be copied into each target repository.

The config root is `<home>/<PI_CONFIG_DIR-or-.omp>`. `OMP_PROFILE` selects the profile and takes precedence over `PI_PROFILE` even when explicitly empty; empty or `default` selects the default profile. Named profiles use `<config-root>/profiles/<name>/agent` and ignore a competing `PI_CODING_AGENT_DIR`. The default profile honors that override, otherwise using `<config-root>/agent`. In a live session OMP propagates its resolved named profile and agent directory to children; the helper also handles these environment variables in standalone runs. It does not load OMP dotenv files or infer an unpropagated CLI `--profile`. OMP's XDG data/state/cache redirection does not relocate `getAgentDir()`, which owns these rule files. Check this directory together with project rules using the scope-specific identities above. Normal project and user sticky files do not collide.

If the selected environment profile name is malformed, Intent Layer's helpers warn and continue with default-profile directory resolution (including a non-inherited `PI_CODING_AGENT_DIR` override), not a named-profile guess. Correct the environment and rerun to verify active-user rule checks. This warning makes an existing OMP layer `needs-review` in state detection and fails strict validation; ordinary validation continues without an exception. It is reported separately from sticky-rule shadowing findings.

These facts make a compact root map essential, every project-owned nested non-empty `.omp/` unsafe, and deliberate local-node loading necessary. Even a nested directory containing only `intent-layer.json` or `rules/` stops upward discovery. A sticky rule that is shadowed is not a redundant loss: it removes the copy intended to remain near late-session turns even if similar opening context existed.

Nested-boundary validation is deliberately conservative across the project-owned repository tree and does not treat `.gitignore` as disabling OMP discovery. A nested `.omp/` under an ignored first-party or generated path can still become active when OMP starts in that subtree, so strict validation continues to report it. The audit skips third-party `node_modules/` and `vendor/` trees: their dependency-owned boundaries are not host-project findings, and users should not start host-project OMP work from inside those dependencies.

Dependency ownership is a conservative approximation: an untracked `node_modules/` or `vendor/` subtree is skipped by name. With Git available, any tracked content under that directory keeps it in the audit, including tracked vendored code. Tracked source and its ancestors also override default output-directory names such as `dist`, `build`, and `logs`; Git metadata, explicit scan exclusions, lockfiles, and minified/bundled files remain excluded. Without Git tracking evidence the name-based defaults remain in effect; inspect first-party layouts with those names manually.

OMP reads `.codex/AGENTS.md` only at user scope. A repository's `.codex/AGENTS.md` is not an OMP root or local context node; standalone `AGENTS.md` is the project convention.

Do not put `alwaysApply: true` on a routing file under `.omp/rules/`. That turns an on-demand router into full every-turn context and defeats progressive disclosure.

Start OMP at the repository root when relying on that root's ordinary rule routers or project-local commands. A session started in a subtree can still receive ancestor root/sticky context, but root `.omp/rules/` and `.omp/commands/` are not automatically discovered there. Keep essential routes in `.omp/AGENTS.md`; from a subtree, use the direct file route only when `evidence-routing.md` permits it for the current directory, role and profile. Restart at the root when a project-local command is required. Do not duplicate `.omp/` into subdirectories to compensate, because that creates a new context boundary.

## Same-depth context and provider guidance

OMP selects one project context file per directory depth. Native `.omp/AGENTS.md` has priority over standalone `AGENTS.md` at that depth. Preserving a provider-managed block in the standalone root does not inject its body.

During setup, preserve applicable human and provider instructions, including unmarked guidance. Inspect other discovered same-depth candidates for relevant instructions when replacing the effective root. For displaced guidance, add a short capability-specific route in `.omp/AGENTS.md`: when that provider is relevant, read the exact human-authored section or managed region at its actual source. Check graph and memory independently when both supply guidance. Do not copy the generated body. Use the context-verification procedure below to distinguish structural routing checks from observed prompt loading, then follow the route to verify the intended provider region is retrievable. Do not claim both root bodies are automatically active. Preserve applicable ancestor/local guidance at other depths.

## Context verification

1. Record the OMP version, session working directory, active profile/agent directory, selected native boundary, and expected root/sticky/rule sources. Run `validate-context.mjs <absolute-repository> --strict` using `references/script-execution.md`, and inspect the exact routed provider region when relevant. These are structural checks; they do not dump the effective prompt.
2. For actual prompt observation in an RPC session, send `{"id":"intent-layer-context","type":"get_state"}` and inspect the response's `systemPrompt` text/content blocks. An existing inspection extension can instead expose `ctx.getSystemPrompt()` from its command handler. Check the root route and required project/user sticky content, and record which session/workflow the snapshot represents. A separate audit session does not prove an already-running session or later workflow load. These are RPC/extension APIs, not a dedicated model tool. `/extensions` opens the control dashboard and does not by itself provide a complete prompt dump.
3. When neither inspection mechanism is available, report `effective_prompt: unverified` alongside the completed structural checks and source-volume estimates; do not install or configure an extension merely to satisfy the audit. Raw file estimates exclude runtime additions such as imports, loaded references, memory, and extensions. A prompt character count is not a token measurement. Do not reload the full context stack during ordinary edits.

For maintainers of this plugin repository, `npm run test:e2e:omp` creates temporary probe extensions using `ctx.getSystemPrompt()` and verifies controlled native loading fixtures without a model. Its result proves those fixtures on the tested OMP version; it does not inspect an unrelated target project's live session.

## Placement table

| Need | Surface |
|---|---|
| Stable repository purpose, map, loading order, global invariants | `.omp/AGENTS.md` |
| Few mandatory rules that must survive long sessions | `.omp/RULES.md` |
| Semantic-area ownership and local contracts | `<area>/AGENTS.md` |
| Optional domain routing summary | `.omp/rules/<name>.md` |
| Reusable technique | `.omp/skills/<name>/SKILL.md` or installed skill |
| Explicit user-started workflow | `.omp/commands/<name>.md` or installed plugin command |
| Bounded task worker | `.omp/agents/<name>.md` or installed plugin agent |
| Approved desired behavior | Immutable unified file or modular root and declared modules resolved from `specificationRoot` |
| Spec task/topic navigation | Unified index when useful; modular root registry plus optional derived task index |
| Phase sequencing and milestone summary | Roadmap/plan owner named by root |
| Current phase/focus/blockers/latest gate | One status owner named by root |
| Transient multi-step execution state | One overwriteable checkpoint |
| Interruption/compaction/handoff recovery | Stable recovery runbook, loaded only when needed |
| Detailed stable engineering guardrails | On-demand docs rules owner |
| Durable rationale | Decision/ADR owner |
| Acceptance/regression flows | Scenario owner linked to spec |
| Term lookup | Glossary linked to spec |
| One phase's requirement matrix, validated execution plan, and evidence | One phase implementation checklist |
| Historical chronology | Archive excluded from routine loading |

## Installed version 2 surfaces

| Surface | Purpose |
|---|---|
| `/intent-layer-omp:intent-layer-setup` | Build or reconcile context and complete docs ownership |
| `/intent-layer-omp:intent-layer-research` | Describe bounded brownfield current state; no planning or mutation |
| `/intent-layer-omp:intent-layer-phase` | Create one traceable phase implementation checklist; no validation verdict or implementation |
| `/intent-layer-omp:intent-layer-validate-phase-plan` | Validate requirement closure, current repository reality, and readiness; no implementation authorization |
| `/intent-layer-omp:intent-layer-implement` | Implement and validate one authorized phase |
| `/intent-layer-omp:intent-layer-amend` | Apply the exactly authorized amendment and reconcile affected owners |
| `/intent-layer-omp:intent-layer-closeout` | Close phase from fresh automated and smoke evidence |
| `/intent-layer-omp:intent-layer-update-docs` | Update changed canonical owners only |
| `/intent-layer-omp:intent-layer-recover` | Recover targeted context after interruption/compaction/handoff |
| `/intent-layer-omp:delegate-task` | Run context-clean independent implementation slices |
| `intent-layer-builder` | Generic bounded worker for delegated slices |
| `intent-layer-omp` skill | Shared principles, templates, and validation workflow |

Target projects should route these workflows briefly from `.omp/AGENTS.md`. Do not duplicate full command bodies into project docs.

## Healthy hierarchy

```text
repo/
  .omp/
    AGENTS.md
    RULES.md
    intent-layer.json       # optional document profile, spec root, equivalents, or absence waivers
    rules/                 # only when useful
  docs/
    AGENTS.md              # docs ownership and targeted loading
    SPEC.md                # conventional pre-existing unified root; setup never writes it
    SPEC_INDEX.md          # optional task/topic router into comprehensive unified spec
    ROADMAP.md             # sequencing; not current status
    PROGRESS.md            # current snapshot
    CURRENT_TASK.md        # overwriteable checkpoint
    SESSION_START.md       # recovery only
    RULES.md               # detailed stable guardrails
    DECISIONS.md           # durable rationale
    SCENARIOS.md           # accepted verification flows
    GLOSSARY.md            # term lookup when useful
    PHASE1_IMPLEMENTATION_CHECKLIST.md  # created immediately before phase 1
    history/               # excluded from routine loading
      PROGRESS_ARCHIVE.md
  src/
    AGENTS.md              # only when source area has hidden contracts
  tests/
    AGENTS.md              # only when test area has distinct rules
```

Local nodes are semantic, not one per directory. Root explicitly says to read the applicable ancestor-node lineage before editing.

A modular repository replaces the conventional `docs/SPEC.md` entry with a configured root such as `docs/spec/SPEC.md` and the semantic modules declared by that manifest. The manifest is the canonical ownership registry. Any `docs/SPEC_INDEX.md` remains optional, derived, and non-canonical.

## Anti-patterns

- Nested `.omp/AGENTS.md` used as a directory node.
- A regular rule whose identity collides with a required sticky rule; verify effective loading before reconciliation.
- Absolute clone paths.
- Current phase copied into root, sticky rules, rule summaries, README, and startup docs.
- Full unified specs, every modular module, or every future phase plan loaded at session start.
- Pre-creating detailed implementation files for distant phases.
- Setup, phase, implementation, closeout, recovery, or docs-sync command editing approved specification.
- Implementation starting without a current `PASS` or `PASS_WITH_WARNINGS` phase-plan verdict and matching digest.
- Requirement matrix rows that omit required closure, conflate planned targets with current evidence, or have no work/no-change disposition.
- Delegation mechanics copied into `.omp/RULES.md` or several docs.
- Several parallel writers editing one shared schema, manifest, registry, or checkpoint.
- Child agents deciding shared architecture or product behavior.
- Subagent transcript copied into progress files.
- Generated directories recommended because of token count.
- Presence-only audit labeled complete or drift-free.
- Validator claiming semantic truth from structural checks.
- Intent Layer setup changing MCP, memory, provider, credential, or external-service configuration.

## Cross-tool and external-system boundary

Preserve other tool context only when the user needs it. Name one canonical owner and make compatibility files short pointers. Never let active files independently own current status or security policy.

This plugin is tool-agnostic beyond OMP. If a repository already provides code-graph intelligence, LSP, search, durable memory, or another capability, project instructions may route future agents to it by capability. Intent Layer setup itself never installs or configures those systems.
