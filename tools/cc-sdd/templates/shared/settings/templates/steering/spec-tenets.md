# Spec-Driven Development Tenets (Constitutional Rules)

These 7 tenets govern the creation and review of all `requirements.md` documents in this repository. The author and any requirements analyst must apply them. Any requirement violating these principles must be rewritten before approval.

## 1. Black-Box Principle (What vs. How)
Describe externally observable behavior: inputs, outputs, state transitions, and business rules. Make each in-scope behavior precise enough that a designer can produce an effective design without inventing product decisions. Clarify who acts, under what conditions, the observable outcome, and constraints that affect the design; leave the solution structure to `design.md`. Keep implementation choices such as databases, frameworks, libraries, and internal data structures in `design.md`. Name a public interface only when it is explicitly part of the required contract, such as preserving compatibility with an existing CLI flag. Put commands used to verify behavior in verification notes.

## 2. Simplicity & YAGNI (Minimal Surface Area)
Specify the simplest possible behavior that solves the user problem. Do NOT introduce speculative flexibility, unrequested configuration options, bulk operations, or complex state machines when a linear flow suffices. If a requirement does not directly serve the User Story's `so that` outcome, cut it or move it to `Out of Scope`.

## 3. Strict EARS Syntax & Global Invariants
Every Acceptance Criterion MUST begin with one of the 5 EARS keywords (`THE`, `WHEN`, `WHILE`, `IF`, `WHERE`) and use `SHALL`. Extract cross-cutting rules (e.g., secret redaction, resource identity verification, verdict precedence) into a `Global Invariants` section instead of duplicating them across multiple requirements.

## 4. Atomicity & Binary Verifiability
Write each criterion (`AC-XX.Y`) as one EARS sentence with one independently verifiable outcome. Use a single triggering condition when the pattern calls for one; that condition may combine facts with `and` or `or` when their relationship determines when the outcome applies. Split independently observable outcomes into separate criteria without changing the trigger logic.

## 5. Unhappy-Path Parity
For each happy-path trigger (`WHEN`), check whether invalid inputs, empty states, unauthorized access, or dependency failures and timeouts apply. Define the observable response to each applicable case in an `IF ... THEN` criterion. If an existing criterion or global invariant already defines that response, reference its ID. Do not invent failure scenarios to satisfy the checklist.

## 6. Quantified Constraints
Ban subjective adjectives (`fast`, `scalable`, `intuitive`, `secure`, `user-friendly`). Replace them with measurable thresholds or observable rules (e.g., `within 300ms`, `maximum 50 items`, `masked to last 4 digits`).

## 7. End-to-End Traceability & Explicit Non-Goals
Assign unique hierarchical IDs (`INV-XX`, `REQ-XX`, `AC-XX.Y`, `NFR-XX`) to new requirements so `design.md` and `tasks.md` can reference them exactly. Treat an initialization stub with no substantive requirements as a new document: replace it with the hierarchical ID scheme and do not request approval for mapping its absent IDs. Preserve valid numeric IDs in substantive existing specs. Only for missing or malformed IDs in a substantive legacy document, propose a mapping and wait for approval before writing or renumbering. When scope could be misread, record explicit non-goals in `Boundary Context` instead of duplicating them in a separate section. Make `requirements.md` as self-contained as practical: a reviewer unfamiliar with project details should understand the problem, actors, scope, terminology, and observable contract from this document. Include only context and external constraints needed to understand or design the behavior; summarize essential facts rather than relying on undocumented project knowledge or links, and do not duplicate the brief or design.
