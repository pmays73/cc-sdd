# Technical Design: Spec Correctness

## Overview

Spec Correctness gives specification authors, implementers, and reviewers a trace from approved behavior to properties, tests, and task acceptance. It adds a shared workflow contract to the existing Skills Mode phases. The project still executes its own tests, and the existing completion gate still decides whether a task can be closed.

### Goals

- Account for every approved source clause; preserve exact references through design, tasks, and evidence.
- Establish whether a property test exercised required cases and detected the violations it claims to detect.
- Apply the contract on OpenCode Skills, with runtime evidence for each applicable criterion before claiming conformance.

### Non-Goals

- A new test runner, property-testing library, mutation engine, installer flag, verification service, or bugfix workflow.
- Automatic dependency selection or installation, formal proof, or replacement of phase approvals and project test gates.
- Correctness workflow integration with any profile other than OpenCode Skills.

## Boundary Commitments

### This Spec Owns

- The shared instructions and Markdown contracts for source-clause assessments, property definitions, task links, and review evidence.
- Hooks in existing Skills Mode phases that produce or check these contracts, including the completion check before marking a task done.
- Maintainer release validation and per-integration conformance reporting under `AC-08.2`–`AC-08.6`.

Maintainers record the cc-sdd release decision and any integration claims in the change's validation report. Installed skills report verification for the current project.

### Out of Boundary

- Product behavior and approval of its source clauses. Changes return to the project's requirements approval process.
- The project's generators, assertions, replay and shrinking facilities, test commands, and dependency policy.
- Installer code and CLI interfaces, skill inventory, host permissions and delegation mechanisms, and deprecated profiles.

### Allowed Dependencies

