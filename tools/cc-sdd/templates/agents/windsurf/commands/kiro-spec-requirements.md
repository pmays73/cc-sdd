---
description: Generate comprehensive requirements for a specification
auto_execution_mode: 3
---
<meta>
description: Generate comprehensive requirements for a specification
argument-hint: <feature-name> [--analysis auto|off] [--analysis-model <host-model-id>]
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
## Parse Arguments
Parse the full invocation string in `$ARGUMENTS`. Remove `--analysis auto|off` and `--analysis-model <host-model-id>` option/value pairs, regardless of position; resolve the feature as the first remaining positional argument. Ask for the feature and stop if none remains. Use the resolved feature consistently below.

## Core Task
Generate complete requirements for feature **<resolved-feature>** based on the project description in requirements.md.

## Execution Steps

1. **Load Context**:
   - Read `{{KIRO_DIR}}/specs/<resolved-feature>/spec.json` for language and metadata
   - Read `{{KIRO_DIR}}/specs/<resolved-feature>/brief.md` if it exists for discovery scope decisions and boundaries
   - Read `{{KIRO_DIR}}/specs/<resolved-feature>/requirements.md` for project description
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
   - Assess only applicable dimensions; unspecified dimensions alone do not require clarification. Ask and wait only when the brief, steering, or prior answers leave an unresolved ambiguity that materially changes behavior, scope, permissions, or verification. `--auto` and `-y` alone do not authorize assumptions.
   - On stop, do not write/replace requirements.md, update spec.json, or set generated=true; report `BLOCKED: CLARIFICATION_REQUIRED`.

4. **Generate Requirements**:
   - Create initial requirements based on project description
   - Group related functionality into logical requirement areas
   - Apply EARS format to all acceptance criteria
   - Use language specified in spec.json

 5. **Pre-Write Self-Audit and Update Metadata**:
    - Use the parsed options above, defaulting analysis to `auto`. Read and apply `requirements-analysis.md`.
    - If `requirements_analysis.open_blocking_decisions` is non-empty, carry each blocker into this draft and require fresh deep analysis before saving; do not bypass persisted blockers with `--analysis off`. If `blocker_source` is `unpublished_draft`, only this requirements workflow can resolve it.
    - Unless analysis is off, analyze the complete in-memory draft before saving. In default auto mode without an explicit analyst model/profile, use native delegation if available; otherwise perform the full analysis inline, disclose that it was not independent, and proceed only if no CRITICAL/HIGH decision remains. If an explicitly requested analyst model/profile is unavailable, stop without substitution.
    - If unresolved CRITICAL/HIGH user decisions remain, do not write requirements.md or change approval metadata; persist the concise blockers and `blocker_source: "unpublished_draft"` while preserving other metadata, then report `BLOCKED: CLARIFICATION_REQUIRED`. Clear blocker metadata only after explicit answers and completed analysis confirm no CRITICAL/HIGH decisions remain. With `--analysis off`, do not claim analysis completed or clear existing blockers.
    - Complete the review-gate mechanical checks and the Pre-Write Self-Audit before writing either file. Preserve trigger logic; split multiple outcomes, not compound triggers. Cover applicable failures via IF criteria or referenced invariants.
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
- For a new spec or an initialization stub with no substantive requirements, replace the stub with requirements using unique hierarchical `INV-XX`, `REQ-XX`, `AC-XX.Y`, and `NFR-XX` IDs; do not treat absent stub IDs as legacy defects or ask for an ID mapping. Preserve valid numeric IDs in substantive existing specs and do not mix ID schemes within one document. Only for a substantive legacy spec with missing or malformed IDs, propose a complete mapping and wait for approval before writing; do not silently renumber.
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
- **Requirement IDs**: Use unique hierarchical IDs for new specs and initialization stubs with no substantive requirements; do not request mapping approval for IDs absent from a stub. Preserve valid numeric IDs in substantive existing specs. Only for a substantive legacy spec with missing or malformed IDs, propose a mapping and wait for approval before writing or updating metadata; do not silently renumber.

### Next Phase: Design Generation

**If Requirements Approved**:
- Review generated requirements at `{{KIRO_DIR}}/specs/<resolved-feature>/requirements.md`
- **Optional Gap Analysis** (for existing codebases):
  - Run `/kiro-validate-gap <resolved-feature>` to analyze implementation gap with current code
  - Identifies existing components, integration points, and implementation strategy
  - Recommended for brownfield projects; skip for greenfield
- Then `/kiro-spec-design <resolved-feature> -y` to proceed to design phase

**If Modifications Needed**:
- Provide feedback and re-run `/kiro-spec-requirements <resolved-feature>`

**Note**: Approval is mandatory before proceeding to design phase.
