# Requirements Document

## Introduction

cc-sdd users need to check whether generated implementations meet approved requirements. The correctness workflow links requirements to properties, tasks, and tests so users can review what was tested and what the results show.

An example-based test checks a case chosen by hand. A property-based test generates inputs or sequences of operations from a defined range and applies the same check to each case. This can uncover failures that hand-picked examples miss. A passing run provides evidence about the cases tested; it does not prove that the property holds for every possible case.

## Boundary Context

- **In scope**: The correctness workflow for OpenCode Skills (`opencode-skills`).
- **Deferred**: The correctness workflow on all other Skills Mode profiles. Their existing cc-sdd workflows remain available.
- **Out of scope**: Legacy and deprecated installations as targets or prerequisites, including the Cascade adapter retained for migration; automatic selection or installation of testing dependencies; a new test runner; replacement of existing project test gates; formal proof of correctness; a new bugfix-spec workflow.
- **Adjacent expectations**: Existing phase approvals, test gates, and review rules remain in force. Changes to approved acceptance conditions follow the normal requirements approval process (see AC-04.10). Hosts that cannot run a separate review follow cc-sdd's existing inline review rules.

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
- **Approved verification method**: A method accepted under the approved specification or the project's existing verification approval process (AC-03.4). User approval of an alternative test method under AC-03.2 and AC-03.6 does not by itself change the approved acceptance condition or qualify the alternative as an approved verification method in place of a required `verified` verdict (INV-04, AC-04.8).
- **Acceptance-critical property**: A property whose `verified` verdict is part of the evidence required by an approved acceptance condition or by the approved verification method used for that condition, even if the task plan does not identify it under AC-04.3 (see AC-04.2).
- **Supplementary property-test work**: Test-only work whose results are not needed to meet any approved acceptance condition under AC-04.2.
- **Required coverage**: The input groups, boundaries, or kinds of operation sequences the design identifies under AC-02.2.
- **Evidence context**: The property and the exact implementation, test, and approved source clauses evaluated (AC-06.14).
- **Supported integration**: OpenCode Skills for this release of the correctness workflow.
- **Runtime evidence**: An observation of the behavior required by the criterion when the workflow or test is run under its stated conditions. Static instructions show the guidance supplied, not what happens when it runs (AC-08.2).
- **Review record**: The place where a reviewer can find or follow links to run results and review findings for a property.
- **Inline review**: Review performed in the same context as the implementation work.

## Global Invariants

- **INV-01:** The correctness workflow SHALL use the linked approved source clauses as the authority for what the property and its oracle accept or reject.
- **INV-02:** The correctness workflow SHALL describe a `pass` as evidence limited to the generated cases exercised, without claiming proof of correctness.
- **INV-03:** The correctness workflow SHALL NOT treat a property-test failure alone as grounds to change an approved requirement or weaken a check of that requirement.
- **INV-04:** The correctness workflow SHALL assign `verified` if all of the following hold and `unverified` otherwise:
  - The design specifies the proposed property, and the dispositions recorded under AC-01.6 for its source clauses are not `unresolved` under AC-02.4 or AC-02.7.
  - A `pass` is recorded for the evidence context under review (INV-05, AC-06.1, AC-06.13, AC-06.14).
  - The review confirms that the assertions check each rule identified in the design and that the oracle accepts the behavior allowed by the source clauses (AC-02.1, AC-05.2, AC-05.8).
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
- **INV-07:** The correctness workflow SHALL meet each applicable criterion in REQ-01 through REQ-07 on OpenCode Skills, whether or not it claims conformance. A criterion applies when its stated conditions can occur in a workflow or feature documented for OpenCode Skills in the versioned compatibility inventory or required by this specification. Missing required behavior fails the criterion; it does not make the criterion inapplicable.
- **INV-08:** The correctness workflow SHALL NOT treat user direction at any stage as a waiver of the verification conditions in INV-04 or the task-completion rules in AC-04.8 through AC-04.10.

