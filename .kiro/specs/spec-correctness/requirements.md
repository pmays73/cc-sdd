# Requirements Document

## Introduction

cc-sdd users need to check whether generated implementations meet approved requirements. The correctness workflow links requirements to properties, tasks, and tests so users can review what was tested and what the results show.

An example-based test checks a case chosen by hand. A property-based test generates inputs or sequences of operations from a defined range and applies the same check to each case. This can uncover failures that hand-picked examples miss. A passing run provides evidence about the cases tested; it does not prove that the property holds for every possible case.

## Boundary Context

New OpenCode Skills specifications default to `optional`. This deliberately incurs clause analysis during design to surface useful tests without requiring supplementary execution. Choose `off` to skip that analysis or `strict` to require verification of all specified properties.

- **In scope**: The correctness workflow for OpenCode Skills (`opencode-skills`).
- **Deferred**: The correctness workflow on all other Skills Mode profiles. Their existing cc-sdd workflows remain available.
- **Out of scope**: Legacy and deprecated installations as targets or prerequisites, including the Cascade adapter retained for migration; automatic selection or installation of testing dependencies; a new test runner; replacement of existing project test gates; formal proof of correctness; a new bugfix-spec workflow.
- **Adjacent expectations**: Existing phase approvals and project test gates remain in force in every mode. Inline review can provide findings but cannot establish independent approval of an acceptance-critical property.

## Ubiquitous Language (Glossary)

- **Correctness property**: A statement of observable behavior that must hold for a defined range of inputs, states, or operation sequences.
- **Source clause**: An approved requirement or acceptance criterion that specifies observable behavior. Headings and parent clauses that add no behavior beyond their child criteria are not separate source clauses.
- **Example-based evidence**: Existing example-based tests in the project or concrete examples in the approved specification that check or describe the behavior of the source clause being assessed.
- **Assessment sources**: The approved source clause, its example-based evidence, and any approved design or project documentation that describes the behavior, applicable inputs, preconditions, or expected results.
- **Oracle**: The rule a test uses to decide whether observed behavior satisfies a property.
- **Counterexample**: A generated input or sequence that makes the property's assertion fail, providing a concrete case to investigate or reproduce.
- **Representative violation**: Behavior within the property's scope that contradicts a rule identified under AC-02.1.
- **Sensitivity check**: Giving the test a case with a representative violation to see whether the assertion rejects the behavior for that reason. A failure to generate inputs or run the test is not a rejection of the behavior. A safe check does not affect the project or its data outside the test.
- **Planning terms**: A property is *specified* when the design states its expected behavior, applicable inputs, and oracle. A *source-clause assessment* is `unresolved` under AC-02.4 when the design cannot decide whether to propose a property, or under AC-02.7 when it cannot specify a proposed property. *Deferred* means supplementary test work has been postponed. These are planning terms, not run outcomes or verification verdicts.
- **Approved verification method**: A method accepted by the specification or the project's verification approval process. Permission to try another method does not change acceptance conditions or replace a required `verified` verdict.
- **Acceptance-critical property**: A property requiring `verified` under an approved acceptance condition, verification method or strict plan, even if its task omits the designation.
- **Supplementary property-test work**: Test-only work whose results are not needed to meet any approved acceptance condition under AC-04.2.
- **Required coverage**: The input groups, boundaries, or kinds of operation sequences the design identifies under AC-02.2.
- **Evidence context**: The property and the exact implementation, test, and approved source clauses evaluated (AC-06.14).
- **Supported integration**: OpenCode Skills for this release of the correctness workflow.
- **Runtime evidence**: An observation of the behavior required by the criterion when the workflow or test is run under its stated conditions. Static instructions show the guidance supplied, not what happens when it runs (AC-08.2).
- **Review record**: The place where a reviewer can find or follow links to run results and review findings for a property.
- **Inline review**: Review performed in the same context as the implementation work.
- **Independent review**: A reviewer subagent or fresh session, started manually or by a separate invocation, examines the approved clauses, changes and primary evidence. The review context must not have produced the implementation or test. A different model is not required.
- **Existing specification**: At first policy resolution, `spec.json` records an approved design and no correctness adoption marker. Missing sections in design or tasks alone do not establish this status.
- **Correctness mode**: The policy governing new correctness work: `off`, `optional` or `strict`. Mode selection does not amend approved acceptance conditions or verification methods.

