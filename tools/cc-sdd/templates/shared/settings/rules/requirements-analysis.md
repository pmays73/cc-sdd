# Requirements Analysis Protocol

Use this protocol both for the post-draft analysis inside `kiro-spec-requirements` and for the standalone `kiro-analyze-requirements` skill. The host skill owns user interaction and writes; the analyst returns findings and never edits files.

## Sources and tenet authority

Read the complete requirements draft, `spec.json`, and `brief.md` when present. Read `{{KIRO_DIR}}/steering/spec-tenets.md` when present and the relevant project steering. Honor project-specific tenet customizations; use the following shared tenet summary as the baseline where the project file is absent or silent. Follow references only when the claim depends on them. The seven spec tenets and `requirements-review-gate.md` are binding, especially:

- KISS/YAGNI: do not create requirements, questions, or edge cases merely to satisfy a checklist.
- Black-box: specify observable behavior, not implementation.
- Atomicity, EARS, and binary verifiability.
- Applicable unhappy-path parity only; do not invent inapplicable scenarios.
- End-to-end traceability and explicit non-goals when scope could be misread.
- Self-contained context for an unfamiliar reviewer, without copying the brief or design.
- Enough behavioral precision for effective design without inventing product decisions.

If requirements do not exist yet, analyze the complete in-memory draft before it is saved. Do not block analysis just because IDs have not yet been assigned. Refer to the relevant heading or quote the behavior instead of inventing an ID.

## What to evaluate

Find only issues that materially change product behavior, scope, design choices, or verification:

1. **Fidelity and scope:** behavior promised in the brief or authoritative steering that is missing or changed; behavior added without support; unclear in/out/adjacent boundaries.
2. **Cross-requirement consistency:** contradictory outcomes, constraints, state transitions, lifecycle ordering, limits, or dependencies.
3. **Decision-changing ambiguity and assumptions:** undefined actor, term, state, trigger, dependency, threshold, or permission only when competing interpretations yield different observable behavior or design.
4. **Design sufficiency:** the spec must constrain product behavior enough to prevent designers from inventing user-visible outcomes; leave architecture and implementation choices to design.
5. **Cold-read self-containment:** an unfamiliar reviewer should understand the problem, actors, scope, local terminology, and contract from `requirements.md`. Identify missing context only when it affects understanding, design, or verification. Summarize essential context; do not duplicate the brief or design.
6. **Relevant scenario coverage:** check applicable alternate, invalid-input, empty, unauthorized, dependency-failure, timeout, concurrency, retry, and recovery behavior. Do not require scenarios that do not apply or are already covered by an invariant or another criterion.
7. **EARS and testability:** criteria use the repository EARS rules, state observable outcomes, preserve trigger logic, and can be verified independently.
8. **Structure and traceability:** important assumptions/dependencies are recorded, terminology and IDs are consistent, and references are resolvable.

## Automatic correction versus user decision

Classify each finding before presenting it:

- **AUTHOR_ACTION:** The correct repair is directly determined by the brief, steering, explicit user answer, existing invariant, or unambiguous requirements context. Return a precise edit instruction and source citation. The author applies it, then re-runs the relevant review. Examples: restore a source-stated limit, define a term from the glossary, remove unsupported scope, consolidate a duplicate, or normalize EARS without changing meaning.
- **USER_DECISION:** More than one materially different product behavior remains compatible with authoritative sources, sources conflict, or a required constraint is absent. Ask the user. Never invent a threshold, permission, scope decision, or product policy.
- **NO_FINDING:** Style-only preference, speculative edge case, issue already covered, or detail that does not change scope, behavior, design, or verification. Omit it.

Do not turn every `AUTHOR_ACTION` into a question. The author applies only source-determined corrections, reports them, and checks them again. If sources conflict or the edit changes an unstated product choice, classify it as `USER_DECISION`.

## Severity and selection

- **CRITICAL:** An unresolved decision prevents a coherent design or makes a required core behavior impossible to verify.
- **HIGH:** An unresolved issue is likely to cause materially divergent implementations, violate an explicit scope/source constraint, or omit critical behavior/security.
- **MEDIUM:** A real ambiguity or coverage issue with a reasonable default that does not block design.
- **LOW:** Minor quality concern that does not materially affect behavior or design.

Order findings by severity, then expected impact and uncertainty. All unresolved CRITICAL and HIGH `USER_DECISION` findings must be presented, even when there are more than seven. Add MEDIUM/LOW findings only while the total decision questions in the current round remains below seven. Seven is not a target. If lower-severity findings remain, report their count and priority, and ask whether to handle another round now or defer them. Deferred MEDIUM/LOW findings do not block design. `READY_FOR_DESIGN` means no unresolved CRITICAL/HIGH user decision remains; it may coexist with deferred MEDIUM/LOW findings.

After every accepted answer, re-evaluate all remaining findings. Drop findings made redundant by the answer. In all-at-once mode, report which listed questions became unnecessary and why. Do not ask a question already resolved by another answer.

## Question protocol

When there are multiple current decision questions, ask whether the user prefers them one at a time or all together; do not ask for this preference when there is only one question. Do not show future questions before the user chooses the all-at-once mode.

