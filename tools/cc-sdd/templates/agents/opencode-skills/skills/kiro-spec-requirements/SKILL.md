---
name: kiro-spec-requirements
description: Generate comprehensive requirements for a specification
metadata:
  shared-rules: "ears-format.md, requirements-review-gate.md"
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

### Parse OpenCode Skill Invocation

For a direct invocation, parse the original user message after `@kiro-spec-requirements`. For delegated work, use only the explicit `Skill invocation:` line in the parent task; do not require the user's original message to mention this skill. Parse `<feature-name>` from that invocation and require a full-token match for `^(?:[\p{L}\p{N}](?:[\p{L}\p{N}._-]*[\p{L}\p{N}])?)$`; reject `.`, `..`, path separators, and all flags before file access. If invocation or feature name is invalid, stop and ask for correction before reading or writing spec files.

1. **Load Context**:
   - Read `{{KIRO_DIR}}/specs/<feature-name>/spec.json` for language and metadata
   - Read `{{KIRO_DIR}}/specs/<feature-name>/brief.md` if it exists (discovery context: problem, approach, scope decisions, boundary candidates)
   - Read `{{KIRO_DIR}}/specs/<feature-name>/requirements.md` for project description
   - Core steering context: `product.md`, `tech.md`, `structure.md`
   - Additional steering files only when directly relevant to feature scope, user personas, business/domain rules, compliance/security constraints, operational constraints, or existing product boundaries
   - Use explicitly requested skills and task-relevant local skills/playbooks, including design, accessibility, and UX. Select by description and read only needed guidance, even for small tasks; preserve required checks and host/project rules.

2. **Read Guidelines**:
   - Read `rules/ears-format.md` from this skill's directory for EARS syntax rules
   - Read `rules/requirements-review-gate.md` from this skill's directory for pre-write review criteria
   - Read `{{KIRO_DIR}}/settings/templates/specs/requirements.md` for document structure
   - Read `{{KIRO_DIR}}/steering/spec-tenets.md` and treat all seven tenets as hard constraints
   - Scope clarification: the legacy-ID mapping safeguard in the shared rules and tenets applies only to existing requirements or acceptance criteria that need preserving. An initialized requirements stub with no substantive requirements or acceptance criteria has no legacy IDs; treat it as a new specification and assign hierarchical IDs without asking for a mapping. This exception is limited to that empty-stub case and does not renumber substantive existing content.

### Mandatory Ambiguity & Simplicity Gate (stop before drafting)

Before creating a draft, assess the feature intent from `brief.md`, the initialized `requirements.md`, and the user's answers across: (a) Actors & Permissions, (b) Boundaries & Quotas, (c) Failure & Recovery Modes, and (d) Out-of-Scope Limits. Count only applicable dimensions that remain unspecified; treat explicitly inapplicable dimensions as resolved.

If 2 or more dimensions are unspecified and the user has not explicitly asked to skip questions or authorized stated defaults, STOP before drafting. Ask 3–5 concise numbered questions with proposed defaults in brackets and wait for confirmation. Also stop for a single unresolved ambiguity if its answer materially changes the feature contract. `--auto` and `-y` alone do not authorize assumptions.

On this stop, do not write or replace `requirements.md`, do not update `spec.json`, and do not set `approvals.requirements.generated: true`. Report `BLOCKED: CLARIFICATION_REQUIRED`; callers such as quick/batch flows must not continue to design or tasks for this feature.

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

5. **Finalize and Update Metadata**:
   - Before writing the file or updating metadata, complete the five-point Pre-Write Self-Audit in `rules/requirements-review-gate.md` and confirm all tenets and guardrails pass
   - Write `{{KIRO_DIR}}/specs/<feature-name>/requirements.md` only after the requirements review gate passes
   - Set `phase: "requirements-generated"`
   - Set `approvals.requirements.generated: true`
   - In the same metadata update, set `approvals.requirements.approved: false`, `approvals.design.generated: false`, `approvals.design.approved: false`, `approvals.tasks.generated: false`, and `approvals.tasks.approved: false`. Regenerated requirements invalidate downstream artifacts and approvals; preserve unrelated metadata.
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
- New specs MUST use unique hierarchical `INV-XX`, `REQ-XX`, `AC-XX.Y`, and `NFR-XX` IDs; preserve valid numeric IDs in existing specs and do not mix ID schemes within one document. In an existing specification containing requirements or acceptance criteria, if legacy headings or references are missing or malformed, propose a complete mapping and wait for approval before writing; do not silently renumber.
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
- **Requirement IDs**: Use unique hierarchical IDs for new specs and preserve valid numeric IDs in existing specs. In an existing specification containing requirements or acceptance criteria, if legacy IDs or headings are missing or malformed, propose a mapping and wait for approval before writing or updating metadata; do not silently renumber.
- **Scope Ambiguity Found During Requirements Review**: Stop execution, do not write a guessed `requirements.md`, and ask the user to clarify the missing or conflicting scope before re-running `@kiro-spec-requirements <feature-name>`

### Next Phase: Design Generation

**If Requirements Approved**:
- Review generated requirements at `{{KIRO_DIR}}/specs/<feature-name>/requirements.md`
- **Optional Gap Analysis** (for existing codebases):
  - Run `@kiro-validate-gap <feature-name>` to analyze implementation gap with current code
  - Identifies existing components, integration points, and implementation strategy
  - Recommended for brownfield projects; skip for greenfield
- Then `@kiro-spec-design <feature-name> -y` to proceed to design phase

**If Modifications Needed**:
- Provide feedback and re-run `@kiro-spec-requirements <feature-name>`