## Functional Requirements

### REQ-01: Identify useful correctness properties
**Objective:** As a specification author, I want the design to identify properties worth testing, so that generated cases exercise relevant behavior that hand-picked examples leave unchecked.

#### Acceptance Criteria
- **AC-01.1:** WHEN the assessment sources for a source clause identify an observable rule for generated cases in a specified input group, boundary, or operation sequence not covered by that clause's example-based evidence, the design SHALL propose a property for that behavior.
- **AC-01.2:** IF the assessment sources for a source clause establish that no observable rule can be expressed as a property or that the clause's example-based evidence covers all specified groups, boundaries, or sequences that generated cases can exercise, THEN the design SHALL record why no property is proposed for that clause.
- **AC-01.3:** WHERE a correctness property is proposed, the design SHALL link it to the exact approved source clauses it checks (see INV-06).
- **AC-01.4:** IF a proposed property contradicts, weakens, or adds to the behavior specified by its linked source clauses, THEN the design review SHALL flag the mismatch under INV-01.
- **AC-01.5:** WHERE a correctness property is proposed, the design SHALL assign it an ID unique within that design.
- **AC-01.6:** WHEN the correctness workflow prepares a design for an approved specification, the design SHALL record the disposition of every source clause using its assessment sources (see AC-01.1, AC-01.2, AC-02.4, and AC-02.7 for the possible outcomes).

### REQ-02: Specify a testable property
**Objective:** As a developer, I want each property to define what to test, so that I can build and review its test without guessing.

#### Acceptance Criteria
- **AC-02.1:** WHERE a proposed property can be specified from its assessment sources, the design SHALL state each observable rule it claims to check using a stable reference that identifies the rule unambiguously within the property.
- **AC-02.2:** WHERE a proposed property can be specified from its assessment sources, the design SHALL identify the input groups, boundaries, or kinds of operation sequences that the test must exercise to cover the linked behavior.
- **AC-02.3:** WHERE a proposed property can be specified from its assessment sources, the design SHALL explain how the linked source clauses justify the oracle (see INV-01).
- **AC-02.4:** IF the assessment sources for a source clause do not establish whether to propose a property under AC-01.1 or rule one out under AC-01.2, THEN the design SHALL record why that clause's assessment is `unresolved` (see AC-04.9).
- **AC-02.5:** WHERE a proposed property can be specified from its assessment sources, the design SHALL define which inputs or sequences the property applies to, including any preconditions.
- **AC-02.6:** WHERE a proposed property can be specified from its assessment sources, the design SHALL state the rule the test uses to decide whether the observed behavior satisfies the property.
- **AC-02.7:** IF the assessment sources for a proposed property do not establish its expected behavior, applicable inputs, or how to distinguish behavior permitted by the linked source clauses from a violation, THEN the design SHALL record why the affected source-clause assessment is `unresolved` (see INV-04, AC-04.8, and AC-04.9).

### REQ-03: Use project test tools
**Objective:** As a project maintainer, I want property tests to run through the project's usual test process, so that people can run them alongside existing tests.

Non-binding examples include an existing test runner with a property-testing extension, a property-testing tool the project already accepts, or an existing helper that can generate suitable cases within the project's test process.

#### Acceptance Criteria
- **AC-03.1:** WHEN an implementation task calls for a property-based test and the project has test tools that can exercise the property, the task SHALL specify use of those tools.
- **AC-03.2:** WHERE the workflow proposes a new testing dependency or a change to the test method, including a switch to an alternative, the workflow SHALL request explicit user approval for that proposal.
- **AC-03.3:** IF the project lacks test tools that can exercise the property and the user has not approved a dependency or a different test method, THEN the workflow SHALL report which checks remain unimplemented.
- **AC-03.4:** WHEN a property-based test is created, the test SHALL be runnable through the project's usual test process or a documented procedure accepted under the approved specification or the project's existing verification approval process (see AC-03.2 and AC-03.6 for proposed changes and AC-05.7 for execution problems).
- **AC-03.5:** IF the project's test tools cannot exercise the property, THEN the workflow SHALL tell the user what testing capability is missing.
- **AC-03.6:** IF the user has not explicitly approved a new testing dependency or change to the test method, THEN the workflow SHALL NOT adopt it (see AC-03.2).

