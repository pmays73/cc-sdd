---
name: kiro-spec-requirements
description: Generate comprehensive requirements for a specification
metadata:
  shared-rules: "ears-format.md, requirements-review-gate.md, requirements-analysis.md"
---


# Requirements Generation

<background_information>
- **Success Criteria**:
  - Create complete requirements document aligned with steering context
  - Follow the project's EARS patterns and constraints for all acceptance criteria
  - Focus on core functionality without implementation details
  - Make inclusion/exclusion boundaries explicit when scope could otherwise be misread
  - Update metadata to track generation status
</background_information>

<instructions>
## Execution Steps

1. **Load Context**:
   - Read `{{KIRO_DIR}}/specs/$1/spec.json` for language and metadata
   - Read `{{KIRO_DIR}}/specs/$1/brief.md` if it exists (discovery context: problem, approach, scope decisions, boundary candidates)
   - Read `{{KIRO_DIR}}/specs/$1/requirements.md` for project description
   - Core steering context: `product.md`, `tech.md`, `structure.md`
   - Additional steering files only when directly relevant to feature scope, user personas, business/domain rules, compliance/security constraints, operational constraints, or existing product boundaries
   - Use explicitly requested skills and task-relevant local skills/playbooks, including design, accessibility, and UX. Select by description and read only needed guidance, even for small tasks; preserve required checks and host/project rules.

2. **Read Guidelines**:
   - Read `rules/ears-format.md` from this skill's directory for EARS syntax rules
   - Read `rules/requirements-review-gate.md` from this skill's directory for pre-write review criteria
   - Read `rules/requirements-analysis.md` from this skill's directory for the deep analysis protocol
   - Read `{{KIRO_DIR}}/settings/templates/specs/requirements.md` for document structure
   - Read `{{KIRO_DIR}}/steering/spec-tenets.md` when present and honor project-specific tenet customizations; use the shared seven-tenet summary as the baseline where the project file is absent or silent

### Analysis mode and model

Parse `$ARGUMENTS` for `--analysis auto|off` (default: `auto`) and optional `--analysis-model <host-model-id>`. Remove these flags before resolving the feature name. `--analysis off` skips only deep analysis; the Requirements Review Gate, tenets, and necessary pre-draft clarification still apply. An explicit model applies only to the analyst subagent. Never silently substitute another model; if this host cannot select the requested model, stop and report that limitation. A user-managed native analyst profile may be selected by its host-native identifier when supported.

### Mandatory Ambiguity & Simplicity Gate (stop before drafting)

If `requirements_analysis.open_blocking_decisions` is non-empty, do not discard it or proceed with `--analysis off`. Carry every persisted decision into this run as an unresolved analysis input, incorporate the user's explicit answers in the new draft, and complete a fresh deep analysis before saving. This is the recovery path for both saved-requirements blockers and blockers recorded from an unpublished draft; `kiro-analyze-requirements` alone cannot clear a blocker whose `blocker_source` is `"unpublished_draft"`.

Before drafting, assess the feature intent from `brief.md`, initialized `requirements.md`, and the user's answers across these four dimensions: (1) Actors & Permissions, (2) Boundaries & Quotas, (3) Failure & Recovery Modes, and (4) Out-of-Scope Limits. Evaluate only applicable dimensions; do not invent scenarios to fill a checklist. A single unresolved ambiguity that materially changes product behavior, scope, permissions, or verification is enough to stop.

Repair issues unambiguously resolved by the brief, steering, explicit user decisions, or existing invariants; do not ask for confirmation of source-backed corrections. For genuine product decisions or conflicting sources, ask a concise pre-draft question grounded in the relevant brief/steering passage, explain why it matters, and offer concrete alternatives only where defensible. Do not cite or quote a requirement that does not exist yet, and do not require the post-draft exact-citation format here. If there are multiple questions, ask whether the user wants them one at a time or together. Never guess a product decision.

`--auto`, `-y`, and `--analysis off` do not authorize assumptions or waive this gate. If clarification is required, do not write `requirements.md`, do not modify `spec.json`, and do not set `approvals.requirements.generated: true`; report `BLOCKED: CLARIFICATION_REQUIRED`. Quick/Batch callers must not continue to design or tasks for the blocked feature.
#### Parallel Research (sub-agent dispatch)

