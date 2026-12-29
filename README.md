# Intent Layer OMP 2.4.0-dev.14

<div align="center">

  <img src="https://img.shields.io/badge/INTENT-LAYER-7C3AED?style=for-the-badge&labelColor=1E293B" height="42" alt="Intent Layer" />
  <img src="https://img.shields.io/badge/OH_MY_PI-0891B2?style=for-the-badge" height="42" alt="Oh My Pi" />

  <h3>Give your AI coding agent a better understanding of your project.</h3>

  <p>
    Organize project knowledge. Reduce unnecessary context consumption.<br>
    Preserve progress across sessions. Keep implementation aligned with your requirements.
  </p>

  <a href="https://github.com/can1357/oh-my-pi">
    <img src="https://img.shields.io/badge/Built_for-Oh_My_Pi-7C3AED?style=flat-square&logo=github&logoColor=white" alt="Oh My Pi" />
  </a>
  <a href="https://nodejs.org/">
    <img src="https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 18+" />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-2563EB?style=flat-square" alt="MIT License" />
  </a>
  <a href="CHANGELOG.md">
    <img src="https://img.shields.io/badge/Channel-Development-EA580C?style=flat-square" alt="Development" />
  </a>
  <img src="https://img.shields.io/badge/Dependencies-0-16A34A?style=flat-square" alt="Zero npm dependencies" />

  <br><br>

  <a href="#quick-start"><strong>Quick Start</strong></a> &nbsp; | &nbsp;
  <a href="#features"><strong>Features</strong></a> &nbsp; | &nbsp;
  <a href="#commands"><strong>Commands</strong></a> &nbsp; | &nbsp;
  <a href="#frequently-asked-questions"><strong>FAQ</strong></a> &nbsp; | &nbsp;
  <a href="https://github.com/kevinkavi2001/intent-layer-omp/issues/new/choose"><strong>Get Help</strong></a>

</div>

---

## What is Intent Layer OMP?