## Global Invariants

- **INV-01:** The correctness workflow SHALL use the linked approved source clauses as the authority for what the property and its oracle accept or reject.
- **INV-02:** The correctness workflow SHALL describe a `pass` as evidence limited to the generated cases exercised, without claiming proof of correctness.
- **INV-03:** The correctness workflow SHALL NOT treat a property-test failure alone as grounds to change an approved requirement or weaken a check of that requirement.
- **INV-04:** The correctness workflow SHALL assign `verified` if all of the following hold and `unverified` otherwise:
  - The design specifies the proposed property, and the dispositions recorded under AC-01.6 for its source clauses are not `unresolved` under AC-02.4 or AC-02.7.
  - A `pass` is recorded for the evidence context under review (INV-05, AC-06.1, AC-06.13, AC-06.14).
  - The review confirms that the assertions check each rule identified in the design and that the oracle accepts the behavior allowed by the source clauses (AC-02.1, AC-05.2, AC-05.8).
  - For an acceptance-critical property, an independent reviewer has approved the property for this evidence context (AC-05.13). This additional condition does not apply to supplementary work.
  - The passing run shows that the property assertion evaluated generated cases covering every item of required coverage (AC-02.2, AC-06.4, AC-06.11).
  - For each rule identified under AC-02.1, a sensitivity check linked to that rule and evidence context shows that the assertion rejected a violation for the reason given by the source clause (AC-05.3, AC-05.11). One case may serve as evidence for several rules if it shows each rejection.
  - No assertion failure or execution problem from testing the implementation in that evidence context lacks a documented disposition under AC-07.11. Rejection deliberately caused by a sensitivity check is not conflicting run evidence.
- **INV-05:** The correctness workflow SHALL report the first applicable outcome for the run:
  1. `not run`: No attempt was made.
  2. `execution problem`: The attempt timed out, encountered a test-tool error other than a reported property-assertion failure, was explicitly skipped by the tool at the test or assertion level, has no final status from the test tool indicating success or property-assertion failure (AC-06.19), or has no evidence that the property assertion evaluated a generated case.
  3. `assertion failure`: The property assertion rejected an observed behavior on a generated case.
  4. `pass`: The test tool reported success without any observed property-assertion failure.

  Coverage affects the verdict under INV-04, not the run outcome. REQ-06 still applies to available assertion and coverage evidence when `execution problem` takes precedence.
- **INV-06:** The correctness workflow SHALL keep property and source clause references consistent across design, task plans, and evidence, using exact approved requirement IDs and acceptance criterion IDs where applicable and identifying the exact clause where it has no separate ID.
- **INV-07:** OpenCode Skills SHALL meet REQ-09 and every criterion of REQ-01 through REQ-07 and REQ-10 triggered by the effective policy or existing obligations. Applicability does not depend on a conformance claim or on whether a required capability is implemented.
- **INV-08:** The workflow SHALL preserve approved obligations in every mode. `off` prevents new correctness work; neither mode changes, automatic approval nor review options waive required evidence or permit `verified` without INV-04.

## Functional Requirements

### REQ-01: Identify useful correctness properties
**Objective:** As a specification author, I want the design to identify properties worth testing, so that generated cases exercise relevant behavior that hand-picked examples leave unchecked.

