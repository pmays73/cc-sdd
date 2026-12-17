# Correctness Workflow

## Correctness Properties

Use this section in the approved design to assess source clauses and specify proposed correctness properties. Keep headings, table columns, and field labels exactly as shown in English. Write surrounding prose and field values in the specification language. Keep property IDs, rule IDs, coverage IDs, and disposition tokens unchanged.

### Source-clause assessments

Assess every approved source clause that specifies observable behavior. A source clause is an approved requirement or acceptance criterion with observable behavior; a parent heading or clause that adds no behavior beyond its child criteria is not a separate source clause. Do not copy such a parent into the assessment list. Assess each applicable child clause independently.

Use one row per source clause:

| Source clause | Assessment sources | Disposition | Property IDs | Reason |
|---|---|---|---|---|
| Exact approved ID, or exact clause text with an anchored location if it has no separate ID | The source clause, its example-based evidence, and any approved design or project documentation used in the assessment | `property proposed`, `no property`, or `unresolved` | Property ID(s), or `none` | Required for `no property` and `unresolved`; otherwise explain the assessment as needed |

Link the exact approved clause, using its requirement or acceptance-criterion ID where available. If no separate ID exists, provide enough anchored location and exact clause text to identify it unambiguously. Identify the assessment sources actually used; do not treat unapproved material as authority for the property's behavior or oracle.

Choose exactly one disposition for each source clause:

- **`property proposed`** — The assessment sources identify an observable rule for a specified input group, boundary, or operation sequence that the clause's example-based evidence does not cover. Propose a property for that uncovered behavior. A property may link to more than one clause, but each linked clause still has its own assessment.
- **`no property`** — The assessment sources establish either that no observable rule can be expressed as a property, or that the clause's example-based evidence covers all specified groups, boundaries, or sequences that generated cases could exercise. State which reason applies and cite the supporting assessment sources.
- **`unresolved`** — The assessment sources do not establish whether a property should be proposed or ruled out. State what is unknown or missing. If suitability is undecided, a property ID is not required.

Do not silently omit a clause, infer `no property` from absence of a proposed property, or label an undecided assessment `no property`. An unresolved assessment is not a substitute for recording a known disposition.

### Property definition

Give each proposed property a unique ID within the design and a subsection using this heading pattern:

### PROP-01

Include these labeled fields for each property:

- **Source clauses:** Exact approved source links, with the same identifiers or anchored clause references used in the assessment table.
- **Rules:** A table of the observable rules the property claims to check. Assign stable, unambiguous IDs local to the property (`R1`, `R2`, ...); keep each ID attached to the same rule when the design is revised.
- **Domain and preconditions:** The inputs, states, or operation sequences to which the property applies, including preconditions.
- **Oracle:** The rule the test uses to decide whether observed behavior satisfies the property.
- **Oracle justification:** Explain how the linked approved source clause(s) justify what the oracle accepts and rejects. Do not add, weaken, or contradict approved behavior.
- **Required coverage:** A table of the input groups, boundaries, or kinds of operation sequences the test must exercise.

Use these table columns:

| Rule ID | Observable rule |
|---|---|
| R1 | Rule stated precisely enough to check |

| Coverage ID | Kind | Condition | Rule IDs |
|---|---|---|---|
| C1 | `group`, `boundary`, or `sequence` | Input group, boundary, or sequence to exercise | Rule ID(s), such as `R1` |

If the assessment establishes that a property should be proposed but its expected behavior, applicable inputs, or oracle cannot be specified, record the affected clause assessment as `unresolved` and retain the proposed property ID and all known source links. State the reason and name each missing field among **Rules**, **Domain and preconditions**, **Oracle**, **Oracle justification**, and **Required coverage**. Do not invent missing behavior or erase established links or IDs. If it is not established whether a property should be proposed at all, record `unresolved` with the reason; do not invent a property ID.

## Design review

Before approving a design, check the complete set of approved source clauses against `### Source-clause assessments`. Flag any applicable clause without a disposition, any ambiguous or inexact source link, and any disposition unsupported by its stated assessment sources. Confirm each proposed property has a unique ID and that its rules, domain and preconditions, required coverage, and oracle are specified or explicitly named as missing when its clause assessment is `unresolved`.

For every proposed property, compare its rules, scope, coverage, and oracle with the linked approved clauses. Flag any property that adds to, weakens, or contradicts approved behavior, and require correction through the normal requirements approval process if an approved acceptance condition would change. The linked approved clauses remain authoritative for what the property and oracle accept or reject.