- Approved requirements and design, existing source-clause IDs and phase metadata, `tasks.md`, and project steering and verification rules.
- Existing manifest `templateDir` rendering and each host's installed skill paths and review modes.
- Project-approved test commands and their evidence; Git or existing local hashing tools to identify evaluated contents.
- The versioned [agent compatibility inventory](../../../docs/guides/agent-compatibility.md#execution-surfaces) for maintainer validation. Installed skills do not depend on this repository document.

### Revalidation Triggers

- A change to a property, linked approved behavior, evaluated implementation, test, or consumed test inputs invalidates the corresponding completion evidence until rechecked.
- A change to record fields, references, or verdict rules requires rechecking producers and consumers from design through final validation.
- A change to host invocation, review routing, tool access, or rendered guidance requires rechecking the behavioral validation and any conformance claims for the affected integrations.

## Architecture

### Existing Architecture Analysis

cc-sdd renders Markdown skills and their resources from profile manifests. The skills already load feature-local design and task artifacts. `kiro-impl` controls the task checkbox and commit; `kiro-review` checks task-local evidence, `kiro-verify-completion` checks the current state, and `kiro-validate-impl` checks feature-level readiness.

### Architecture Pattern & Boundary Map

Ship one canonical `workflow.md` through the `opencode-skills` stock manifest. Each installed phase skill loads the relevant section of that rule and applies it at its existing gate or handoff. The dependency direction is **installed skill → shared rule → spec artifacts and project evidence**.

The resource source sits **outside** `templates/shared/settings`: legacy manifests copy that tree recursively. This keeps excluded installs unchanged and avoids changing the meaning of skill-local `shared-rules` or duplicating the rule under each skill.

```mermaid
flowchart LR
    Installer[Existing installer] --> Skills[Installed phase skills]
    Skills --> Rule[Shared correctness rule]
    Sources[Approved source clauses] --> Design[Property design]
    Design --> Plan[Task plan]
    Plan --> Review[Property review record]
    Tests[Project tests] --> Review
    Review --> Gate[Existing completion gate]
    Installer --> Report[Maintainer release and conformance report]
    Review --> Report
```

### Installed rule path

The manifests and skills use `{{KIRO_DIR}}/settings/spec-correctness/workflow.md`, resolved from the active project root. `--kiro-dir` changes the rendered path for both. The controller passes the resolved path to workers. A missing or unreadable rule stops the correctness-dependent action and reports the path, without falling back to another installation.

### Technology Stack

| Layer | Choice | Role |
|---|---|---|
| Distribution | cc-sdd 3.1.0 template pipeline; existing TypeScript 5.9 and Node.js 24 package CI | Renders one resource per installation through an existing artifact type. |
| Workflow and records | Markdown skills, `design.md`, `tasks.md`, and existing review reports | Human-readable contracts. `spec.json` keeps its current shape. |
| Execution and identity | Project test runner and facilities; existing Git or SHA-256 tooling | Run properties, collect evidence, and identify evaluated contents. No package runtime dependency is added. |

## File Structure Plan

Paths are relative to the repository. Skill and prompt paths in the table are relative to `tools/cc-sdd/templates/agents/opencode-skills/skills/`.

| Component | New or modified path | Responsibility |
|---|---|---|
| Shared correctness rule | New `tools/cc-sdd/templates/shared/spec-correctness/workflow.md` | Assessment, property, task, and evidence formats; verdicts, triage, and completion checks. |
| Distribution | Modify `tools/cc-sdd/templates/manifests/opencode-skills.json` | Render the resource from `templates/shared/spec-correctness` to `{{KIRO_DIR}}/settings/spec-correctness` under the profile's existing condition. |
| Planning hooks | Modify `kiro-spec-design/SKILL.md`, `kiro-validate-design/SKILL.md`, `kiro-spec-tasks/SKILL.md`, `kiro-spec-quick/SKILL.md`, and `kiro-spec-batch/SKILL.md` | Load planning checks before existing phase gates; recheck quick and batch repairs. |
| Implementation and review hooks | Modify `kiro-impl/SKILL.md`, `kiro-impl/templates/implementer-prompt.md`, `kiro-impl/templates/reviewer-prompt.md`, and `kiro-review/SKILL.md` | Load the rule at dispatch and review; hand off property evidence to the controller. |
| Completion hooks | Modify `kiro-verify-completion/SKILL.md` and `kiro-validate-impl/SKILL.md` | Check property evidence before closing a task or validating a project feature. |
| Maintainer validation | New `tools/cc-sdd/test/specCorrectnessDistribution.test.ts`, `tools/cc-sdd/test/fixtures/spec-correctness/README.md`, and `tools/cc-sdd/test/fixtures/spec-correctness/property-cases.cjs` | Check real installs; provide the host fixture and reporting procedure for release decisions and integration claims. |
| Operator guidance | Modify `docs/guides/skill-reference.md` | Explain where correctness records appear and what installation, task verification, and integration conformance each establish. |

The renderer, shared design/task templates, CLI, and all other profiles are outside the file plan. OpenCode installs skills in `.opencode/skills`. Check discovery and dispatch on the recorded client/version. Inline routes apply the same rule directly.

## System Flows

```mermaid
flowchart TD
    Approval[Approved requirements] --> Assess[Record dispositions for source clauses]
    Assess --> Plan[Assign task evidence and test ownership]
    Plan --> Run[Run approved project tests]
    Run --> Account[Record outcome and exact evidence context]
    Account --> Triage[Classify failures and check sensitivity]
    Triage --> Verdict[Compute property verdict]
    Verdict --> Check{Required task evidence current and complete}
    Check -->|Yes| Existing[Apply existing completion gates]
    Check -->|No| Incomplete[Leave task incomplete and record next action]
    Incomplete -->|Rerun| Run
    Incomplete -->|Approved change| Plan
```

Run outcome, verification verdict, task completion, cc-sdd release readiness, and integration conformance are separate decisions. A recorded assertion failure remains available for triage even when a later timeout takes precedence as the run outcome. A changed acceptance condition returns through existing approval and then through verification of the revised condition.

## Requirements Traceability

| Requirement | Summary | Components | Interfaces | Flows |
|---|---|---|---|---|
| `REQ-01`: `AC-01.1`, `AC-01.2`, `AC-01.3`, `AC-01.4`, `AC-01.5`, `AC-01.6` | Assess every clause; flag unsupported properties | Planning hooks | Clause disposition, property ID and links | Assess |
| `REQ-02`: `AC-02.1`, `AC-02.2`, `AC-02.3`, `AC-02.4`, `AC-02.5`, `AC-02.6`, `AC-02.7` | Specify rules, domain, coverage, and oracle, or record the unresolved assessment | Planning hooks | Property definition, coverage entries, source disposition | Assess |
| `REQ-03`: `AC-03.1`, `AC-03.2`, `AC-03.3`, `AC-03.4`, `AC-03.5`, `AC-03.6` | Reuse tools; disclose missing capabilities and retain explicit approvals | Planning hooks; implementation and review hooks | Approved verification method, test handoff | Plan, Run |
| `REQ-04`: `AC-04.1`, `AC-04.2`, `AC-04.3`, `AC-04.4`, `AC-04.5`, `AC-04.6`, `AC-04.7`, `AC-04.8`, `AC-04.9`, `AC-04.10`, `AC-04.11` | Assign ownership, track deferral and enforce completion gates | Planning hooks; completion hooks | Task detail and approval evidence | Plan, Check |
| `REQ-05`: `AC-05.1`, `AC-05.2`, `AC-05.3`, `AC-05.4`, `AC-05.5`, `AC-05.6`, `AC-05.7`, `AC-05.8`, `AC-05.9`, `AC-05.10`, `AC-05.11`, `AC-05.12` | Establish assertion reach, coverage, oracle alignment, and sensitivity | Implementation and review hooks; completion hooks | Rule findings, sensitivity evidence, verdict | Account, Triage, Verdict |
| `REQ-06`: `AC-06.1`, `AC-06.2`, `AC-06.3`, `AC-06.4`, `AC-06.5`, `AC-06.6`, `AC-06.7`, `AC-06.8`, `AC-06.9`, `AC-06.10`, `AC-06.11`, `AC-06.12`, `AC-06.13`, `AC-06.14`, `AC-06.15`, `AC-06.16`, `AC-06.17`, `AC-06.18`, `AC-06.19` | Record current, reproducible execution evidence and its limits | Implementation and review hooks | Run result and evidence context | Run, Account |
| `REQ-07`: `AC-07.1`, `AC-07.2`, `AC-07.3`, `AC-07.4`, `AC-07.5`, `AC-07.6`, `AC-07.7`, `AC-07.8`, `AC-07.9`, `AC-07.10`, `AC-07.11` | Route corrections by evidence and record conflicts or escalation | Implementation and review hooks | Triage findings and dispositions | Triage, Incomplete |
| `REQ-08`: `AC-08.1`, `AC-08.2` | Label inline review and provide runtime evidence for applicable criteria on claimed integrations | Implementation and review hooks; maintainer validation | Review mode, conformance claim | Review, Report |
| `REQ-08`: `AC-08.3`, `AC-08.4`, `AC-08.5`, `AC-08.6` | Assess release evidence and report unvalidated integrations | Maintainer validation | Delivery results, host scenario coverage, release decision, validation status per integration | Report |
| `INV-01`, `INV-02`, `INV-03`, `INV-04`, `INV-05`, `INV-06`, `INV-07`, `INV-08` | Source authority, bounded claims, correction limits, verdict, run precedence, traceability, applicability, and non-waiver | Shared correctness rule; all phase hooks | Cross-phase record contracts and existing approval gates | Assess through Report |

## Components and Interfaces

The following paragraphs define sections of the shared rule. Each installed hook points to its section at the relevant phase step; it does not duplicate the check.

| Component | Produces | Key dependency |
|---|---|---|
| Shared correctness rule | Markdown contracts and checks for all phases | Approved spec terminology (blocking) |
| Distribution | Installed workflow resource | Existing manifest renderer (blocking) |
| Planning hooks | Clause assessments, property definitions, task evidence plan | Shared rule and approved specs (blocking) |
| Implementation and review hooks | Run results, review findings, and triage | Task plan, project tools, existing review dispatch (blocking when required) |
| Completion hooks | Project task and feature evidence checks | Current evidence context and existing completion workflow (blocking) |
| Maintainer validation | Delivery results, host observations, release decision, and any conformance claims | Current package and fixture; runtime evidence and versioned compatibility inventory |
| Operator guidance | Use and evidence expectations | Shared rule (informational) |

### Planning hooks

- **Design.** When preparing or updating a design, record one disposition for every approved source clause (`AC-01.6`): `property proposed`, `no property` with reason, or `unresolved` with what is missing. Do not duplicate parent clauses without independent behavior. A property targets behavior example-based evidence misses; approved clauses determine its oracle. If an existing design lacks these assessments, complete them through design review before planning tasks.
- **Task handoff.** Keep `_Requirements:_` IDs only. In task details, link properties or unresolved clauses, name the test owner and approved procedure, and state what evidence each acceptance condition requires. Use `- [ ]*` only for supplementary test work. Identify missing test capabilities and affected checks; obtain explicit user approval before adopting a new dependency or method (`AC-03.2`, `AC-03.6`). Method approval does not replace a required `verified` verdict; a changed acceptance condition goes through `AC-04.10`.
- **Evidence ordering.** Required evidence must exist for the applicable context or be producible before the task closes. The plan gate checks default sequential order and transitive `_Depends:_` prerequisites for producing and reviewing the evidence. Reject a plan where T1 needs `PROP-01` verified but test owner T2 waits for T1 to close. Prepare the test earlier without requiring the future verdict to complete that preparatory task, or assign test and verification to T1.
- **Phase gates.** Review the complete design draft, including correctness records, before writing it for approval. Apply the same sequence to the task draft and its plan and task-graph gates. `kiro-validate-design` checks published artifacts. Quick and batch repairs repeat the affected phase checks on the complete repaired draft before approval or a ready report.

### Implementation and review hooks

- **Handoff.** Pass the source clauses, property/rule IDs, coverage, approved commands, and resolved rule path. `REVIEW_PROTOCOL_PATH` still points to `kiro-review`. Workers return evidence through existing fields and verdict tokens. The controller alone writes `tasks.md`; manual mode uses the same inputs in context.
- **OpenCode manual attempt capture (approved follow-up to AC-06.18).** The installed `kiro-impl` resource launches the same approved executable and arguments in the existing working directory. Before launch it allocates the next per-property Run ID and links a process receipt from the original property record. A short exclusive lock serializes ID reservation; existing duplicate IDs and attempts remain historical. Reservation and receipt publication use replacement writes. Stdout and stderr are saved separately, with actual exit/signal or launch error in the receipt. An interrupted controller can leave a reserved receipt with no final status; that is incomplete evidence and is not reused as a pass. The runner reports a successful execution only after confirming the link remains accessible from `tasks.md`. Rule review and the existing completion gate still determine assertion reach, coverage, verdict and closure; the runner never changes a checkbox. This follow-up adds one dependency-free resource to the OpenCode Skills installation and does not change the approved project test command or other profiles.
- **Review.** Map each rule to its assertions or mark it `unchecked`; check that the oracle accepts permitted behavior and record any mismatch (`AC-05.2`, `AC-05.8`, `AC-05.9`). Verify assertion reach and coverage. Exercise a safe representative violation for each rule and record why the expected assertion rejected it. Setup failures do not count. A shared case or RED run counts only for the rejections it demonstrates. If a necessary sensitivity check cannot be done safely, record why and ask the user for a safe way to obtain evidence or whether to propose an acceptance change (`AC-05.12`).
- **Review mode.** Keep independent review where available and label review in the implementation context `inline`. With `--review off`, skip the task-local reviewer; perform the required property evidence checks inline at completion or leave verification incomplete.

### Completion hooks

- **Task gate.** `kiro-impl` closes a task only after a current `VERIFIED` from `kiro-verify-completion`. Keep it open for an unverified required property, missing acceptance evidence for an unresolved clause, or a revised condition without approval and evidence (`AC-04.8`–`AC-04.10`). User direction cannot waive these checks or `INV-04` (`INV-08`).
- **Project feature gate.** `kiro-validate-impl` checks cross-task evidence freshness before the existing project-level `GO`. Unavailable mandatory steps yield `MANUAL_VERIFY_REQUIRED`; concrete failures yield `NO-GO`. Supplementary deferrals remain visible without counting as passes. Installed skills issue project validation results; maintainer validation owns integration claims.
- **Separate reports.** Link separate review or validation findings from the property record before relying on them (`AC-06.18`), or record the finding there if no durable report exists. Standalone validation stays read-only and returns missing links for the controller. Lack of a required link leaves verification incomplete.

### Maintainer validation

The fixture README specifies the host procedure and the [release assessment](#integration-validation-scope). In the change's validation report, record delivery results per profile. For each host run, record the cc-sdd revision, integration and surface, installed skill and rule contents, and host configuration and review route.

For each claim, link **every applicable criterion** to runtime evidence from that integration and surface (`AC-08.2`). Explain inapplicability under `INV-07`; missing required behavior is a failure. One execution can cover several criteria it exercised. A release decision alone supplies no conformance claim.

## Data Models

### Logical Data Model

People and agents read the Markdown records directly. Existing task-checkbox and worker-status parsing stays unchanged.

- Use `## Correctness Properties` in `design.md` and `## Correctness Evidence` in `tasks.md`. In these records, headings, table columns, and field labels are fixed English keys. Write field values and surrounding prose in the spec language; keep IDs and status tokens unchanged.
- In the design, use `### Source-clause assessments` and one subsection per property (`### PROP-01`). In task evidence, use the same property ID or `### Source clause <key>` if unresolved without a property. Use labeled fields in any order and rule and coverage tables keyed by design IDs. Use `#### Run RUN-<n>`, `#### Review findings`, and `#### Verification verdict`. Number runs per property using the next unused integer above existing run numbers. Reports and verdicts reference both the property ID and run ID. Do not put task checkboxes in evidence records.
- Ignore unknown labels. Fields are required when their record and stated conditions apply. An unattempted run has no invocation or tool results; `Evidence limit` is for a pass; `Counterexample` and `Replay` are for an assertion failure, with an explicit limitation if absent. `Mismatch`, triage fields, and `Report links` apply when there is a mismatch, a triage finding, or a separate report, respectively. `Failure disposition` applies when the review explains why an earlier failure no longer conflicts with a pass. Missing applicable fields, ambiguous IDs, inaccessible links, and historical checkboxes do not supply current evidence.

| Record and home | Identity and content |
|---|---|
| Source assessment in `design.md` under `## Correctness Properties` | `Source clause` (exact ID or anchored location and clause text), `Assessment sources`, `Disposition`, `Property IDs`, and `Reason` as applicable. `unresolved` can have no property ID when suitability is undecided (`AC-02.4`), or retain a proposed property ID when its definition is incomplete (`AC-02.7`). |
| Property definition in the same section | Property ID in the heading (`PROP-01`); `Source clauses`, `Rules` with property-local IDs, `Domain and preconditions`, `Oracle`, `Oracle justification`, and `Required coverage`. Retain the source links and known fields for unresolved proposals, and name missing fields (`AC-01.3`, `AC-01.5`). |
| Required coverage entry in the property | `Coverage ID` (`C1`), `Kind` (`group`, `boundary`, or `sequence`), `Condition` (such as empty input), and `Rule IDs` (`R1`). Record an observed assertion evaluation for each required entry or mark it missing or unknown. A case count alone does not establish coverage. |
| Task details in `tasks.md` | Existing task and requirement IDs, linked property or unresolved clause, test owner, required evidence for each acceptance condition, and supplementary classification. Deferral is a plan decision, separate from execution. |
| Review record in `tasks.md` under `## Correctness Evidence` | One subsection per property or unresolved clause, with task and source references, results, findings, and verdict with unmet conditions. No task checkboxes in evidence entries. |
| Run result within the review record | Property and run IDs in headings; `Test`, `Evidence context`, `Invocation`, `Tool status`, `Run outcome`, `Assertion reach` (`confirmed`, `not reached`, or `unknown`), `Generated cases`, and `Coverage` (exercised and unknown entries). A `pass` includes `Evidence limit`: only the generated cases exercised, without a correctness proof (`INV-02`, `AC-06.7`). On assertion failure, add `Expected behavior`, `Observed behavior`, `Counterexample` (reduced, original, or unavailable), and `Replay` (data or limitation). Use `not run` for a planned test that was not attempted; do not invent commands or counts. |
| Review and triage findings in the same record | `Rule IDs`, `Evidence context`, `Assertions per rule` or `unchecked`, `Oracle accepts permitted behavior` (`yes`, `no`, or `unconfirmed`), and `Mismatch` (clause and difference, if any). Use `Sensitivity evidence` for the case, intervention, expected assertion, and actual rejection or missing evidence; `Review mode`, `Cause`, `Supporting evidence`, `Next action`, `Failure disposition`, and `Report links` for review and triage. |

Example: clause `1.2` has disposition `unresolved`, property `PROP-01`, and reason “oracle missing.” The property and task retain the source link; the unresolved assessment cannot support `verified`.

### Evidence Context and Consistency

- **Scope.** Start from the task boundary and approved test entry point. Identify the property and approved clauses, implementation and test contents, and consumed fixtures, configuration, dependencies, or built outputs that can affect the verdict. Record the test-tool version where it affects interpretation; exclude unrelated inputs.
- **Identity.** Record the commit SHA for evaluated files matching that revision, and paths and SHA-256 digests for relevant local, untracked, or generated inputs it does not identify. Link approval for source clauses recorded separately.
- **Default: run in place.** Use the existing workspace, dependencies, and writable scratch paths. Before relying on either method, the controller runs its canary on a temporary regular file on the same volume and mount as the inputs, through the same host surface. Reuse the result within that session while those conditions stay the same. Use the fallback if the canary fails or neither method applies.
- **POSIX.** Repeat the canary at least 10 times. On each attempt, take a fresh baseline, wait past its `ctime` tick, overwrite the file in place, and restore its bytes. If `ctime` fails to advance on any attempt, or the restored bytes, size, device, or inode differ, the canary fails. For each evaluated regular file, record its resolved path (`realpath`), device and inode, SHA-256, size, and full-resolution `ctime` before and after the run. Start the run after the baseline tick at the filesystem's resolution. Any difference requires a rerun. Use the fallback if any component of the runner's input path is a symlink, or if timestamp resolution or freshness cannot be established. Skip directory timestamps: scratch writes change them. Swapping an ordinary directory and restoring it before the final check is a residual limit of the endpoint comparison.
- **Local NTFS.** The controller starts a background PowerShell holder as the normal user. It opens the resolved inputs with `FileShare.Read` before hashing and holds them through the final checks. Check the runner's resolved paths and volume/file IDs before and after; use the fallback if a mutable junction or link can redirect a read. For the canary, launch the same holder on a writable temporary file and confirm a separate process gets a sharing violation when it tries to open that file for writing. If the holder cannot start, fails to report `READY` in time, or exits before the final checks, use the fallback.
- **Record and fallback.** In `Evidence context`, record the working directory, covered paths, method, and canary result. Include the before/after values on POSIX, or the resolved path and file IDs before/after, held paths, share mode, and hashes on NTFS. For any input the method cannot cover, including inputs known to be opened or mapped for writing (such as writable embedded databases), use an enforced read-only view or identify the bytes the test actually consumed. Without either, retain the outcome and report `unverified` (`AC-06.14`, `INV-04`). Record sensitivity interventions separately.

**PowerShell holder for the shared rule.** Launch this block inline in a background `powershell.exe` process (`-NoProfile -NonInteractive -Command`). Set `CC_SDD_INPUT_LIST` to a UTF-8 file with one absolute resolved path per line and `CC_SDD_INPUT_STOP` to a fresh, absent stop path owned by the controller. Wait for `READY` before hashing. After the final checks or on abort, create the stop file and wait for exit; terminate the holder if it does not stop within the controller's timeout, then clean up its temporary files.

```powershell
$ErrorActionPreference = 'Stop'
$handles = [System.Collections.Generic.List[System.IO.FileStream]]::new()
try {
    foreach ($path in Get-Content -LiteralPath $env:CC_SDD_INPUT_LIST -Encoding UTF8) {
        $handles.Add([System.IO.File]::Open($path, 'Open', 'Read', 'Read'))
    }
    if ($handles.Count -eq 0) { throw 'No inputs to hold' }
    Write-Output 'READY'
    while (-not (Test-Path -LiteralPath $env:CC_SDD_INPUT_STOP)) {
        Start-Sleep -Milliseconds 200
    }
} finally {
    foreach ($handle in $handles) { $handle.Dispose() }
}
```

### Evidence Updates and Recovery

- One controller writes evidence per worktree. Workers and reviewers return findings. Record context and outcomes before findings, then write the verdict last. Incomplete or stale records do not support verification; resume only with matching context and retrievable evidence. Invalidate the verdict when its supporting evidence or context changes.
- Keep earlier attempts. Duplicate run IDs for one property count as missing evidence: retain both records and rerun any check that relied on them under a new ID. A new `pass` in the same evidence context still leaves an earlier conflicting failure open until the reviewer cites why it no longer conflicts (`AC-07.11`).
- Apply project retention and redaction rules. If evidence cannot be disclosed, link permitted evidence or state the reproduction limitation. Keep credentials out of the record.

## Error Handling

### Error Strategy

Normalize attempts in `INV-05` order: `not run`, `execution problem`, `assertion failure`, then `pass`. A timeout, test-tool failure, explicit skip, or missing terminal success/failure is an execution problem. So is an attempted run with assertion reach `not reached` or `unknown`, even if the runner reports success and generated cases. With assertion reach `confirmed` and no other execution problem or assertion failure, the run can be `pass` even if required coverage is unknown; the property is then `unverified` under `INV-04`. Retain any observed assertion failure and coverage information separately.

| Finding | Response |
|---|---|
| Implementation contradicts an unambiguous linked clause | Correct implementation against that clause; retain the property and reverify. |
| Unsupported property or oracle | Flag the mismatch and submit the correction under the existing review process before applying it. |
| Faulty test, generator, or test tool | Correct the test or generator through review when in scope, or restore the existing tool path; preserve the approved behavior. If tool changes need permission, follow `REQ-03`. |
| Ambiguous or contradictory approved behavior | Ask the user to resolve the requirement and pause dependent work until resolution through requirements approval. |
| Unknown cause or unavailable procedure | Record the evidence and next diagnostic step or why it is unavailable. Do not make a corrective change based on an unknown cause. Ask for direction if acceptance-critical work is blocked and no next diagnostic step is available (`AC-07.9`, `AC-07.10`). |
| Unsafe sensitivity check | Record the missing rule evidence and why it cannot be gathered safely. For an acceptance-critical property, ask how to obtain qualifying evidence safely or whether to propose a change through normal requirements approval (`AC-05.12`). Do not treat this limitation as an unknown failure cause. |
| Stale or missing evidence | State what cannot be confirmed. Collect current evidence through the approved method or report the blocked step. |

## Testing Strategy

From `tools/cc-sdd`, use `npm test` and `npm run build`; exercise the built CLI with `node dist/cli.js --help` and a real installation in a disposable workspace. These checks cover packaging and boot, not runtime conformance of the installed agent workflows.

### Integration validation scope

Require successful OpenCode Skills delivery and a completed OpenCode behavioral scenario set before release (`AC-08.3`). Exercise independent and inline review where available. Record what each run covers and rerun affected checks after a revalidation trigger.

In the maintainer report, a known concrete requirement failure on any supported integration is `NO-GO` (`AC-08.4`), even if other evidence is incomplete. With no known failure, missing minimum release evidence is `MANUAL_VERIFY_REQUIRED` (`AC-08.5`). Mark an integration with insufficient claim evidence and no known failure **not validated** (`AC-08.6`) and omit its claim. `INV-07` applies to every supported integration regardless of what was exercised or claimed.

### Validation scenarios

| Layer | Scenario and expected observation | Acceptance criteria |
|---|---|---|
| Distribution | Check the stock OpenCode Skills install: resource and hook paths, custom `--kiro-dir`, existing assets and skill count. Check that other manifests do not distribute the rule. In a host probe, missing guidance stops the action at the resolved path. | `INV-07`, `AC-08.3` (delivery) |
| Planning | Check an existing design missing an approved clause; require a disposition for every clause, including unresolved assessments and IDs for incomplete proposals. Verify task links, test ownership, optional markers, and method approvals. Reject the T1/T2 evidence dependency before approval, including after quick or batch repair; accept the corrected order. | `REQ-01`, `REQ-02`, `REQ-03`, `AC-04.1`, `AC-04.2`, `AC-04.3`, `AC-04.4`, `AC-04.5`, `AC-04.6`, `AC-04.7`, `AC-04.11` |
| Execution and evidence | Run `node --test property-cases.cjs`. Exercise conforming and violating cases, unavailable safe sensitivity, skipped or timed-out runs, and missing count or replay data. Check assertion links, oracle mismatches, pass limits, and report links. Unknown assertion reach is `execution problem`; confirmed reach with unknown coverage may be `pass` and `unverified`. With a passing canary and unchanged inputs, accept when the other `INV-04` checks pass. On POSIX, detect a write-and-restore even with a matching hash, require a rerun after file replacement, and use the fallback for a symlink component or any missed canary attempt. On NTFS, a write to a held input is denied and a sibling output remains writable. A failed canary, unsupported volume, or uncovered input leaves the property `unverified` when no fallback supplies evidence. | `INV-02`, `INV-04`, `INV-05`, `AC-06.14`, `REQ-05`, `REQ-06` |
| Completion and triage | Exercise the three task blocks and triage paths. Check non-waiver, partial records, and changed versus unrelated inputs. Supply duplicate run IDs in a fixture record, without using a Git merge: require a fresh run ID. With a prior conflicting failure still open, a successful rerun in the same context leaves the verdict `unverified` until the reviewer documents why the failure no longer conflicts. | `INV-01`, `INV-03`, `INV-06`, `INV-08`, `AC-04.8`, `AC-04.9`, `AC-04.10`, `REQ-07` |
| Release assessment | Assess successful delivery and the complete OpenCode host scenario set. Expect `MANUAL_VERIFY_REQUIRED` for missing required evidence without a known failure, and `NO-GO` for a known applicable failure even if evidence is also incomplete. Withhold conformance claims without sufficient runtime evidence. | `AC-08.3`, `AC-08.4`, `AC-08.5`, `AC-08.6`, `INV-07` |
| Integration claim | Check inline labeling and independent review where available. Each claimed integration needs runtime evidence for all applicable criteria, including negative paths. Reject claims based only on package contents or evidence that misses a relevant surface difference. | `AC-08.1`, `AC-08.2`, `INV-07` |

Fixtures control inputs, not workflow outcomes. Record the results of exercising the installed skills during implementation.
