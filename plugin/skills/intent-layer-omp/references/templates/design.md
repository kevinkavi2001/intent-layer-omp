# `docs/DESIGN.md` (conditional)

Create only when the approved spec, repository, or user calls for a separate mutable visual-design owner and no established design system, mockup set, or equivalent owner already exists. A project having a UI is not sufficient reason by itself.

```markdown
# Visual Design

Mutable visual expression only. Approved normative UX behavior remains in the configured unified file or owning modular module.

## Scope and sources

- Applies to: {surfaces/components}
- Existing authoritative design sources: {design system, mockups, assets, or none}
- Related normative spec sections: {unified heading/IDs or modular module ID/path + heading/IDs}

## Visual direction and preferences

- Direction and tone: {reviewable visual preference}
- Color and tokens: {palette/token rules}
- Typography: {families, scale, weight, line-height}
- Spacing and layout treatment: {grid, density, rhythm}
- Component styling: {shape, elevation, states, icon treatment}
- Motion treatment: {duration, easing, reduced-motion behavior}
- Assets: {authoritative paths or sources}

## Ownership boundary

- This file may change cosmetic expression without a spec amendment.
- The configured unified file or owning modular module continues to own flows, navigation outcomes, interaction states, validation, data shown, accessibility, responsive/device constraints, permissions, and acceptance criteria.
- If a visual change alters any normative behavior, stop and use the authorized spec-amendment workflow.
- Do not record implementation progress, task checklists, validation history, or current blockers here.
```

Preserve an established equivalent filename or external design system. Create a short pointer instead of duplicating authoritative design details when another source already owns them.