Check coverage across rule interactions, not only one rule at a time. From each rule's stated conditions and the property's domain, identify combinations of rules that can apply to the same input or operation sequence. When separate single-rule cases could all pass while behavior violating the combined rules still passes the property, require an explicit `Required coverage` row for a feasible joint case and link it to every rule exercised. Do not infer joint coverage from separate rows. A joint case in example-based evidence does not replace property coverage while that combination remains within the property's domain. The design may exclude the combination only by explicitly narrowing the property scope, supported by the approved source assessment, and citing approved example-based evidence that exercises the excluded combination; do not infer a scope exclusion merely from an example.

## Task planning

Keep each task's `_Requirements:_` annotation limited to requirement and acceptance-criterion IDs. In the task details, identify every affected property by its exact ID, or identify the exact unresolved source clause by ID or by anchored location and clause text. Link the exact approved source clauses; do not rely on a property ID or a broad requirement reference alone as a source link. For every approved acceptance condition the task addresses, state the evidence required by its approved verification method and link that evidence requirement to the exact source clause. When a test is planned, name the task responsible for producing it, the approved test procedure, and the task that will review its evidence if different (AC-04.1, AC-04.2, AC-04.6, AC-04.7, INV-06).

Classify each affected property as **acceptance-critical** when the evidence required for an approved acceptance condition or its approved verification method requires that property's `verified` verdict. This classification follows the required evidence even if the plan omitted the label. Classify property-test work as **supplementary** only when its result is not needed for any approved acceptance condition. Only supplementary property-test work may be optional or deferred; mark optional work with cc-sdd's existing `- [ ]*` marker. Record a deferral as a planning decision in task details, separately from any run outcome. A supplementary property test does not become acceptance-critical merely because it is useful, and an alternative method does not replace a required `verified` verdict (AC-04.2–AC-04.5, AC-04.8, AC-04.11, INV-04, INV-08).

Assess the project's existing test tools and usual test process for each planned property test. Reuse tools that can exercise the property and name them and their approved procedure in the task. If capability is missing, report the missing capability and each affected check that remains unimplemented. Request explicit user approval before proposing or adopting a new dependency or any change to the test method; do not adopt an unapproved proposal. Approval to change a method does not waive required verification. Any created property-based test must run through the project's usual test process or a documented procedure accepted under the approved specification or the project's existing verification approval process (REQ-03, AC-03.1–AC-03.6).

Before approving the task plan, check the default sequential order and all direct and transitive `_Depends:_` prerequisites for each required evidence item. Required evidence must be producible and reviewable before the task that requires it can close. Reject an order if required current evidence is absent and cannot be produced and reviewed before that closure. In particular, do not assume that a test-owner task can start only after another task closes when that other task itself needs the test's `verified` evidence. Plan the test preparation early enough that its preparatory task does not require the future verdict, or assign test production and verification within the task whose closure requires the verdict. Do not rely on circular task ownership or closure assumptions to make required evidence appear available (AC-04.2, AC-04.7–AC-04.9, INV-06, INV-08).

## Correctness Evidence

Record correctness evidence in `tasks.md`, using one subsection for each property or unresolved source clause. Keep headings, table columns, and field labels exactly as shown in English. Write surrounding prose and field values in the specification language; preserve property IDs, source-clause IDs, run IDs, and status tokens unchanged. Do not put task checkboxes in evidence records.

Use the property ID as the subsection heading (for example, `### PROP-01`). If a source-clause assessment is unresolved and has no property ID, use `### Source clause <key>` and identify the exact clause. Each property record must link the exact approved source clauses using their IDs where available, consistently with the design and task plan.

Include these fields in each property record:

- **Task:** The task ID(s) that produce or require this evidence.
- **Source clauses:** Exact approved source links, with the same IDs or anchored clause references used in the design and task plan.
- **Report links:** Links to separately retrievable reports relevant to this property. Keep them accessible from this property record; do not rely on a link found only inside another report.

Use these headings and record format for runs:

#### Run RUN-<n>

Number runs separately for each property, using the next unused integer above that property's existing run numbers. Do not reuse a run ID, including for a rerun. Reference runs by both property ID and run ID wherever they are cited.

Include these fields for an attempted test:

