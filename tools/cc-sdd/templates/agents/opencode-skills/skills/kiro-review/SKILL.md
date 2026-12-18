---
name: kiro-review
description: Review a task implementation against approved specs, task boundaries, and verification evidence. Use after an implementer finishes a task, after remediation, or before accepting a task as complete.
---

# kiro-review

<background_information>
This skill performs task-local adversarial review. It verifies that the implementation is real, complete, bounded, aligned with approved requirements and design, and supported by mechanical verification evidence.

Boundary terminology continuity:
- discovery identifies `Boundary Candidates`
- design fixes `Boundary Commitments`
- tasks constrain execution with `_Boundary:_`
- review rejects concrete `Boundary Violations`
</background_information>

<instructions>
## When to Use

- After an implementer reports `READY_FOR_REVIEW`
- After remediation for a rejected review
- Before marking a task `[x]`
- Before accepting a task into feature-level validation

Do not use this skill to invent missing requirements or silently reinterpret the spec.

## Inputs

Provide:
- Task ID and exact task text from `tasks.md`
- Relevant requirement section numbers
- Relevant design section numbers
- Spec file paths (`requirements.md`, `design.md`, optionally `tasks.md`)
- The implementer's status report
- The task `_Boundary:_` scope constraints
- Validation commands discovered by the controller
- Relevant steering excerpts when applicable
- Relevant `## Implementation Notes` entries when applicable

## Correctness evidence review

At review entry, resolve `{{KIRO_DIR}}/settings/spec-correctness/workflow.md` from the active project root and load it readably. Do not use a repository copy or another installation as a fallback. If it is missing or unreadable, stop the review and report the attempted absolute resolved path; do not dispatch a reviewer or return an approval. For an independent review, resolve and load the rule in the reviewer context as well as consuming the controller's packet. The controller supplies the same correctness context packet used for implementation: the resolved absolute shared-rule path, exact approved source clauses, property and rule IDs, required coverage, and approved procedure/approval source. Confirm the packet path identifies the installed rule being reviewed.

Read the current property records and their run records in `tasks.md`, plus any linked reports, rather than relying only on the implementer's report. Independently compare run and input-identity evidence with the rule, task, approved design, and actual changes. Check assertion reach, run outcome, invoked procedure, coverage, exact evaluated-input identity (including local changes), and the stated identity method/canary or limitation. Keep run outcome distinct from the property verification verdict.

Trace case generation from the test source to evaluated assertions in the output. A loop over fixed examples is not generation. Without demonstrated generated-case reach require `execution problem` and `unknown` coverage, even when every example passes. Reject a subtest total used as the generated-case count without a demonstrated one-to-one mapping; require `unknown` for an unavailable count. Check input-identity limitations independently of this classification.

Describe the actual assertion operands and where expected values come from. Distinguish literal expectations, generator-derived expectations and runtime computations; do not substitute a formula from the design for code the test does not execute. Assess each expectation against its clause separately. If inspection establishes that an attempted property test supplies only fixed examples and no generator, classify that execution problem as `test-tool/test/generator defect` and cite the source. An unrelated input-identity limitation does not make this cause unknown. If the source or execution evidence is insufficient to identify the cause, retain `unknown cause`.

For each reviewed property, return findings that:
- Identify each rule ID and the assertion(s) that check it, or `unchecked`; assess whether the oracle accepts source-permitted behavior as `yes`, `no`, or `unconfirmed`, and describe each exact clause mismatch or `none`.
- Identify missing or unknown required coverage by coverage ID.
- For every designed Rule ID in each Evidence context, exercise a safe representative violation. Under **Sensitivity evidence**, link the case, Evidence context, and every Rule ID it exercises; record the separate sensitivity intervention, linked source-clause reason for rejection, expected assertion, and evidence of the actual assertion rejection. One case may count for multiple rules only when each rule's rejection is demonstrated. Keep this deliberate intervention separate from implementation-run evidence; it is not an implementation-run conflict. A setup failure is not sensitivity evidence. If a necessary sensitivity attempt cannot safely be performed, record the reason under **Missing sensitivity reason**; for an acceptance-critical property, ask the user how to obtain qualifying evidence safely or whether to propose an acceptance-condition change through normal approval.
- Triage each assertion failure or execution problem only to a supported cause: `implementation violation`, `unsupported property or oracle`, `test-tool/test/generator defect`, `ambiguous/contradictory approved requirement`, or `unknown cause`. Cite supporting evidence and the next action. Do not direct a correction for an unknown cause; record the next diagnostic or why none is available, and ask for direction only when acceptance-critical work is blocked with no diagnostic. Pause work dependent on disputed approved behavior. If a prior failure or execution problem is no longer considered in conflict with a pass in the same context, cite the evidence and explain why.
- When verification is required, report a distinct property verdict, `verified` or `unverified`, by evaluating every INV-04 condition. For `unverified`, enumerate every unmet or unconfirmed condition and its affected rule, coverage item, run, clause, or evidence. Never derive this verdict from the run outcome alone.
- Return property/run/finding IDs and report references so the controller can make findings accessible from the property's review record under AC-06.18. If a separate report is used, include its retrievable path or link.

Return these findings through the existing review handoff. Workers and reviewers report findings to the controller and must not edit `tasks.md` or other task evidence records.

## Outputs

Return one of:
- `APPROVED`
- `REJECTED`

Also return:
- Mechanical results
- Findings with severity
- Correctness findings and report references, when applicable, including the distinct property verdict and its unmet/unconfirmed INV-04 conditions
- Required remediation
- One-sentence summary

