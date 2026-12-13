# Requirements Review Gate

Before writing `requirements.md`, review the draft requirements and repair local issues until the draft passes or a true scope ambiguity is discovered.

## Boundary Continuity

Use boundary terminology consistently across phases without turning requirements into design:

- **Discovery** identifies `Boundary Candidates`
- **Requirements** make inclusion, exclusion, and adjacent expectations explicit when scope could be misread
- **Design** turns those into `Boundary Commitments`
- **Tasks** use `_Boundary:_` to constrain executable work

Requirements should clarify the feature boundary in user- or operator-observable terms, not in architecture ownership or implementation detail.

## Scope and Coverage Review

- The draft must cover the feature's core user journeys, major scope boundaries, primary error cases, and meaningful edge conditions that are visible to the user or operator.
- If the feature touches adjacent systems, specs, or workflows, the draft must make clear what this feature expects from them and what it does not own when that distinction affects user-visible behavior or operator expectations.
- Business/domain rules, compliance constraints, security/privacy expectations, and operational constraints that materially shape user-visible behavior must be reflected explicitly when they are in scope.
- If coverage is missing because the draft is incomplete, repair the draft and review again.
- If coverage cannot be completed cleanly because the project description or steering context is ambiguous, contradictory, or underspecified, stop and ask the user to clarify instead of guessing.

## EARS and Testability Review

- Every acceptance criterion must follow the EARS rules defined in `ears-format.md`.
- Every requirement must be testable, observable, and specific enough that later design and validation can verify it.
- Keep implementation choices out of requirements. Name a public interface only when it is explicitly part of the required contract; put verification commands in verification notes.
- Use `REQ-XX`, `AC-XX.Y`, `INV-XX`, and `NFR-XX` IDs for new specifications. Preserve existing numeric IDs in existing specifications and do not mix ID schemes within a document.
- Treat an initialization stub with no substantive requirements or criteria as a new specification: replace it with new content using the hierarchical ID scheme, without requesting approval to map absent IDs. In substantive existing specifications, preserve valid numeric IDs (including headings such as `Requirement 1`, `1. Overview`, and `2 Feature`) and numbered criterion references such as `1.1` and `1.2`. If IDs in a substantive legacy document are missing or malformed, propose a complete mapping and wait for approval before drafting or writing; do not silently renumber.
- Every criterion must contain one independently verifiable outcome. Split multiple outcomes while preserving trigger logic, including compound `and`/`or` predicates.

## Structure and Quality Review

- Group related behaviors into coherent requirement areas without duplicating the same obligation across multiple sections.
- Use `Boundary Context` to make inclusion/exclusion boundaries explicit when the feature scope could otherwise be misread.
- Keep boundary statements lightweight and observable: describe feature responsibility and adjacent expectations without prescribing components, layers, or internal ownership.
- Ensure non-functional expectations remain user-observable or operator-observable; move technology choices and internal architecture detail out of requirements.
- Normalize vague language such as "fast", "robust", or "secure" into concrete user-visible expectations whenever the source material supports it.
- **Self-contained review:** A reviewer unfamiliar with project-specific details must be able to understand the problem, actors, scope, terminology, observable behavior, and relevant constraints from `requirements.md` alone. Include the minimum context needed; summarize essential facts from the brief or external documents rather than requiring the reviewer to know undocumented project details. Do not copy the brief or design wholesale.
- **Design readiness:** A designer reading `requirements.md` must be able to derive an effective design without inventing product behavior. If two designers could choose observably incompatible behavior for the same in-scope scenario, resolve the ambiguity from existing sources or ask the user; do not prescribe how to implement the behavior.
- **KISS:** Do not create requirements, questions, or edge cases merely to satisfy a checklist. Prefer clarification, consolidation, an existing invariant, or removal of unsupported scope over adding a new requirement. Add behavior only when it is necessary to meet an explicit user outcome or source constraint.

## Mechanical Checks