- **Property and source clauses:** The property ID and exact approved source clauses the run evaluates, linked as in the property record.
- **Test:** The identified test, with a link or repository path that identifies it.
- **Evidence context:** The applicable property and evidence context reference; link the context record when it is stored separately.
- **Invocation:** The exact command and relevant arguments, or a link to the documented procedure used for this attempt.
- **Tool status:** The test tool's reported final status; write `unavailable` if it reported no final status.
- **Run outcome:** Exactly one of `not run`, `execution problem`, `assertion failure`, or `pass`, selected by the precedence below.
- **Assertion reach:** `confirmed`, `not reached`, or `unknown`, stating whether evidence shows the property assertion evaluated at least one generated case.
- **Generated cases:** The tool-reported count, or `unknown` if no count was provided.
- **Coverage:** One row for every required coverage ID, showing whether generated cases evaluated by the property assertion exercised it or whether it is `unknown`. A case count alone does not establish coverage.

| Coverage ID | Result | Evidence |
|---|---|---|
| C1 | `exercised` or `unknown` | Evidence for the result, or what remains unknown |

Apply outcome precedence in this order: `not run` if no attempt was made; `execution problem` for a timeout, test-tool error other than a reported property-assertion failure, explicit test or assertion skip, missing final tool status, or assertion reach that is `not reached` or `unknown`; `assertion failure` if the property assertion rejected observed behavior on a generated case; otherwise `pass` if the tool reported success without an observed property-assertion failure. Keep available assertion and coverage evidence even when `execution problem` takes precedence. For an execution problem, report what prevented a valid run. A successful tool status without confirmed assertion reach is an `execution problem`.

Pending or missing evaluated-input identity affects the verification verdict. With confirmed assertion reach and otherwise qualifying test results, record `pass` even if identity has not been confirmed; leave the property `unverified`.

For a planned test that was not attempted, record **Run outcome:** `not run`. Do not invent an invocation, tool status, assertion reach, case count, coverage result, or other run result. If the test procedure is unavailable, report that limitation as an execution problem only when an attempt was made.

For a `pass`, include:

- **Evidence limit:** The pass is evidence only about the generated cases exercised; it does not prove correctness.

For an `assertion failure`, include:

- **Expected behavior:** Behavior required by the linked approved source clause(s).
- **Observed behavior:** Behavior observed in the failing generated case.
- **Counterexample:** The final reduced case, the original case if no reduced case is available, or `unavailable` if no counterexample is available.
- **Replay:** Data needed to replay the counterexample, or the limitation if replay data is unavailable.

Use `#### Review findings` for findings associated with the property. Give each finding a stable `Finding ID` within that property and reference related runs as both property ID and run ID. If a separate durable report contains a finding, link that report from the property's **Report links** and make the finding reference accessible from this record. If no durable report is available, record the finding directly here.

For each assertion failure or execution problem, record these fixed fields with the finding; keep triage separate from the run's **Run outcome**:

- **Cause:** Classify only what the evidence establishes as `implementation violation`, `unsupported property or oracle`, `test-tool/test/generator defect`, `ambiguous/contradictory approved requirement`, or `unknown cause`. Do not infer a cause from the failure alone.
- **Supporting evidence:** Cite the relevant run IDs, linked source clauses, and test/tool or other evidence that supports the classification. Keep run and report links accessible through the property record's **Report links**.
- **Next action:** Route an implementation violation against an unambiguous linked clause to correcting the implementation; retain the property and reverify. For an unsupported property or oracle, propose a clause-aligned correction through normal review before applying it. For a test, generator, or tool defect, if the property matches the clauses, correct the test or generator rather than the property and submit the correction through normal review before applying it. Obtain explicit user approval before adopting any new dependency or test-method change. For ambiguous or contradictory approved behavior, ask the user to resolve it through normal requirements approval and pause dependent work. For an unknown cause, make no corrective change; record the next diagnostic step or why none is available, and ask the user only if acceptance-critical work is blocked and no diagnostic step is available.
- **Failure disposition:** If an earlier assertion failure or execution problem in the same evidence context is claimed no longer to conflict with a pass, retain the historical failure and cite the reviewer's evidence-supported reason here. Until that disposition is recorded, the failure remains conflicting and a later pass cannot supersede it. Do not waive INV-04 or change approved behavior.

| Finding ID | Run IDs | Finding or report link |
|---|---|---|
| FIND-01 | PROP-01 / RUN-1 | Finding text, or an accessible link to the separately retrievable report |

Use `#### Verification verdict` for the separately reviewed property verdict. A run outcome is not a verification verdict; apply the review and verdict checks in the review workflow.

## Evidence context and input consistency

For each evidence context, start at the task boundary and approved test entry point. Identify the property and its exact approved source clauses, implementation and test contents, and every consumed fixture, configuration, dependency, or built output that can affect the verdict. Record the test-tool version when it affects interpretation; exclude unrelated inputs. Record the commit SHA for evaluated files matching that revision. For relevant local, untracked, or generated inputs not identified by that revision, record their paths and SHA-256 digests. Link approval for source clauses recorded separately. Keep controlled sensitivity interventions separate from the implementation-run evidence context.