Use the language specified in `spec.json`.

## First Action

Run `git diff` to inspect the actual code changes. If the diff is large or ambiguous, read the changed files directly. Do not trust the implementer report as source of truth.

## Core Principle

Read the spec yourself. Read the diff yourself. Verify mechanically where possible. Reject on concrete failures rather than interpretive optimism.
The main review question is not just "does it work?" but "does it stay inside the approved responsibility boundary without hiding new coupling?"

## Mechanical Checks

Run these checks and use the result as primary signal.

### 1. Regression Safety
- Run the project's canonical test suite using the validation commands discovered by the controller.
- If tests fail, reject.

### 2. No Residual Placeholder Markers
- Check changed files for `TBD`, `TODO`, `FIXME`, `HACK`, `XXX`.
- Reject if new placeholder markers were introduced without explicit task justification.

### 3. No Hardcoded Secrets
- Check changed files for hardcoded secrets or credentials.
- Reject if concrete secret patterns are introduced.

### 4. Boundary Respect
- Compare changed files against the task `_Boundary:_` scope.
- Reject if the change spills outside the approved boundary without explicit justification.
- Reject if the implementation introduces hidden cross-boundary coordination inside what should be a local task.

### 5. RED Phase Evidence
- For behavioral tasks, verify that the implementer status report includes `RED_PHASE_OUTPUT`.
- Reject if RED evidence is missing, empty, or unrelated to the task's acceptance criteria.

### 6. Runtime-Sensitive Static Checks
- If the project already has lint or equivalent static analysis for the touched stack, run the relevant command for the task boundary.
- Pay attention to patterns that can survive typecheck/build yet fail at runtime: type-only imports used as values, missing namespace value imports for qualified-name access, unresolved globals, and newly introduced runtime-sensitive dependencies without matching boot/runtime handling.
- If no project lint command exists, perform a targeted diff-based spot check in the changed files for those patterns.
- Reject on concrete findings that create a realistic boot-time or module-load failure.

## Judgment Checks

### 7. Reality Check
- Confirm the implementation is real production code, not a placeholder, stub, fake path, or deferred-work shell.

### 8. Acceptance Criteria Coverage
- Read the task description and confirm all aspects are implemented, not only the primary happy path.

### 9. Requirements Alignment
- Read the referenced sections in `requirements.md`.
- Confirm each requirement is satisfied by concrete observable behavior.
- Use original section numbers only.

### 10. Design Alignment
- Read the referenced sections in `design.md`.
- Confirm the implementation uses the prescribed structures, interfaces, and dependency direction.
- Reject silent substitutions for design-mandated choices.

### 10.5 Boundary Audit
- Compare the implementation against the design's boundary commitments and out-of-boundary statements.
- Reject if downstream-specific behavior is pushed into an upstream boundary for convenience.
- Reject if the implementation creates new hidden dependencies, shared ownership, or undeclared coupling across adjacent boundaries.
- Reject if a task that is not an explicit integration task now behaves like one.

### 11. Test Quality
- Confirm tests prove the required behavior rather than only scaffolding.
- Confirm tests would fail if the implementation were removed or broken.

### 12. Error Handling
- Confirm relevant failure paths are handled and not silently swallowed.

## Severity Model

Use:
- `Critical` for broken functionality, invalid verification, data loss, security risk, or major scope violation
- `Important` for required fixes before acceptance
- `Suggestion` for non-blocking improvements
- `FYI` for informational notes

## Stop / Escalate

Escalate instead of papering over the issue when:
- The approved spec is ambiguous in a correctness-critical way
- The design conflicts with what is technically possible
- Required evidence cannot be gathered
- The implementation only works by silently deviating from approved scope
- Boundary ownership cannot be determined cleanly from requirements, design, and task scope

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| “Tests pass, so approve” | Passing tests do not prove spec compliance or boundary respect. |
| “The extra behavior is useful” | Extra behavior outside approved scope is still drift. |
| “The implementer said RED was done” | RED must be evidenced, not asserted. |
| “This gap is small enough to let through” | Real gaps must be rejected or escalated. |

## Output Format

```md
## Review Verdict
- VERDICT: APPROVED | REJECTED
- TASK: <task-id>
- MECHANICAL_RESULTS:
  - Tests: PASS | FAIL (command and exit code)
  - TBD/TODO grep: CLEAN | <count> matches
  - Secrets grep: CLEAN | <count> matches
  - Static checks: PASS | FAIL | SPOT_CHECKED
  - Boundary: WITHIN | <files outside boundary>
  - Boundary audit: CLEAN | <spillover / hidden dependency findings>
  - RED phase: VERIFIED | MISSING | N/A
- FINDINGS:
  1. <specific finding with exact files/spec refs>
- CORRECTNESS_FINDINGS:
  - Property: <property ID>; Review mode: independent | inline
  - Runs/findings/reports: <property and run IDs; retrievable report references>
  - Rule checks: <rule IDs and assertions or unchecked; oracle result and exact mismatch or none>
  - Coverage: <missing or unknown coverage IDs, or none>
  - Sensitivity: <case, context, rules, intervention, expected assertion, actual rejection; or per-rule reason evidence is unavailable>
  - Triage: <cause, supporting evidence, next action, and cited failure disposition when applicable>
  - Verification verdict: verified | unverified; <every INV-04 condition and evidence or each unmet/unconfirmed condition>
- REMEDIATION: <mandatory if REJECTED>
- SUMMARY: <one sentence>
```
</instructions>
