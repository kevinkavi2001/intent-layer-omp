# Progressive Debugging

Load only when a cause is uncertain, the first evidence-backed fix fails, or the repeated-failure guard fired. Do not load it for a direct failure whose evidence identifies one cause.

1. Reproduce the smallest reliable case once; read its actual output, state, and code path. For one supported cause, test it, make the smallest fix, and verify the original failure without a hypothesis quota.
2. For multiple plausible causes, state at most two competing hypotheses and one distinguishing observation each. Run the cheapest useful check first; stop when one cause is confirmed and alternatives are adequately refuted.
3. Use a maximum of three hypotheses and trace the causal chain only when the same normalized failure class occurs twice, the defect crosses components/state owners, or it affects concurrency, security, permissions, migration, destructive data, or another high-blast-radius invariant. Matching symptoms/error patterns are one class despite incidental paths, lines, IDs, or timestamps.
4. After repetition, stop unchanged retries; report the failing case, attempts, and evidence. Continue only with a materially different evidence-gathering step or replan. Verify the original failure and smallest relevant regression. Report rejected hypotheses only for requested root-cause analysis or justified high risk.

Do not automatically spawn agents. Do not create a persistent investigation document unless required by the user or an existing owner.
