---
name: kiro-impl
description: Implement approved tasks using TDD with subagent dispatch. Runs all pending tasks autonomously or selected tasks manually.
---


# kiro-impl Skill

<background_information>
You operate in two modes:
- **Autonomous mode** (no task numbers): Dispatch a fresh sub-agent per task, with independent review after each
- **Manual mode** (task numbers provided): Execute selected tasks directly in the main context

- **Success Criteria**:
  - All tests written before implementation code
  - Code passes all tests with no regressions
  - Tasks marked as completed in tasks.md
  - Implementation aligns with design and requirements
  - Task completion follows the selected review mode
- **Review Mode**:
  - Default is `required`
  - Accept explicit forms: `--review required|inline|off`
  - Also accept clear natural-language opt-outs such as `skip review` or `without review` as `off`
  - If the request is ambiguous, keep `required`
</background_information>

<instructions>

## Step 1: Gather Context

Reuse steering/spec context already available from conversation; load missing context below.
Select skills for the current task even when steering/spec context is already available:
- `{{KIRO_DIR}}/specs/{feature}/spec.json` and `tasks.md` for approvals, task selection, and dependencies
- Referenced sections of `requirements.md` and `design.md`, expanding to related contracts as needed for the selected task
- Core steering context: `product.md`, `tech.md`, `structure.md`
- Additional steering files only when directly relevant to the selected task's boundary, runtime prerequisites, integrations, domain rules, security/performance constraints, or team conventions that affect implementation or validation
- Use explicitly requested skills and task-relevant local skills/playbooks, including design, accessibility, and UX. Select by description and read only needed guidance, even for small tasks; preserve required checks and host/project rules.

### Preflight

**Load the correctness context before acting**:
- Before dispatching any implementer or reviewer, and before starting implementation in manual mode, resolve `{{KIRO_DIR}}/settings/spec-correctness/workflow.md` from the active project root and load it readably. Do not use a repository copy or another installation as a fallback. If it is missing or unreadable, stop the dispatch or manual implementation action and report the attempted absolute resolved path.
- Read the applicable `Correctness Evidence`, `Evidence context and input consistency`, and `Property review and verification verdict` guidance.
- For each selected task, prepare one correctness context packet: the resolved absolute rule path; exact approved source clauses; property IDs and stable rule IDs from the approved design (or explicitly `none`); required coverage IDs and conditions (or explicitly `none`); and the approved test procedure/command, including its source and any required approval. Do not infer missing clauses, properties, coverage, or procedures.
- Pass this same packet to implementers and reviewers, including every retry. Manual implementation receives it inline before changes begin. If required task inputs are absent, stop and report what is missing rather than dispatching or guessing.

**Validate approvals**:
- Verify tasks are approved in spec.json (stop if not, see Safety & Fallback)

**Discover validation commands**:
- Inspect repository-local sources of truth in this order: project scripts/manifests (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, app manifests), task runners (`Makefile`, `justfile`), CI/workflow files, existing e2e/integration configs, then `README*`
- Derive a canonical validation set for this repo: `TEST_COMMANDS`, `BUILD_COMMANDS`, and `SMOKE_COMMANDS`
- Prefer commands already used by repo automation over ad hoc shell pipelines
- For `SMOKE_COMMANDS`, choose the lightest trustworthy runtime-liveness check for the app shape (for example: root URL load, Electron launch, CLI `--help`, service health endpoint, mobile simulator/e2e harness if one already exists)
- Keep the full command set in the parent context, and pass only the task-relevant subset to implementer and reviewer sub-agents

**Establish repo baseline**:
- Run `git status --porcelain` and note any pre-existing uncommitted changes

## Step 2: Select Tasks & Determine Mode

**Parse arguments**:
- Extract feature name from `$1`
- If task numbers provided in `$2` (e.g., "1.1" or "1,2,3"): **manual mode**
- If no task numbers: **autonomous mode** (all pending tasks)
- Determine review mode from the invocation:
  - `--review required` or omitted → `required`
  - `--review inline` → `inline`
  - `--review off`, `skip review`, or `without review` → `off`

