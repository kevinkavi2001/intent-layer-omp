# Sticky `.omp/RULES.md`

```markdown
# Project Sticky Rules

- Work only in active repository or isolated workspace; never use a hardcoded clone path.
- Before editing, read the applicable ancestor `AGENTS.md` lineage, including the nearest node and active checkpoint when present.
- Match checkpoint identity and recoverable authorization to the current request before resuming or replacing it; preserve unrelated active work in its open checklist before switching.
- Preserve {most critical trust/data/compatibility boundary}.
- Treat the configured approved root and all explicitly declared files or registered modules as immutable outside explicitly authorized amendment.
- For an unexpected change, compare exact implementation evidence with approved intent. Continue clear `NO_AMENDMENT` work; stop affected work for `AMENDMENT_REQUIRED` and route `/intent-layer-omp:intent-layer-amend`. For `NEEDS_PRODUCT_DECISION` recommend an outcome and ask one product question, then reassess.
- Do not edit generated output, expose secrets, add future-phase scope, or perform unrelated refactors.
- Never suppress configured checks or weaken or delete tests merely to make validation pass; fix the cause or report a verified configuration or contract conflict.
- Run targeted validation after edits and required full gate before phase closeout or release.
```

Keep preferably under 700 approximate tokens. Do not place delegation mechanics, current status, architecture manual, full tool policy, or copied spec text here.

After creating or reconciling this file, run strict validation and follow the context-verification procedure in `references/omp-surfaces.md`. Record actual prompt loading only when the audited RPC session or an existing inspection extension supplies evidence; otherwise mark it unverified. On OMP 18.1.18+, project sticky identity is `RULES@project`; user sticky identity is `RULES`. They coexist. Regular rules with those exact extensionless names may collide. Resolve only verified conflicts, preserving user policy.
