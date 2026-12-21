# Intent Layer OMP 2.4.0-dev.14

Supported OMP baseline: **18.1.18**. Runtime target for this development build is **OMP 19.7.0** with **Node 24.19.0**. Recheck runtime discovery on upgrades.

Development version: includes the approval-gated amendment workflow, definition-aware requirement routing, mandatory closeout checks, bounded recovery and task suspension. The latest tagged release remains 2.3.0; this development version has no release tag.

Intent Layer OMP sets up and maintains a clean, progressively loaded repository context for [Oh My Pi (OMP)](https://github.com/can1357/oh-my-pi).

Version 2 adds a complete generic spec-first delivery workflow:

```text
approved specification
  -> OMP intent and docs setup
  -> brownfield current-state research when needed
  -> one phase requirement/implementation checklist
  -> formal phase-plan validation
  -> implementation and tests
  -> evidence-based phase closeout
  -> next phase when requested
```

It is designed for any OMP project: web app, browser extension, API, CLI, mobile app, game, library, monorepo, or another codebase. It contains no project-specific architecture, framework, test command, phase name, agent, path, or product requirement.
Target project does not need Node.js, npm, JavaScript, or TypeScript. Intent Layer first detects repository's actual languages, manifests, build/package/task runners, test framework, CI gates, paths, and commands. Rust, Python, Go, JVM, .NET, native, functional, scripting, mixed-language, and other ecosystems keep their own conventions.

## What problem it solves

Coding agents need durable project intent, but putting everything in one `AGENTS.md` causes:

- large context loaded on every task;
- copied facts with several conflicting owners;
- old progress and test results presented as current;
- a product specification slowly turning into a progress log;
- agents reading every document before a small edit;
- child agents filling the main session with implementation detail;
- phase plans that invent requirements or drift from the approved specification.

Intent Layer gives each fact one owner and teaches OMP to load only the owner needed for the current task.

Version 2.3.0 adds proportional runtime observation, progressive debugging for uncertain or high-risk failures, and a repeated-failure guard. It also hardens fenced phase validation, nested `.omp/` detection, sticky-rule reporting, and project-ancestor path checks.

Version 2.2.0 added provider-neutral brownfield research, a required requirement-closure matrix, formal plan validation against current repository reality, requirement-level completion proof, and hardened OMP command/script/context integration. Unified specifications and Kavash-compatible coordinated modular specification sets remain first-class routing profiles. The current workflow also includes an agent-owned specification-impact gate and an approval-gated amendment command: the agent decides whether an unexpected implementation change needs a spec amendment, while the user approves only the underlying product decision and exact proposed diff.

## Important boundaries

Intent Layer OMP does **not**:

- write the product specification;
- install or configure MCP servers, code graphs, LSP servers, memory systems, model providers, API keys, credentials, telemetry, CI services, or other external tools;
- replace source inspection, tests, LSP, or a configured graph tool;
- infer target language, filenames, package manager, build system, test framework, or commands from plugin's Node.js implementation or examples;
- implement product features during setup;
- create one `AGENTS.md` in every directory;
- require Git worktrees, commit-per-task, TDD ordering, or reviewer agents after every edit.

Set external systems up separately if wanted. Intent Layer follows existing repository instructions for systems already configured by the user.

At first use, pre-v3 open plans need formal revalidation with the approved scope source and independently enumerated row labels. New closeouts record the integrated verdict, an amendment approval locator when applicable, and a v3 archive seal. The proof basis binds the approved plan and canonical section pins to the recorded proof and tested-file fingerprint. Existing v1 and v2 archive seals keep their original formats. Preserve unsealed historical checklists. Custom checklist paths can be registered in the project intent-layer config's `checklists` array, or audited individually with `--checklist=<path>`.

The skill is a compact router: commands own procedures, and references load only for the current step. Resolve installed helper paths with OMP's native `realpath` or trusted skill attribution, then pass the physical paths to Node. Literal `skill://` arguments are not translated for external Node processes on OMP 18.10.4; an attributed file export can supply a byte-preserving copy. Raw repository token estimates exclude effective imports, provider guidance, memory, and loaded workflow references. Adoption audits distinguish structural checks from actual prompt observation through the audited RPC session's `get_state.systemPrompt` or an existing extension's `ctx.getSystemPrompt()`; without either, report `effective_prompt: unverified`. A standalone provider-managed root `AGENTS.md` needs a targeted route because `.omp/AGENTS.md` wins at the same depth.

Research does not require adoption files or structural validation. Status/evidence-only updates verify changed facts; context validation applies when structure, routing, owners, or links change. Active plans distinguish baseline observations from safe, possibly absent planned targets. Approved source transitions do not invalidate their own baseline. Completed plans retain immutable evidence revisions; unavailable historical verification is reported rather than silently rewritten. Scoped package/Cargo/Make/Just commands are checked in their selected directory; native `bun test` needs no package script. Unsupported shell/selector forms remain explicitly unverified for semantic review.

## Invocation model

Reuse the current repository root already injected by OMP. Read it again only if missing, from another repository, or potentially changed; still load applicable local nodes and current truth owners when needed.

Keep the plugin installed globally, but use it on demand. The full skill is not an always-on coding policy: OMP should load it only when the user invokes a bundled command or explicitly asks to set up, audit, or maintain an Intent Layer repository.

The setup command is usually a one-time operation. Brownfield research, phase planning, formal plan validation, implementation, amendment, closeout, recovery, documentation synchronization, and bounded delegation remain explicit commands when that repository uses those workflows. Ordinary coding follows the repository's compact `.omp/AGENTS.md`, sticky rules, and local nodes without loading this full skill. Those small always-loaded surfaces require the agent to classify unexpected implementation changes as `NO_AMENDMENT`, `AMENDMENT_REQUIRED`, or `NEEDS_PRODUCT_DECISION`; they do not embed the full amendment workflow.

Do not copy the skill or command bodies into `.omp/AGENTS.md` or `.omp/RULES.md`, and do not select the skill merely because a task mentions a phase, documentation, `AGENTS.md`, delegation, or context.

## The specification is immutable

Setup never creates, selects, migrates, splits, combines, cleans up, or rewrites the canonical specification. It supports a single approved file, an explicit list of additional Markdown owners or a coordinated modular set whose root manifest declares each module.

After a specification is approved, ordinary setup, phase planning, implementation, tests, closeout, recovery, and documentation updates must not add:

- current execution tracking;
- implementation updates since a phase or version;
- completed/current tasks or percentages;
- blockers or next actions;
- test, smoke, deployment, or release history;
- recent implementation discoveries.

Those facts belong in progress, checkpoint, phase, decision, scenario, or history artifacts.

Approved behavior changes only through a separate amendment workflow with:

1. the exact current rule and proposed replacement;
2. rationale and serious alternatives;
3. product, technical, security, privacy, cost, operations, migration, test, and documentation impact;
4. rollout, compatibility, rollback, and recovery plan;
5. explicit user/reviewer authorization;
6. a focused canonical revision and renewed readiness validation.

For a modular amendment, the root and all declared modules remain one logical specification. A coordinated revision updates affected modules, registry ownership or dependencies, cross-links, traceability, and the shared spec-set version before it is published.

If code and specification disagree, Intent Layer first classifies a code defect, harmless internal choice, missing/ambiguous requirement, changed product decision, outdated external fact, or stale derived document. It never silently changes canonical requirements to match accidental code.

The user does not classify whether an amendment is needed. The agent reads the exact canonical rule and implementation evidence and returns:

- `NO_AMENDMENT`: continue without interruption for a code correction, harmless internal choice, execution-state update, purely cosmetic expression, or stale derived-document repair.
- `AMENDMENT_REQUIRED`: stop only affected work, show a focused proposal and exact diff, and ask for approval of the product change and listed files.
- `NEEDS_PRODUCT_DECISION`: recommend an outcome and ask one concrete product question; never ask the user to decide the documentation treatment.

Implementation and closeout run the gate independently. The second pass catches integrated drift but does not replace classification when the change is first discovered.

These approval and classification rules are instructions followed by the coding agent. They are not filesystem permissions or a hook that intercepts edits. The validator and digest helper detect specific structural problems when run; neither proves semantic correctness nor prevents an agent from skipping a step. Review the proposed amendment and resulting diff.

## Recommended workflow

### Step 1: write and approve the specification

Use Kavash Spec Kit or another rigorous specification workflow. Kavash is compatible but is not bundled or required; publish/install it separately when wanted. Let that workflow choose unified or modular storage from project evidence. Intent Layer does not make or duplicate that decision.

Example request when Kavash is installed:

```text
Use Kavash Spec Kit. Interview me until the product and technical specification is implementation-ready. Choose the unified or coordinated modular profile from repository evidence, write and validate the canonical specification, and tell me its root path. Do not implement it.
```

Do not continue to implementation while material requirements or architecture decisions remain unresolved.

### Step 2: set up the Intent Layer

From the target project's OMP session:

```text
/intent-layer-omp:intent-layer-setup <canonical-specification-root>
```

Pass `docs/SPEC.md` for the conventional unified profile or a root such as `docs/spec/SPEC.md` for modular mode. The command records a non-default root in `.omp/intent-layer.json`, inspects the actual repository, and creates or reconciles context. It does not overwrite a valid existing roadmap, status system, ADR convention, issue tracker, design source, or phase convention with a duplicate.

### Step 3: research current state when needed

For an established implementation, a bounded read-only pass can recover the current architecture and contracts before planning:

```text
/intent-layer-omp:intent-layer-research <current-state question>
```

It separates observed source/configuration facts, approved desired behavior, inference, and historical rationale. It does not require a specification for a code-only question and does not create a plan or mutate the repository by default.

### Step 4: create Phase 1 checklist

```text
/intent-layer-omp:intent-layer-phase 1
```

For a new project with no phase convention, the default is:

```text
docs/PHASE1_IMPLEMENTATION_CHECKLIST.md
```

The checklist contains exact spec traceability and required closure, a requirement implementation matrix, distinct current evidence and planned targets, shared contracts, work packages, ownership, tests, automated validation, real smoke steps, failure/recovery checks, and closeout evidence. Planning stops before formal validation and coding.

### Step 5: validate the Phase 1 plan

```text
/intent-layer-omp:intent-layer-validate-phase-plan 1
```

The validator checks matrix completeness, orphan requirements/work packages, current files and symbols, dependency order, tests, smoke proof, and a normalized plan digest. `PASS` or `PASS_WITH_WARNINGS` establishes readiness but does not authorize implementation.

### Step 6: implement Phase 1

```text
/intent-layer-omp:intent-layer-implement 1
```

The main agent first requires a current passing plan verdict and matching digest. It reuses current exact canonical sections and reads missing closure for each package, owns shared contracts/integration/final proof, and may give a subagent only the relevant matrix rows when at least two slices are genuinely independent.

Implementation proof is proportional. Renderable or executable artifacts are run in their natural environment and directly observed once, then rechecked only after a change. Direct failures use the shortest reproduce-fix-verify path; uncertain or repeated failures conditionally load progressive debugging, and the same normalized failure class occurring twice stops silent retries and forces disclosure plus a materially different diagnostic or replan.

### Step 7: handle a specification-impact finding when one occurs

Clear `NO_AMENDMENT` work continues automatically. For `AMENDMENT_REQUIRED`, implementation stops only the affected slice and reports a Spec Impact Notice plus `AMEND-<id>`. Run:

```text
/intent-layer-omp:intent-layer-amend AMEND-<id>
```

The command begins read-only. It resolves the repository/user-selected available workflow before showing the complete amendment and focused canonical diff, then asks one exact approval question naming that workflow. If none is selected, the bundled authorized-amendment procedure works without an external skill. Only when Kavash is selected and explicitly authorized does the command read `skill://kavash-spec-kit` and use its explicit-amendment route. It never selects Kavash's rewrite or codebase-synchronization modes. If approved, it changes only listed canonical sections, required coordinated modular metadata, and affected downstream owners; then it validates and resets materially affected open plans to `NOT_VALIDATED`. Completed checklists remain historical. Deliver a correction in one open plan whose approved scope covers it. If no open plan covers the work, propose one named follow-up (such as `CHANGE-export-format`) for the affected implementation, consumers and tests. Use its ID for validation, implementation and closeout. Scheduled phases retain their numbers. If an open phase must wait for the follow-up, record the exact path in that phase's `Prerequisite checklists` so the gate can enforce the order. A defect against existing approved behavior uses the same delivery route without a spec amendment. Amendment approval never authorizes implementation.

### Step 8: close Phase 1

If implementation and all required proof complete in the same session, the implementation command can perform closeout. If manual smoke or another proof remains, run:

```text
/intent-layer-omp:intent-layer-closeout 1
```

A phase closes only after every matrix row becomes a requirement-level proof record backed by fresh automated and real behavior evidence. Missing required proof remains an explicit blocker.

### Step 9: start the next phase only when wanted

```text
/intent-layer-omp:intent-layer-phase 2
/intent-layer-omp:intent-layer-validate-phase-plan 2
/intent-layer-omp:intent-layer-implement 2
/intent-layer-omp:intent-layer-closeout 2
```

Do not pre-create detailed files for every future phase. Each phase is planned immediately before implementation against the current source and approved spec.

## Install in OMP

Marketplace installation is the supported distribution contract. The plugin intentionally does not declare OMP's npm/link provider metadata: that provider derives bare commands from filenames, while marketplace installation exposes the namespaced commands documented here. Supporting both would create two incompatible command surfaces.

### Requirements

- Oh My Pi installed and working
- Node.js 18 or newer to execute bundled plugin scripts
- A target project opened in OMP

Node.js requirement belongs to plugin tooling only. Target repository may use any language and does not need `package.json` or npm. Plugin has no npm dependencies.

Start OMP at the target repository root when relying on root `.omp/rules/` routers or `.omp/commands/` commands: ordinary project rules, commands, prompts, and extensions are working-directory scoped. Native root/sticky context walks ancestors, and project skills scan ancestors separately. Subtree sessions must explicitly read needed routed files or restart at the root for local commands; do not create nested `.omp/` copies as a workaround.

### Install separately in each project

Start OMP in the target repository. After adding the marketplace, choose `/marketplace install --scope project intent-layer-omp@intent-layer-omp` for project scope. The unscoped examples below use the user installation. Keep the same scope during reinstallation. Restart OMP and run `/intent-layer-omp:intent-layer-setup` in each project where you want adoption. Published installations include only the version available in the chosen marketplace.

Setup uses each repository's existing owners, instructions, validation commands and canonical sources. For multiple independent Markdown sources configure `specificationRoot` and `specificationFiles` (additional repository-relative paths). Exclude indexes and ordinary links. Use a registered modular root on its own. Preserve repositories with no approved spec until the user selects one.

### Version compatibility

Use the same plugin version in the working copy, OMP sessions and CI. Use a full-history checkout in CI for history-dependent audit results. A malformed or duplicate baseline now blocks open plans. Previously sealed checklists remain frozen. Dev.9 can reject valid descriptions of error paths and lacks reference-only input handling. Dev.7 cannot verify v3 archives. Dev.8 cannot verify v3 proofs with the new exclusions and may reject multiline plans. Existing v1, v2 and v3 seals keep their original hashes. Verification checks structured outcomes, date order and integrity for sealed v3 records. Only new closeouts and pending seals are checked for contradictory wording. Never rewrite a frozen checklist to make an older validator accept it.

For an interrupted dev.7 closeout, retain the original completed checklist with its pending seal and proof basis. Verify authorization and the original handoff before resuming closeout. The helper can finish a matching v2 seal. If the evidence is missing or invalid, report the gap and leave the record unchanged.

For an explicit specification set, listing a file does not approve it. For an additional file without recognized approval, use an independent decision naming the affected canonical sections and the scope, with the usual user confirmation. An explicit draft, rejection or conflict blocks delivery.

### Upgrading open work

Leave completed checklists untouched. At first use of a pre-v3 open plan add `Delivery format: v3` and `Affected closed deliveries: []` outside validation and evidence. Fill affected paths or evidence-backed pre-adoption origins separately from prerequisites. Apply the follow-up impact table when required, complete work-package fields, use dash or star checkboxes and formally revalidate. Strict audits list pending migrations for review.

Existing progress documents can use a nonempty `Current phase`, `Current focus` or `Current status` field (plain or bold), a populated table row or a Markdown heading with content, including nested sections. A generic `Status` heading is insufficient. The check applies equally to default and remapped files.

Keep a single `Baseline revision: <commit>` in the plan body when pre-change work is committed. If unavailable, omit the field or write `Baseline revision: unavailable - <specific reason>`. With no Git baseline, the helper names excluded and reference-only files in a `manual_review` note. Check these against pre-work evidence. The note adds no approval step. Only copy the proof and seal fields from standard output.

New closeouts use v3 seals. Use `utc_today` from the owner preflight or active plan check for today's UTC date. Future validation dates block implementation. Indent work-package lists under their field labels. Use `N/A - specific reason` for an inapplicable impact cell while retaining evidence for affected origins. A file mentioned solely as a non-goal can be listed under `Tested inputs.excluded` with an explanation. Use a separate ``- Reference only: `src/legacy.rs` `` line for an unchanged example. Any required use still demands coverage. See the [phase checklist](plugin/skills/intent-layer-omp/references/templates/phase-checklist.md) for the exact JSON. Record actual tested inputs and deletions. Use `PASS: observed result` or `N/A - specific reason` per method with at least one passing method and a current overall PASS. The helper checks dates, file coverage and consistency. It does not run project commands or certify that reported observations are true.

### Option A: install from GitHub

Install from the published repository:

```text
/marketplace add kevinkavi2001/intent-layer-omp
/marketplace install intent-layer-omp@intent-layer-omp
```

Run `/reload-plugins` after installation, then restart OMP once: the plugin's confirmation gate is an extension, and OMP loads extensions at startup.

### Option B: install from a local folder

Use this while developing or before publishing.

The selected folder must directly contain:

```text
README.md
package.json
.omp-plugin/
plugin/
```

In OMP:

```text
/marketplace add <FULL_PATH_TO_INTENT_LAYER_OMP_FOLDER>
/marketplace install --force intent-layer-omp@intent-layer-omp
```

Use the full path to the folder containing this README, not its parent and not the inner `plugin/` folder.

Run `/reload-plugins` after a forced reinstall, then restart OMP so the confirmation gate extension reloads.

All bundled workflow commands use the marketplace prefix `/intent-layer-omp:`. Bare filename-derived aliases are not part of the supported interface.

## Commands

| Command | Purpose | Writes product code? | May edit approved spec? |
|---|---|---:|---:|
| `/intent-layer-omp:intent-layer-setup [canonical-specification-root]` | Inspect and create/reconcile context plus docs ownership | No | No |
| `/intent-layer-omp:intent-layer-research <question>` | Describe bounded brownfield current state from evidence | No | No |
| `/intent-layer-omp:intent-layer-phase <phase>` | Create one traceable phase checklist with requirement closure | No | No |
| `/intent-layer-omp:intent-layer-validate-phase-plan <phase>` | Validate matrix completeness and current repository reality | No | No |
| `/intent-layer-omp:intent-layer-implement <phase>` | Implement one authorized phase with tests and proof | Yes | No |
| `/intent-layer-omp:intent-layer-amend [change-or-amendment-id]` | Decide spec impact, propose first, and after exact approval coordinate a focused amendment and affected owners | No | Only after exact amendment approval |
| `/intent-layer-omp:intent-layer-closeout <phase>` | Verify exit criteria and freeze phase evidence | No; report missing implementation proof | No |
| `/intent-layer-omp:intent-layer-update-docs [change]` | Update changed canonical owners only | No | No |
| `/intent-layer-omp:intent-layer-recover [task]` | Recover after interruption, compaction, or handoff | Continues the active authorized task when safe | No |
| `/intent-layer-omp:delegate-task [work]` | Run at least two independent bounded slices | Yes | No |

A command that discovers a possible requirement change decides and reports the specification-impact verdict. It does not ask the user to classify documentation treatment, automatically invoke Kavash, or treat command invocation as amendment authorization.

## What setup creates for a new spec-first project

When no equivalent owners exist, the logical baseline is:

```text
.omp/
  AGENTS.md
  RULES.md
  intent-layer.json        # optional document profile, spec root, equivalent owner, or absence waiver
  rules/                    # optional small on-demand routers

docs/
  AGENTS.md
  SPEC.md                   # conventional unified root; pre-existing
  SPEC_INDEX.md             # optional routing aid for a comprehensive unified spec
  ROADMAP.md
  PROGRESS.md
  CURRENT_TASK.md
  SESSION_START.md
  RULES.md
  DESIGN.md                 # only when separate mutable visual design warrants it
  DECISIONS.md
  SCENARIOS.md              # when user/operator flows warrant it
  GLOSSARY.md               # when domain terminology warrants it
  PHASE1_IMPLEMENTATION_CHECKLIST.md  # created later, on demand
  history/
    PROGRESS_ARCHIVE.md      # when chronology exists
```

A coordinated modular specification may instead begin:

```text
docs/
  AGENTS.md
  spec/
    SPEC.md                 # root manifest; pre-existing
    foundation.md           # example only; actual registry decides modules
    domains/
      {domain}.md
    delivery-phases.md
    traceability.md
  SPEC_INDEX.md             # optional derived task index, not a second registry
  ROADMAP.md
  PROGRESS.md
  CURRENT_TASK.md
  ...
```

Local source/test/package `AGENTS.md` files are proposed only at genuine semantic boundaries with distinct ownership, trust, lifecycle, package, or recurring-error contracts.

For an established project, setup preserves valid equivalent filenames and systems. It must not create a second progress file, roadmap, decision log, design source, issue tracker, phase system, or archive beside an existing owner.

Declare a non-default specification root, established equivalents, a genuinely small document profile, or a justified per-owner `ownerAbsenceWaivers` entry in `.omp/intent-layer.json`. The default `full` document profile keeps the complete serious spec-first baseline. The `small` document profile requires current progress, volatile checkpoint, and detailed engineering-rules roles; other owners remain conditional until their responsibilities exist. A full-document-profile waiver must name one known non-core owner and a 10-240 character reason. It cannot waive the three core roles, conflict with an equivalent, or remain after the owner appears.

`documentProfile: full|small` controls Intent Layer's delivery owners. `specificationRoot` identifies the primary file or modular root manifest. Use `specificationFiles` for additional confirmed owners in a project without a modular registry. The old `profile` field remains accepted during v2.x, but must match `documentProfile` when both are present. Do not put `unified` or `modular` in either document-profile field.

`DESIGN.md` is conditional, not a universal UI-project requirement. Preserve an established design system, mockups, or equivalent owner. Create it only when the approved specification, repository, or user calls for a separate mutable visual-design artifact. It owns cosmetic expression; the configured unified specification or owning modular module keeps flows, interaction states, data shown, accessibility, responsive/device constraints, permissions, and acceptance criteria.

## What each file owns

| Artifact | Canonical responsibility | Normal loading rule |
|---|---|---|
| `.omp/AGENTS.md` | Compact startup map, owner paths, loading order, stable invariants, workflow routes | OMP startup context; keep small |
| `.omp/RULES.md` | Few non-negotiables intended to remain sticky | Keep very small; check regular `RULES@project.md`/`.mdc` collisions with the project sticky identity |
| `<area>/AGENTS.md` | Local contracts, entry points, edit order, focused checks | Read the applicable ancestor-node lineage before editing |
| `docs/AGENTS.md` | Docs ownership and editing/loading policy | Read for docs work or owner ambiguity |
| Configured specification root | Approved desired product and technical behavior or modular manifest | Enter specification routing here; immutable ordinarily |
| Declared modular modules | Approved semantic-domain requirements | Read affected module headings only; immutable ordinarily |
| `docs/SPEC_INDEX.md` | Optional non-canonical task/topic routing aid | Use for a comprehensive unified file or when a derived modular task index materially helps |
| `docs/ROADMAP.md` | Phase sequence and milestone summary | Read relevant phase; no current status |
| `docs/PROGRESS.md` | Current phase, focus, blocker, latest material validation | Read at task start; replace stale snapshot |
| `docs/CURRENT_TASK.md` | Volatile multi-step checkpoint and next exact action | Read only when active; overwrite/reset |
| `docs/SESSION_START.md` | Recovery order | Read only after interruption/compaction/handoff/unclear state |
| `docs/RULES.md` | Detailed stable engineering guardrails | Read relevant section for broad/sensitive work |
| `docs/DESIGN.md` or established design source | Mutable colors, typography, spacing, tokens, styling, detailed layouts, motion, and assets | Read only for affected UI/visual work; never use as normative behavior or status |
| `docs/DECISIONS.md` | Durable accepted rationale and supersession | Search relevant topic/date |
| `docs/SCENARIOS.md` | Acceptance/regression flows and proof mapping | Read affected scenario only |
| `docs/GLOSSARY.md` | Term lookup and spec pointers | Read affected term only |
| Phase checklist | One phase's requirement matrix, validated plan, work packages, tests, evidence, closeout | Read current/affected phase; freeze after closeout |
| `docs/history/` | Archived chronology | Never routine startup context |

The root and sticky instructions contain only the compact specification-impact gate. The full decision table, Spec Impact Notice, approval contract, Kavash handoff, and downstream reconciliation live on demand in `references/spec-impact-gate.md` and `/intent-layer-omp:intent-layer-amend`.

## Progressive disclosure in practice

A normal implementation task should load:

1. root map and sticky rules already supplied by OMP;
2. current `PROGRESS.md`;
3. `CURRENT_TASK.md` only when active;
4. current phase checklist when relevant; on recovery, inspect headings and load global guardrails, validation, current package/rows, unmet dependencies and unresolved gates instead of completed-package history;
5. applicable ancestor `AGENTS.md` lineage, including intermediate nodes;
6. a unified index and exact heading range, or a modular root manifest and exact declared module headings or requirement IDs;
7. only the affected roadmap phase, decision, scenario, glossary entry, detailed rule section, or design artifact;
8. current source/tests plus capability-routed code graph, LSP, exact search, native mutation/testing/review, and configured durable-memory tools.

It should not load all docs, a whole comprehensive unified file, every modular module, completed phase files, or history archive.

`SESSION_START.md` is a recovery path, not another routine startup file.

An active checkpoint never authorizes unrelated work. Match delivery identity, scope and recoverable user authorization to the latest request before resuming or replacing it. For an urgent follow-up, preserve the earlier checkpoint in its open checklist's fenced `Suspended execution` section and retain only a progress pointer. Resume suspended work only when requested. Full planning, formal validation and closeout still review complete required coverage.

Read each target's applicable ancestor `AGENTS.md` lineage, including intermediate semantic nodes. The nearest node refines inherited constraints; it does not erase them. Fresh workers receive the effective root and ancestor paths.

## Context-clean delegation

OMP already supplies fresh child sessions, batched tasks, background execution, `agent://<id>` outputs, `history://<id>` transcripts, peer messaging, and optional isolation. Newer OMP (source-checked on 18.10.4) uses `write agent://<recipient-id>` for messages; older OMP exposing `hub`, including the supported 18.1.18 baseline, uses that tool's advertised send operation. Select the mechanism actually available in the session.

Delegation rules:

- at least two genuinely independent slices;
- usually two to four writing agents in one dependency wave;
- disjoint file or symbol ownership inside a wave;
- main agent completes shared prerequisites first;
- main agent owns shared schemas, central manifests, registries, progress/checkpoint/phase evidence, integration, and final proof;
- every child receives only its relevant requirement-matrix rows and exact canonical closure;
- fresh generic `intent-layer-builder` per slice;
- no recursive child delegation;
- child reads target context itself; source files are not pasted into the prompt;
- frontmatter selects built-ins; MCP, extension, and custom tools remain additive by default, subject to session restrictions/configuration; parent verifies required capabilities or supplies an approved CLI fallback;
- when advertised by the host schema, each task item includes `solutionSpace` beside `task` to describe its open choices for `auto` thinking; older hosts without that field omit it;
- child self-reviews and runs focused validation;
- parent reads concise result first and opens full artifact only for concern/failure;
- corrections return to a resumable child; check whether an isolated worker is kept alive and whether its changes have been integrated before assigning corrections;
- specialist reviewers are conditional on integrated risk;
- parent always runs integrated tests and real smoke scenario.

On OMP 18.22.2, `task.enableLsp: false` suppresses automatic LSP formatting/diagnostics during edits and writes; it does not by itself remove the on-demand tool. Discover actual child capabilities and respect parent/session restrictions instead of inferring a blocker from this setting. Completed isolated workers cannot be revived: correct inline or use a replacement with current files and remaining acceptance. One replacement may finish a previously authorized wave without creating a new fan-out or expanding scope.

Child status contract:

```text
Status: DONE | DONE_WITH_CONCERNS | READY_FOR_VERIFICATION | NEEDS_CONTEXT | BLOCKED
Files changed: <paths or none>
Validation: <exact command or scenario and result>
Concerns: <none or concise risk/context request>
```

Use configured isolation when available and useful. Without isolation, concurrent writers are allowed only on disjoint files.

## External tools and memory

Intent Layer and code tools have separate responsibilities:

| Capability | Responsibility |
|---|---|
| Intent Layer docs | Approved intent, stable policy, current delivery state, recovery, phase evidence |
| Native language intelligence | Live definitions, references, diagnostics, safe symbol operations |
| Repository-wide graph intelligence | Cross-file callers, dependencies, flows, impact, architecture when already configured |
| Exact text/structural search | Literals, stale wording, paths, structural code shapes |
| Native mutation/testing/Git/review | Ordinary editing, refactoring, gates, version-control inspection, and review |
| Configured durable memory | Reusable cross-session decisions, lessons, rationale, and preferences; never authority over repository owners |
| `CURRENT_TASK.md` | Exact repository-local execution checkpoint |

Intent Layer never writes configuration for any of these systems. If a target repository already requires one, its root/local rules may route agents to it.

Measure total injected context from the complete stack, including root/sticky files, graph orientation, MCP instructions, memory, and other extensions. Remove duplicated workflow prose before cutting canonical intent. When an already-configured code-intelligence provider exposes agent-configuration audit, generated documentation, skill export, community summaries, or similar capabilities, treat their output as supporting evidence. It is never an Intent Layer dependency or canonical owner unless the user deliberately adopts and reconciles the material into the existing owner system.

## Validation

Bundled scripts run with Node.js because plugin itself is implemented as dependency-free OMP tooling. This is not target-project language requirement. Scripts inspect many ecosystems and never instruct a non-Node project to adopt npm, JavaScript, or TypeScript.

From this repository:

```bash
npm test
node plugin/skills/intent-layer-omp/scripts/detect-state.mjs <TARGET_PROJECT>
node plugin/skills/intent-layer-omp/scripts/analyze-structure.mjs <TARGET_PROJECT>
node plugin/skills/intent-layer-omp/scripts/estimate-tokens.mjs <TARGET_PROJECT>
node plugin/skills/intent-layer-omp/scripts/phase-plan-state.mjs <PHASE_CHECKLIST> --repository <TARGET_PROJECT> --check
node plugin/skills/intent-layer-omp/scripts/validate-context.mjs <TARGET_PROJECT> --strict
```

The validator checks structural and freshness risks including:

- missing, unreadable, or empty root/sticky/required document owners, malformed checkpoint status, and incomplete active checkpoint fields;
- duplicate/backup nodes and every nested non-empty `.omp/` boundary in the project-owned tree, including boundaries under Git-ignored paths because OMP discovery is working-directory based rather than Git based; `node_modules/` and `vendor/` trees without tracked content are treated as dependencies and skipped;
- potential regular-rule collisions with OMP sticky identities `RULES@project` (project) and `RULES` (user/profile); ordinary project and user sticky rules coexist;
- hardcoded machine paths;
- broken Markdown links and stale routed paths;
- stale backticked paths in canonical delivery documents;
- missing declared package-manager commands and task-runner commands that are mechanically explicit through inline code, fenced command blocks, shell prompts, or execution cues; Make targets and the Just recipe remain inspectable when positional arguments are present;
- project-owned nodes inside generated/ignored output, excluding `node_modules/` and `vendor/` trees without tracked content;
- repository and nested `.gitignore` handling, with Git preferred and a dependency-free cross-platform fallback that supports common wildcards, character classes, negation, and escaped leading `!`/`#` but does not claim full parity with Git's external exclude sources or every edge-case pattern semantic;
- local nodes not routed from root/parent;
- changing status copied into stable surfaces;
- missing delegation/lifecycle command routes;
- delegation mechanics copied into sticky rules;
- missing configured specification roots, unsafe modular paths, malformed registry routing, and declared module files that do not exist;
- incomplete spec-first document ownership for either specification profile;
- missing/unrouted declared equivalents, controlled absence-waiver violations, and full/small document-profile requirements;
- conflicting legacy `profile` and `documentProfile` values;
- unknown `intent-layer.json` keys;
- `alwaysApply: true` on an on-demand rule router;
- malformed recognized provider-managed markers while preserving valid managed blocks;
- execution-status sections inside any canonical file;
- large unified spec without targeted index, while never requiring a second index for a modular manifest;
- oversized checkpoint, progress chronology, roadmap status duplication;
- recognized phase files (`docs/PHASE*IMPLEMENTATION.md`, `docs/PHASE*IMPLEMENTATION_CHECKLIST.md`, and `docs/phases/PHASE*.md`) without profile-aware traceability, acceptance, or evidence structure, plus recognized modern phase files with malformed requirement-matrix closure, planned-versus-current columns, work-package mappings, verification, or formal-validation fields; established phase files outside those paths require direct `phase-plan-state.mjs` and semantic review;
- passing phase plans whose recorded digest no longer matches plan-bearing content, and fenced examples that impersonate validation headings or fields; literal checkbox and evidence-like edits inside fenced plan examples also invalidate readiness;
- scenario/glossary files that do not point to the canonical unified range or modular module plus heading/requirement;
- substantial duplicated instruction lines and suggested context budgets.

For modular mode, scripts deliberately perform only routing-level checks and report `specification_integrity_scope: intent-layer-routing-only`. When Kavash is selected and available, run its `check_spec.py` against the configured root before phase planning and after authorized amendments for full dependency, lifecycle, version, cross-link, requirement-ID, and traceability validation.

Automation cannot prove semantic truth. The workflow also compares claims against the approved specification, source, tests, configuration, and established owners.

Path freshness checks treat fenced code as illustrative or quoted material: machine paths, Markdown links, and backticked repository paths inside fences are not hard errors. Active prose and inline-code references remain checked. Fenced execution-status headings and changing-status examples are also excluded consistently by both context helpers. Common Unix filesystem roots, including `/usr`, `/etc`, and `/srv`, remain identifiable as absolute paths independently of the host OS; URLs and slash commands stay separate. Slash-separated prose such as `read/write` is not assumed to be a path; use explicit `./` or `../`, a trailing `/`, a filename extension, or a known directory prefix for path checks. Inline Markdown links support optional titles and angle-bracket destinations. Reference definitions and full/collapsed/defined shortcut references are checked with case/whitespace-normalized labels and first-definition precedence. Unused definitions remain checked; used definitions follow the planned, current, or historical scope of the link. Explicit unresolved reference pairs are reported as likely broken documentation links. This is a focused Markdown check, not a full CommonMark renderer; nested blockquote/list definitions, HTML, and every escaping/entity edge case still require semantic review.

Command freshness is different: unmarked fences, including the generated validation-gate block, remain checked. Mark illustrative commands with an `example` word in the fence info string, for example `text example` or `sh example`; those blocks are excluded from package, Cargo, Make, and Just command checks. Never mark a real required gate as an example. For Make/Just execution cues with additional arguments, use inline code or a command fence. Ambiguous unquoted sentences such as "Run make after each release" are reported for review instead of inventing targets from prose.

Git-tracked source and ancestors remain inspectable even under default output names such as `dist`, `build`, or `logs`. Dependency-tree skipping uses a name-based approximation only for `node_modules` and `vendor` directories without tracked content. Tracked vendored trees are audited too; without Git, inspect first-party directories with these names manually. Lockfiles, minified/bundled files, Git metadata, and explicit scan exclusions remain excluded.

## Suggested size limits

These are warnings, not proof a file is useful:

- root `.omp/AGENTS.md`: about 2,000 tokens or less;
- sticky `.omp/RULES.md`: about 700 tokens or less;
- one `.omp/rules/*.md` router: about 1,500 tokens or less;
- local `AGENTS.md`: about 4,000 tokens or less;
- `CURRENT_TASK.md`: fewer than 100 lines;
- `PROGRESS.md`: short enough to read every task start.

A directory receives a local node because it has hidden contracts, not because it is large.

## Existing-project migration

Use:

```text
/intent-layer-omp:intent-layer-setup Audit and reconcile the current repository. Preserve the configured specification set, valid owners, and filenames. Do not rewrite approved specifications or configure external systems.
```

Expected process:

1. inspect existing instructions/docs/code/tests;
2. identify canonical owners and duplicates;
3. classify root, sticky, local, on-demand, current, volatile, phase, and historical facts;
4. propose `keep`, `create`, `merge`, or `remove` per path;
5. apply smallest coherent migration;
6. exact-search stale names/status/paths;
7. run strict structural validation;
8. perform semantic comparison.

Ask before destructive deletion of user-owned files. A short compatibility pointer may remain when another tool genuinely needs it.

## Recovery after a long or interrupted session

Run:

```text
/intent-layer-omp:intent-layer-recover
```

Recovery confirms working directory, reads current progress and active checkpoint, checks actual workspace state, loads one targeted owner, validates uncertain state, then continues the authorized task when safe. It does not load the history archive or trust an old absolute path.

## Safe documentation updates

Run:

```text
/intent-layer-omp:intent-layer-update-docs <what changed>
```

The command updates only the owner of each changed fact. Examples:

- fresh full-gate evidence -> `PROGRESS.md`;
- active files and next action -> `CURRENT_TASK.md`;
- completed work package and proof -> current phase checklist;
- durable rationale -> `DECISIONS.md`;
- accepted test flow -> `SCENARIOS.md`;
- approved sequence change -> `ROADMAP.md`;
- approved term change -> `GLOSSARY.md`;
- cosmetic visual preference -> `DESIGN.md` or established design owner; normative UX change -> separate spec amendment;
- spec headings or module routing after separate amendment -> optional `SPEC_INDEX.md`.

It never edits an approved specification set, decides that a code change should become approved intent, or rewrites all docs after ordinary code changes. Possible normative drift is classified through the specification-impact gate and routed to `/intent-layer-omp:intent-layer-amend`.

## Troubleshooting

### Commands do not appear

1. Confirm marketplace folder/repository contains `.omp-plugin/marketplace.json`.
2. Confirm plugin source is `./plugin`.
3. Reinstall:

```text
/marketplace install --force intent-layer-omp@intent-layer-omp
```

4. Run `/reload-plugins`.
5. Restart OMP to load the extension.

### Local marketplace path fails

Point to the outer repository folder containing `README.md`, `package.json`, `.omp-plugin/`, and `plugin/`. Do not point to `plugin/` itself.

### Strict validation reports warnings

Strict mode fails on errors and structural warnings. Token budget advisories and review notes do not change the exit code. The default report groups repeated historical closeout gaps by unsealed legacy checklist. Add `--verbose` to see every detail. Both views count all findings.

Use full Git history for strict audits in CI. For GitHub Actions, set `fetch-depth: 0` on the checkout step. A shallow checkout cannot rule out earlier deletions or changes to a completed checklist. It can therefore report a missing path as an error or a legacy row annotation as a warning even when a full checkout reports a review note. The audit never fetches history itself.

In project guides, put `Generated output:` or `Local prerequisite:` immediately before the backticked path. The label can be bold. Use `./` to make a path explicitly guide-relative. The audit looks for unqualified paths at both the project root and the guide. If a path is missing, a tracked file or past deletion at either location prevents an exemption. A single directory such as `.temp/` can use the guide’s committed ignore rule. An ambiguous longer path must be ignored at both locations. Ordinary missing inputs and broken Markdown links remain errors. Provision local prerequisites before running the dependent command.

When resolving warnings, follow these steps.

- fix real structural/freshness risk;
- preserve an established equivalent owner when warning assumes a default;
- document the equivalent clearly in root/docs map;
- rerun validator;
- still perform semantic review.

### Setup reports spec integrity conflict

Do not ask setup to clean a specification set automatically. Use the specification workflow's explicit amendment/cleanup protocol. Move execution state to progress/phase/history owners only after authorization.

### Phase will not close

A required exit criterion lacks fresh evidence. Run the named check/smoke flow, fix the defect, or obtain explicit deferral authorization with owner/reason/trigger. Do not mark incomplete work complete.

### Delegation is not used

That can be correct. Small, sequential, shared-file, or tightly coupled work should stay in the main agent. Parallelism is not a goal by itself.

## Updating or uninstalling

For an existing GitHub marketplace installation, use this sequence after every published release:

```text
/marketplace update intent-layer-omp
/marketplace upgrade intent-layer-omp@intent-layer-omp
/reload-plugins
```

These commands perform separate steps:

1. `/marketplace update intent-layer-omp` refreshes the marketplace from GitHub.
2. `/marketplace upgrade intent-layer-omp@intent-layer-omp` reinstalls the plugin from the refreshed marketplace source.
3. On OMP 19.7.0, `/reload-plugins` rediscovers plugin resources. Apply pending session changes with `/refresh` when prompted or restart OMP.

Do not use `/marketplace install intent-layer-omp@intent-layer-omp` by itself as the update procedure. That command is for the initial installation and can reuse an older cached marketplace copy. Restart OMP after an upgrade so the updated confirmation gate extension loads.

### Confirmation gate

The user must confirm scope approval based on a decision record and migration decisions for unverified legacy prerequisites or affected origins. For these the phase helper prints `confirmation_required` and accepts `--user-confirmed=<token>`. The plugin ships one small extension, `plugin/extensions/confirmation-gate.mjs`, so that this confirmation comes from you:

- A literal token unreported by the helper in this session is blocked. Run the original check without the flag first. When a command passes a reported `--user-confirmed=<token>`, OMP shows you an approval dialog with the command and the reason the helper printed for that token.
- Each token is asked once per conversation; it is asked again after `/new`, `/clear` or a branch. A value the shell computes when the command runs is asked every time.
- If you decline, or nobody can answer (a subagent, print mode or a headless run), the command is blocked.
- The extension never edits a tool call. Commands that do not pass the flag, file edits and plain mentions of the flag go straight through.
- The helper prints `confirmation_gate: active` when it runs under the gate. Otherwise it prints `confirmation_gate: not detected`, and the commands require your explicit confirmation in the conversation instead.

The extension is an interactive safeguard. It cannot stop an agent that deliberately hides the flag, for example inside a script file it writes first. The commands forbid that, and the gate removes the easy path of passing the token unasked.

Use OMP marketplace management to disable or uninstall the plugin. Removing the plugin does not delete context/docs already created in target projects.

Structural workflow-route checks inspect the committed `.omp/AGENTS.md` text; they do not query plugin installation. Collaborators can run a retained copy of the dependency-free validator without installing the plugin. Executing the namespaced commands still requires marketplace installation. If a project stops using Intent Layer entirely, migrating its workflow guidance is separate work; uninstalling alone does not remove those routes.

## Repository layout

```text
.omp-plugin/marketplace.json
plugin/package.json
plugin/commands/
plugin/agents/intent-layer-builder.md
plugin/extensions/confirmation-gate.mjs
plugin/skills/intent-layer-omp/
  SKILL.md
  references/
  scripts/
tests/intent-layer.test.mjs
tests/omp-command-e2e.mjs
tests/omp-confirmation-e2e.mjs
tests/omp-workflow-e2e.mjs
tests/omp-behavior-e2e.mjs
tests/omp-domain-e2e.mjs
tests/skill-eval-cases.json
tests/evaluate-skill.mjs
```

The plugin package exposes `agents/`, `commands/`, `skills/` and one extension entry, `extensions/confirmation-gate.mjs`, declared in `plugin/package.json` under `omp.extensions`.

## Development

Commands below develop this plugin repository only; they are not generated as target-project validation commands.
`npm run eval:skill` and `npm run test:e2e:omp` require a working `omp` executable on `PATH`; both fail with an explicit preflight error when it is unavailable. The evaluation harness is synthetic model-routing/behavior coverage. The model-free end-to-end test verifies real OMP command/agent discovery, native context/sticky boundaries, targeted retrieval of provider guidance, all six CLI helpers through resolved installed paths, same-name skill and agent collisions, four batch/steps schema combinations, quoted paths and timeout cleanup. The offline tests retry temporary directory removal after child shutdown and report any remaining locked path.

```bash
npm test
npm run eval:skill -- --model=anthropic/claude-haiku-4-5
npm run test:e2e:omp
npm run test:confirmation:omp
npm run test:workflow:omp
npm run test:domain:omp
```

`npm run test:confirmation:omp` installs the plugin through OMP's own marketplace commands into an isolated home, then checks the confirmation gate with a scripted provider: one dialog per token, approve, decline, an unreadable value and a refused headless run. It uses no model and no network.

`test:domain:omp` exercises the OMP parent, actual builder and a nested launch with isolated skills, role-filtered rules and a scripted offline provider.

`test:workflow:omp` runs an installed marketplace payload in three real OMP processes. It interrupts implementation after a checkpoint, resumes the same session, tests the changed caller, and revalidates a dependent open phase. It verifies the closed checklists byte for byte. The default provider scripts the model's tool calls and needs no credentials. To exercise model judgment on the same disposable project, set `ANTHROPIC_API_KEY` and pass `-- --model=anthropic/<model-id>` to the npm command. This opt-in mode sends the fixture and workflow instructions to Anthropic and uses paid API calls.

For actual tool-enabled model evaluation, run `npm run test:behavior:omp -- --model=anthropic/<model-id>`. It checks read-only recovery, configured graph/memory/symbol-capability routing with source verification, source conflicts with stale graph and historical memory, a real worker without a required capability, cross-phase task suspension, inherited instructions, recovery after real RPC compaction, bounded evidence loading, and correction after a non-resumable isolated-worker result. Assertions inspect tool calls and file outcomes, not model promises. Provider doubles test routing contracts; they do not establish compatibility with a live third-party service. The default per-process cost cap is USD 0.50 and each case has a time limit; a run can launch several processes. Use `--case=<name>` for a focused case. These tests require API connectivity and environment credentials, use isolated settings, and never use the operator's saved login or default model.

`npm run test:behavior:harness` uses a scripted offline provider to check that evaluator's observers, assertions and real OMP compaction/session plumbing. It is not evidence of model judgment. `eval:skill` remains a lightweight routing/intended-action comparison and now also requires an explicit `--model=anthropic/<model-id>` and isolated environment credentials. Report unavailable live evaluations separately; passing offline replay does not establish model continuity or context efficiency.

Requirement-ID pins resolve definitions rather than every mention. Use an exact heading-qualified locator for unfamiliar formats. A canonical requirement ID has one matrix row, which may name several packages; separate constraints can share a heading. Closeout checks every unfenced plan checkbox. Use numbered prose for administrative steps performed after the gate; revise and revalidate older open plans if those steps were previously pending checkboxes, while keeping completed archives frozen.

Follow-up checklists include a compact impact record for actual consumers, shared contracts, stored-data transitions, regression surfaces, affected open plans/future dependencies and justified exclusions. Multi-session amendment proposals can list an optional review-record path in their approval scope; exact approval of that scope authorizes persistence without another prompt. The record preserves the diff, digest, preimages, workflow and original approval locator, but its editable assertion alone never constitutes consent.

For missing backticked paths in completed checklists, the audit checks only the committed ignore rules at the relevant evidence or baseline revision in a temporary Git repository. It reports historically ignored paths as unverified when complete history shows no tracked deletion. Current exclusions and locally generated files cannot establish historical evidence.

Git ignore/tracking queries run before fallback `.gitignore` discovery, and each audit shares one directory inventory across its passes. Bun source-file execution is recognized; unresolved Bun/Yarn executable resolution is reported for semantic review rather than falsely labelled a missing package script.

The suite verifies packaging metadata, command discovery, installed helper resolution and byte-preserving copies, generic builder restrictions, agent-owned specification-impact verdicts, approval-gated Kavash handoff, unified and modular immutable-spec protection, complete docs templates, external-system boundary, strict Rust/Python/JavaScript fixture behavior, profile-aware phase traceability, modular registry routing, spec execution-status rejection, cross-language path and declared-command freshness, routing, sticky-rule hygiene, fenced plan-digest integrity, state detection, and script syntax.

## Attribution

- OMP-native adaptation of [Crafter Station Intent Layer](https://github.com/crafter-station/skills/tree/main/context-engineering/intent-layer), MIT licensed.
- Delegation concepts adapted from [Superpowers subagent-driven development](https://github.com/obra/superpowers/blob/main/skills/subagent-driven-development/SKILL.md), MIT licensed.
- Approved-spec lifecycle and amendment boundary follows Kavash Spec Kit's canonical specification integrity workflow.
- Runtime observation, progressive diagnosis, and repeated-failure disclosure concepts adapted from [Fablize](https://github.com/fivetaku/fablize), MIT licensed, with proportional Intent Layer activation.

## License

MIT. See [LICENSE](LICENSE).
