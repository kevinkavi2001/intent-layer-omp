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

3. Capture stdout, stderr, and exit status. Require successful exit and the expected affirmative field or requested digest/seal. Treat empty or malformed output as failure and verify the installed path before continuing. The entry point resolves sibling imports itself. Do not read or transcribe helper source merely to execute it.

## When native path resolution is unavailable

If the host cannot resolve the URL but trusted skill attribution or a resource result supplies an absolute source path, run that original file directly with shell-appropriate quoting. Do not scan or glob OMP caches or guess versioned directories.

If an attributed filesystem source is available only through an export, use a byte-preserving copy of its scripts directory into an invocation-specific temporary directory. Otherwise report the unresolved executable and stop the dependent gate. Never relay helper source through the model. Clean up only that verified temporary directory.

## Helper scope

Use `--help` for each CLI contract. `phase-plan-state.mjs <absolute-checklist> --repository <absolute-repository>` reports state; add `--check` to enforce readiness. Repository containment is checked, but specification and source semantics remain the agent's responsibility. The target repository need not use Node.

Use `--owners-only --checklist=<resolved-path>` with `validate-context.mjs` for the pre-write destination and checklist history check. Supply each resolved session instruction file with `--context-file=<path>` and each effective `contextFiles.extra` basename with `--context-name=<name>` (repeat as needed). Recheck the effective list after a workspace, profile, rule or plugin change. Planning and validation add `--plan-write` to reject completed checklists before editing. Use `utc_today` from `--owners-only` or the active plan check for today's UTC date. Use `--print-basis` during formal validation. Read any `manual_review` note (`stderr` for proof and seal printing). Keep it outside the recorded fields. After recording observed proof and the tested inputs while active, record the output of `--print-proof-basis`, then run `--closeout`. Run `--archive --check` with `--repository` after sealing the completed checklist. The closeout check requires dated proof for every matrix row and mandatory exit gate, plus checked work packages with evidence. The agent must run and observe the claimed checks.

When `phase-plan-state.mjs` prints `confirmation_required: <token> <reason>`, the gate depends on a decision no script can attribute: a scope approval record or a migration decision for a legacy prerequisite or affected origin. It also prints `confirmation_gate: active` or `confirmation_gate: not detected`. Follow the matching rule in `references/phase-plan-validation.md` (Approval and assignment evidence): with an active gate OMP asks the user to approve the command that passes the flag; without one, obtain their explicit confirmation in the conversation first. Then add `--user-confirmed=<token>` (repeat per token) to the check, proof-basis, closeout and seal runs of that session. `--print-basis` never needs it.
