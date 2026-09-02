# Bundled script execution

Use this protocol whenever an Intent Layer workflow runs a bundled Node script. Command expansion does not guarantee a current working directory or expose the plugin installation path, so never rely on `node scripts/...`, a repository-relative plugin path, or a guessed versioned cache location.

1. Capture the target repository as an absolute path before changing directories. Capture a phase checklist as an absolute path too, or pass its repository-relative path together with `--repository <absolute-repository>`.
2. If the loaded skill attribution provides a trusted absolute skill directory, run the requested file from that directory using its absolute path. Ordinary slash-command expansion does not provide this path, so the resource-materialization branch below is the normal command workflow.
3. Otherwise read the exact OMP resources below and materialize their contents unchanged in one newly created temporary directory:
   - every script needs `skill://intent-layer-omp/scripts/common.mjs`;
   - `validate-context.mjs` also needs `skill://intent-layer-omp/scripts/phase-plan-state.mjs`;
   - read the requested script from `skill://intent-layer-omp/scripts/<script-name>`.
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