#### Acceptance Criteria
- **AC-01.1:** WHEN the assessment sources for a source clause identify an observable rule for generated cases in a specified input group, boundary, or operation sequence not covered by that clause's example-based evidence, the design SHALL propose a property for that behavior.
- **AC-01.2:** IF the assessment sources for a source clause establish that no observable rule can be expressed as a property or that the clause's example-based evidence covers all specified groups, boundaries, or sequences that generated cases can exercise, THEN the design SHALL record why no property is proposed for that clause.
- **AC-01.3:** WHEN proposing a property, the design SHALL link it to the exact approved clauses it checks.
- **AC-01.4:** IF a proposed property contradicts, weakens, or adds to the behavior specified by its linked source clauses, THEN the design review SHALL flag the mismatch under INV-01.
- **AC-01.5:** WHERE a correctness property is proposed, the design SHALL assign it an ID unique within that design.
- **AC-01.6:** WHEN preparing a correctness assessment, the design SHALL account for each source clause with a supported disposition or an explicit omission reported under AC-09.13 or AC-09.14.

### REQ-02: Specify a testable property
**Objective:** As a developer, I want each property to define what to test, so that I can build and review its test without guessing.

Use the assessment sources for each field. If they are insufficient for a proposed property, apply AC-02.7.

#### Acceptance Criteria
- **AC-02.1:** WHEN specifying a property, the design SHALL state each observable rule and assign it a stable reference unique within the property.
- **AC-02.2:** WHEN specifying a property, the design SHALL identify required input groups, boundaries and operation sequences.
- **AC-02.3:** WHEN specifying a property, the design SHALL justify the oracle from the linked clauses.
- **AC-02.4:** IF the sources do not establish whether to propose a property, THEN the design SHALL record `unresolved` and explain why.
- **AC-02.5:** WHEN specifying a property, the design SHALL define its domain and preconditions.
- **AC-02.6:** WHEN specifying a property, the design SHALL state how the oracle distinguishes permitted behavior from a violation.
- **AC-02.7:** IF the sources cannot establish a proposed property's rules, coverage, domain or justified oracle, THEN the design SHALL mark the clause `unresolved`, retain known details and identify the missing information instead of inventing it.

### REQ-03: Use project test tools
**Objective:** As a project maintainer, I want property tests to run through the project's usual test process, so that people can run them alongside existing tests.

Non-binding examples include an existing test runner with a property-testing extension, a property-testing tool the project already accepts, or an existing helper that can generate suitable cases within the project's test process.

#### Acceptance Criteria
- **AC-03.1:** WHEN an implementation task calls for a property-based test and the project has test tools that can exercise the property, the task SHALL specify use of those tools.
- **AC-03.2:** WHEN proposing a new testing dependency or method change, the workflow SHALL request explicit user approval and refrain from adoption until granted.
- **AC-03.3:** IF project tools cannot exercise a property, THEN the workflow SHALL identify the missing capability and list any checks left unimplemented without an approved alternative.
- **AC-03.4:** WHEN created, a property test SHALL be runnable through the usual project test process or a documented, approved procedure.

### REQ-04: Trace properties through tasks
**Objective:** As an implementer, I want tasks to name the properties they affect, so that I know which checks are needed for completion.

#### Acceptance Criteria
- **AC-04.1:** WHEN a task implements or changes behavior specified by a property or adds or changes its test, the task SHALL identify the property by ID.
- **AC-04.2:** WHEN the correctness workflow plans a task that affects a property, its test, or behavior with an `unresolved` source-clause assessment, the task plan SHALL identify the evidence required under the approved verification method for each approved acceptance condition the task addresses, linking it to the source clause under INV-06.
- **AC-04.3:** WHEN a task under AC-04.2 affects a property or its test, the task plan SHALL identify which properties are acceptance-critical and which property-test work is supplementary based on that task's required evidence.
- **AC-04.4:** WHEN marking tests optional or deferred, the plan SHALL limit that designation to supplementary work.
- **AC-04.5:** IF supplementary tests are deferred, THEN the workflow SHALL record deferral separately from the run outcome.
- **AC-04.6:** WHEN a task affects a property's behavior or test, the task SHALL link its approved source clauses.
- **AC-04.7:** WHEN a test is planned for a property, the task plan SHALL identify the task responsible for that test.
- **AC-04.8:** IF an acceptance-critical property lacks a current `verified` verdict, THEN the workflow SHALL keep the task incomplete.
- **AC-04.9:** IF an `unresolved` clause lacks required acceptance evidence, THEN the workflow SHALL keep the affected task incomplete.
- **AC-04.10:** IF an acceptance condition changes, THEN the workflow SHALL keep the task incomplete until normal requirements approval and evidence establish that the revised condition is met.
- **AC-04.11:** WHERE supplementary test work is designated optional, the task plan SHALL show it using cc-sdd's existing optional-work designation.

