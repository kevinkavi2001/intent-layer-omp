# Bundled script execution

Use this protocol whenever an Intent Layer workflow runs a bundled Node script. Command expansion does not guarantee a current working directory or expose the plugin installation path, so never rely on `node scripts/...`, a repository-relative plugin path, or a guessed versioned cache location.

1. Capture the target repository as an absolute path before changing directories. Capture a phase checklist as an absolute path too, or pass its repository-relative path together with `--repository <absolute-repository>`.
2. If the loaded skill attribution provides a trusted absolute skill directory, run the requested file from that directory using its absolute path. Ordinary slash-command expansion does not provide this path, so the resource-materialization branch below is the normal command workflow.
3. Otherwise read the exact OMP resources below with the `:raw` selector and materialize their complete source unchanged in one newly created temporary directory:
   - every script needs `skill://intent-layer-omp/scripts/common.mjs:raw`;
   - `validate-context.mjs` also needs `skill://intent-layer-omp/scripts/phase-plan-state.mjs:raw`;
   - read the requested script from `skill://intent-layer-omp/scripts/<script-name>:raw`.
   OMP normally summarizes long code files when no selector is supplied; summaries omit source and cannot be executed. `:raw` disables that summarization. If output is truncated, request consecutive raw ranges such as `:raw:1-200` and `:raw:201-400` until EOF, without gaps or overlaps. Copy only source text, never tool wrappers, line labels, or truncation/elision notices. Do not execute incomplete materializations. Run `node --check` on every materialized file before invoking the entry point; syntax success alone does not prove a faithful copy.
4. Run Node against the absolute materialized script path and absolute target arguments. Do not scan or glob OMP caches to locate an installation.
5. Remove only the temporary directory created for this invocation after capturing stdout, stderr, and exit status. If cleanup cannot be proved safe, leave it and report the exact path.

Canonical forms:

```text
node <absolute-script-path>/detect-state.mjs <absolute-repository>
node <absolute-script-path>/analyze-structure.mjs <absolute-repository>
node <absolute-script-path>/estimate-tokens.mjs <absolute-repository>
node <absolute-script-path>/validate-context.mjs <absolute-repository> --strict
node <absolute-script-path>/phase-plan-state.mjs <absolute-checklist> --repository <absolute-repository> [--check]
```

The scripts inspect or validate the target repository. They do not establish semantic truth, and the target repository does not need to use Node.

All executable helpers support `--help`; invalid options exit with status 2. On `phase-plan-state.mjs`, `--repository` resolves a relative checklist path and checks that its real path is inside that repository. It does not inspect source, tests, or the specification: the agent must separately compare those evidence bases with current reality.
