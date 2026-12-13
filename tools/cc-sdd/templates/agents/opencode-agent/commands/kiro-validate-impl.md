---
description: Validate implementation against requirements, design, and tasks
agent: kiro/validate-impl
subtask: true
---

# Implementation Validation

## Parse Arguments
- Feature name: `$1` (optional)
- Task numbers: `$2` (optional)

## Auto-Detection Logic

**Perform detection before invoking Subagent**:

**If no arguments** (`$1` empty):
- Parse conversation history for `/kiro-spec-impl <feature> [tasks]` patterns
- OR scan `{{KIRO_DIR}}/specs/*/tasks.md` for `[x]` checkboxes
- Pass detected features and tasks to Subagent

**If feature only** (`$1` present, `$2` empty):
- Read `{{KIRO_DIR}}/specs/$1/tasks.md` and find all `[x]` checkboxes
- Pass feature and detected tasks to Subagent

**If both provided** (`$1` and `$2` present):
- Pass directly to Subagent without detection

## Subagent Context

Feature: {$1 or auto-detected}
Target tasks: {$2 or auto-detected}
Mode: {auto-detect, feature-all, or explicit}

File patterns to read:
- {{KIRO_DIR}}/specs/{feature}/*.{json,md}
- {{KIRO_DIR}}/steering/*.md

Validation scope: {based on detection results}

Validation mandate: Before deciding GO, the subagent must inspect `spec.json` for persisted blockers and revision stamps. Any blocker is an independent NO-GO. Whenever `requirements_revision` exists, `design_revision` must also exist; a missing design revision independently requires NO-GO. Check requirements→design and requirements→tasks whenever `requirements_revision` exists; independently check design→tasks whenever `design_revision` exists, even if no requirements revision exists. A missing or mismatched applicable stamp is stale and independently requires NO-GO; tests passing cannot override this gate. Specs with no revision metadata remain compatible.

## Display Result

Show Subagent summary to user, then provide next step guidance:

### Next Steps Guidance

**If GO Decision**:
- Implementation validated and ready
- Proceed to deployment or next feature

**If NO-GO Decision**:
- Address critical issues listed
- Re-run `/kiro-spec-impl <feature> [tasks]` for fixes
- Re-validate with `/kiro-validate-impl [feature] [tasks]`

**Note**: Validation is recommended after implementation to ensure spec alignment and quality.
