# Bundled script execution

Use OMP 18.1.18 or newer. Its native `bash` tool resolves internal skill URLs to installed paths. This works from marketplace commands without knowing an installation/cache directory.

1. Capture the target repository and checklist as absolute paths. Never assume the current working directory is the installed skill directory.
2. Run the installed helper directly through OMP's `bash` tool:

```text
node skill://intent-layer-omp/scripts/validate-context.mjs <absolute-repository> --strict
node skill://intent-layer-omp/scripts/detect-state.mjs <absolute-repository>
node skill://intent-layer-omp/scripts/analyze-structure.mjs <absolute-repository>
node skill://intent-layer-omp/scripts/phase-plan-state.mjs <absolute-checklist> --repository <absolute-repository> --check
```

Quote filesystem arguments for the active shell. Do not append `:raw` to an executable URL. Resource resolution is an OMP tool feature, not ordinary terminal or Node syntax.

3. Capture stdout, stderr, and exit status. The entry point resolves sibling imports itself. Do not read or transcribe helper source merely to execute it.

## Fallback only after a demonstrated resolution failure

If trusted skill attribution or a resource result supplies an absolute source path, run that original file directly. Do not scan or glob OMP caches or guess versioned directories.

If neither method works, prefer a byte-preserving filesystem copy of the complete scripts directory from a verified source. Only when no such mechanism exists may source be materialized: read `skill://intent-layer-omp/scripts/<script-name>:raw` and each relative import with complete consecutive raw ranges until EOF. Every script needs `common.mjs`; `validate-context.mjs` also needs `phase-plan-state.mjs` and `context-freshness.mjs`. Copy only source, never wrappers or line labels. Compare original bytes/hashes when available and run `node --check` on every file. If fidelity or completeness cannot be established, stop; syntax success alone is insufficient.

Use one new temporary directory, absolute script/target paths, and remove only that invocation's verified temporary directory after capturing results. Never change a target repository to make scripts discoverable.

## Helper scope

All executable helpers support `--help`; invalid options exit 2. `phase-plan-state.mjs <absolute-checklist> --repository <absolute-repository>` reports state; add `--check` to enforce readiness. Repository containment is checked, but specification and source semantics remain the agent's responsibility. The target repository need not use Node.