Each user-decision question must:

- Begin with a plain-language question that is understandable without knowing the project's requirement IDs.
- Follow immediately with **Why it matters:** one concise sentence naming the consequence for behavior, design, scope, or verification.
- Cite the exact requirement passage. Also cite the relevant brief/steering passage when the finding concerns fidelity or a source-based correction. For missing behavior, cite the source passage that makes the decision necessary and say what the draft leaves unspecified. IDs are secondary locators, not a substitute for clear wording.
- Offer at least three distinct, mutually exclusive behavior alternatives. **Option A is always the recommendation.** Explain specifically why A is recommended over the alternatives and state its material trade-off; base this on the brief, steering, tenets, and simplest behavior meeting the goal.
- Always include **Leave the requirement unchanged** and **Propose your own solution** as separate choices. The custom solution must be shown as an exact proposed requirement before it is applied.
- Express each alternative as a complete candidate requirement or an equally precise behavior description in the document language, retaining required EARS syntax for proposed replacement criteria.

Never manufacture alternatives to satisfy the count. If fewer than three defensible behavior choices exist, explain that limitation and ask a focused free-form question rather than inventing product behavior.

## Edit and safety rules

- Keep the analysis read-only. The orchestrating author alone applies accepted edits.
- Before applying an answer, show the exact resulting text and wait for acceptance if the user's answer did not already explicitly approve that wording.
- Re-read the current files before editing. If sources or quoted requirement text changed since analysis, re-evaluate stale findings before applying them.
- Preserve language, valid IDs, headings, criterion trigger logic, verification notes, and unrelated text. Do not silently renumber, reorder, split, or merge requirements.
- The analyst never writes files. The orchestrating skill applies accepted edits and may persist `requirements_analysis.open_blocking_decisions` and its `blocker_source` after a completed analysis; preserve all approval values and unrelated metadata. Never set `ready_for_implementation` or start design from the analyst.
- When a post-draft analysis finds unresolved CRITICAL/HIGH decisions before the draft has been saved, persist their descriptions with `requirements_analysis.blocker_source: "unpublished_draft"`. Do not save the draft or mark requirements generated. Standalone analysis must not clear these blockers: recovery is to rerun `kiro-spec-requirements`, carry the persisted decisions forward as explicit inputs, incorporate the user's answers, and complete a fresh analysis. `--analysis off` cannot be used while this source is set.
- A completed standalone analysis may clear blockers only when they were derived from the currently saved, substantive `requirements.md`; it must stop without changing blocker metadata if requirements are missing or are only the init stub. A complete hand-authored requirements document is valid input even when `approvals.requirements.generated` is false.
- If an orchestrator actually changes saved requirements, increment `requirements_analysis.requirements_revision` (initialize it to `1` when absent). A read-only analysis or a completed analysis with no text change does not increment it. Never alter approvals to represent staleness.
- Design finalization records `requirements_analysis.design_requirements_revision` equal to the current `requirements_revision` (or leaves revision metadata absent for legacy specs that have never had a revision). Every new or changed design increments `requirements_analysis.design_revision` from `1` and records which requirements revision it used. Task finalization records `tasks_requirements_revision` and `tasks_design_revision` from the current requirements/design revisions.
- Check each dependency independently: design freshness is checked whenever `requirements_revision` exists; task freshness against requirements is checked whenever `requirements_revision` exists; task freshness against design is checked whenever `design_revision` exists. A corresponding missing or unequal stamp is stale. In particular, `tasks_design_revision` must equal `design_revision` even for legacy specs that have a design revision but no requirements revision. `kiro-impl` must stop before selecting or executing any task when blockers exist or any applicable design/task dependency is stale, even if all approval booleans are true. A spec with no revision metadata remains compatible until its requirements are actually changed through the analysis workflow.
- After author corrections or accepted user decisions, run a focused re-analysis. Allow at most two repair passes; after the second pass, report remaining issues and escalate unresolved product decisions instead of guessing.

## Output protocol

Return a compact structured result to the orchestrator:

```text
STATUS: FINDINGS | READY_FOR_DESIGN | INPUT_MISSING

AUTHOR_ACTIONS:
- [severity] exact source-backed correction; cite current draft and authoritative source

USER_DECISIONS:
1. [CRITICAL|HIGH|MEDIUM|LOW] self-contained question
   Why it matters: ...
   Requirements passage: "..."
   Source passage: "..." (when relevant)
   A. (Recommended) ...
      Why A: ...
      Trade-off: ...
   B. ...
   C. ...
   Leave unchanged: ...
   Propose your own solution: ...

OPEN_BLOCKING_DECISIONS:
- [CRITICAL|HIGH] stable concise description of each unresolved blocking decision (omit if none); the orchestrating skill persists this list after a completed analysis, outside approvals

DEFERRED_LOWER_SEVERITY: count and short descriptions, if any
```

Omit empty sections. If there are no actionable corrections or user decisions, return exactly `STATUS: READY_FOR_DESIGN`. If a required input is missing, return `STATUS: INPUT_MISSING` with its exact path. Do not expose hidden chain-of-thought; provide concise evidence and rationale only.