### REQ-04: Trace properties through tasks
**Objective:** As an implementer, I want tasks to name the properties they affect, so that I know which checks are needed for completion.

#### Acceptance Criteria
- **AC-04.1:** WHEN a task implements or changes behavior specified by a property or adds or changes its test, the task SHALL identify the property by ID.
- **AC-04.2:** WHEN the correctness workflow plans a task that affects a property, its test, or behavior with an `unresolved` source-clause assessment, the task plan SHALL identify the evidence required under the approved verification method for each approved acceptance condition the task addresses, linking it to the source clause under INV-06.
- **AC-04.3:** WHEN a task under AC-04.2 affects a property or its test, the task plan SHALL identify which properties are acceptance-critical and which property-test work is supplementary based on that task's required evidence.
- **AC-04.4:** WHERE property-test work is optional or deferred, the task plan SHALL limit it to supplementary property-test work, including where another approved verification method provides the evidence required under AC-04.2 (see AC-03.2 and AC-03.6 for changes to the test method).
- **AC-04.5:** IF supplementary property-test work is deferred, THEN the workflow SHALL record its deferral as a planning decision separate from the run outcome (see INV-05).
- **AC-04.6:** WHEN a task implements or changes behavior specified by a property or adds or changes its test, the task SHALL link to the property's approved source clauses (see INV-06).
- **AC-04.7:** WHEN a test is planned for a property, the task plan SHALL identify the task responsible for that test.
- **AC-04.8:** IF an acceptance-critical property lacks a `verified` verdict under INV-04 for the evidence context at completion, THEN the correctness workflow SHALL keep the task incomplete (see INV-08).
- **AC-04.9:** IF a source-clause assessment is `unresolved` under AC-02.4 or AC-02.7 and the task lacks the evidence required under AC-04.2 to demonstrate an approved acceptance condition linked to that clause, THEN the correctness workflow SHALL keep the task incomplete (see INV-08).
- **AC-04.10:** IF an acceptance condition for a task under AC-04.2 changes, THEN the correctness workflow SHALL keep the task incomplete until the revised condition passes normal requirements approval and the required evidence shows that it is met (see INV-08).
- **AC-04.11:** WHERE supplementary test work is designated optional, the task plan SHALL show it using cc-sdd's existing optional-work designation.

### REQ-05: Check property-test quality
**Objective:** As a reviewer, I want evidence that a property test runs, checks the approved behavior, and rejects a violation, so that a passing but ineffective test does not create false confidence.

#### Acceptance Criteria
- **AC-05.1:** WHEN a property test is attempted, the run result SHALL state whether the evidence shows that the property assertion evaluated at least one generated case (see INV-05).
- **AC-05.2:** WHEN a property test is reviewed, the review SHALL record by rule reference which assertions check each rule identified under AC-02.1 or mark the rule as unchecked (see INV-01).
- **AC-05.3:** WHEN the review can safely exercise a representative violation of a rule identified under AC-02.1, the review SHALL record by rule reference whether the corresponding assertion rejects the case for the reason given by the linked source clause.
- **AC-05.4:** IF the review finds that required coverage identified under AC-02.2 is missing, THEN the review SHALL identify what the test did not cover (see AC-06.11 for unknown coverage).
- **AC-05.5:** WHEN a property is reviewed for verification or relied on for task acceptance, the review SHALL report the verdict under INV-04.
- **AC-05.6:** IF a sensitivity check cannot safely exercise a violation of a rule identified under AC-02.1, THEN the review SHALL record why that rule lacks sensitivity evidence (see INV-04 and AC-05.12).
- **AC-05.7:** IF an attempted test encounters an execution problem under INV-05, including an unavailable test procedure, a timeout, or a test-tool error, THEN the workflow SHALL report what prevented a valid run.
- **AC-05.8:** WHEN a property test is reviewed, the review SHALL record whether the oracle accepts the behavior allowed by the linked source clauses (see INV-01).
- **AC-05.9:** IF the review finds that the assertion or oracle differs from the behavior specified by a linked source clause, THEN the review SHALL describe the mismatch.
- **AC-05.10:** IF the verdict is `unverified`, THEN the review SHALL identify each unmet or unconfirmed condition in INV-04.
- **AC-05.11:** WHEN a sensitivity check is attempted, the review SHALL link the case and each rule it exercises (AC-02.1) to the property's evidence context.
- **AC-05.12:** IF an acceptance-critical property lacks sensitivity evidence that the workflow cannot safely obtain, THEN the workflow SHALL ask the user how to obtain qualifying evidence safely or whether to propose a change to the acceptance condition through normal approval (see INV-08).