### REQ-05: Check property-test quality
**Objective:** As a reviewer, I want evidence that a property test runs, checks the approved behavior, and rejects a violation, so that a passing but ineffective test does not create false confidence.

#### Acceptance Criteria
- **AC-05.1:** WHEN a test is attempted, the result SHALL state whether evidence shows the assertion evaluated at least one generated case.
- **AC-05.2:** WHEN reviewing a property test, the reviewer SHALL link each rule ID to its assertions or mark it unchecked.
- **AC-05.3:** WHEN the review can safely exercise a representative violation of a rule identified under AC-02.1, the review SHALL record by rule reference whether the corresponding assertion rejects the case for the reason given by the linked source clause.
- **AC-05.4:** IF required coverage is missing, THEN the review SHALL identify the uncovered items.
- **AC-05.5:** WHEN a property is reviewed for verification or relied on for task acceptance, the review SHALL report the verdict under INV-04.
- **AC-05.6:** IF a rule cannot safely be challenged, THEN the review SHALL explain why it lacks sensitivity evidence.
- **AC-05.7:** IF an attempted test encounters an execution problem under INV-05, including an unavailable test procedure, a timeout, or a test-tool error, THEN the workflow SHALL report what prevented a valid run.
- **AC-05.8:** WHEN reviewing a property test, the reviewer SHALL record whether the oracle accepts behavior permitted by the linked clauses.
- **AC-05.9:** IF the review finds that the assertion or oracle differs from the behavior specified by a linked source clause, THEN the review SHALL describe the mismatch.
- **AC-05.10:** IF the verdict is `unverified`, THEN the review SHALL identify each unmet or unconfirmed condition in INV-04.
- **AC-05.11:** WHEN a sensitivity check is attempted, the review SHALL link the case and each rule it exercises (AC-02.1) to the property's evidence context.
- **AC-05.12:** IF an acceptance-critical property lacks sensitivity evidence that the workflow cannot safely obtain, THEN the workflow SHALL ask the user how to obtain qualifying evidence safely or whether to propose a change to the acceptance condition through normal approval (see INV-08).
- **AC-05.13:** WHEN verifying an acceptance-critical property, the workflow SHALL require an independent reviewer to assess every INV-04 condition and explicitly approve or reject the property. The record SHALL link the reviewer session, decision and evidence for each condition. The decision itself documents the independent approval check.
- **AC-05.14:** IF independent review is required but unavailable, THEN the workflow SHALL retain `unverified`, keep dependent tasks open and report the missing review as `MANUAL_VERIFY_REQUIRED` unless a known failure requires `NO-GO`.
- **AC-05.15:** IF review is inline or skipped, THEN the workflow SHALL NOT count that route as independent approval, even when the test passes or review is disabled by the user.
- **AC-05.16:** WHEN a sensitivity check requires changing an input or implementation, the reviewer SHALL isolate the intervention from the evaluated workspace, preserve the original test and inputs, and identify the deliberate difference in the sensitivity evidence.
- **AC-05.17:** IF subagents are unavailable for a required review, THEN the workflow SHALL provide the approved clauses, change references and evidence for a fresh session started manually or by a separate invocation.

