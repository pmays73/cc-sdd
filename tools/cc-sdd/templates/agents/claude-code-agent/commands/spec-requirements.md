---
description: Generate comprehensive requirements for a specification
allowed-tools: Read, Task
argument-hint: <feature-name>
---

# Requirements Generation

## Parse Arguments
- Parse `$ARGUMENTS` as the source of truth. First extract and remove the supported `--analysis auto|off` and `--analysis-model <host-model-id>` option/value pairs, regardless of their position.
- Resolve the feature name as the first remaining positional argument. If none remains, ask for the feature name and stop.
- Use this resolved feature consistently below; do not use `$1`, because flags may precede the feature.

## Validate
Check that spec has been initialized:
- Verify `{{KIRO_DIR}}/specs/<resolved-feature>/` exists
- Verify `{{KIRO_DIR}}/specs/<resolved-feature>/spec.json` exists

If validation fails, inform user to run `/kiro:spec-init` first.

## Invoke Subagent

Delegate requirements generation to spec-requirements-agent:

Use the Task tool to invoke the Subagent with file path patterns:

```
Task(
  subagent_type="spec-requirements-agent",
  description="Generate EARS requirements",
  prompt="""
Feature: <resolved-feature>
Invocation arguments: $ARGUMENTS
Spec directory: {{KIRO_DIR}}/specs/<resolved-feature>/

File patterns to read:
- {{KIRO_DIR}}/specs/<resolved-feature>/spec.json
- {{KIRO_DIR}}/specs/<resolved-feature>/requirements.md
- {{KIRO_DIR}}/specs/<resolved-feature>/brief.md (if present)
- {{KIRO_DIR}}/steering/*.md
- {{KIRO_DIR}}/settings/rules/ears-format.md
- {{KIRO_DIR}}/settings/rules/requirements-review-gate.md
- {{KIRO_DIR}}/settings/templates/specs/requirements.md
- {{KIRO_DIR}}/steering/spec-tenets.md

Before generation, apply the Ambiguity & Simplicity Gate in `requirements-review-gate.md`. If clarification is required, ask the questions and report `BLOCKED: CLARIFICATION_REQUIRED`; do not write either spec file or update metadata.

Use the parsed options from above, defaulting analysis to `auto`. Pass the original flags through to the subagent and apply `requirements-analysis.md`. Carry persisted blockers into the draft and require fresh analysis; `--analysis off` cannot bypass them, and only this requirements workflow can resolve an `unpublished_draft` blocker. Unless analysis is off, analyze the complete in-memory draft before saving. Without an explicit analyst model/profile, prefer native delegation when available; otherwise complete the full analysis inline, disclose that it was not independent, and proceed only if no CRITICAL/HIGH decision remains. If an explicitly requested analyst model/profile is unavailable, stop without substitution. Persist unresolved CRITICAL/HIGH decisions as unpublished-draft blockers without writing requirements or changing approvals; clear blockers only after explicit answers and completed analysis. With analysis off, do not claim analysis completed or clear blockers. Before writing, complete all review-gate mechanical checks and the Pre-Write Self-Audit.

Mode: generate
"""
)
```

## Display Result

Show Subagent summary to user, then provide next step guidance:

### Next Phase: Design Generation

**If Requirements Approved**:
- Review generated requirements at `{{KIRO_DIR}}/specs/<resolved-feature>/requirements.md`
- **Optional Gap Analysis** (for existing codebases):
  - Run `/kiro:validate-gap <resolved-feature>` to analyze implementation gap with current code
  - Identifies existing components, integration points, and implementation strategy
  - Recommended for brownfield projects; skip for greenfield
- Then `/kiro:spec-design <resolved-feature> [-y]` to proceed to design phase

**If Modifications Needed**:
- Provide feedback and re-run `/kiro:spec-requirements <resolved-feature>`

**Note**: Approval is mandatory before proceeding to design phase.