### REQ-06: Report execution evidence
**Objective:** As a developer, I want to know what ran and how to repeat it, so that I can investigate failures and interpret passing results.

#### Acceptance Criteria
- **AC-06.1:** WHEN a run result is reported, the run result SHALL link the property ID to its exact approved source clauses (see INV-06).
- **AC-06.2:** IF the test produces a reduced counterexample, THEN the run result SHALL report the final reduced case.
- **AC-06.3:** IF the test produces a counterexample and provides replay data, THEN the run result SHALL include the data needed to replay that case.
- **AC-06.4:** WHEN a property test is attempted, the run result SHALL identify which items of required coverage were exercised by generated cases the property assertion evaluated (see AC-02.2).
- **AC-06.5:** IF a planned property test was not attempted, THEN the run result SHALL report `not run` (see INV-05).
- **AC-06.6:** WHEN a property test is attempted, the run result SHALL record how it was invoked or point to the documented procedure used for the attempt.
- **AC-06.7:** WHEN a property test is attempted, the run result SHALL report the run outcome under INV-05, applying INV-02 to a `pass`.
- **AC-06.8:** WHERE the run provides a generated-case count, the run result SHALL report that count.
- **AC-06.9:** IF an assertion fails, THEN the run result SHALL describe the expected behavior.
- **AC-06.10:** IF an assertion fails, THEN the run result SHALL describe the observed behavior.
- **AC-06.11:** IF the evidence leaves any required coverage unknown, THEN the run result SHALL identify the unknown coverage (see AC-02.2 and INV-04).
- **AC-06.12:** IF an assertion fails and no counterexample is available, THEN the run result SHALL report that no counterexample is available.
- **AC-06.13:** WHERE a test has been identified for the property, the run result SHALL identify that test.
- **AC-06.14:** WHEN a property test is attempted, the run result SHALL identify the exact contents evaluated for the implementation, the test, and the approved source clauses, including any local changes, by revision or equivalent identifier.
- **AC-06.15:** IF an attempted run does not provide a generated-case count, THEN the run result SHALL mark the count as unknown.
- **AC-06.16:** IF the test produces an original counterexample but no reduced case, THEN the run result SHALL report the original case.
- **AC-06.17:** IF a counterexample is available without replay data, THEN the run result SHALL report that limitation.
- **AC-06.18:** WHEN a run result or review finding is reported, the workflow SHALL make that item accessible from the property's review record.
- **AC-06.19:** WHEN a property test is attempted, the run result SHALL record the tool-reported final status, marked as unavailable if the tool reported none.

### REQ-07: Triage property failures
**Objective:** As a developer, I want to know what the evidence says about a failure before making a correction, so that I can address the cause.

