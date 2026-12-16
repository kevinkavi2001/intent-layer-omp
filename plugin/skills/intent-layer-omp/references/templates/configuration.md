# Optional `.omp/intent-layer.json`

Create this file only when the repository uses additional canonical files, a non-default specification root, the `small` document profile, established equivalent owner filenames, or custom checklist paths, or a justified full-document-profile per-owner absence waiver. Remove unused properties.

```json
{
  "documentProfile": "full",
  "checklists": ["delivery/export-checklist.md"],
  "specificationRoot": "docs/spec/SPEC.md",
  "specificationFiles": ["docs/contracts/export.md"],
  "documentEquivalents": {
    "docs/DECISIONS.md": "docs/ADR.md"
  },
  "ownerAbsenceWaivers": {
    "docs/SESSION_START.md": "Recovery is owned by the external operations runbook."
  }
}
```

Allowed document profiles are `full` and `small`. The legacy `profile` field remains accepted during v2.x and must match `documentProfile` when both exist. `specificationRoot` is a repository-relative Markdown path; omit it only for conventional `docs/SPEC.md`. Do not store `unified` or `modular` here. Equivalence keys may be known required/default or optional owner paths. Equivalent values are repository-relative files that exist and are routed. Waiver keys are limited to known default non-core owners; optional roles need no waiver. Waivers are valid only with the full document profile, require a 10-240 character reason, and cannot waive `docs/CURRENT_TASK.md`, `docs/PROGRESS.md`, or `docs/RULES.md`. Do not combine a waiver and equivalent for the same owner. Remove a waiver when the owner appears.

Use `specificationFiles` only for additional authoritative Markdown files confirmed for this repository. Paths are relative to the repository. Exclude the root, derived indexes and ordinary links. Omit this field for a modular registry.

Use `checklists` for custom delivery paths outside the normal phase naming conventions. Each entry names a distinct repository-relative Markdown file.