**Build task queue**:
- Read tasks.md, identify actionable sub-tasks (X.Y numbering like 1.1, 2.3)
- Major tasks (1., 2.) are grouping headers, not execution units
- Skip tasks with `_Blocked:_` annotation
- For each selected task, check `_Depends:_` annotations -- verify referenced tasks are `[x]`
- If prerequisites incomplete, execute them first or warn the user
- Use `_Boundary:_` annotations to understand the task's component scope

## Step 3: Execute Implementation

### Autonomous Mode (sub-agent dispatch)

**Iteration discipline**: Process exactly ONE sub-task (e.g., 1.1) per iteration. Do NOT batch multiple sub-tasks into a single sub-agent dispatch. Each iteration follows the full cycle: dispatch implementer → review → commit → re-read tasks.md → next.

**Context management**: Re-read `tasks.md` before each iteration. Carry forward the task outcome, commit/evidence references, unresolved constraints, and relevant Implementation Notes; do not repeat completed worker transcripts in later handoffs.

**Delegation scope**: Use native subagents for these task-local steps, passing the focused inputs below rather than the full parent conversation. Independent feature/PR chats and their worktrees are managed through the host; do not create a standalone chat for each implementation or review step.

If multi-agent capability is available, for each task (one at a time):

**a) Dispatch implementer**:
- Read `templates/implementer-prompt.md` from this skill's directory
- Construct a prompt by combining the template with task-specific context:
  - Task description and boundary scope
  - Paths to spec files: requirements.md, design.md, tasks.md
  - Exact requirement IDs and design section numbers this task must satisfy; preserve IDs and do NOT invent aliases
  - Task-relevant steering context and parent-discovered validation commands (tests/build/smoke as relevant)
  - Selected skill/playbook paths and concise task-relevant guidance, including required checks; inline necessary guidance when the worker cannot access those paths
  - The correctness context packet prepared in Preflight
  - Whether the task is behavioral (Feature Flag Protocol) or non-behavioral
  - **Previous learnings**: Include any `## Implementation Notes` entries from tasks.md that are relevant to this task's boundary or dependencies (e.g., "better-sqlite3 requires separate rebuild for Electron"). This prevents the same mistakes from recurring.
- The implementer sub-agent will read the spec files and build its own Task Brief (acceptance criteria, completion definition, design constraints, verification method) before implementation
- Preserve this task context, including selected skill guidance, on every implementer re-dispatch (context requests, review remediation, and debug retries); append the new context or feedback.
- Spawn a fresh sub-agent with this prompt

**b) Handle implementer status**:
- Parse implementer status only from the exact `## Status Report` block and `- STATUS:` field.
- If `STATUS` is missing, ambiguous, or replaced with prose, re-dispatch the implementer once requesting the exact structured status block only. Do NOT proceed to review without a parseable `READY_FOR_REVIEW | BLOCKED | NEEDS_CONTEXT` value.
- **READY_FOR_REVIEW** → proceed to review
- Before dispatching review, the controller persists the implementer's evidence context and run outcomes to the correct property/run records; the worker's handoff remains evidence only and must not edit task records.
- **BLOCKED** → dispatch debug subagent (see section below); do NOT immediately skip
- **NEEDS_CONTEXT** → re-dispatch once with the requested additional context; if still unresolved → dispatch debug subagent