#### Acceptance Criteria
- **AC-07.1:** IF an assertion fails or a run reports an execution problem, THEN the workflow SHALL report the cause supported by the evidence: implementation violation, unsupported property or oracle, test-tool or test defect, ambiguous or contradictory approved requirement, or unknown cause where the evidence does not establish one.
- **AC-07.2:** IF the implementation violates an unambiguous linked source clause, THEN the workflow SHALL direct the task to correct the implementation (see INV-03).
- **AC-07.3:** IF triage under AC-07.1 finds that a property or oracle is unsupported by the approved source clauses, THEN the workflow SHALL direct the task to propose a correction that matches those clauses for review under AC-07.6.
- **AC-07.4:** IF triage under AC-07.1 identifies an ambiguous or contradictory approved requirement as the cause, THEN the workflow SHALL ask the user to resolve the requirement (see INV-03).
- **AC-07.5:** IF triage under AC-07.1 identifies an ambiguous or contradictory approved requirement as the cause, THEN the workflow SHALL pause work that depends on the disputed behavior until the user resolves the disputed behavior under the existing requirements approval rules.
- **AC-07.6:** IF triage under AC-07.1 identifies an unsupported property or oracle or a fault in the test or its input generation, THEN the workflow SHALL submit the proposed correction to the project's normal review before applying it.
- **AC-07.7:** IF triage attributes the failure to the test or its input generation and the property matches the approved source clauses, THEN the workflow SHALL direct the correction to the test or input generation rather than change the property (see AC-07.6).
- **AC-07.8:** IF triage under AC-07.1 has not established the cause of an assertion failure or execution problem, THEN the workflow SHALL NOT make corrective changes based on that finding (see INV-03).
- **AC-07.9:** IF triage under AC-07.1 reports an unknown cause, THEN the review SHALL record what evidence is needed next or why the next diagnostic step is unclear (see AC-04.8 and AC-04.9).
- **AC-07.10:** IF the cause under AC-07.1 remains unknown and acceptance-critical work is blocked with no available diagnostic step under AC-07.9, THEN the workflow SHALL ask the user for direction based on that finding (see INV-08).
- **AC-07.11:** IF the review treats an assertion failure or execution problem as no longer in conflict with a `pass` for the same evidence context, THEN the review SHALL document why, citing the evidence that supports that disposition (see INV-04).

### REQ-08: Report Skills Mode validation and conformance evidence
**Objective:** As a cc-sdd user, I want release decisions, conformance claims, and review results backed by evidence, so that I know what was shown on my Skills Mode integration and how it was reviewed.

#### Acceptance Criteria
- **AC-08.1:** IF property-test review runs inline, THEN the review record SHALL identify it as inline review.
- **AC-08.2:** WHEN cc-sdd maintainers claim correctness workflow conformance for OpenCode Skills, the maintainers SHALL link each applicable criterion under INV-07 to runtime evidence of that criterion's required outcome on OpenCode Skills.
- **AC-08.3:** WHEN cc-sdd maintainers assess a change to the correctness workflow for release, the maintainers SHALL require successful delivery checks and completion of the approved behavioral scenario set on OpenCode Skills, exercising independent and inline review where available, before declaring the change ready for release.
- **AC-08.4:** IF a concrete failure of an applicable requirement is known on any supported integration during release assessment, THEN the maintainers SHALL report `NO-GO` for the release assessment.
- **AC-08.5:** IF the evidence required by AC-08.3 is incomplete and no concrete failure under AC-08.4 is known, THEN the maintainers SHALL report `MANUAL_VERIFY_REQUIRED` for the release assessment.
- **AC-08.6:** IF a supported integration has insufficient runtime evidence for a conformance claim under AC-08.2 and no concrete requirement failure has been observed on that integration, THEN the maintainers SHALL mark the integration as not validated in the release report.

The release evidence threshold does not narrow applicability under INV-07. Passing the release gate does not establish integration conformance; each claim still requires its own evidence under AC-08.2.

## Non-Functional Requirements

None identified.

## Assumptions & External Dependencies

- **Assumption:** The project's test tools determine how cases can be generated and run, and whether counterexamples can be reduced or replayed.
- **External dependency:** Executing property tests depends on test tools that can exercise the property (see REQ-03).