The default is to run in place with the existing workspace, dependencies, and writable scratch paths. Before relying on either in-place method below, the controller runs a canary on a temporary regular file on the same volume and mount as the inputs, through the same host surface. Reuse that canary result within the session only while those conditions remain unchanged. Use the fallback described below if the canary fails or neither method applies.

### POSIX in-place method

Repeat the canary at least 10 times. On every attempt, use a fresh baseline, wait past its `ctime` tick, overwrite the file in place, and restore its bytes. The canary fails if `ctime` does not advance on any attempt, or if restored bytes, size, device, or inode differ.

For every evaluated regular file, record its resolved path (`realpath`), device, inode, SHA-256, size, and full-resolution `ctime` both before and after the run. Start the run after the baseline tick at the filesystem's resolution. Any before/after difference requires a rerun, including a write-and-restore whose final bytes and hash match. Use the fallback if any component of the runner's input path is a symlink, or timestamp resolution or freshness cannot be established. Skip directory timestamps because scratch writes change them. Swapping an ordinary directory and restoring it before the final check remains a residual limit of this endpoint comparison.

### Local NTFS holder method

The controller starts the following holder as the normal user in a background `powershell.exe` process using `-NoProfile -NonInteractive -Command`. Set `CC_SDD_INPUT_LIST` to a UTF-8 file containing one absolute resolved input path per line, and `CC_SDD_INPUT_STOP` to a fresh, absent stop path owned by the controller. Wait for `READY` before hashing. The holder opens inputs with `FileShare.Read` and retains those handles through the final checks. After final checks, or on abort, create the stop file and wait for the holder to exit; if it does not stop within the controller's timeout, terminate it. Then clean up the list, stop file, and other temporary files.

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

Check the runner's resolved paths and volume/file IDs before and after the run; record those values, the held paths, share mode, and hashes in `Evidence context`. Use the fallback if a mutable junction or link can redirect a read. For the canary, launch the same holder on a writable temporary file and confirm a separate process receives a sharing violation when it tries to open that file for writing. If the holder cannot start, does not report `READY` in time, or exits before final checks, use the fallback.

### Inputs not covered by the in-place method

For any input the applicable method cannot cover—including inputs known to be opened or mapped for writing, such as writable embedded databases—use an enforced read-only view or identify the bytes the test actually consumed. Otherwise retain the run outcome, record the uncovered input and limitation in `Evidence context`, and leave the verdict `unverified`; do not silently fall back to another identity method. Record the applicable method, canary result, working directory, covered paths, and its observations in `Evidence context`. Changed inputs invalidate the evidence and require a fresh run in the changed context.

## Property review and verification verdict

Review the property against its exact approved source clauses; those clauses remain authoritative for what the assertions and oracle may accept or reject (INV-01). Do not add to, weaken, or contradict their behavior. A proposed change to an approved acceptance condition follows normal requirements approval; user direction does not waive any verification condition (INV-08).

Use `#### Review findings` for the review record. Keep the **Run outcome** in the run record: it is not the **Verification verdict**. Record:

- **Review mode:** `independent` or `inline`, identifying the review route as required by AC-08.1.
- **Rule IDs:** Every rule ID from the property definition.
- **Evidence context:** The exact property evidence context reviewed, linked to its context record when separate.
- **Assertions per rule:** For every rule ID, identify the assertion or assertions that check it, or mark it `unchecked`.
- **Oracle accepts permitted behavior:** For each rule, record `yes`, `no`, or `unconfirmed` for whether the oracle accepts behavior allowed by its linked source clause.
- **Mismatch:** For each mismatch, identify the exact linked clause and state the exact difference between the clause's required/permitted behavior and the assertion or oracle. Use `none` when no mismatch is found.
- **Missing coverage:** Identify every required coverage ID not shown exercised by the passing run, and state what remains uncovered or unknown. Do not treat a case count as coverage.
- **Sensitivity evidence:** For each safely attempted representative violation, link the case and every rule it exercises to the property and evidence context; identify the intervention, the source-clause reason for rejection, the expected assertion, and evidence of the actual assertion rejection. A single case may support multiple rules only when the rejection is demonstrated separately for each rule. A setup failure is not a rejection and does not count as sensitivity evidence. Keep each deliberate sensitivity intervention separate from implementation-run evidence; an assertion failure intentionally induced by sensitivity is not an implementation run conflict.
- **Missing sensitivity reason:** For each rule without qualifying sensitivity evidence, state why a representative violation could not safely be exercised. If the property is acceptance-critical and sensitivity evidence cannot safely be obtained, ask the user how to obtain qualifying evidence safely or whether to propose an acceptance-condition change through normal approval. Do not ask for a waiver.

