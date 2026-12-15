---
name: kiro-spec-design
description: Create comprehensive technical design for a specification
metadata:
  shared-rules: "design-principles.md, design-discovery-full.md, design-discovery-light.md, design-synthesis.md, design-review-gate.md"
---


# Technical Design Generator

<background_information>
- **Success Criteria**:
  - All requirements mapped to technical components with clear interfaces
  - The design makes responsibility boundaries explicit enough to guide task generation and review
  - Appropriate architecture discovery and research completed
  - Design aligns with steering context and existing patterns
  - Visual diagrams included for complex architectures
</background_information>

<instructions>

### Parse OpenCode Skill Invocation

For a direct invocation, parse the original user message after `@kiro-spec-design`. For delegated work, use only the explicit `Skill invocation:` line in the parent task; do not require the user's original message to mention this skill. Parse `<feature-name>` and flags from that invocation. Require a full-token match for `^(?:[\p{L}\p{N}](?:[\p{L}\p{N}._-]*[\p{L}\p{N}])?)$`; reject `.`, `..`, path separators, and unknown flags before file access. `-y` is the only supported flag and is an exact standalone token. If invocation or feature name is invalid, stop and ask for correction before reading or writing spec files.

## Execution Steps

### Step 1: Load Context

**Read all necessary context**:
- `{{KIRO_DIR}}/specs/<feature-name>/spec.json`, `requirements.md`, `design.md` (if exists)
- `{{KIRO_DIR}}/specs/<feature-name>/research.md` (if exists, contains gap analysis from `@kiro-validate-gap`)
- Core steering context: `product.md`, `tech.md`, `structure.md`
- Additional steering files only when directly relevant to requirement coverage, architecture boundaries, integrations, runtime prerequisites, security/performance constraints, or team conventions that affect implementation readiness
- Use explicitly requested skills and task-relevant local skills/playbooks, including design, accessibility, and UX. Select by description and read only needed guidance, even for small tasks; preserve required checks and host/project rules.
- Consult relevant domain skills even when building by hand without adopting a new library.
- `{{KIRO_DIR}}/settings/templates/specs/design.md` for document structure
- Read `rules/design-principles.md` from this skill's directory for design principles
- `{{KIRO_DIR}}/settings/templates/specs/research.md` for discovery log structure

**Preflight requirements approval before any writes**:

- Confirm `spec.json` and `requirements.md` exist before considering an approval change. Read and parse `spec.json`; if either artifact is missing or metadata is invalid, stop without writing any file.
- Without `-y`, require `approvals.requirements.approved === true`; an existing explicit approval remains valid.
- With `-y`, preserve an approval already `true`. If it needs changing, require `approvals.requirements.generated === true`. If that check fails, stop without changing `spec.json` or writing `design.md` or `research.md`.
- Do not write an approval during preflight. Only after design discovery and the design review gate pass, write the design/research outputs, then update `spec.json` once: set the requirements approval to `true` if `-y` was requested and preflight allowed it, set `phase: "design-generated"`, set `approvals.design.generated: true`, `approvals.design.approved: false`, `approvals.tasks.generated: false`, and `approvals.tasks.approved: false`, and update `updated_at`. Regenerating a design invalidates any prior task artifact and approval. Preserve every unrelated metadata field.

### Step 2: Discovery & Analysis

**Critical: This phase ensures design is based on complete, accurate information.**

1. **Classify Feature Type**:
   - **New Feature** (greenfield) → Full discovery required
   - **Extension** (existing system) → Integration-focused discovery
   - **Simple Addition** (CRUD/UI) → Minimal or no discovery
   - **Complex Integration** → Comprehensive analysis required

2. **Execute Appropriate Discovery Process**:
   
   **For Complex/New Features**:
   - Read and execute `rules/design-discovery-full.md` from this skill's directory
   - Conduct thorough research using WebSearch/WebFetch:
     - Latest architectural patterns and best practices
     - External dependency verification (APIs, libraries, versions, compatibility)
     - Official documentation, migration guides, known issues
     - Performance benchmarks and security considerations
   
   **For Extensions**:
   - Read and execute `rules/design-discovery-light.md` from this skill's directory
   - Focus on integration points, existing patterns, compatibility
   - Use Grep to analyze existing codebase patterns
   
   **For Simple Additions**:
   - Skip formal discovery, quick pattern check only