The following research areas are independent. Decide the optimal decomposition based on project complexity -- split, merge, add, or skip sub-agents as needed.

**In main context** (essential for requirements generation):
- Spec files: spec.json, brief.md, requirements.md (project description)
- EARS format rules, requirements review gate, requirements template
- Core steering: product.md, tech.md (directly inform scope and constraints)

**Delegate to sub-agent** (keeps exploration out of main context):
- **Codebase hints** (brownfield projects): Spawn a sub-agent to explore existing implementations that inform requirement scope. Ask it to summarize: (1) what already exists, (2) relevant interfaces/APIs, (3) patterns that new requirements should align with. Return a summary under 150 lines.
- **Domain research** (when external knowledge is needed): Spawn a sub-agent for web research on domain-specific requirements, standards, or best practices. Return a concise findings summary.
- **Additional steering and playbooks**: If many steering files or local agent playbooks exist, spawn a sub-agent to scan them and return only the sections relevant to this feature.

For greenfield projects with minimal codebase, skip sub-agent dispatch and load context directly. If multi-agent is not available, execute sequentially in main context.

After all research completes, synthesize findings in main context before generating requirements.

3. **Generate Requirements Draft**:
   - Create initial requirements draft based on project description
   - Group related functionality into logical requirement areas
   - Apply EARS format to all acceptance criteria
   - Use language specified in spec.json
   - Preserve terminology continuity across phases:
     - discovery = `Boundary Candidates`
     - requirements = explicit inclusion/exclusion and adjacent expectations when needed
     - design = `Boundary Commitments`
     - tasks = `_Boundary:_`
   - If scope could be misread, add lightweight boundary context without introducing implementation or architecture ownership detail
   - Keep this as a draft until the review gate passes; do not write `requirements.md` yet

4. **Review Requirements Draft**:
   - Run the `Requirements Review Gate` from `rules/requirements-review-gate.md`
   - Review coverage, EARS compliance, ambiguity, adjacent expectations, and scope boundaries before finalizing
   - If issues are local to the draft, repair the requirements and review again
   - Keep the review bounded to at most 2 repair passes
   - If the draft exposes a real scope ambiguity or contradiction, stop and ask the user to clarify instead of writing guessed requirements

   - Unless `--analysis off` was supplied, apply the `Requirements Analysis Protocol` from `rules/requirements-analysis.md` to the complete in-memory draft before saving. In default `auto` mode without an explicit analyst model/profile, use native delegation if available; otherwise native delegation is optional, not a prerequisite: complete the full deep analysis inline and explicitly state in the final report that it was completed inline and was not independent. Inline analysis satisfies the active-analysis requirement; do not block solely because delegation is unavailable. Save only if no CRITICAL/HIGH decision remains. If an explicitly requested analyst model/profile cannot be selected, stop and report that limitation.
   - If post-draft analysis leaves CRITICAL/HIGH `USER_DECISION` findings, do not write the draft or change approval metadata. Persist their concise descriptions to `requirements_analysis.open_blocking_decisions`, set `requirements_analysis.blocker_source: "unpublished_draft"`, preserve every other field and approval, and report `BLOCKED: CLARIFICATION_REQUIRED`. Tell the user to answer the listed decisions and rerun `kiro-spec-requirements` with analysis enabled; do not direct them to standalone analysis, which cannot inspect this unpublished draft. This metadata write does not apply to pre-draft clarification.
   - Apply `AUTHOR_ACTION` findings only when the cited authoritative source determines the correction. Re-review corrected passages; ask the user only for unresolved `USER_DECISION` findings. Do not save or approve while a CRITICAL or HIGH decision remains open. After the user's decisions, apply the accepted exact text and re-analyze affected passages.
   - Only after completed deep analysis confirms no open CRITICAL/HIGH decisions, set `requirements_analysis.open_blocking_decisions: []` and remove `requirements_analysis.blocker_source`. If analysis was off, skipped, interrupted, or unavailable, do not clear any existing blocker metadata. When no blocker is already persisted, continue under the normal requirements review gate without claiming that deep analysis completed. Before replacing requirements.md, compare it with the existing file; if its contents changed, increment `requirements_analysis.requirements_revision` (initialize to 1 if absent). Do not increment for an unchanged document. Preserve all approval values; a changed document makes downstream revision stamps stale.