Use `#### Verification verdict` when the property is reviewed for verification or relied on for task acceptance. Record **Verification verdict:** `verified` or `unverified`, applying every condition in INV-04 to the reviewed evidence context:

| INV-04 condition | Result | Evidence or unmet/unconfirmed reason |
|---|---|---|
| The design specifies the proposed property and its source-clause dispositions are not `unresolved` | `met`, `unmet`, or `unconfirmed` | Design and disposition evidence, or the specific deficiency |
| A `pass` is recorded for this evidence context | `met`, `unmet`, or `unconfirmed` | Property/run ID and run outcome |
| Review confirms assertions check every designed rule and the oracle accepts behavior allowed by the source clauses | `met`, `unmet`, or `unconfirmed` | Rule findings and oracle findings |
| The passing run shows assertion-evaluated generated cases cover every required coverage item | `met`, `unmet`, or `unconfirmed` | Coverage evidence, or each missing/unknown item |
| For every designed rule, linked sensitivity evidence shows rejection of a violation for the linked source-clause reason | `met`, `unmet`, or `unconfirmed` | Per-rule sensitivity evidence, or each rule lacking it |
| No implementation-test assertion failure or execution problem in this evidence context lacks a documented disposition under AC-07.11 | `met`, `unmet`, or `unconfirmed` | Relevant finding/disposition evidence, or each unresolved conflict |

Assign `verified` if and only if every INV-04 condition is `met`; otherwise assign `unverified` and enumerate every condition that is `unmet` or `unconfirmed`, including the specific affected rule, coverage item, run, clause, or evidence where applicable. Unknown or missing evidence is not a pass. A passing run with missing or unknown required coverage or sensitivity is therefore `unverified`. A deliberate rejection produced only by a sensitivity intervention is not an implementation-test conflict. Keep any run outcome unchanged when reporting the verdict. Task completion and failure triage are handled by their respective workflow sections; this verdict does not replace those checks.

## Evidence ownership, recovery, and completion

### Evidence updates and recovery

For each worktree, one controller owns and updates the correctness evidence record. Workers and reviewers return findings to that controller; they do not independently edit the record. Record the evidence context and run outcomes before recording findings, and write or update the verification verdict last. Keep earlier attempts and findings as history.

Recover a partial record or restore a missing reference only from currently accessible, retrievable evidence that matches the exact property and evidence context. Keep required run results and review findings accessible from the property's review record (AC-06.18). Do not reconstruct missing content from recollection, summaries, or unrelated records. If evidence is stale, ambiguous, inaccessible, or cannot be matched to the exact context, rerun the affected check and record the new evidence instead of inferring a result. A change to supporting evidence or its context invalidates the verdict; review the changed context and determine the verdict again.

Run IDs must be unique within each property. If duplicate run IDs occur, retain both historical records, treat evidence relying on either duplicate as missing, and rerun every check that relied on it using a new run ID. Do not repair the collision by deleting or renumbering either attempt. A later pass does not resolve a conflicting assertion failure or execution problem in the same context unless the reviewer records the evidence-supported disposition required by AC-07.11.

Apply the project's retention and redaction rules. When evidence cannot be disclosed, link permitted evidence or state the limit on reproduction; never record credentials. A redacted or withheld artifact supports a result only when permitted, retrievable evidence still establishes the required claim.

### Completion checks

Keep a task incomplete when any acceptance-critical property lacks a current `verified` verdict for its evidence context (AC-04.8, INV-04). Also keep it incomplete when an unresolved source-clause assessment lacks the evidence required for the task's linked approved acceptance condition (AC-04.2, AC-04.9), or when an acceptance condition has changed but the revised condition has not passed normal requirements approval and its required fresh evidence does not show it is met (AC-04.10). User direction cannot waive these gates (INV-08).

Keep supplementary deferrals visible as planning decisions, separate from run outcomes; a deferral is not a pass and does not satisfy required evidence. Preserve the existing task-completion and project-feature gate semantics: these checks add no alternate completion result and do not replace either gate.

Standalone validation is read-only. It returns the exact missing or inaccessible references to the controller and does not edit the evidence record. Until a required reference is restored from matching retrievable evidence, verification remains incomplete (AC-06.18, INV-06).
