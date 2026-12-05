# `docs/SCENARIOS.md`

```markdown
# Acceptance and Regression Scenarios

Scenarios operationalize approved behavior. They do not create requirements or prove implementation status.

## Scenario {ID}: {Outcome}

- Lifecycle: {approved current behavior / future Phase N}
- Spec source: `{unified heading/requirement IDs or modular module ID/path + exact heading/requirement IDs}`
- Automated proof: `{test path/name or none}`
- Manual smoke: {required / not required}

Starting state:

1. {Precondition.}

Flow:

1. {Actor trigger.}
2. {System response.}
3. {Observable result.}

Failure/recovery:

1. {Applicable failure.}
2. {Expected controlled behavior/recovery.}
```

If scenario conflicts with spec, scenario is stale. Future scenario is never evidence behavior exists.