**Intent Layer OMP** is an open-source plugin and skill for [Oh My Pi (OMP)](https://github.com/can1357/oh-my-pi), an AI coding agent.

It helps your coding agent understand what you are building, what has already been completed, what remains unfinished, and which requirements it must follow.

As your project grows, your AI agent may spend increasing amounts of time and tokens reading documentation, rediscovering previous decisions, or recovering from interrupted sessions.

Intent Layer organizes that information so your agent can retrieve the relevant parts when needed.

> [!TIP]
> Think of Intent Layer as an organized project handbook for your AI coding agent. It tells the agent where to find information, which instructions to follow, and how to continue unfinished work.

---

## Why use Intent Layer?

Have you ever experienced any of these problems while using an AI coding agent?

- Your agent forgets important instructions during long conversations.
- You repeatedly explain your project after starting a new session.
- Your agent reads hundreds of unnecessary files before making a small change.
- Your subscription usage limits are exhausted sooner than expected.
- Your agent introduces features you never requested.
- Your agent claims a task is complete without properly testing it.
- Multiple AI agents perform overlapping work.
- Your agent struggles to continue after context compaction or an interruption.

Intent Layer is designed to address these problems.

| Common problem | How Intent Layer helps |
|---|---|
| Excessive context consumption | Loads relevant documentation progressively |
| Forgotten project requirements | Maintains persistent project instructions |
| Interrupted coding sessions | Provides structured recovery checkpoints |
| Unnecessary implementation changes | Checks work against approved requirements |
| Incomplete implementation | Tracks individual requirements and their evidence |
| Repeated debugging failures | Introduces progressive debugging and retry safeguards |
| Conflicting documentation | Assigns each piece of information a primary location |
| Uncoordinated subagents | Divides independent tasks with clear responsibilities |
| Unexpected specification changes | Requires explicit approval for specification amendments |

---

## Features

### 🧠 Intelligent context management

Your coding agent receives a compact overview of the project and retrieves additional information as needed.

Instead of routinely loading every specification, design document and historical decision, the agent is guided toward the information relevant to the current task.

- Progressive context loading
- Targeted documentation retrieval
- Compact project instructions
- Reduced duplication
- Context budget recommendations

### ⚡ Token efficiency

Intent Layer is designed to reduce unnecessary token consumption by limiting repetitive research and irrelevant context.

- Reuses information already available in the session.
- Avoids routinely loading completed project history.
- Retrieves relevant specification sections.
- Keeps unnecessary subagent details out of the main conversation.
- Separates permanent instructions from temporary progress information.

> [!NOTE]
> Actual token savings depend on the project, model, workload, caching behavior and configuration. Intent Layer does not guarantee a particular percentage of savings or subscription cost.

### 🔄 Session continuity

Continue working after an interruption without having to explain your entire project again.

Intent Layer supports recovery after:

- Starting a new conversation
- Context compaction
- Subscription usage limits
- Unexpected application shutdowns
- Switching between development sessions
- Handing work over to another agent

Recovery checks the current repository state before continuing previously authorized work.

### 📋 Specification-driven development

Define what your software should do before implementation begins.

Intent Layer helps organize approved requirements into manageable development phases, implementation checklists and validation steps.

Each phase can include:

- Requirements
- Implementation tasks
- Dependencies
- Testing requirements
- Expected outcomes
- Completion evidence

### 🛡️ Specification protection

Your approved product specification remains protected throughout development.

If implementation requires a change to an approved requirement, Intent Layer identifies the affected requirement and requests your approval before amending it.

You remain in control of product decisions.

### 🔍 Evidence-based verification

Intent Layer requires evidence before a development phase can be considered complete.

Depending on the task, verification may include:

- Automated tests
- Build checks
- Runtime observations
- Real-world functionality checks
- Failure and recovery testing
- Requirement-level verification

Missing evidence is reported as an outstanding requirement.

### 🤝 Multi-agent coordination

When work can be divided safely, Intent Layer supports delegation to independent subagents.

Each subagent receives a focused task with relevant instructions and clearly defined responsibilities.

The main agent remains responsible for integration, shared components and final verification.

### 🧩 Language and framework independence

Intent Layer adapts to the existing structure and development tools of your project.

It is designed to work with projects written in languages such as:

<p align="center">
  <img src="https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/JavaScript-323330?style=flat-square&logo=javascript&logoColor=F7DF1E" alt="JavaScript" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Rust-292929?style=flat-square&logo=rust&logoColor=white" alt="Rust" />
  <img src="https://img.shields.io/badge/Go-00ADD8?style=flat-square&logo=go&logoColor=white" alt="Go" />
  <img src="https://img.shields.io/badge/C%2B%2B-00599C?style=flat-square&logo=cplusplus&logoColor=white" alt="C++" />
  <img src="https://img.shields.io/badge/Java-E76F00?style=flat-square&logo=openjdk&logoColor=white" alt="Java" />
  <img src="https://img.shields.io/badge/.NET-512BD4?style=flat-square&logo=dotnet&logoColor=white" alt=".NET" />
</p>

Your project can use its existing programming language, build system, package manager and testing framework.

---

## Quick Start

### 1. Requirements

Before installing Intent Layer, make sure you have the following.

| Requirement | Details |
|---|---|
| [Oh My Pi](https://github.com/can1357/oh-my-pi) | Installed and working |
| [Node.js](https://nodejs.org/) | Version 18 or newer |
| Project folder | A new or existing software project |
| AI model | Any suitable model configured in OMP |

Check your installed versions using your terminal.

```bash
omp --version
node --version
```

> [!IMPORTANT]
> Node.js is required to run Intent Layer's internal tools. Your own project can use any programming language and does not need npm or a package.json file.

### 2. Install the plugin

Open Oh My Pi and enter the following commands, one at a time.

```text
/marketplace add kevinkavi2001/intent-layer-omp
```

```text
/marketplace install intent-layer-omp@intent-layer-omp
```

```text
/reload-plugins
```

**Restart OMP** after installation to activate the confirmation extension.

<details>
<summary><strong>Install only for a specific project</strong></summary>

If you prefer to install Intent Layer only in the current project, open OMP in that project's root folder and use the following installation command.

```text
/marketplace install --scope project intent-layer-omp@intent-layer-omp
```

Reload the plugins and restart OMP.

Keep the same installation scope when reinstalling.

</details>

<details>
<summary><strong>Install from a local folder</strong></summary>

Download or clone this repository and add its absolute path.

```text
/marketplace add <FULL_PATH_TO_INTENT_LAYER_OMP_FOLDER>
```

```text
/marketplace install --force intent-layer-omp@intent-layer-omp
```

```text
/reload-plugins
```

Select the repository root containing `.omp-plugin/` and `plugin/`.

Restart OMP after installation.

</details>

### 3. Try it on an existing project

Want to see what Intent Layer does before allowing it to modify your project?

Open OMP in an existing project and run:

```text
/intent-layer-omp:intent-layer-research Explain how this project works, identify its main components and describe how they interact.
```

This performs read-only research by default.

You can also ask more specific questions.

```text
/intent-layer-omp:intent-layer-research How does the authentication system currently work?
```

```text
/intent-layer-omp:intent-layer-research Which files control the application's settings?
```

### 4. Set up your project

If you already have an approved project specification, provide its location.

```text
/intent-layer-omp:intent-layer-setup docs/SPEC.md
```

For an existing project without an approved specification, run:

```text
/intent-layer-omp:intent-layer-setup
```

Intent Layer will inspect your project, identify existing documentation and organize the appropriate project instructions where safe.

Review the resulting changes before committing them.

> [!IMPORTANT]
> Intent Layer does not write your initial product specification. You can create one yourself or use a separate specification-writing workflow such as Kavash Spec Kit.
>
> An approved specification is required for the complete specification-driven implementation workflow.

---

## How it works

Intent Layer organizes development into a sequence of manageable steps.

```mermaid
flowchart TD
    A["Approve your project requirements"]
    B["Set up Intent Layer"]
    C["Research existing code when needed"]
    D["Create a development plan"]
    E["Validate the plan"]
    F["Implement and test"]
    G{"All requirements verified?"}
    H["Complete the phase"]
    I["Resolve outstanding work"]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G -->|Yes| H
    G -->|No| I
    I --> F

    style A fill:#6D28D9,color:#fff,stroke:#8B5CF6
    style B fill:#1D4ED8,color:#fff,stroke:#3B82F6
    style C fill:#0E7490,color:#fff,stroke:#06B6D4
    style D fill:#1D4ED8,color:#fff,stroke:#3B82F6
    style E fill:#6D28D9,color:#fff,stroke:#8B5CF6
    style F fill:#0E7490,color:#fff,stroke:#06B6D4
    style G fill:#B45309,color:#fff,stroke:#F59E0B
    style H fill:#15803D,color:#fff,stroke:#22C55E
    style I fill:#B91C1C,color:#fff,stroke:#EF4444
```

---

## Your first development phase

Suppose you are building a browser extension, website or desktop application.

You have already approved the requirements and completed the initial setup.

Here is how you would use Intent Layer.

### Step 1 - Create a development plan

```text
/intent-layer-omp:intent-layer-phase 1
```

The agent creates a checklist covering the requirements, implementation tasks, dependencies and testing procedures for Phase 1.

### Step 2 - Validate the plan

```text
/intent-layer-omp:intent-layer-validate-phase-plan 1
```

The agent checks whether the plan covers the approved requirements and matches the current project.

| Result | Meaning |
|---|---|
| `PASS` | The plan is ready for implementation |
| `PASS_WITH_WARNINGS` | The plan is ready with reported warnings |
| `NOT_VALIDATED` | The plan requires validation |
| `FAIL` | Outstanding problems must be resolved |

A successful validation does not automatically authorize implementation.

### Step 3 - Implement the phase

```text
/intent-layer-omp:intent-layer-implement 1
```

The agent implements the authorized work, performs relevant tests and records evidence of completion.

If the approved plan has changed, the agent must revalidate it before continuing.

### Step 4 - Complete the phase

```text
/intent-layer-omp:intent-layer-closeout 1
```

The agent verifies outstanding requirements and checks the available completion evidence.

If implementation already completed all required verification and closeout, this separate command may be unnecessary.

### Step 5 - Continue to the next phase

When you are ready to begin Phase 2:

```text
/intent-layer-omp:intent-layer-phase 2
```

Repeat the validation, implementation and closeout process for the new phase.

Each phase is planned against the latest project state.

---

## Commands

All commands are available directly inside Oh My Pi after installation.

### Project setup and research

| Command | Purpose |
|---|---|
| `/intent-layer-omp:intent-layer-setup` | Set up or reorganize project context |
| `/intent-layer-omp:intent-layer-research` | Investigate how an existing project works |

### Planning and implementation

| Command | Purpose |
|---|---|
| `/intent-layer-omp:intent-layer-phase` | Create a development phase checklist |
| `/intent-layer-omp:intent-layer-validate-phase-plan` | Validate a development plan |
| `/intent-layer-omp:intent-layer-implement` | Implement an authorized phase |
| `/intent-layer-omp:intent-layer-closeout` | Verify completion and record evidence |

### Maintenance and recovery

| Command | Purpose |
|---|---|
| `/intent-layer-omp:intent-layer-recover` | Recover interrupted work |
| `/intent-layer-omp:intent-layer-update-docs` | Update relevant project documentation |
| `/intent-layer-omp:intent-layer-amend` | Propose and apply an explicitly approved specification change |
| `/intent-layer-omp:delegate-task` | Coordinate independent tasks across subagents |

---

## Practical examples

<details>
<summary><strong>Continue after reaching a subscription usage limit</strong></summary>

Once your usage allowance has reset, open your project in OMP and run:

```text
/intent-layer-omp:intent-layer-recover
```

The agent checks the available progress records, current source files and outstanding tasks before resuming authorized work.

For a read-only status report:

```text
/intent-layer-omp:intent-layer-recover Report the current progress and remaining work without modifying any files.
```

</details>

<details>
<summary><strong>Understand an unfamiliar codebase</strong></summary>

```text
/intent-layer-omp:intent-layer-research Explain the architecture, entry points, dependencies and main execution flow of this project.
```

The agent investigates the actual implementation and distinguishes verified findings from assumptions.

</details>

<details>
<summary><strong>Change an approved requirement</strong></summary>

```text
/intent-layer-omp:intent-layer-amend Add support for exporting reports as PDF files.
```

The agent identifies affected requirements and proposes the necessary specification changes.

You review the proposed changes before approving them.

Approval of a specification amendment does not automatically authorize its implementation.

</details>

<details>
<summary><strong>Update outdated documentation</strong></summary>

```text
/intent-layer-omp:intent-layer-update-docs Update the documentation affected by the recently completed authentication changes.
```

The agent updates relevant documentation while preserving the approved specification.

</details>

<details>
<summary><strong>Delegate independent work to multiple agents</strong></summary>

```text
/intent-layer-omp:delegate-task Investigate the frontend and backend test failures independently and report their root causes.
```

The main agent coordinates independent investigations and reviews the combined findings.

</details>

<details>
<summary><strong>Recover after context compaction</strong></summary>

```text
/intent-layer-omp:intent-layer-recover Identify the last verified checkpoint and continue the current authorized task.
```

The agent checks the latest project state and continues only when the available evidence supports doing so.

</details>

---

## How context management works

Traditional coding-agent workflows can accumulate large amounts of information as a project grows.

Intent Layer separates project information according to its purpose.

| Information | When the agent needs it |
|---|---|
| Essential project instructions | During ordinary project work |
| Current progress | When determining the next task |
| Active task checkpoint | When continuing unfinished work |
| Product specification | When relevant requirements apply |
| Design documentation | When working on visual features |
| Engineering rules | When applicable to the current task |
| Historical decisions | When their reasoning becomes relevant |
| Completed phase records | When historical evidence is needed |
| Recovery instructions | After an interruption or handoff |

This approach is known as **progressive disclosure**.

The agent starts with a compact overview and expands its knowledge when the task requires additional detail.

### Example

Imagine a project containing 500 pages of documentation.

A small change to a login button may require only:

- The applicable project instructions
- The relevant design requirements
- The authentication component
- The associated tests

Intent Layer guides the agent toward those specific sources while preserving any additional requirements needed for a correct implementation.

---

## Frequently asked questions

<details>
<summary><strong>Do I need programming knowledge?</strong></summary>

You can use the guided commands without writing the plugin's internal scripts yourself.

You should understand your product requirements and review the changes and decisions proposed by the coding agent.

</details>

<details>
<summary><strong>Does Intent Layer work with existing projects?</strong></summary>

Yes. Intent Layer inspects existing project structures, instructions, documentation and development conventions.

It attempts to reuse established sources of information and avoid creating duplicate documentation.

</details>

<details>
<summary><strong>Does it work with new projects?</strong></summary>

Yes. You can begin with an approved specification and use Intent Layer to organize your development workflow from the beginning.

</details>

<details>
<summary><strong>Does it reduce token consumption?</strong></summary>

Intent Layer is designed to reduce unnecessary context loading, repeated research and duplicated information.

The additional planning and verification steps also consume tokens. The overall benefit depends on the complexity and duration of the project.

Controlled comparisons are needed to establish measurable savings.

</details>

<details>
<summary><strong>Does it work with Claude, GPT, Kimi, DeepSeek and other models?</strong></summary>

Intent Layer is designed to be provider-independent.

It uses the model configured in Oh My Pi. Actual results depend on the model's capabilities, instruction following, tool support and available context window.

Individual models and providers may require separate compatibility testing.

</details>

<details>
<summary><strong>Does it require additional subscriptions or API keys?</strong></summary>

Intent Layer itself is free and does not require a separate subscription or API key.

You still need the appropriate access to the AI model you use through OMP.

</details>

<details>
<summary><strong>Does it replace memory systems, MCP servers or code intelligence tools?</strong></summary>

No. Intent Layer can work alongside existing tools, including:

- Persistent memory systems
- MCP servers
- Language servers
- Code graphs
- Symbol search tools
- Testing and debugging tools

These systems must be installed and configured separately.

</details>

<details>
<summary><strong>Does it automatically modify my approved requirements?</strong></summary>

No. Changes to approved specifications require the dedicated amendment workflow and explicit approval.

Ordinary implementation, recovery and documentation commands do not authorize changes to the approved specification.

</details>

<details>
<summary><strong>Do I need Kavash Spec Kit?</strong></summary>

No. Kavash Spec Kit is optional.

Intent Layer supports approved specifications created through other compatible workflows, including specifications maintained in a single Markdown file or coordinated across multiple modules.

</details>

<details>
<summary><strong>Do I need to run setup every time?</strong></summary>

No. Setup is generally performed once per project.

Run it again when you need to reconcile major structural changes, migrate an existing project or review its context organization.

</details>

<details>
<summary><strong>Will uninstalling the plugin delete my project documentation?</strong></summary>

No. Removing the plugin leaves previously generated project documentation and instructions in place.

If you permanently stop using Intent Layer, review and update the remaining workflow instructions separately.

</details>

---

## Updating Intent Layer

To update an existing GitHub marketplace installation, run these commands inside OMP.

```text
/marketplace update intent-layer-omp
```

```text
/marketplace upgrade intent-layer-omp@intent-layer-omp
```

```text
/reload-plugins
```

Restart OMP to load the updated confirmation extension.

> [!IMPORTANT]
> The marketplace update command refreshes the available plugin information. The marketplace upgrade command installs the updated plugin. Both steps are necessary for the documented update procedure.

See the [Changelog](CHANGELOG.md) for version history and improvements.

---

## Troubleshooting

| Problem | Recommended action |
|---|---|
| Commands are missing | Reload plugins and restart OMP |
| An older version is still installed | Run the complete update procedure |
| Setup cannot find the specification | Provide the correct specification path |
| A development phase cannot begin | Check its validation status and outstanding requirements |
| A development phase cannot close | Review missing tests and completion evidence |
| The agent loses track of progress | Run the recovery command |
| The agent reports a specification conflict | Review the affected requirement and proposed amendment |
| Subagents are not being used | Check whether the tasks can be completed independently |
| Project instructions are missing | Start OMP from the project's root directory |

<details>
<summary><strong>Force a plugin reinstallation</strong></summary>

```text
/marketplace install --force intent-layer-omp@intent-layer-omp
```

```text
/reload-plugins
```

Restart OMP after reinstalling.

</details>

<details>
<summary><strong>Understanding repeated validation failures</strong></summary>

If validation repeatedly fails, check for:

- Missing or outdated requirements
- Incorrect file paths
- Missing evidence
- Changes made after plan validation
- Conflicting project instructions
- Unsupported validation commands
- Incomplete development checklists

Resolve the underlying issue before attempting to continue implementation.

</details>

---

## Advanced documentation

The following sections are intended for experienced users, maintainers and developers who want to understand the internal workflow.

<details>
<summary><strong>Project structure and generated documentation</strong></summary>

Intent Layer adapts to existing project conventions.

A new specification-driven project may use the following structure.

```text
.omp/
  AGENTS.md
  RULES.md
  intent-layer.json
  rules/

docs/
  AGENTS.md
  SPEC.md
  SPEC_INDEX.md
  ROADMAP.md
  PROGRESS.md
  CURRENT_TASK.md
  SESSION_START.md
  RULES.md
  DESIGN.md
  DECISIONS.md
  SCENARIOS.md
  GLOSSARY.md
  PHASE1_IMPLEMENTATION_CHECKLIST.md
  history/
    PROGRESS_ARCHIVE.md
```

Some files are optional and created only when relevant. The approved specification must exist independently before specification-driven delivery.

| File | Responsibility |
|---|---|
| `AGENTS.md` | Project navigation and essential instructions |
| `RULES.md` | Applicable development constraints |
| `SPEC.md` | Approved product requirements |
| `SPEC_INDEX.md` | Navigation for large specifications |
| `ROADMAP.md` | Development phases and direction |
| `PROGRESS.md` | Current implementation status |
| `CURRENT_TASK.md` | Active task checkpoint |
| `SESSION_START.md` | Session recovery guidance |
| `DESIGN.md` | Visual and design decisions |
| `DECISIONS.md` | Important engineering decisions |
| `SCENARIOS.md` | Relevant user and operational scenarios |
| `GLOSSARY.md` | Project-specific terminology |

Further reading:

- [Document system](plugin/skills/intent-layer-omp/references/document-system.md)
- [Documentation templates](plugin/skills/intent-layer-omp/references/templates.md)
- [Configuration reference](plugin/skills/intent-layer-omp/references/templates/configuration.md)

</details>

<details>
<summary><strong>Configuration and specification profiles</strong></summary>

Custom project configuration belongs in `.omp/intent-layer.json`.

Supported configuration concepts include:

- `documentProfile` for choosing the appropriate documentation structure.
- `specificationRoot` for locating the configured specification root.
- `specificationFiles` for additional independent specification sources.
- `ownerAbsenceWaivers` for justified exceptions to documentation requirements.

The default `full` document profile provides comprehensive project documentation.

The `small` profile supports projects that require a reduced documentation structure while retaining essential progress, checkpoint and engineering-rule responsibilities.

Specification organization is independent of the document profile.

| Specification profile | Structure |
|---|---|
| Unified | One primary specification file |
| Modular | A coordinated specification root with individual modules |

Example unified specification:

```text
docs/SPEC.md
```

Example modular specification:

```text
docs/spec/SPEC.md
```

Listing a specification file in the configuration does not establish approval.

Intent Layer's internal scripts perform routing-level checks for modular specifications. Where applicable, use the selected specification workflow's own validation procedure for complete integrity checks.

Further reading:

- [Specification routing](plugin/skills/intent-layer-omp/references/specification-routing.md)
- [Specification integrity](plugin/skills/intent-layer-omp/references/spec-integrity.md)
- [Specification impact and amendments](plugin/skills/intent-layer-omp/references/spec-impact-gate.md)

</details>

<details>
<summary><strong>Development phases and verification</strong></summary>

Each development phase maintains traceability between approved requirements, implementation work, dependencies, tests and completion evidence.

A validated phase becomes eligible for implementation when its current content and recorded validation state agree.

Changes to an approved plan may require revalidation.

The validation workflow detects conditions including:

- A recorded digest no longer matches plan-bearing content.
- Fenced examples that impersonate validation headings or fields.
- Missing requirements or work packages.
- Invalid dependencies or unavailable source references.
- Missing automated or real-world verification.
- Incomplete or contradictory completion evidence.

Completed checklists remain historical records. Preserve their existing evidence and integrity seals during upgrades.

New closeouts use v3 seals. Older open plans may require migration and formal revalidation. Use full Git history when performing history-dependent validation.

Further reading:

- [Phased delivery](plugin/skills/intent-layer-omp/references/phased-delivery.md)
- [Phase plan validation](plugin/skills/intent-layer-omp/references/phase-plan-validation.md)
- [Phase checklist template](plugin/skills/intent-layer-omp/references/templates/phase-checklist.md)
- [Closeout procedure](plugin/skills/intent-layer-omp/references/closeout-procedure.md)

</details>

<details>
<summary><strong>Context loading and recommended token budgets</strong></summary>

Intent Layer keeps commonly loaded instructions compact and retrieves detailed guidance when relevant.

| Context source | Suggested size |
|---|---:|
| Root `.omp/AGENTS.md` | 2,000 tokens or less |
| Sticky `.omp/RULES.md` | 700 tokens or less |
| Individual context router | 1,500 tokens or less |
| Local `AGENTS.md` | 4,000 tokens or less |

These are recommendations. Actual requirements depend on repository complexity.

Raw token estimates exclude additional provider instructions, memory, imported context and loaded workflow references.

Structural validation alone cannot establish what the model received. Without direct inspection of the effective system prompt, report `effective_prompt: unverified`.

Validation also checks for potential collisions involving OMP sticky identities `RULES@project` and `RULES`.

Further reading:

- [OMP context integration](plugin/skills/intent-layer-omp/references/omp-surfaces.md)
- [Evidence routing](plugin/skills/intent-layer-omp/references/evidence-routing.md)
- [Staleness controls](plugin/skills/intent-layer-omp/references/staleness-controls.md)

</details>

<details>
<summary><strong>Session recovery and multi-agent delegation</strong></summary>

Recovery verifies current project state against recorded checkpoints and previously authorized work.

Unexpected changes, conflicting evidence or invalid plans may require further investigation before execution continues.

Delegation is appropriate when at least two independent tasks can be assigned without conflicting ownership.

The main agent retains responsibility for shared contracts, integration and final verification.

Existing repository-wide graph intelligence, configured durable memory, language servers, linters and formatters can be used when available.

Further reading:

- [Execution continuity](plugin/skills/intent-layer-omp/references/execution-continuity.md)
- [Delegation workflow](plugin/skills/intent-layer-omp/references/delegation-workflow.md)
- [Delegation procedure](plugin/skills/intent-layer-omp/references/delegation-procedure.md)
- [Progressive debugging](plugin/skills/intent-layer-omp/references/progressive-debugging.md)

</details>

<details>
<summary><strong>Specification changes and confirmation safeguards</strong></summary>

Unexpected implementation findings are classified using three outcomes.

| Outcome | Action |
|---|---|
| `NO_AMENDMENT` | Continue within the approved requirements |
| `AMENDMENT_REQUIRED` | Pause affected work and propose a specification amendment |
| `NEEDS_PRODUCT_DECISION` | Request the necessary product decision |

The amendment workflow begins with a read-only assessment and presents the proposed changes for explicit approval.

Only approved sections and affected documentation are updated. Materially affected open plans require revalidation.

The bundled confirmation extension provides interactive safeguards for certain sensitive workflow decisions.

- Confirmation tokens must originate from the relevant helper.
- Declined confirmation blocks the protected operation.
- Interactive confirmation requires an available user.
- A new conversation requires fresh confirmation when applicable.

The extension is an interactive safeguard with a limited scope. It cannot prevent every possible method of bypassing confirmation.

See the [confirmation extension](plugin/extensions/confirmation-gate.mjs) for implementation details.

</details>

<details>
<summary><strong>Manual validation and diagnostic tools</strong></summary>

The following commands are intended for use from a local checkout of this plugin repository.

Replace the example paths with the appropriate project or checklist paths.

**Detect project state**

```bash
node plugin/skills/intent-layer-omp/scripts/detect-state.mjs <TARGET_PROJECT>
```

**Analyze project structure**

```bash
node plugin/skills/intent-layer-omp/scripts/analyze-structure.mjs <TARGET_PROJECT>
```

**Estimate context token usage**

```bash
node plugin/skills/intent-layer-omp/scripts/estimate-tokens.mjs <TARGET_PROJECT>
```

**Validate project context**

```bash
node plugin/skills/intent-layer-omp/scripts/validate-context.mjs <TARGET_PROJECT> --strict
```

**Check phase readiness**

```bash
node plugin/skills/intent-layer-omp/scripts/phase-plan-state.mjs <PHASE_CHECKLIST> --repository <TARGET_PROJECT> --check
```

Strict validation reports structural problems and warnings. Token budget recommendations are advisory.

Use `--verbose` when detailed historical validation findings are required.

See the [script execution guide](plugin/skills/intent-layer-omp/references/script-execution.md).

</details>

## Invocation model

Intent Layer is designed for on-demand use. The full skill is not an always-on coding policy.

Ordinary development follows the project's compact instructions and applicable local guidance.

Detailed workflows are loaded when you explicitly invoke the associated command or request the relevant Intent Layer operation.

Avoid copying entire skill definitions, command procedures or reference documents into permanently loaded project instructions.

---

## Compatibility

| Component | Details |
|---|---|
| Current development version | `2.4.0-dev.14` |
| Latest tagged release | `2.3.0` |
| Supported OMP baseline | `18.1.18` |
| Development runtime target | `19.7.0` |
| Minimum Node.js version | `18` |
| Development Node.js target | `24.19.0` |
| External npm dependencies | None |
| License | MIT |

Marketplace installation is the supported distribution contract. It preserves the documented namespaced commands.

Recheck plugin discovery, commands and extension behavior when upgrading OMP.

Version 2.3.0 adds proportional runtime observation, progressive debugging and repeated-failure safeguards.

See the [complete version history](CHANGELOG.md) for subsequent improvements.

---

## Developer information

<details>
<summary><strong>Repository structure</strong></summary>

```text
.github/ISSUE_TEMPLATE/
.omp-plugin/marketplace.json
plugin/
  package.json
  agents/
  commands/
  extensions/
  skills/
    intent-layer-omp/
      SKILL.md
      references/
      scripts/
tests/
  intent-layer.test.mjs
  omp-command-e2e.mjs
  omp-confirmation-e2e.mjs
  omp-workflow-e2e.mjs
  omp-behavior-e2e.mjs
  omp-domain-e2e.mjs
CHANGELOG.md
LICENSE
README.md
```

| Directory | Purpose |
|---|---|
| [Commands](plugin/commands/) | User-facing workflows |
| [Agents](plugin/agents/) | Specialized subagent definitions |
| [Extensions](plugin/extensions/) | Interactive confirmation safeguards |
| [Skills](plugin/skills/intent-layer-omp/) | Core skill and instructions |
| [References](plugin/skills/intent-layer-omp/references/) | Detailed workflow documentation |
| [Scripts](plugin/skills/intent-layer-omp/scripts/) | Validation and diagnostic utilities |
| [Tests](tests/) | Automated and integration tests |

</details>

<details>
<summary><strong>Running tests</strong></summary>

Run the following commands from a local checkout of this repository.

**Automated tests**

```bash
npm test
```

**OMP installation and command discovery**

```bash
npm run test:e2e:omp
```

**Confirmation extension**

```bash
npm run test:confirmation:omp
```

**Workflow and session recovery**

```bash
npm run test:workflow:omp
```

**Subagent behavior and isolation**

```bash
npm run test:domain:omp
```

**Offline behavior evaluation**

```bash
npm run test:behavior:harness
```

The integration test in `tests/omp-command-e2e.mjs` checks plugin discovery, installed command behavior and context integration.

Some integration tests require a working OMP executable on `PATH`.

Live model evaluations require separate credentials and may incur API charges.

```bash
npm run eval:skill -- --model=anthropic/<model-id>
npm run test:behavior:omp -- --model=anthropic/<model-id>
```

Passing offline tests establishes specific workflow behavior within the tested environment. Live model performance and token efficiency require separate evaluation.

</details>

<details>
<summary><strong>Detailed technical reference and migration guidance</strong></summary>

Developers maintaining older installations can consult the detailed technical reference for version-specific migration procedures, validation behavior, historical evidence handling and compatibility considerations.

- [Detailed technical reference for 2.4.0-dev.14](https://github.com/kevinkavi2001/intent-layer-omp/blob/95797cbd5d918a75bced41c0fc6ede8aa20ce4e5/README.md)
- [Core skill definition](plugin/skills/intent-layer-omp/SKILL.md)
- [Changelog](CHANGELOG.md)

</details>

---

## Support and feedback

Found a problem? Have an idea for an improvement? Need help getting started?

Choose the appropriate option below.

<div align="center">

  <a href="https://github.com/kevinkavi2001/intent-layer-omp/issues/new?template=bug_report.yml">
    <img src="https://img.shields.io/badge/Report_a_Bug-DC2626?style=for-the-badge&logo=github&logoColor=white" alt="Report a Bug" />
  </a>
  <a href="https://github.com/kevinkavi2001/intent-layer-omp/issues/new?template=feature_request.yml">
    <img src="https://img.shields.io/badge/Request_a_Feature-7C3AED?style=for-the-badge&logo=github&logoColor=white" alt="Request a Feature" />
  </a>
  <a href="https://github.com/kevinkavi2001/intent-layer-omp/issues/new?template=question.yml">
    <img src="https://img.shields.io/badge/Ask_a_Question-0284C7?style=for-the-badge&logo=github&logoColor=white" alt="Ask a Question" />
  </a>

</div>

<br>

| Category | When to use it |
|---|---|
| [Bug Report](https://github.com/kevinkavi2001/intent-layer-omp/issues/new?template=bug_report.yml) | Something is broken or behaving unexpectedly |
| [Feature Request](https://github.com/kevinkavi2001/intent-layer-omp/issues/new?template=feature_request.yml) | You would like a new capability or improvement |
| [Question](https://github.com/kevinkavi2001/intent-layer-omp/issues/new?template=question.yml) | You need help with installation, configuration or usage |

Please search [existing issues](https://github.com/kevinkavi2001/intent-layer-omp/issues) before submitting a new report.

> [!WARNING]
> GitHub issues are public. Remove API keys, passwords, authentication tokens, personal information and confidential project details before sharing screenshots or logs.

### Contribution policy

Bug reports, feature suggestions, questions and constructive feedback are welcome.

Development is currently maintained by the repository owner. External pull requests are restricted to invited collaborators.

---

## Acknowledgements

Intent Layer OMP builds upon ideas and techniques from the following projects.

| Project | Contribution |
|---|---|
| [Oh My Pi](https://github.com/can1357/oh-my-pi) | Coding agent platform |
| [Crafter Station Intent Layer](https://github.com/crafter-station/skills/tree/main/context-engineering/intent-layer) | Original Intent Layer skill and context organization concepts |
| [Superpowers](https://github.com/obra/superpowers/blob/main/skills/subagent-driven-development/SKILL.md) | Subagent-driven development and delegation concepts |
| [Fablize](https://github.com/fivetaku/fablize) | Runtime observation, progressive diagnosis and repeated-failure handling |
| Kavash Spec Kit | Specification integrity and approved amendment workflow |

Intent Layer OMP is an independent community-maintained project for Oh My Pi.

---

## License

Released under the [MIT License](LICENSE).

Original Intent Layer skill copyright belongs to Crafter Station.

OMP adaptation copyright belongs to the Intent Layer OMP contributors.

---

<div align="center">

  <h3>Build with clarity. Continue with confidence.</h3>

  <p>
    If Intent Layer OMP improves your development workflow,<br>
    consider giving the repository a star.
  </p>

  <a href="https://github.com/kevinkavi2001/intent-layer-omp/stargazers">
    <img src="https://img.shields.io/github/stars/kevinkavi2001/intent-layer-omp?style=for-the-badge&logo=github&color=EAB308&labelColor=1E293B" alt="GitHub Stars" />
  </a>
  <a href="https://github.com/kevinkavi2001/intent-layer-omp/issues">
    <img src="https://img.shields.io/github/issues/kevinkavi2001/intent-layer-omp?style=for-the-badge&logo=github&color=2563EB&labelColor=1E293B" alt="GitHub Issues" />
  </a>

  <br><br>

  <strong>Maintained by <a href="https://github.com/kevinkavi2001">Kavin Vikraman</a></strong>

  <br><br>

  <a href="#quick-start">Quick Start</a> &nbsp; | &nbsp;
  <a href="#commands">Commands</a> &nbsp; | &nbsp;
  <a href="#frequently-asked-questions">FAQ</a> &nbsp; | &nbsp;
  <a href="CHANGELOG.md">Changelog</a> &nbsp; | &nbsp;
  <a href="LICENSE">License</a>

</div>