Before applying judgment, verify these mechanically:
- **IDs present and unique**: New documents, including replacements for initialization stubs, use unique hierarchical `INV-XX`, `REQ-XX`, `AC-XX.Y`, and `NFR-XX` IDs. Substantive existing documents retain valid numeric IDs. Scan substantive legacy documents for missing, duplicate, or malformed IDs; propose a mapping and wait for approval before drafting or writing only for those legacy documents, not for an empty initialization stub.
- **Acceptance criteria exist**: Every functional requirement has at least one EARS-format acceptance criterion beginning with `The`, `When`, `While`, `If`, or `Where` and using `shall`.
- **No implementation language**: Scan for technology-specific terms (database names, framework names, API patterns) that belong in design, not requirements. Flag any found.
- **Atomic outcomes**: Each `AC-XX.Y` has one independently verifiable outcome. Preserve compound conditions; do not split a trigger in a way that changes its boolean logic.
- **Applicable unhappy paths**: For each happy-path trigger, check applicable invalid-input, empty-state, unauthorized, and dependency-failure cases. Ensure each applicable response is specified by an `IF ... THEN` criterion or a referenced `INV-XX`; do not add inapplicable scenarios.
- **Required sections**: Check Introduction, Ubiquitous Language (Glossary), Global Invariants, Functional Requirements, Non-Functional Requirements, and Assumptions & External Dependencies. When scope needs clarification, check `Boundary Context` includes In scope, Out of scope, and Adjacent expectations.
- **Cold-read context**: Read only `requirements.md` and note any project-specific term, actor, boundary, dependency, or behavior that cannot be understood without hidden context. Repair it from an authoritative source or flag only if the missing information changes design or verification.
- **Design sufficiency**: For each in-scope user journey and material failure path, verify that the observable contract is clear enough for design without guessing at user-visible behavior. Do not demand architecture or implementation details.

## Ambiguity & Simplicity Gate

Before drafting, the requirements author follows the **Mandatory Ambiguity & Simplicity Gate** in the host's `kiro-spec-requirements` skill. Assess the four dimensions (Actors & Permissions, Boundaries & Quotas, Failure & Recovery Modes, and Out-of-Scope Limits), counting only applicable dimensions and never inventing scenarios to fill a checklist. A single unresolved ambiguity that materially changes behavior, scope, permissions, or verification is enough to stop. Repair source-backed issues; ask concise pre-draft questions grounded in the brief/steering only for genuine product decisions. Before requirements exist, do not cite nonexistent requirement text or require the post-draft exact-citation format. Ask whether to answer one at a time or together only when there are multiple questions. Never guess.

`--auto`, `-y`, and `--analysis off` do not authorize assumptions or waive this gate. A pre-draft clarification stop must not write or replace `requirements.md`, change `spec.json`, or mark requirements generated. Report `BLOCKED: CLARIFICATION_REQUIRED`; Quick/Batch must not continue this feature to design or tasks.

## Pre-Write Self-Audit

Before writing `requirements.md` or updating `spec.json`, verify:

- [ ] **Simplicity:** Speculative behavior and unrequested configurability are removed or explicitly listed as out of scope in `Boundary Context`.
- [ ] **Black-box:** Internal architecture and implementation choices are absent; public interfaces appear only when contractually required; verification commands are outside requirements.
- [ ] **Self-contained and design-ready:** An unfamiliar reviewer can understand the requirements from this file, and a designer need not invent product behavior; only essential project context is included.
- [ ] **Atomicity & EARS:** Every `AC-XX.Y` is a single EARS sentence with one independently verifiable outcome and a `shall` response. Compound trigger logic is preserved.
- [ ] **DRY via invariants:** Repeated cross-cutting rules are consolidated under `Global Invariants (INV-XX)` and referenced by ID.
- [ ] **Unhappy-path parity:** Every applicable failure/edge case is covered by an `IF ... THEN` criterion or a referenced `INV-XX`; no failure scenario is invented solely for checklist coverage.

## Review Loop

- Run mechanical checks first, then judgment-based review.
- If issues are local to the draft, repair the draft and re-run the review gate.
- Keep the loop bounded: no more than 2 review-and-repair passes before escalating a real ambiguity back to the user.
- Write `requirements.md` only after the review gate passes.