**c) Review the task**:
- At the start of each `required` or `inline` review, resolve and reload `{{KIRO_DIR}}/settings/spec-correctness/workflow.md` from the active project root. Do not rely only on the implementation-time load or use a repository/other-installation fallback. If missing or unreadable, stop review and report the attempted absolute resolved path; do not dispatch or perform inline review.
- Apply the rule's review and triage checks to the current property and run records, and return rule checks, sensitivity findings, triage, a distinct property verification verdict, and report references through the existing reviewer handoff. Keep run outcome separate from `verified`/`unverified`; report every unmet or unconfirmed INV-04 condition. Do not edit task records; return findings to the controller.
- If review mode is `required`:
  - Read `templates/reviewer-prompt.md` from this skill's directory
  - Resolve `../kiro-review/SKILL.md` relative to this skill's directory and pass its absolute path as `REVIEW_PROTOCOL_PATH`
  - Construct a review prompt with:
    - The task description and relevant spec section numbers
    - Paths to spec files (requirements.md, design.md) so the reviewer can read them directly
    - The implementer's status report (for reference only — reviewer must verify independently)
  - The reviewer must apply the `kiro-review` protocol to this task-local review.
  - Preserve the existing task-specific context: task text, spec refs, `_Boundary:_` scope, validation commands, implementer report, and the actual `git diff` as the primary source of truth.
  - The reviewer sub-agent will run `git diff` itself to read the actual code changes and verify against the spec
  - Spawn a fresh sub-agent with this prompt
- If review mode is `inline`:
  - Apply `kiro-review` in the parent context using the same task evidence and the actual `git diff`; identify the review mode as `inline`
- If review mode is `off`:
  - Skip task-local review
  - Record in the parent context that task-local review was skipped for this task

**Controller-owned evidence persistence and completion**:
- Treat implementer and reviewer handoffs as evidence only. Workers and reviewers must never edit `tasks.md` or correctness evidence records.
- After review returns, as the controller persist findings and retrievable report links on the corresponding property records (or record findings there directly when no durable report exists). Confirm every required link is accessible from the property's review record under AC-06.18.
- Write or update all context, outcomes, findings, and links before writing the property's `verified`/`unverified` verdict. If supporting evidence or context changes, invalidate the verdict and repeat the required review/completion checks.
- When review mode is `off`, preserve that mode and skip the task-local reviewer, but perform the required property checks inline at completion using `kiro-review`; identify the review as `inline` under AC-08.1. Do not waive any check or infer a reviewer verdict.
- After persistence is complete, run `kiro-verify-completion` on fresh current state. Only its current `VERIFIED` result permits changing the task checkbox or committing task completion. If it returns another status, required evidence or links are missing, or a check fails, leave the checkbox open and do not commit task completion. Do not edit task/evidence records between `VERIFIED` and the checkbox/commit; if anything changes, invalidate that result and rerun completion verification.

**d) Handle reviewer verdict**:
- If review mode is `off`:
  - Do not fabricate a reviewer verdict
  - Before marking the task `[x]` or making any success claim, apply `kiro-verify-completion` using fresh evidence from the current code state; then mark task `[x]` in tasks.md and perform selective git commit
- Otherwise:
  - Parse reviewer verdict only from the exact `## Review Verdict` block and `- VERDICT:` field.
  - If `VERDICT` is missing, ambiguous, or replaced with prose, re-dispatch the reviewer once requesting the exact structured verdict only. Do NOT mark the task complete, commit, or continue to the next task without a parseable `APPROVED | REJECTED` value.
  - **APPROVED** → before marking the task `[x]` or making any success claim, apply `kiro-verify-completion` using fresh evidence from the current code state; then mark task `[x]` in tasks.md and perform selective git commit
  - **REJECTED (round 1-2)** → re-dispatch implementer with review feedback
  - **REJECTED (round 3)** → dispatch debug subagent (see section below)

**e) Commit** (parent-only, selective staging):
- Stage only the files actually changed for this task, plus tasks.md
- **NEVER** use `git add -A` or `git add .`
- Use `git add <file1> <file2> ...` with explicit file paths
- Commit message format: `feat(<feature-name>): <task description>`

**f) Record learnings**:
- If this task revealed cross-cutting insights, append a one-line note to the `## Implementation Notes` section at the bottom of tasks.md

