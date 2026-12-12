---
description: Generate comprehensive requirements for a specification
auto_execution_mode: 3
---
<meta>
description: Generate comprehensive requirements for a specification
argument-hint: <feature-name:$1>
</meta>

# Requirements Generation

<background_information>
- **Mission**: Generate comprehensive, testable requirements in EARS format based on the project description from spec initialization
- **Success Criteria**:
  - Create complete requirements document aligned with steering context
  - Follow the project's EARS patterns and constraints for all acceptance criteria
  - Focus on core functionality without implementation details
  - Update metadata to track generation status
</background_information>

<instructions>
## Core Task
Generate complete requirements for feature **$1** based on the project description in requirements.md.

## Execution Steps

1. **Load Context**:
   - Read `{{KIRO_DIR}}/specs/$1/spec.json` for language and metadata
   - Read `{{KIRO_DIR}}/specs/$1/brief.md` if it exists for discovery scope decisions and boundaries
   - Read `{{KIRO_DIR}}/specs/$1/requirements.md` for project description
   - **Load ALL steering context**: Read entire `{{KIRO_DIR}}/steering/` directory including:
     - Default files: `structure.md`, `tech.md`, `product.md`
     - All custom steering files (regardless of mode settings)
     - This provides complete project memory and context

2. **Read Guidelines**:
   - Read `{{KIRO_DIR}}/settings/rules/ears-format.md` for EARS syntax rules
   - Read `{{KIRO_DIR}}/settings/rules/requirements-review-gate.md` for the ambiguity gate and pre-write audit
   - Read `{{KIRO_DIR}}/settings/templates/specs/requirements.md` for document structure
   - Read `{{KIRO_DIR}}/steering/spec-tenets.md`; treat all seven tenets as hard constraints

3. **Mandatory Ambiguity & Simplicity Gate (stop before drafting)**:
   - Apply the gate in `requirements-review-gate.md` to the feature description in `brief.md` or initialized `requirements.md` and prior user answers.
   - If 2 or more applicable dimensions are unspecified, or one unresolved ambiguity materially changes the contract, ask 3–5 numbered questions with proposed defaults and wait. `--auto` and `-y` alone do not authorize assumptions.
   - On stop, do not write/replace requirements.md, update spec.json, or set generated=true; report `BLOCKED: CLARIFICATION_REQUIRED`.

4. **Generate Requirements**:
   - Create initial requirements based on project description
   - Group related functionality into logical requirement areas
   - Apply EARS format to all acceptance criteria
   - Use language specified in spec.json

5. **Pre-Write Self-Audit and Update Metadata**:
   - Complete all five checks in `requirements-review-gate.md` before writing either file. Preserve trigger logic; split multiple outcomes, not compound triggers. Cover applicable failures via IF criteria or referenced invariants.
   - Use unique `INV-XX`, `REQ-XX`, `AC-XX.Y`, and `NFR-XX` IDs for new specs; preserve numeric IDs in existing specs.
   - Set `phase: "requirements-generated"`
   - Before saving, compare the new requirements with the existing requirements.md; if the contents actually changed, increment `requirements_analysis.requirements_revision` (initialize to 1 if absent). Leave revisions unchanged when the document is unchanged; preserve all approval values.
   - Set `approvals.requirements.generated: true`
   - Update `updated_at` timestamp

## Important Constraints
- Focus on WHAT, not HOW (no implementation details)
- Requirements must be testable and verifiable
- Choose appropriate subject for EARS statements (system/service name for software)
- Generate initial version first, then iterate with user feedback (no sequential questions upfront)
- New specs MUST use unique hierarchical `INV-XX`, `REQ-XX`, `AC-XX.Y`, and `NFR-XX` IDs; preserve valid numeric IDs in existing specs and do not mix ID schemes within one document. If legacy headings or references are missing or malformed, propose a complete mapping and wait for approval before writing; do not silently renumber.
</instructions>

## Tool Guidance
- **Read first**: Load all context (spec, steering, rules, templates) before generation
- **Write last**: Update requirements.md only after complete generation
- Use **WebSearch/WebFetch** only if external domain knowledge needed

## Output Description
Provide output in the language specified in spec.json with:

1. **Generated Requirements Summary**: Brief overview of major requirement areas (3-5 bullets)
2. **Document Status**: Confirm requirements.md updated and spec.json metadata updated
3. **Next Steps**: Guide user on how to proceed (approve and continue, or modify)

**Format Requirements**:
- Use Markdown headings for clarity
- Include file paths in code blocks
- Keep summary concise (under 300 words)

## Safety & Fallback

### Error Scenarios
- **Missing Project Description**: If requirements.md lacks project description, ask user for feature details
- **Ambiguous Requirements**: Propose initial version and iterate with user rather than asking many upfront questions
- **Template Missing**: If template files don't exist, use inline fallback structure with warning
- **Language Undefined**: Default to English (`en`) if spec.json doesn't specify language
- **Incomplete Requirements**: After generation, explicitly ask user if requirements cover all expected functionality
- **Steering Directory Empty**: Warn user that project context is missing and may affect requirement quality
- **Requirement IDs**: Use unique hierarchical IDs for new specs and preserve valid numeric IDs in existing specs. If legacy IDs or headings are missing or malformed, propose a mapping and wait for approval before writing or updating metadata; do not silently renumber.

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

**Note**: Approval is mandatory before proceeding to design phase.