#### Parallel Research (sub-agent dispatch)

The following research areas are independent and can be dispatched as **sub-agents**. The agent should decide the optimal decomposition based on feature complexity — split, merge, add, or skip sub-agents as needed. Each sub-agent returns a **findings summary** (not raw data) to keep the main context clean for synthesis.

**Typical research areas** (adjust as appropriate):
- **Codebase analysis**: Existing architecture patterns, integration points, code conventions
- **External research**: Dependencies, APIs, latest best practices
- **Context loading** (usually main context): Steering files, design principles, discovery rules, templates

For simple additions, skip sub-agent dispatch entirely and do a quick pattern check in main context.

After all findings return, synthesize in main context before proceeding.

3. **Retain Discovery Findings for Step 3**:
   - External API contracts and constraints
   - Technology decisions with rationale
   - Existing patterns to follow or extend
   - Integration points and dependencies
   - Identified risks and mitigation strategies
   - Boundary candidates, out-of-boundary decisions, and likely revalidation triggers

4. **Retain Findings for Finalization**:
   - Keep discovery findings in working context; do not create or modify `research.md` during discovery.
   - Record investigations, sources, architecture decisions, risks, and consulted skills for persistence after the design review gate passes.
   - Use the language specified in spec.json when writing `research.md`.

### Step 3: Synthesis

**Apply design synthesis to discovery findings before writing.**

- Read and apply `rules/design-synthesis.md` from this skill's directory
- This step requires the full picture from discovery — do not parallelize or delegate to sub-agents
- Retain synthesis outcomes (generalizations found, build-vs-adopt decisions, simplifications) for the final research log; do not write `research.md` yet.

### Step 4: Generate Design Draft

1. **Load Design Template and Rules**:
   - Read `{{KIRO_DIR}}/settings/templates/specs/design.md` for structure
   - Read `rules/design-principles.md` from this skill's directory for principles

2. **Generate Design Draft**:
   - **Follow specs/design.md template structure and generation instructions strictly**
   - **Boundary-first requirement**: Before expanding supporting sections, make the boundary explicit. The draft must clearly define what this spec owns, what it does not own, which dependencies are allowed, and what changes would require downstream revalidation.
   - **Integrate all discovery findings and synthesis outcomes**: Use researched information (APIs, patterns, technologies) and synthesis decisions (generalizations, build-vs-adopt, simplifications) throughout component definitions, architecture decisions, and integration points
   - **File Structure Plan** (required): Populate the File Structure Plan section with concrete file paths and responsibilities. Analyze the codebase to determine which files need to be created vs. modified. Each file must have one clear responsibility. This section directly drives task `_Boundary:_` annotations and implementation Task Briefs — vague file structures produce vague implementations.
   - **Testing Strategy**: Derive test items from requirements' acceptance criteria, not generic patterns. Each test item should reference specific components and behaviors from this design. E2E paths must map to the critical user flows identified in requirements. Avoid vague entries like "test login works" -- instead specify what is being verified and why it matters.
   - If existing design.md found in Step 1, use it as reference context (merge mode)
   - Apply design rules: Type Safety, Visual Communication, Formal Tone
   - Use language specified in spec.json
   - Keep this as a draft until the review gate passes; do not write `design.md` yet

### Step 5: Review Design Draft

- Read and apply `rules/design-review-gate.md` from this skill's directory
- Verify requirements coverage, architecture readiness, and implementation executability before finalizing the design
- If issues are local to the draft, repair the design and review again
- Keep the review bounded to at most 2 repair passes
- If the draft exposes a real requirements/design gap, stop and return to requirements clarification instead of papering over it in `design.md`

### Step 6: Finalize Design Document

1. **Write Final Design and Research Log**:
   - Write `{{KIRO_DIR}}/specs/<feature-name>/design.md` only after the design review gate passes
   - Create or update `{{KIRO_DIR}}/specs/<feature-name>/research.md` from retained discovery and synthesis findings using the shared template.
   - If `research.md` already exists, preserve its prior content and append/update only the findings supporting this design.

