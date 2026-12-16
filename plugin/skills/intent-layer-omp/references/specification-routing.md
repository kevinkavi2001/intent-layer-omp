# Specification Routing Profiles

Use this reference when setup, validation, phase planning, implementation, recovery, closeout, or documentation work must resolve the canonical specification.

Intent Layer supports one logical approved specification stored in either of these physical profiles:

| Specification profile | Canonical files | Routing entry |
|---|---|---|
| Unified | One Markdown file | Configured `specificationRoot`, normally `docs/SPEC.md` |
| Explicit | Root and each additional Markdown owner | `specificationRoot` plus `specificationFiles` |
| Modular | Root manifest plus every module declared in its registry | Configured `specificationRoot`, commonly `docs/spec/SPEC.md` |

This specification profile is independent of Intent Layer's `full` or `small` document profile. Kavash or another authorized specification workflow chooses, creates, migrates, and validates the specification profile. Intent Layer records the root, routes task reads, protects approved files, and keeps delivery state elsewhere.

## Configuration

Use `.omp/intent-layer.json` when the canonical root is not `docs/SPEC.md` or when another Intent Layer option is needed:

```json
{
  "documentProfile": "full",
  "specificationRoot": "docs/spec/SPEC.md"
}
```

`documentProfile` accepts `full` or `small`. The legacy `profile` field remains accepted during v2.x. If both fields exist, they must match. `specificationRoot` must be a repository-relative Markdown path and cannot traverse outside the repository.

Do not store `unified` or `modular` in this configuration. Intent Layer infers the specification profile from the configured root. An exact `<!-- kavash-spec-profile: modular -->` marker identifies a Kavash-compatible modular root. Without that marker, the root is treated as unified.

## Explicit sets

Resolve the repository-relative paths declared by this project, without inferring authority from links or filenames. Protect every member, including the root. Load only applicable ranges with exact file and heading or ID locators. Check the root and relevant owners for approval, follow dependencies across files, and pin the sections used. A root sign-off alone cannot approve a separate file. For an owner without recognized approval, use the independent decision and user confirmation in `references/phase-plan-validation.md`, including its applicable file and section locators. If membership or approval is unclear, establish it before delivery. Never mix this list with a modular registry. For authorized amendments inspect all impacted owners, reconcile references, validate each changed source and revalidate materially affected open plans.

## Unified loading

For a unified specification:

1. Resolve `specificationRoot`.
2. Use `docs/SPEC_INDEX.md` when the file is comprehensive and targeted navigation needs it.
3. Read only the exact heading range or requirement IDs needed for the task.
4. Treat the configured root as read-only during ordinary delivery work.

An index is a non-canonical routing aid. It does not own requirements.

## Modular loading

For a modular specification:

1. Resolve and read the root manifest.
2. Use its `Specification Module Registry` as the canonical ownership map. The Kavash-compatible registry requires an unnumbered H2 `## Specification Module Registry`; numbered phase-section normalization does not apply to this format marker. Case and optional closing heading hashes are accepted. This matches Kavash's root-table lookup; do not silently accept an incompatible root as valid.
3. Select the smallest set of declared modules that owns the task.
4. Read exact headings or requirement IDs from those modules.
5. For phase work, include the declared delivery module, affected domain or cross-cutting modules, and relevant traceability references.
6. Treat the root manifest and every declared module as read-only during ordinary delivery work.

The root manifest is already the canonical module index. Do not require `docs/SPEC_INDEX.md` merely because the set is large. A separate task-oriented index is optional when it materially improves retrieval. It must be derived, non-canonical, and must not repeat or replace the manifest's ownership registry.

When a modular task index is useful, use this shape:

```markdown
| Task or topic | Module ID | Path | Heading or requirement IDs | Related owner |
|---|---|---|---|---|
| {task} | `{module-id}` | `{repository-relative module path}` | `{exact heading or IDs}` | `{scenario/decision/rule/local node}` |
```

## Traceability

Unified delivery references use the configured root plus an exact heading or requirement IDs.

Modular delivery references use:

```text
Module ID or repository-relative module path + exact heading or requirement IDs
```

Apply the modular form to roadmap rows, phase checklists, scenarios, glossary pointers, design ownership references, decisions affected by an amendment, and recovery checkpoints. A module name by itself is not precise enough.

## Amendments

Ordinary Intent Layer commands never amend an approved unified file or modular set.

After explicit amendment authorization:

- Unified mode updates the affected canonical sections, version metadata, indexes, and downstream owners.
- Modular mode identifies every affected module, dependency, phase, verification path, cross-link, and companion delivery artifact.
- Modular mode updates affected canonical text, registry ownership or dependencies, and traceability together.
- The root and every declared module receive the same incremented spec-set version and lifecycle state.
- The complete coordinated change is validated from the root manifest and published as one revision.

Never leave a modular set with mixed versions or lifecycle states.

## Validation boundary

Intent Layer's scripts parse only the modular routing subset:

- Exact modular marker
- Exact registry column shape
- Module IDs, roles, and safe paths
- Duplicate IDs and paths
- Declared file existence
- Protection from execution-status sections
- Delivery references to module plus heading or requirement

This is not a replacement for Kavash validation. When Kavash Spec Kit is selected for this repository and its use is authorized for the task, run its available `check_spec.py` against the resolved root before modular phase planning or after applying an authorized amendment. Record the result in phase or amendment evidence, not in `.omp/intent-layer.json`.

Kavash remains optional. Without it, report that only Intent Layer's limited routing parser ran and perform semantic review manually. Do not copy Kavash's module registry into a second configuration file or recreate its full dependency, version, lifecycle, cross-link, requirement-ID, or traceability checker.
