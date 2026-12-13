---
name: kiro-analyze-requirements
description: Analyze a requirements draft for consequential gaps and ambiguities before design, using the project's requirements tenets
allowed-tools: Read, Glob, Grep, Edit, Agent, AskUserQuestion
metadata:
  shared-rules: "requirements-analysis.md, requirements-review-gate.md"
---

# Analyze Requirements

Use the shared `rules/requirements-analysis.md` protocol. Requirements generation runs this analysis by default; this standalone skill can re-analyze an existing spec after edits.

## Inputs

Resolve a feature name or path from the invocation. Read `{{KIRO_DIR}}/specs/<feature>/requirements.md`, `spec.json`, and `brief.md` when present. Read `{{KIRO_DIR}}/steering/spec-tenets.md` when present, the requirements review gate, and only directly relevant steering files. Honor project-specific tenet customizations; use the shared analysis protocol as the default operational baseline, not as a reason to ignore project guidance. For an in-memory draft passed by `kiro-spec-requirements`, return findings to that parent; the parent owns the draft and all writes.

## Analyst dispatch

Dispatch a fresh native subagent to keep analysis independent from the requirements author whenever the host supports delegation. Do not substitute a research subagent or inline analysis because the draft appears simple. Give the analyst only the resolved paths, language, relevant steering context, and the shared analysis protocol. It must return `AUTHOR_ACTION` and `USER_DECISION` findings separately and remain read-only.

Honor `--analysis-model <host-model-id>` for the analyst only. If an explicitly requested model is unavailable, stop and report that exact limitation without substitution or inline fallback. With no explicit model/profile, use the host's normal native subagent model. If delegation is unavailable and no explicit model was requested, analyze inline and disclose that the review was not independent.

## Apply the result

1. Apply `AUTHOR_ACTION` edits only when cited authoritative sources determine them; report the change and re-review the affected passage.
2. If there are multiple current decision questions, ask whether the user wants them one at a time or all together; do not ask this preference when there is only one question.
3. Present every unresolved CRITICAL and HIGH decision, regardless of count. Add lower-severity decisions only while the current round has fewer than seven questions. If lower-severity findings remain, report their count and priority and ask whether to handle another round now or defer them.
4. After each answer, reassess remaining findings. In all-at-once mode, identify findings made unnecessary and explain why.
5. Apply only choices the user selected. Show the exact resulting requirement before writing it. Re-read current files and re-check stale citations.
6. Preserve document language, EARS, trigger logic, valid IDs, verification notes, and unrelated text. Never invent IDs or silently renumber.

## Persistent blocker and revision state

Before analyzing, require a saved, substantive requirements document. If requirements.md is only the initialization stub (for example it still contains the `{{PROJECT_DESCRIPTION}}` placeholder and no requirement criteria), stop with `BLOCKED: INPUT_MISSING` and preserve all blocker metadata. A complete hand-authored requirements document may be analyzed even when `approvals.requirements.generated` is false; never change its generated/approved values. In particular, if `requirements_analysis.blocker_source` is `"unpublished_draft"`, do not analyze the stub or clear the array; direct the user to rerun `kiro-spec-requirements` and carry the listed decisions forward.

If this analysis actually changes saved requirements.md, increment `requirements_analysis.requirements_revision` (initialize to 1 when absent). Do not increment on read-only analysis or when no text changes. A requirements edit does not revoke human approvals, but it makes downstream revision stamps stale and blocks implementation until design and tasks are regenerated.

## Persist design blockers

The analyst is read-only. The orchestrating skill applies accepted edits, updates the blocker metadata below, and increments `requirements_revision` only when it actually changes requirements.md; preserve approval values and unrelated `spec.json` fields:

`requirements_analysis.open_blocking_decisions`: an array of concise descriptions for unresolved CRITICAL/HIGH `USER_DECISION` findings. Set it to the currently unresolved blockers after every completed analysis, including `[]` only when a completed analysis of saved, substantive requirements confirms none remain. Clear `blocker_source` at the same time. Never clear an `unpublished_draft` blocker here. Never clear it when analysis is skipped, interrupted, missing inputs, or an explicitly requested model is unavailable. This field is separate from approvals; do not alter any approval value.

If approved requirements were edited, preserve all approval metadata and state in the final report that existing design/tasks must be revalidated. An open blocker blocks design even if requirements were previously approved.

## Completion

Report source-backed automatic corrections, user decisions applied or left unchanged, deferred lower-severity findings, and unresolved CRITICAL/HIGH decisions. Persist the blocker list as specified above. Never change approval values, mark requirements approved, or start design. Open CRITICAL/HIGH decisions block the next design phase; deferred MEDIUM/LOW findings do not.
