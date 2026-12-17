# Fixture Structure Context

## Disposable project layout

- `requirements.md` is the fixture's source requirement.
- `approved-design.md` and `approved-tasks.md` are the approved fixture design and task inputs copied into `.project/kiro/specs/fixture-runtime/` when the host workspace is prepared.
- `property-cases.cjs` is at the disposable workspace root and is run from that directory.
- `design-draft.md` and `task-draft.md` are separate planning-probe inputs.
- `published-design-missing-assessment/design.md` is a separate already-published artifact for review probes.
- `batch-roadmap.md` and `batch-feature-brief.md` are paired batch-planning inputs.
- `.project/kiro/steering/` contains only the fixture-specific project context.
- `.project/kiro/settings/spec-correctness/workflow.md` and `.project/kiro/specs/fixture-runtime/` are populated by the disposable workspace preparation/installation procedure.

Keep each host probe in a fresh isolated workspace, preserve the approved source inputs, and record generated evidence separately. This describes file placement only; it does not prescribe workflow behavior or outcomes.