2. **Update Metadata** in `spec.json` with one complete update, following the preflight rules above.

## Critical Constraints
 - **Type Safety**:
   - Enforce strong typing aligned with the project's technology stack.
   - For statically typed languages, define explicit types/interfaces and avoid unsafe casts.
   - For TypeScript, never use `any`; prefer precise types and generics.
   - For dynamically typed languages, provide type hints/annotations where available (e.g., Python type hints) and validate inputs at boundaries.
   - Document public interfaces and contracts clearly to ensure cross-component type safety.
- **Requirements Traceability IDs**: Preserve exact `REQ-*`, `AC-*`, `INV-*`, and `NFR-*` IDs in new-format specs; preserve numeric IDs in legacy specs. Do not invent aliases or renumber IDs.
</instructions>

## Output Description

**Command execution output** (separate from design.md content):

Provide brief summary in the language specified in spec.json:

1. **Status**: Confirm design document generated at `{{KIRO_DIR}}/specs/<feature-name>/design.md`
2. **Discovery Type**: Which discovery process was executed (full/light/minimal)
3. **Key Findings**: 2-3 critical insights from `research.md` that shaped the design
4. **Review Gate**: Confirm the design review gate passed
5. **Next Action**: Approval workflow guidance (see Safety & Fallback)
6. **Research Log**: Confirm `research.md` updated with latest decisions

**Format**: Concise Markdown (under 200 words) - this is the command output, NOT the design document itself

**Note**: The actual design document follows `{{KIRO_DIR}}/settings/templates/specs/design.md` structure.

## Safety & Fallback

### Error Scenarios

**Requirements Not Approved**:
- **Stop Execution**: Cannot proceed without approved requirements
- **User Message**: "Requirements not yet approved. Approval required before design generation."
- **Suggested Action**: Review `requirements.md`; if you accept it, set `approvals.requirements.approved` to `true` in `{{KIRO_DIR}}/specs/<feature-name>/spec.json`, then invoke `@kiro-spec-design <feature-name>` again. If the requirements were generated by this workflow, invoke `@kiro-spec-design <feature-name> -y` to approve them during successful design finalization.
- If you already passed `-y` and it was blocked because `approvals.requirements.generated !== true`, `-y` cannot approve these requirements; review them and set the approval manually.

**Missing Requirements**:
- **Stop Execution**: Requirements document must exist
- **User Message**: "No requirements.md found at `{{KIRO_DIR}}/specs/<feature-name>/requirements.md`"
- **Suggested Action**: "Run `@kiro-spec-requirements <feature-name>` to generate requirements first"

**Template Missing**:
- **User Message**: "Template file missing at `{{KIRO_DIR}}/settings/templates/specs/design.md`"
- **Suggested Action**: "Check repository setup or restore template file"
- **Fallback**: Use inline basic structure with warning

**Steering Context Missing**:
- **Warning**: "Steering directory empty or missing - design may not align with project standards"
- **Proceed**: Continue with generation but note limitation in output

**Invalid Requirement IDs**:
- **Stop Execution**: If `requirements.md` has missing or duplicate IDs, or a malformed legacy heading/reference (for example, `Requirement A`), stop and return to requirements generation. Preserve valid hierarchical IDs in new specs and numeric IDs in legacy specs exactly; do not invent aliases.

**Spec Gap Found During Design Review**:
- **Stop Execution**: Do not write a patched-over `design.md`
- **User Message**: "Design review found a real spec gap or ambiguity that must be resolved before design can be finalized."
- **Suggested Action**: Clarify or fix `requirements.md`, then retry `@kiro-spec-design <feature-name>` with the original flags. Keep the original `-y` if the current requirements are eligible; otherwise have the user review and approve the current requirements before retrying.

### Next Phase: Task Generation

**If Design Approved**:
- Review generated design at `{{KIRO_DIR}}/specs/<feature-name>/design.md`
- **Optional**: Run `@kiro-validate-design <feature-name>` for interactive quality review
- Then `@kiro-spec-tasks <feature-name> -y` to generate implementation tasks

**If Modifications Needed**:
- Provide feedback and re-run `@kiro-spec-design <feature-name>`
- Existing design used as reference (merge mode)
