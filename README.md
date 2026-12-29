# Intent Layer OMP 2.4.0-dev.14

<p align="center">
  <img src="assets/intent-layer.gif" width="920" alt="An octopus with a brain-shaped head sends pulses to Grok, GLM, Claude, OpenAI, Kimi, DeepSeek and Muse.">
</p>

<p align="center">
  <a href="#install">Install</a> &nbsp; / &nbsp;
  <a href="#upgrade">Upgrade</a> &nbsp; / &nbsp;
  <a href="#commands">Commands</a> &nbsp; / &nbsp;
  <a href="#model-roles">Models</a> &nbsp; / &nbsp;
  <a href="TOOLS.md">Recommended tools</a> &nbsp; / &nbsp;
  <a href="https://github.com/kevinkavi2001/intent-layer-omp/issues/new/choose">Get help</a>
</p>

**Intent Layer helps [Oh My Pi](https://github.com/can1357/oh-my-pi) pick up where you left off.** It points the agent to relevant files, turns approved requirements into a checklist and records which tests passed. You can use it to understand an existing project before changing anything.

## Install

Open OMP in your project's top-level folder. The plugin needs **Node.js 18+**. Your project can use any language. Run these commands **one at a time inside OMP**, then restart OMP to load the confirmation extension.

```text
/marketplace add kevinkavi2001/intent-layer-omp
/marketplace install intent-layer-omp@intent-layer-omp
/reload-plugins
```

**Try it on an existing project.** This first question is read-only and needs no project setup or specification.

```text
/intent-layer-omp:intent-layer-research Where does this app start, and which files should I read first?
```

## Upgrade

Already installed? Run these in order, then restart OMP.

```text
/marketplace update intent-layer-omp
/marketplace upgrade intent-layer-omp@intent-layer-omp
/reload-plugins
```

## Commands

Replace `<required>` and `[optional]` with your own values, leaving out the brackets. For `<phase>`, use a number like `1`, a phase name from your roadmap or a follow-up ID.

| Command | When to use it |
|---|---|
| `/intent-layer-omp:intent-layer-research <question>` | Find out how existing code works. |
| `/intent-layer-omp:intent-layer-setup [spec-path]` | Organize project instructions and progress files. Usually run once per project. |
| `/intent-layer-omp:intent-layer-phase <phase>` | Turn approved requirements into a checklist. |
| `/intent-layer-omp:intent-layer-validate-phase-plan <phase>` | Check the plan against the requirements and current code. |
| `/intent-layer-omp:intent-layer-implement <phase>` | Start the validated work and run checks. |
| `/intent-layer-omp:intent-layer-closeout <phase>` | Verify remaining evidence and close a finished phase. |
| `/intent-layer-omp:intent-layer-recover [task]` | Check progress after an interruption and resume authorized work when safe. |
| `/intent-layer-omp:intent-layer-amend [change-or-amendment-id]` | Review a proposed requirement change before approving it. |
| `/intent-layer-omp:intent-layer-update-docs [change]` | Update project documentation affected by a change. |
| `/intent-layer-omp:delegate-task <work>` | Split independent tasks between agents. |

## Do I need a specification?

A **specification** describes what your software should do and how you will know it works. **Intent Layer does not write the initial specification for new or existing projects.** You need an approved spec to plan and implement phases.

| Starting point | What to do first |
|---|---|
| New project | Write the requirements yourself or use a spec-writing tool. Group them into phases with a clear outcome and a test for each. |
| Existing code, no spec | Use research to understand current behavior. Decide what to keep or change, then write and approve the requirements separately. Setup can organize guidance where safe without a spec. |
| Approved spec ready | Run setup with the path to your main document, such as `docs/SPEC.md` or the root of a multi-file spec. |

**Example phase outcome** "Users can export a CSV. When they open the file, its headers and rows match the filtered table."

<details>
<summary><strong>Walk through Phase 1 with an approved spec</strong></summary>

Run one command at a time. Review the files setup creates or changes, then review the plan before implementation.

```text
/intent-layer-omp:intent-layer-setup docs/SPEC.md
/intent-layer-omp:intent-layer-phase 1
/intent-layer-omp:intent-layer-validate-phase-plan 1
```

After `PASS` or `PASS_WITH_WARNINGS`, review any warnings. Run the next command when you are ready to authorize coding.

```text
/intent-layer-omp:intent-layer-implement 1
```

If implementation already closed the phase, you're done. Otherwise, complete any outstanding checks and run the closeout command.

```text
/intent-layer-omp:intent-layer-closeout 1
```

If requirements change, review the proposed amendment and approve its exact changes separately. Revalidate affected plans before continuing.

</details>

## Model roles

OMP can choose models automatically. For more control, assign different models to planning, implementation and review. You can use a single provider or mix models across roles. Examples include **Claude, OpenAI's GPT models, Kimi, DeepSeek, GLM, Grok and Muse**, depending on what you have configured in OMP.

<details>
<summary><strong>Recommended starting configuration for Anthropic users</strong></summary>

This setup favors quality over cost. Open `/model` in OMP to check available models. Merge the roles you want into `~/.omp/agent/config.yml`. Keep only one `modelRoles` section.

```yaml
modelRoles:
  web: web/exa
  vision: anthropic/claude-opus-5-6:high
  smol: anthropic/claude-opus-5-6:high
  tiny: anthropic/claude-haiku-5-5:medium
  judge: anthropic/claude-haiku-5-5:low
  commit: anthropic/claude-sonnet-5-6:medium
  task: anthropic/claude-opus-5-6:high
  slow: anthropic/claude-fable-5-2:xhigh
  plan: anthropic/claude-fable-5-2:xhigh
  default: anthropic/claude-opus-5-6:xhigh
  advisor: anthropic/claude-fable-5-2:high
  widget: anthropic/claude-sonnet-5-6:high
```

Use the exact `provider/model-id` available in your account. The optional suffix sets reasoning effort. Choose a model that supports images for `vision`. The `web` role uses a search service.

To reduce cost, try a smaller model for `smol` and `widget` first. See [OMP model roles](https://github.com/can1357/oh-my-pi/blob/main/site/src/docs/pages/models/roles.mdx).

</details>

## Recommended tools

Start with a language server for code navigation. Add one code graph to trace dependencies across files and a memory service if you want to recall decisions across sessions.

[Compare tools and see OMP setup instructions](TOOLS.md). All integrations are optional and configured separately.

## Invocation model

The full skill is not an always-on coding policy. Ordinary work uses short project instructions. Detailed procedures load on demand, which can reduce repeated reading. Token savings vary by task and model.

<details>
<summary><strong>Configuration, troubleshooting and developer notes</strong></summary>

- **Commands missing?** Restart OMP in the project root. Marketplace installation is the supported distribution contract.
- **Only want this project?** Use `/marketplace install --scope project intent-layer-omp@intent-layer-omp` for the install step.
- **Upgrading older plans?** Keep completed checklists intact and revalidate open plans. See the [migration guide](https://github.com/kevinkavi2001/intent-layer-omp/blob/95797cbd5d918a75bced41c0fc6ede8aa20ce4e5/README.md#upgrading-open-work).

Setup can create or reuse these files.

```text
.omp/AGENTS.md           Project map
.omp/RULES.md            Persistent instructions
.omp/intent-layer.json   Optional configuration
docs/PROGRESS.md         Current progress
docs/CURRENT_TASK.md     Active checkpoint
```

In `.omp/intent-layer.json`, `documentProfile` controls the documentation layout, `specificationRoot` identifies the configured specification root and `ownerAbsenceWaivers` records justified exceptions. See the [configuration guide](plugin/skills/intent-layer-omp/references/templates/configuration.md).

Validation checks for collisions with OMP sticky identities `RULES@project` and `RULES`. It flags plans whose recorded digest no longer matches plan-bearing content and fenced examples that impersonate validation headings or fields.

**Version**

`2.4.0-dev.14` is a development build of the upcoming 2.4.0 release. The package, marketplace and README versions must match.

**Development checks**

Run `npm test` in this repository. The OMP discovery test is in `tests/omp-command-e2e.mjs`. Version 2.3.0 adds proportional runtime observation and repeated-failure checks. See the [changelog](CHANGELOG.md) and [technical reference](plugin/skills/intent-layer-omp/references/).

</details>

## Help and feedback

[Report a bug](https://github.com/kevinkavi2001/intent-layer-omp/issues/new?template=bug_report.yml) &nbsp; / &nbsp; [Request a feature](https://github.com/kevinkavi2001/intent-layer-omp/issues/new?template=feature_request.yml) &nbsp; / &nbsp; [Ask a question](https://github.com/kevinkavi2001/intent-layer-omp/issues/new?template=question.yml)

Issues are public. Remove secrets and private project details before sharing logs. Pull requests are limited to collaborators.

<details>
<summary>Credits and license</summary>

Adapted from [Crafter Station's Intent Layer](https://github.com/crafter-station/skills/tree/main/context-engineering/intent-layer), with delegation ideas from [Superpowers](https://github.com/obra/superpowers/blob/main/skills/subagent-driven-development/SKILL.md) and debugging ideas from [Fablize](https://github.com/fivetaku/fablize). Kavash Spec Kit is a private, optional skill for writing specifications.

[MIT license](LICENSE) &nbsp; / &nbsp; [Artwork credits](TOOLS.md#artwork)

</details>

Maintained by [Kavin](https://github.com/kevinkavi2001) &nbsp; / &nbsp; Independent community plugin for Oh My Pi