5. **Finalize and Update Metadata**:
   - Before writing the file or updating metadata, complete the Pre-Write Self-Audit in `rules/requirements-review-gate.md` and confirm all tenets and guardrails pass
   - Write `{{KIRO_DIR}}/specs/$1/requirements.md` only after the requirements review gate passes
   - Set `phase: "requirements-generated"`
   - Set `approvals.requirements.generated: true`
   - Update `updated_at` timestamp

## Important Constraints

### Requirements Scope: WHAT, not HOW
Requirements describe user-observable behavior, not implementation. Use this to decide what belongs here vs. in design:

**Ask the user about (requirements scope):**
- Functional scope — what is included and what is excluded
- User-observable behavior — "when X happens, what should the user see/experience?"
- Business rules and edge cases — limits, error conditions, special cases
- Non-functional requirements visible to users — response time expectations, availability, security level
- Adjacent expectations only when they change user-visible behavior or operator expectations — what this feature relies on, and what it explicitly does not own

**Do not ask about (design scope — defer to design phase):**
- Technology stack choices (database, framework, language)
- Architecture patterns (microservices, monolith, event-driven)
- API design, data models, internal component structure
- How to achieve non-functional requirements (caching strategy, scaling approach)
- Internal ownership mapping, component seams, or implementation boundaries that belong in design

**Litmus test**: If an EARS acceptance criterion can be written without mentioning any technology, it belongs in requirements. If it requires a technology choice, it belongs in design.

### Other Constraints
- Each requirement must be testable and unambiguous. If the project description leaves room for multiple interpretations on scope, behavior, or boundary conditions, ask the user to clarify before generating that requirement. Ask as many questions as needed; do not generate requirements that contain your own assumptions.
- Choose appropriate subject for EARS statements (system/service name for software)
- For a new spec or an initialization stub with no substantive requirements, replace the stub with requirements using unique hierarchical `INV-XX`, `REQ-XX`, `AC-XX.Y`, and `NFR-XX` IDs; do not treat absent stub IDs as legacy defects or ask for an ID mapping. Preserve valid numeric IDs in substantive existing specs and do not mix ID schemes within one document. Only for a substantive legacy spec with missing or malformed IDs, propose a complete mapping and wait for approval before writing; do not silently renumber.
</instructions>

## Output Description
Provide output in the language specified in spec.json with:

1. **Generated Requirements Summary**: Brief overview of major requirement areas (3-5 bullets)
2. **Document Status**: Confirm requirements.md updated and spec.json metadata updated
3. **Review Gate**: Confirm the requirements review gate passed
4. **Next Steps**: Guide user on how to proceed (approve and continue, or modify)

**Format Requirements**:
- Use Markdown headings for clarity
- Include file paths in code blocks
- Keep summary concise (under 300 words)

## Safety & Fallback

### Error Scenarios
- **Missing Project Description**: If requirements.md lacks project description, ask user for feature details
- **Template Missing**: If template files don't exist, use inline fallback structure with warning
- **Language Undefined**: Default to English (`en`) if spec.json doesn't specify language
- **Incomplete Requirements**: After generation, explicitly ask user if requirements cover all expected functionality
- **Steering Directory Empty**: Warn user that project context is missing and may affect requirement quality
- **Requirement IDs**: Use unique hierarchical IDs for new specs and initialization stubs with no substantive requirements; do not request mapping approval for IDs absent from a stub. Preserve valid numeric IDs in substantive existing specs. Only for a substantive legacy spec with missing or malformed IDs, propose a mapping and wait for approval before writing or updating metadata; do not silently renumber.
- **Scope Ambiguity Found During Requirements Review**: Stop execution, do not write a guessed `requirements.md`, and ask the user to clarify the missing or conflicting scope before re-running `/kiro-spec-requirements $1`

### Next Phase: Design Generation

**If Requirements Approved**:
- Review generated requirements at `{{KIRO_DIR}}/specs/$1/requirements.md`
- **Optional Gap Analysis** (for existing codebases):
  - Run `/kiro-validate-gap $1` to analyze implementation gap with current code
  - Identifies existing components, integration points, and implementation strategy
  - Recommended for brownfield projects; skip for greenfield
- Then `/kiro-spec-design $1 -y` to proceed to design phase

**If Modifications Needed**:
- Provide feedback and re-run `/kiro-spec-requirements $1`