**g) Debug subagent** (triggered by BLOCKED, NEEDS_CONTEXT unresolved, or REJECTED after 2 remediation rounds):

- Read `templates/debugger-prompt.md` from this skill's directory
- Resolve `../kiro-debug/SKILL.md` relative to this skill's directory and pass its absolute path as `DEBUG_PROTOCOL_PATH`
- Supply the task brief/boundary, exact spec references, failure output, reviewer findings, current changed files/diff, and relevant Implementation Notes/runtime constraints
- Include attempted fixes and their observed results concisely, without copying the failed workers' conversation history
- Spawn a fresh sub-agent with these inputs; it reads the canonical `kiro-debug` procedure itself

**Handle debug report**:
- Require a `## Debug Report` and parse its exact `- NEXT_ACTION:` field (`RETRY_TASK | BLOCK_TASK | STOP_FOR_HUMAN`). If the protocol or a valid report is missing, stop this feature and report the missing input; do not guess a next action or dispatch another implementer.
- If `NEXT_ACTION: STOP_FOR_HUMAN` → append `_Blocked: <ROOT_CAUSE>_` to tasks.md, stop the feature run, and report that human review is required before continuing
- If `NEXT_ACTION: BLOCK_TASK` → append `_Blocked: <ROOT_CAUSE>_` to tasks.md, skip to next task
- If `NEXT_ACTION: RETRY_TASK` → preserve the current worktree; do NOT reset or discard unrelated changes. Spawn a **new** implementer sub-agent with the original task context (including selected skill guidance), the debug report's `FIX_PLAN`, `NOTES`, and the current `git diff`, and require it to repair the task with explicit edits only
  - If the new implementer succeeds (READY_FOR_REVIEW → reviewer APPROVED) → normal flow
  - If the new implementer also fails → repeat debug cycle (max 2 debug rounds total). After 2 failed debug rounds → append `_Blocked: debug attempted twice, still failing — <ROOT_CAUSE>_` to tasks.md, skip
- **Max 2 debug rounds per task**. Each round: fresh debug subagent → fresh implementer. If still failing after 2 rounds, the task is blocked.
- Record debug findings in `## Implementation Notes` (this helps subsequent tasks avoid the same issue)

**`(P)` markers**: Tasks marked `(P)` in tasks.md indicate they have no inter-dependencies and could theoretically run in parallel. However, kiro-impl processes them sequentially (one at a time) to avoid git conflicts and simplify review. The `(P)` marker is informational for task planning, not an execution directive.

**Fallback**: If multi-agent is not available, fall back to manual mode execution for all tasks.

### Manual Mode (main context)

For each selected task:

**Correctness context**: Use the packet prepared in Preflight inline. Do not begin implementation if the shared rule could not be loaded or required task context is missing; report the attempted rule path or missing input.

**1. Build Task Brief**:
Before writing any code, read the relevant sections of requirements.md and design.md for this task and clarify:
- What observable behaviors must be true when done (acceptance criteria)
- What files/functions/tests must exist (completion definition)
- What technical decisions to follow from design.md (design constraints)
- How to confirm the task works (verification method)