### REQ-06: Report execution evidence
**Objective:** As a developer, I want to know what ran and how to repeat it, so that I can investigate failures and interpret passing results.

#### Acceptance Criteria
- **AC-06.1:** WHEN reporting a run, the workflow SHALL link the property ID to its exact approved clauses.
- **AC-06.2:** IF shrinking succeeds, THEN the result SHALL report the final reduced counterexample.
- **AC-06.3:** IF replay data is available for a counterexample, THEN the result SHALL include it.
- **AC-06.4:** WHEN a test is attempted, the result SHALL identify required coverage exercised by generated cases evaluated by the assertion.
- **AC-06.5:** IF a planned test was not attempted, THEN the result SHALL report `not run`.
- **AC-06.6:** WHEN a property test is attempted, the run result SHALL record how it was invoked or point to the documented procedure used for the attempt.
- **AC-06.7:** WHEN a property test is attempted, the run result SHALL report the run outcome under INV-05, applying INV-02 to a `pass`.
- **AC-06.8:** WHERE the run provides a generated-case count, the run result SHALL report that count.
- **AC-06.9:** IF an assertion fails, THEN the run result SHALL describe the expected behavior.
- **AC-06.10:** IF an assertion fails, THEN the run result SHALL describe the observed behavior.
- **AC-06.11:** IF coverage is unknown, THEN the result SHALL identify each unknown item.
- **AC-06.12:** IF an assertion fails and no counterexample is available, THEN the run result SHALL report that no counterexample is available.
- **AC-06.13:** WHERE a test has been identified for the property, the run result SHALL identify that test.
- **AC-06.14:** WHEN a property test is attempted, the run result SHALL identify the exact contents evaluated for the implementation, the test, and the approved source clauses, including any local changes, by revision or equivalent identifier.
- **AC-06.15:** IF an attempted run does not provide a generated-case count, THEN the run result SHALL mark the count as unknown.
- **AC-06.16:** IF a counterexample has no reduction, THEN the result SHALL report the original case.
- **AC-06.17:** IF replay data is missing for a counterexample, THEN the result SHALL state that limitation.
- **AC-06.18:** WHEN a run result or review finding is reported, the workflow SHALL make that item accessible from the property's review record.
- **AC-06.19:** WHEN a property test is attempted, the run result SHALL record the tool-reported final status, marked as unavailable if the tool reported none.

### REQ-07: Triage property failures
**Objective:** As a developer, I want to know what the evidence says about a failure before making a correction, so that I can address the cause.

#### Acceptance Criteria
- **AC-07.1:** IF an assertion fails or a run reports an execution problem, THEN the workflow SHALL report the supported cause: `implementation violation`, `unsupported property or oracle`, `test-tool/test/generator defect`, `ambiguous/contradictory approved requirement` or `unknown cause` if undetermined.
- **AC-07.2:** IF the implementation violates an unambiguous linked clause, THEN the workflow SHALL direct correction of the implementation.
- **AC-07.3:** IF triage under AC-07.1 finds that a property or oracle is unsupported by the approved source clauses, THEN the workflow SHALL direct the task to propose a correction that matches those clauses for review under AC-07.6.
- **AC-07.4:** IF an ambiguous or contradictory requirement caused the failure, THEN the workflow SHALL ask the user to resolve it.
- **AC-07.5:** WHILE the disputed behavior awaits resolution through requirements approval, the workflow SHALL pause dependent work.
- **AC-07.6:** IF triage under AC-07.1 identifies an unsupported property or oracle or a fault in the test or its input generation, THEN the workflow SHALL submit the proposed correction to the project's normal review before applying it.
- **AC-07.7:** IF a test or generator defect caused the failure and the property matches its clauses, THEN the workflow SHALL direct correction of the test or generator, not the property.
- **AC-07.8:** WHILE the cause is unknown, the workflow SHALL NOT make corrections based on that finding.
- **AC-07.9:** IF the cause is unknown, THEN the review SHALL identify the next evidence needed or explain why no diagnostic step is clear.
- **AC-07.10:** IF an unknown cause blocks acceptance-critical work with no available diagnostic, THEN the workflow SHALL ask the user for direction.
- **AC-07.11:** IF a reviewer resolves a conflict between an earlier failure or execution problem and a `pass` in the same context, THEN the reviewer SHALL explain why and cite supporting evidence.

