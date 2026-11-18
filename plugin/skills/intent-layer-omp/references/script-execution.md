# Bundled script execution

Use OMP 18.1.18 or newer. Resolve an installed helper's physical path before passing it to Node. OMP's native shell can resolve file-backed skill URLs with `realpath`; external programs do not inherit that virtual filesystem. On OMP 18.10.4, passing a literal `skill://` argument to Node fails with `MODULE_NOT_FOUND`.

1. Capture the target repository and checklist as absolute paths. Never assume the current working directory is the installed skill directory.
2. Use the marketplace skill's actual catalog name and source path. On collision the catalog may expose `intent-layer-omp/intent-layer-omp` for this package while the bare name belongs to a local skill. Resolve helpers relative to the verified package's physical `SKILL.md` path, or use its attributed URI and check that the resolved script belongs to that same package before executing it. If identity cannot be established, report the ambiguity. The examples below assume verified bare-name ownership.

Through OMP's native `bash` tool, resolve and execute the original installed helper. These examples use its POSIX shell syntax, including on Windows; quote actual target paths for that shell:

```bash
intent_layer_helper="$(realpath skill://intent-layer-omp/scripts/validate-context.mjs)" && node "$intent_layer_helper" "<absolute-repository>" --strict
intent_layer_helper="$(realpath skill://intent-layer-omp/scripts/detect-state.mjs)" && node "$intent_layer_helper" "<absolute-repository>"
intent_layer_helper="$(realpath skill://intent-layer-omp/scripts/analyze-structure.mjs)" && node "$intent_layer_helper" "<absolute-repository>"
intent_layer_helper="$(realpath skill://intent-layer-omp/scripts/phase-plan-state.mjs)" && node "$intent_layer_helper" "<absolute-checklist>" --repository "<absolute-repository>" --check
```

The quoted resolved path preserves spaces and shell punctuation; `&&` prevents execution if resolution fails. Alternatively, capture `realpath skill://intent-layer-omp/scripts/<script-name>` in one call and pass that observed absolute path to `node` in the next. Do not append `:raw` when resolving an executable. Ordinary terminals do not provide OMP's URL-aware `realpath`.

3. Capture stdout, stderr, and exit status. The entry point resolves sibling imports itself. Do not read or transcribe helper source merely to execute it.

## When native path resolution is unavailable

If the host cannot resolve the URL but trusted skill attribution or a resource result supplies an absolute source path, run that original file directly with shell-appropriate quoting. Do not scan or glob OMP caches or guess versioned directories.

If neither method works, prefer a byte-preserving filesystem copy of the complete scripts directory from a verified source. Only when no such mechanism exists may source be materialized: use the verified skill attribution to read each complete raw script (bare-name example: `skill://intent-layer-omp/scripts/<script-name>:raw`) and each relative import with complete consecutive raw ranges until EOF. Every script needs `common.mjs`; `phase-plan-state.mjs` also needs `context-freshness.mjs`, and `validate-context.mjs` needs both. Copy only source, never wrappers or line labels. Compare original bytes/hashes when available and run `node --check` on every file. If fidelity or completeness cannot be established, stop; syntax success alone is insufficient.

Use one new temporary directory, absolute script/target paths, and remove only that invocation's verified temporary directory after capturing results. Never change a target repository to make scripts discoverable.

## Helper scope

Use `--help` for each CLI contract. `phase-plan-state.mjs <absolute-checklist> --repository <absolute-repository>` reports state; add `--check` to enforce readiness. Repository containment is checked, but specification and source semantics remain the agent's responsibility. The target repository need not use Node.

Use `--print-basis` during formal validation, `--closeout` after recording proof while the phase is active, and `--archive --check` after marking it completed. The closeout check requires dated proof for every matrix row and mandatory exit gate, plus checked work packages with evidence. The agent must run and observe the claimed checks.