**2. Execute TDD cycle** (Kent Beck's RED → GREEN → REFACTOR):
- **PROPERTY RUNNER**: When running a selected task's approved property test, use the installed `scripts/property-run.cjs` relative to this skill's directory. From the approved working directory run `node <installed-skill-dir>/scripts/property-run.cjs <active-tasks.md> <property-id> -- <approved-executable> [arguments...]`. Pass the exact approved invocation, including the approved shell or adapter if the existing procedure requires one; establish required input protection separately. The runner reserves the next Run ID, links the process evidence in `tasks.md`, and only then launches the test. An unsuccessful runner setup blocks that attempt; do not retry it as an unrecorded shell command. Read its linked process status and output from disk. Use its existing Run ID for the reviewed outcome, including on an unsuccessful return; do not add a second record for that invocation. Do not treat raw process exit as assertion reach, coverage, or verification.
- **RED**: Write test for the next small piece of functionality based on the acceptance criteria. Test should fail.
- **GREEN**: Implement simplest solution to make test pass, following the design constraints.
- **REFACTOR**: Improve code structure, remove duplication. All tests must still pass.
- **VERIFY**: All tests pass (new and existing), no regressions. Confirm verification method passes.
- **CHECK CASE ORIGIN** (INV-05, AC-05.1, AC-06.4, AC-06.15): Compare the actual test source with the output. For confirmed reach cite how inputs were generated and which output shows the assertion evaluated one. A deterministic combination generator qualifies; iterating a fixed list of examples, reading a literal from a file, or naming tests C1–C3 does not. Fixed examples alone mean `not reached` (use `unknown` if origin is unclear), `execution problem` even on exit 0, and `unknown` for each coverage row. Preserve actual tool results and identity limitations. Record only the reported generated-case count or `unknown` if unavailable; never substitute the total number of subtests. A one-to-one mapping from generated cases to reported tests can establish the count; document it. Unknown count alone does not negate demonstrated reach.
- **RECORD THE ATTEMPT**: After each actual property-test invocation, fill the runner's reserved entry before review or any blocked/incomplete return, including `--review off`. Record evidence context, tool status, assertion reach, coverage, outcome, and retrievable artifacts. Use one of the installed outcome tokens exactly (`not run`, `execution problem`, `assertion failure`, `pass`); write `assertion failure` when the property assertion rejected a generated case, never an invented label such as `fail`. Update the reserved entry in place and do not add a second record for the same invocation. Preserve the runner's process link and earlier records. A reservation without a final status is not a pass; review it using the execution-problem precedence and the available process evidence. If preflight failed before a runner reservation, do not create an attempted-run record; do not return until the installed `--check` on the run exits 0.
- **REVIEW**:
  - `required`: Apply `kiro-review` before marking the task complete. If the host supports a fresh reviewer in manual mode, use it; otherwise perform the same review in the implementation context and identify the review mode as `inline`. Do NOT continue until the verdict is parseably `APPROVED`.
  - `inline`: Apply `kiro-review` in the main context, identify the review mode as `inline`, and complete the same correctness checks before marking the task complete.
  - `off`: Skip task-local review, but note that `kiro-validate-impl` becomes the primary quality gate before any feature-level completion claim.
- **MARK COMPLETE**:
  - As controller, persist findings and retrievable report links to the relevant recorded attempts, then write the verdict last. Workers/reviewers return evidence only and never edit task records.
  - `required|inline`: Only after review returns `APPROVED`, apply `kiro-verify-completion` using fresh evidence. `off`: preserve `off`, perform the required property checks inline at completion and label the review `inline`; do not fabricate an independent-review verdict.
  - Change the checkbox and commit task completion only after a current `VERIFIED`. Missing links, failed or incomplete checks, unresolved acceptance evidence, or any non-`VERIFIED` result leave the checkbox open and prevent the completion commit.
  - If evidence or context changes, invalidate the verdict and rerun review/completion as applicable. Make no task/evidence-record changes between current `VERIFIED` and checkbox/commit; if a change is needed, rerun completion verification.

## Step 4: Final Validation

**Autonomous mode**:
- After all tasks complete, run `/kiro-validate-impl $1` as a GO/NO-GO gate
- If validation returns GO → before reporting feature success, apply `kiro-verify-completion` to the feature-level claim using the validation result and fresh supporting evidence
- If validation returns NO-GO:
  - Fix only concrete findings from the validation report
  - Cap remediation at 3 rounds; if still NO-GO, stop and report remaining findings
- If validation returns MANUAL_VERIFY_REQUIRED → stop and report the missing verification step

**Manual mode**:
- Suggest running `/kiro-validate-impl $1` but do not auto-execute
- If review mode is `off`, treat `/kiro-validate-impl $1` as mandatory before any feature-level success claim

## Feature Flag Protocol

For tasks that add or change behavior, enforce RED → GREEN with a feature flag:

1. **Add flag** (OFF by default): Introduce a toggle appropriate to the codebase (env var, config constant, boolean, conditional)
2. **RED -- flag OFF**: Write tests for the new behavior. Run tests → must FAIL. If tests pass with flag OFF, the tests are not testing the right thing. Rewrite.
3. **GREEN -- flag ON + implement**: Enable the flag, write implementation. Run tests → must PASS.
4. **Remove flag**: Make the code unconditional. Run tests → must still PASS.

**Skip this protocol for**: refactoring, configuration, documentation, or tasks with no behavioral change.

</instructions>

## Critical Constraints
- **Run record check before reporting:** In manual mode, re-read `tasks.md` before returning. A process link alone is incomplete. Even for a probe, `BLOCKED`, or a frozen checkbox/verdict, replace the pending line in the reserved entry with the installed rule's attempted-test fields and coverage table. Keep the unique Run ID and process link. Run `node <installed-skill-dir>/scripts/property-run.cjs <active-tasks.md> <property-id> --check <RUN-n>` before review or return. This only checks structure; independently compare the fields and every coverage ID with actual evidence. Correct omissions from matching evidence without launching another test. If evidence edits are prohibited or recovery is impossible, report the exact missing fields and receipt as blocked. Never infer a pass or verification. Link separate verification invocations separately.
- **Strict Handoff Parsing**: Never infer implementer `STATUS` or reviewer `VERDICT` from surrounding prose; only the exact structured fields count
- **No Destructive Reset**: Never use `git checkout .`, `git reset --hard`, or similar destructive rollback inside the implementation loop
- **Selective Staging**: NEVER use `git add -A` or `git add .`; always stage explicit file paths
- **Bounded Review Rounds**: Max 2 implementer re-dispatch rounds per reviewer rejection, then debug
- **Bounded Debug**: Max 2 debug rounds per task (debug + re-implementation per round); if still failing → BLOCKED
- **Bounded Remediation**: Cap final-validation remediation at 3 rounds

## Output Description

**Autonomous mode**: For each task, report: task ID, implementer status, reviewer verdict, files changed, commit hash. After all tasks: final validation result.

**Manual mode**: Tasks executed with test results. Status of completed/remaining tasks.

**Format**: Concise, in the language specified in spec.json.

## Safety & Fallback

### Error Scenarios

**Tasks Not Approved or Missing Spec Files**:
- **Stop Execution**: All spec files must exist and tasks must be approved
- **Suggested Action**: "Complete previous phases: `/kiro-spec-requirements`, `/kiro-spec-design`, `/kiro-spec-tasks`"

**Test Failures**:
- **Stop Implementation**: Fix failing tests before continuing
- **Action**: Debug and fix, then re-run

**All Tasks Blocked**:
- Stop and report all blocked tasks with reasons; human review needed

**Spec Conflicts with Reality**:
- Block the task with `_Blocked: <reason>_` -- do not silently work around it

**Upstream Ownership Detected**:
- If review, debug, or validation shows that the root cause belongs to an upstream, foundation, shared-platform, or dependency spec, do not patch around it inside the downstream feature
- Route the fix back to the owning upstream spec, keep the downstream task blocked until that contract is repaired, and re-run validation/smoke for dependent specs after the upstream fix lands

**Task Plan Invalidated During Implementation**:
- If debug returns `NEXT_ACTION: STOP_FOR_HUMAN` because of task ordering, boundary, or decomposition problems, stop and return for human review of `tasks.md` or the approved plan instead of forcing a code workaround

**Session Interrupted**:
- Safe to re-run `/kiro-impl $1` — completed tasks are already `[x]` in tasks.md and committed to git
- The controller re-reads tasks.md on each iteration, so it will pick up where it left off automatically