### REQ-08: Report Skills Mode validation and conformance evidence
**Objective:** As a cc-sdd user, I want release decisions, conformance claims, and review results backed by evidence, so that I know what was shown on my Skills Mode integration and how it was reviewed.

#### Acceptance Criteria
- **AC-08.1:** IF property-test review runs inline, THEN the review record SHALL identify it as inline review.
- **AC-08.2:** WHEN cc-sdd maintainers claim correctness workflow conformance for OpenCode Skills, the maintainers SHALL link each applicable criterion under INV-07 to runtime evidence of that criterion's required outcome on OpenCode Skills.
- **AC-08.3:** WHEN cc-sdd maintainers assess a change to the correctness workflow for release, the maintainers SHALL require successful delivery checks and completion of the approved behavioral scenario set on OpenCode Skills, exercising independent and inline review where available, before declaring the change ready for release.
- **AC-08.4:** IF an applicable requirement fails on OpenCode Skills, THEN maintainers SHALL report `NO-GO` for release.
- **AC-08.5:** IF the evidence required by AC-08.3 is incomplete and no concrete failure under AC-08.4 is known, THEN the maintainers SHALL report `MANUAL_VERIFY_REQUIRED` for the release assessment.
- **AC-08.6:** IF OpenCode Skills lacks conformance evidence without a known failure, THEN maintainers SHALL mark it as not validated in the release report.
- **AC-08.7:** WHEN assessing release evidence, maintainers SHALL exercise each mode, project and specification precedence, migration and non-waiver, independent approval, and unavailable, inline and skipped review of acceptance-critical properties.

The release evidence threshold does not narrow applicability under INV-07. Passing the release gate does not establish integration conformance; each claim still requires its own evidence under AC-08.2.

### REQ-09: Choose correctness policy and preserve existing specifications
**Objective:** As a project owner, I want to choose how property tests affect completion without invalidating existing specifications or silently weakening approved obligations.

#### Acceptance Criteria
- **AC-09.1:** WHEN configuring correctness, users SHALL be able to set `mode` in `{{KIRO_DIR}}/settings/spec-correctness/config.json` and override it with `correctness.mode` in the specification's `spec.json`.
- **AC-09.2:** WHEN proposing a new or revised policy, the workflow SHALL report the first applicable mode and its source: specification override, project default, then `optional`.
- **AC-09.3:** IF a configured mode is invalid, THEN the workflow SHALL identify the invalid setting and stop the affected correctness decision until corrected, without silently selecting another mode.
- **AC-09.4:** WHERE `off` applies, the workflow SHALL skip new assessments, proposals, property tests and correctness gates without requiring the correctness resource for disabled work.
- **AC-09.5:** WHERE `optional` applies, the workflow SHALL offer clause analysis automatically during design, propose applicable properties and mark supplementary tests optional by default. AC-09.13 and AC-09.14 govern omissions.
- **AC-09.6:** IF an optional test is not selected, THEN the workflow SHALL skip automatic execution, record `not run` and allow completion when all required checks pass.
- **AC-09.7:** WHERE `strict` applies, the workflow SHALL treat every applicable specified property as acceptance-critical and require a test and independent verification. A justified `no property` needs no property test; `unresolved` remains subject to AC-04.9.
- **AC-09.8:** WHILE an existing specification awaits explicit adoption, the workflow SHALL use its approved checks without requiring new correctness sections, regardless of the configured mode.
- **AC-09.9:** WHEN a user explicitly adopts correctness for an existing specification, the workflow SHALL present the proposed assessments, test obligations and review requirements for normal design and task approval before enforcing them, applying AC-04.10 to changed acceptance conditions.
- **AC-09.10:** IF a policy change would remove or alter an approved verification obligation, THEN the workflow SHALL retain that obligation until the revised method or condition receives the applicable approval and preserve prior attempts and findings.
- **AC-09.11:** WHEN applying a mode during standalone, quick or batch processing, the workflow SHALL resolve policy separately for each specification and apply the same completion rules, regardless of automatic approval or review options.
- **AC-09.12:** WHEN approving a new or migrated design, the workflow SHALL record `correctness.approvedMode` in `spec.json` as the adoption marker, including for `off`.
- **AC-09.13:** IF a disposition is missing in `optional`, THEN design validation and task planning SHALL warn with the clause reference and proceed unless AC-09.14 applies. Silence or a mere property reference does not make verification mandatory.
- **AC-09.14:** IF a disposition is missing in `strict`, or in `optional` where an acceptance criterion, approved verification method or task explicitly names the linked property as required evidence, THEN design validation SHALL return `NO-GO` and block design and task approval until the disposition is recorded.
- **AC-09.15:** WHILE an adopted design is in force, the workflow SHALL use `correctness.approvedMode` for validation, task planning, implementation and review, regardless of later configuration changes. Only explicit policy revision and design reapproval replace that mode.

### REQ-10: Recover trustworthy evidence from interrupted or concurrent attempts
**Objective:** As an implementer, I want to distinguish process failures from property failures and recover evidence without losing another attempt or exposing credentials.

#### Acceptance Criteria
- **AC-10.1:** WHEN attempts compete to update a task record, the workflow SHALL allocate distinct run IDs without overwriting existing entries or report contention after a bounded wait without launching an unrecorded attempt.
- **AC-10.2:** IF contention persists, THEN the workflow SHALL stop without taking over the reservation, identify the affected record and explain how an operator can confirm abandonment and recover without losing evidence.
- **AC-10.3:** WHEN a timeout or cancellation occurs, the workflow SHALL bound the wait for termination of the launched process and its descendants, report any unconfirmed termination and retain the interruption reason separately from the observed process status.
- **AC-10.4:** IF cancellation is repeated or a child terminates by an external signal, THEN the workflow SHALL distinguish the observed signal from controller cancellation and retain the available status or explicitly mark it unavailable.
- **AC-10.5:** WHEN checking record structure, the runner SHALL report missing required outputs and discrepancies between the recorded tool status and process receipt. The controller SHALL check every required coverage ID against the approved design before accepting the record.
- **AC-10.6:** WHEN locating a property or run, the workflow SHALL distinguish actual records from examples and captured output, even when they reproduce record headings.
- **AC-10.7:** IF an evidence update cannot safely preserve existing content and access restrictions, THEN the workflow SHALL leave the original intact and identify the failed update and recovery action.
- **AC-10.8:** WHEN capturing evidence, the workflow SHALL omit arguments and environment values marked secret, support project-defined output redaction before persistence and disclose that unmarked secrets may remain. Retention and sharing SHALL follow project policy; redacted or withheld data cannot establish a claim it no longer supports.
- **AC-10.9:** IF the approved test command requires a platform-specific launcher, THEN the workflow SHALL describe the approved invocation or report the missing prerequisite without silently changing the command or its interpretation.
- **AC-10.10:** WHEN following installed guidance in a user project, the workflow SHALL provide the rules needed for each decision without requiring access to the maintainers' specification or internal criterion identifiers.

## Non-Functional Requirements

None identified.

## Assumptions & External Dependencies

- **Assumption:** The project's test tools determine how cases can be generated and run, and whether counterexamples can be reduced or replayed.
- **External dependency:** Executing property tests depends on test tools that can exercise the property (see REQ-03).
