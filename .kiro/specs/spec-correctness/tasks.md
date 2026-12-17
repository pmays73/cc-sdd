# Implementation Plan

Task-graph sanity review: `PASS` (independent).
`(P)` means parallel-capable, not optional. Optional work uses `- [ ]*` and only applies to supplementary property-test work.

- [ ] 1. Prepare the validation environments
- [x] 1.1 Establish the package test baseline
  - Use the repository's Node.js 24 CI toolchain and locked dependencies with `npm ci`; record versions and baseline results for `npm test` and `npm run build` in the package workspace.
  - Confirm the built CLI answers `node dist/cli.js --help` and installs a stock Skills Mode profile in a disposable workspace. Keep baseline failures visible and use the existing tooling without new test dependencies.
  - _Boundary: Maintainer validation_
  - _Requirements: REQ-03, AC-03.1, AC-03.4, INV-07_

- [x] 1.2 Map validation access for OpenCode Skills
  - Record the OpenCode surface, client and version, workspace, available tools, delegated and inline review routes, direct execution availability, and access limitations.
  - Plan the complete required scenario set on OpenCode. Record a stock-install invocation and separate reviewer context where available. An access gap can block release evidence without blocking package validation. This preflight does not certify the changed build.
  - _Boundary: Maintainer validation_
  - _Requirements: REQ-08, AC-08.1, AC-08.2, AC-08.3, AC-08.4, AC-08.5, AC-08.6, INV-07_

- [ ] 2. Define the shared correctness contract
- [x] 2.1 Define source assessments and testable properties
  - Require a disposition for each approved source clause, without duplicating parent clauses that add no behavior. Use the specified sources to distinguish a useful uncovered property, a reason for no property, and an unresolved assessment.
  - Define exact source links, unique property IDs, stable rule references, domain and preconditions, required coverage, and a clause-justified oracle. Name missing fields and keep known links and IDs for incomplete proposals.
  - Use fixed English headings, table columns, and field labels for the design records, including `## Correctness Properties`, `### Source-clause assessments`, and property headings such as `### PROP-01`. Write prose and field values in the spec language; preserve IDs and status tokens.
  - Specify a design-review check that flags properties that add, weaken, or contradict approved behavior, and drafts that omit an applicable clause disposition.
  - _Boundary: Shared correctness rule_
  - _Requirements: REQ-01, AC-01.1, AC-01.2, AC-01.3, AC-01.4, AC-01.5, AC-01.6, REQ-02, AC-02.1, AC-02.2, AC-02.3, AC-02.4, AC-02.5, AC-02.6, AC-02.7, INV-01, INV-06_

- [x] 2.2 Define task evidence, ownership, and ordering
  - Require task details to identify affected properties or unresolved clauses, exact approved sources, evidence per acceptance condition, and the test owner and approved procedure. Keep requirement annotations limited to IDs.
  - Identify each affected property as acceptance-critical when the required evidence demands a `verified` verdict. Use the existing optional marker for supplementary work only; record any deferral separately from run outcomes.
  - Report missing test capabilities and affected checks; adopt a dependency or method change only after explicit approval, without waiving verification.
  - Reject an order when required current evidence is absent and cannot be produced and reviewed before closure. Check both sequential order and transitive prerequisites.
  - _Boundary: Shared correctness rule_
  - _Requirements: REQ-03, AC-03.1, AC-03.2, AC-03.3, AC-03.4, AC-03.5, AC-03.6, REQ-04, AC-04.1, AC-04.2, AC-04.3, AC-04.4, AC-04.5, AC-04.6, AC-04.7, AC-04.11, INV-06, INV-08_

- [x] 2.3 Define reproducible run records and outcomes
  - Define fixed English headings, table columns, and field labels in `## Correctness Evidence`. Use spec-language prose and field values; preserve IDs and status tokens. Use property-scoped run IDs and preserve accessible references to runs and findings.
  - Link separately retrievable reports from the property record. When no durable report is available, record the finding directly in the property record.
  - Record the test and linked clauses, invocation, final tool status, assertion reach, case count, and coverage, including unknown values. Apply outcome precedence without discarding available evidence. A successful tool exit without confirmed assertion reach is an execution problem; a pass is limited to exercised cases.
  - Record expected and observed behavior, the reduced or original counterexample, and replay data or the applicable limitation. A planned but unattempted check has no invented invocation or result.
  - _Boundary: Shared correctness rule_
  - _Requirements: REQ-06, AC-06.1, AC-06.2, AC-06.3, AC-06.4, AC-06.5, AC-06.6, AC-06.7, AC-06.8, AC-06.9, AC-06.10, AC-06.11, AC-06.12, AC-06.13, AC-06.15, AC-06.16, AC-06.17, AC-06.18, AC-06.19, AC-05.1, AC-05.7, INV-02, INV-05, INV-06_

- [x] 2.4 Define how to identify evaluated inputs
  - Identify approved clauses, implementation, tests, and other relevant consumed inputs by revision or content, including local changes. Keep controlled sensitivity interventions separate.
  - Include the POSIX same-mount ctime canary with at least 10 attempts, before/after hashes and file identities, symlink fallback, and the restored directory-swap limit. Include the tested NTFS PowerShell holder and its sharing canary, readiness, stop, and cleanup protocol.
  - Record the applicable method and observations in the evidence context. Changed inputs require fresh evidence. For an input the method cannot cover, use an enforced read-only view or consumed-byte identity; otherwise record the run outcome and leave the verdict unverified.
  - _Boundary: Shared correctness rule_
  - _Requirements: AC-06.14, INV-04_

- [x] 2.5 Define review, sensitivity, and verdict checks
  - Map each rule to assertions or mark it unchecked, evaluate oracle alignment and coverage, and describe discrepancies against approved clauses.
  - Link safely exercised representative violations to their rule, context, and actual assertion rejection. A setup failure does not count. Record why a rule lacks safe sensitivity evidence. If that evidence is acceptance-critical, ask how to obtain it safely or whether to propose an acceptance change through normal approval.
  - Apply every condition in INV-04 and record each unmet or unconfirmed condition. A passing run with unknown coverage or without required sensitivity remains unverified.
  - _Boundary: Shared correctness rule_
  - _Requirements: REQ-05, AC-05.2, AC-05.3, AC-05.4, AC-05.5, AC-05.6, AC-05.8, AC-05.9, AC-05.10, AC-05.11, AC-05.12, INV-01, INV-04, INV-08_

- [x] 2.6 Define failure triage and conflict disposition
  - Classify the cause from evidence: implementation violation, unsupported property or oracle, test/tool defect, disputed approved behavior, or unknown cause. Route the first three to the correct change and existing review path.
  - When a test, generator, or tool correction requires a new dependency or a change to the test method, obtain explicit user approval before adopting it.
  - Pause dependent work and ask for resolution of disputed requirements. For an unknown cause, record the next diagnostic or its absence; ask for direction only when acceptance-critical work is blocked and no diagnostic is available.
  - Keep earlier attempts and require a cited disposition before a new pass can supersede prior conflicting evidence in the same context. Do not weaken approved behavior or correct an unknown cause by guessing.
  - _Boundary: Shared correctness rule_
  - _Requirements: REQ-03, AC-03.2, AC-03.6, REQ-07, AC-07.1, AC-07.2, AC-07.3, AC-07.4, AC-07.5, AC-07.6, AC-07.7, AC-07.8, AC-07.9, AC-07.10, AC-07.11, INV-03, INV-04_

- [x] 2.7 Define evidence recovery and completion checks
  - Give the controller sole ownership of the evidence record and require the verdict last. Recover partial records and missing links only with retrievable matching evidence; rerun checks relying on duplicate IDs or stale, ambiguous, or unrecoverable evidence. Preserve redaction and retention rules.
  - Keep tasks open for unverified acceptance-critical properties, unresolved clauses without required evidence, and changed acceptance conditions without normal approval and fresh evidence. User direction cannot waive these gates.
  - Preserve task and feature gate results. Keep supplementary deferrals visible and return missing references from standalone validation without editing the record.
  - _Boundary: Shared correctness rule_
  - _Requirements: AC-04.8, AC-04.9, AC-04.10, AC-06.18, AC-07.11, INV-04, INV-06, INV-08_

- [ ] 3. Deliver the rule and connect planning
- [x] 3.1 Distribute the shared rule through the OpenCode Skills manifest
  - Use the existing renderer and `opencode-skills` delivery condition to install one rule at the resolved project settings path, including a custom `--kiro-dir`.
  - Keep the source out of settings trees copied by other installs. Preserve their existing assets and keep the CLI and skill inventory unchanged.
  - _Depends: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_
  - _Boundary: Distribution_
  - _Requirements: INV-07, AC-08.3_

- [x] 3.2 Check complete design drafts before approval
  - Resolve the installed rule from the active project and load the applicable guidance before the existing design gate. Stop and report the attempted path if the rule is missing or unreadable.
  - Check source dispositions and property definitions on the full draft. A draft with an omitted disposition or an unsupported property is flagged before it is written for approval.
  - _Depends: 2.1, 3.1_
  - _Boundary: Planning hooks_
  - _Requirements: REQ-01, REQ-02, INV-01, INV-06, INV-07_

- [x] 3.3 Check published designs before downstream planning
  - Make standalone design validation resolve and load the rule, stopping with the attempted path if it is unavailable.
  - Apply the same assessment and property checks to published designs. Return an existing design with missing assessments through design review before task planning.
  - _Depends: 2.1, 3.2_
  - _Boundary: Planning hooks_
  - _Requirements: AC-01.4, AC-01.6, REQ-02, INV-01, INV-06, INV-07_

- [x] 3.4 Check standalone task evidence and its production order
  - Load the rule before the existing plan review and task-graph gates, stopping with the resolved path if it is unavailable.
  - Check exact task links, test ownership, method approval, and evidence order. Refuse a plan that cannot produce and review required evidence before closure.
  - _Depends: 2.2, 3.3_
  - _Boundary: Planning hooks_
  - _Requirements: REQ-03, REQ-04, AC-04.2, AC-04.7, INV-06, INV-07_

- [x] 3.5 (P) Apply the phase checks in quick planning
  - Load the same installed rule and preserve the quick path's approval and delegation routes. Stop with the attempted path when the rule is unavailable.
  - Rerun affected checks on complete repaired drafts. A quick repair with missing dispositions or blocked evidence ownership cannot pass approval.
  - _Depends: 3.4_
  - _Boundary: Planning hooks (quick)_
  - _Requirements: AC-01.6, AC-04.2, AC-04.7, INV-06, INV-07_

- [x] 3.6 (P) Apply the phase checks in batch planning
  - Load the same installed rule and preserve the batch path's approval and delegation routes. Stop with the attempted path when the rule is unavailable.
  - Rerun affected checks on complete repaired drafts. A batch repair with missing dispositions or blocked evidence ownership cannot be reported ready.
  - _Depends: 3.4_
  - _Boundary: Planning hooks (batch)_
  - _Requirements: AC-01.6, AC-04.2, AC-04.7, INV-06, INV-07_

- [ ] 4. Connect execution, review, and completion
- [x] 4.1 Pass the correctness context to implementers and reviewers
  - Load the shared rule before dispatch; pass its resolved path, source clauses, property and rule references, coverage, and approved procedure. Preserve OpenCode dispatch and fallback behavior. Manual implementation receives the same context inline.
  - If the rule is missing or unreadable, stop dispatch or the manual implementation action and report the attempted path.
  - Use existing implementer prompt and result formats for run and identity evidence. Preserve parsing and the reviewer protocol location; the worker's result returns evidence to the controller rather than writing task records.
  - _Depends: 2.3, 2.4, 3.1_
  - _Boundary: Implementation and review hooks_
  - _Requirements: AC-03.1, AC-05.1, AC-06.1, AC-06.6, AC-06.14, INV-06, INV-07_

- [x] 4.2 Connect task review and triage to existing review routes
  - Resolve and load the rule on review entry; stop with the attempted path when the rule is missing or unreadable.
  - Have the review protocol and reviewer prompt consume run records and return rule checks, sensitivity findings, triage, a distinct property verdict, and report references through the existing handoff.
  - Keep separate reviewer context where available and explicitly label review performed in the implementation context as inline. Both routes apply the same checks and preserve existing reviewer status tokens.
  - _Depends: 2.5, 2.6, 3.1_
  - _Boundary: Implementation and review hooks_
  - _Requirements: REQ-05, REQ-07, AC-06.18, AC-08.1, INV-04, INV-07_

- [x] 4.3 Check current evidence in task completion verification
  - Resolve and load the rule at completion verification, reporting the attempted path and stopping if it is missing or unreadable.
  - Check all three task blocks and existing gate conditions. Return current `VERIFIED` only when required correctness evidence and the existing completion checks pass.
  - _Depends: 2.7, 4.1, 4.2_
  - _Boundary: Completion hooks_
  - _Requirements: AC-04.8, AC-04.9, AC-04.10, AC-05.5, AC-06.18, INV-04, INV-08_

- [x] 4.4 Integrate controller persistence and task closure
  - Have the controller persist context, outcomes, findings, and report links, then write the verdict last. Keep workers from editing task records.
  - Require current `VERIFIED` before changing the checkbox or committing task completion. In `--review off`, run required checks inline at completion or keep the task open. Missing links or failed verification leave the checkbox open.
  - _Depends: 4.1, 4.2, 4.3_
  - _Boundary: Integration — Implementation and review hooks, Completion hooks_
  - _Requirements: AC-04.8, AC-04.9, AC-04.10, AC-06.18, AC-08.1, INV-04, INV-07, INV-08_

- [x] 4.5 Integrate evidence into standalone feature validation
  - Load the installed rule or stop and report its path. Check cross-task freshness, return missing references without editing the record, and preserve `GO`, `NO-GO`, and `MANUAL_VERIFY_REQUIRED` routes.
  - Connect the skill reference to the resulting project records and describe what delivery, a task verdict, and a maintainer conformance claim establish.
  - _Depends: 2.7, 3.1, 4.4_
  - _Boundary: Integration — Completion hooks, Operator guidance_
  - _Requirements: AC-04.8, AC-04.9, AC-04.10, AC-06.18, AC-07.11, INV-04, INV-07, INV-08_

- [ ] 5. Prepare repeatable package and host validation
- [x] 5.1 (P) Build the disposable host fixture and procedure
  - Provide a small Node fixture with controlled conforming, violating, skipped, unavailable, and incomplete-evidence cases, runnable with `node --test property-cases.cjs` outside package test discovery.
  - Prepare a disposable Git workspace and revision, approved fixture spec and tasks for implementation, design and task drafts for planning checks, the approved test procedure, and a pending batch roadmap entry and feature brief. Seed a published design missing an assessment and isolated missing-rule cases.
  - Document repeatable inputs and commands, review routes, and how to capture installed-workflow observations by criterion and host surface. The fixture supplies inputs without prescribing workflow verdicts.
  - _Depends: 1.1, 1.2_
  - _Boundary: Maintainer validation (host fixture)_
  - _Requirements: AC-03.4, AC-05.3, AC-06.6, AC-08.2, INV-07_

- [x] 5.2 Add the distribution regression test
  - Use the existing harness in `tools/cc-sdd/test/specCorrectnessDistribution.test.ts`. Check OpenCode resource and hook paths under default and custom settings roots, existing assets and skill count, and absence of the rule on excluded profiles.
  - Exercise a non-English install (for example, `--lang ja`) with a custom `--kiro-dir`. Verify the shared rule and its hook references resolve under that root and retain the fixed English record keys, IDs, and status tokens.
  - _Depends: 1.1, 3.5, 3.6, 4.5_
  - _Boundary: Maintainer validation (distribution tests)_
  - _Requirements: INV-07, AC-08.3_

- [x] 5.3 Verify the package build and CLI smoke path
  - Run the Node.js 24 package suite and build after the distribution regression test is present; the suite reports the distribution test passing.
  - Run built CLI help and a real install in a disposable workspace. Keep package/build/boot results separate from runtime conformance evidence.
  - _Depends: 1.1, 5.2_
  - _Boundary: Maintainer validation (package build and CLI)_
  - _Requirements: REQ-03, AC-03.4, INV-07, AC-08.3_

- [x] 5.4 Verify the current host install or record the release blocker
  - Use the package build verified in 5.3 to install into a disposable OpenCode workspace; verify the installed rule and skills match the revision and the host can invoke them and run the fixture.
  - Record the readiness result after package validation. If the required OpenCode host or a mandatory review route is unavailable, record `MANUAL_VERIFY_REQUIRED` under AC-08.5 unless a known failure requires `NO-GO` under AC-08.4; leave affected runtime tasks incomplete.
  - _Depends: 1.2, 5.1, 5.2, 5.3_
  - _Boundary: Maintainer validation_
  - _Requirements: INV-07, AC-08.3, AC-08.4, AC-08.5_

Run the host scenarios in 6.1–6.9 only with a positive current-build readiness result from 5.4. If a mandatory route or required filesystem branch becomes unavailable, record `MANUAL_VERIFY_REQUIRED` under AC-08.5 and leave the affected scenario incomplete. A known applicable OpenCode failure takes precedence as `NO-GO` under AC-08.4. Record these results without waiting for 6.10.

- [ ] 6. Exercise the installed workflow and assess release evidence
- [x] 6.1 Validate installed standalone planning
  - Observe an omitted disposition rejected in a draft. Separately, confirm that a published design missing an assessment returns through design review before generating tasks.
  - Confirm that an unresolved assessment records what is missing and an incomplete proposal retains its property ID and names the missing fields.
  - Observe method approval, test ownership, exact links, and the distinction between acceptance-critical and optional supplementary work. Record refusal of a blocked evidence order before approval and acceptance of the corrected order.
  - _Depends: 5.4_
  - _Boundary: Maintainer validation_
  - _Requirements: REQ-01, REQ-02, REQ-03, AC-04.1, AC-04.2, AC-04.3, AC-04.4, AC-04.5, AC-04.6, AC-04.7, AC-04.11, INV-06, INV-07_

- [x] 6.2 Validate quick and batch repair checks
  - Use the verified install and the seeded batch feature and roadmap to exercise incomplete or invalid drafts in quick and batch.
  - Capture the repeated phase checks after repairs: drafts with a missing disposition or blocked test owner cannot be approved or reported ready; the corrected order passes the relevant check.
  - _Depends: 5.4_
  - _Boundary: Maintainer validation_
  - _Requirements: AC-01.6, AC-04.2, AC-04.7, INV-06, INV-07_

- [x] 6.3 Validate installed rule resolution and stop behavior
  - Under a custom settings root, observe the installed rule being loaded by the applicable planning, implementation, review, and completion entry points.
  - Remove the rule in a disposable copy and capture the reported path and blocked dependent action. Include dispatch and manual implementation where available, and review. Restore the fixture between probes.
  - _Depends: 5.4_
  - _Boundary: Maintainer validation_
  - _Requirements: INV-07, AC-08.2_

- [x] 6.4 Validate run outcomes and records
  - Run conforming and violating cases, skipped and timed-out runs, and missing final tool status, generated-case count, or replay data through the installed workflow.
  - Observe `not run` for an unattempted check, `execution problem` for tool success with unknown assertion reach, and `pass` with an `unverified` verdict for confirmed reach with unknown coverage. Confirm every `pass` is limited to the cases actually exercised.
  - Capture expected and observed behavior, reduced or original counterexamples and their replay limitations, and accessible report links.
  - _Depends: 5.4, 6.1_
  - _Boundary: Maintainer validation_
  - _Requirements: REQ-06, AC-05.1, AC-05.7, AC-06.18, INV-02, INV-04, INV-05, INV-07_

- [x] 6.5 Validate property review and sensitivity
  - Capture rule-to-assertion links, oracle mismatches, coverage gaps, and rejection reasons for representative violations.
  - Exercise unavailable safe sensitivity. Observe the missing-evidence record for both acceptance-critical and supplementary work, and user escalation when the missing evidence is acceptance-critical.
  - Capture native and explicitly labeled inline review where available, with the observed property verdict and unmet conditions.
  - Evidence: [Task 6.5 validation report](validation-report.md#task-65--property-review-and-sensitivity). The fixture property remains `unverified`.
  - _Depends: 6.4_
  - _Boundary: Maintainer validation_
  - _Requirements: REQ-05, AC-05.6, AC-05.12, AC-08.1, INV-01, INV-04, INV-07, INV-08_

- [x] 6.6 Validate evaluated-input identity
  - Complete both filesystem branches in the approved behavioral scenario set: exercise the POSIX method on a qualified POSIX host surface and the NTFS holder on local NTFS. Use OpenCode surfaces where available; if another supported host surface is needed, record its integration and client separately and do not treat it as OpenCode evidence. On POSIX, check the canary, unchanged input, write-and-restore with matching hash, replacement, symlink fallback, and a missed canary attempt; on NTFS, check the sharing canary, denied input writes, and writable sibling output.
  - Confirm that uncovered inputs, failed canaries, and unsupported volumes leave the property unverified without a fallback. Include successful identity evidence when the remaining INV-04 checks also pass. If either required filesystem branch cannot be exercised in OpenCode on an approved host surface, leave the scenario set incomplete and apply the release assessment precedence above.
  - _Depends: 5.4, 6.4_
  - _Boundary: Maintainer validation_
  - _Requirements: AC-06.14, INV-04, INV-07_

- [x] 6.7 Validate failure triage
  - Exercise supported failure classifications and record the observed routing, normal review or approval, and escalation. Include a blocked acceptance-critical case with an unknown cause and no available diagnostic.
  - Capture the evidence cited for each routing decision and confirm the workflow does not make an unsupported correction.
  - _Depends: 6.4, 6.5_
  - _Boundary: Maintainer validation_
  - _Requirements: REQ-07, AC-07.1, AC-07.8, AC-07.9, AC-07.10, INV-03, INV-07_

- [x] 6.8 Validate evidence recovery and conflicting attempts
  - Exercise partial records, changed versus unrelated inputs, and seeded duplicate run IDs. Observe recovery using matching-context evidence where available and fresh runs where supporting evidence is invalid.
  - Show that a later pass leaves a prior conflicting failure unresolved without a cited disposition. Record the observed recovery or the reason the verdict remains unverified.
  - _Depends: 6.6, 6.7_
  - _Boundary: Maintainer validation_
  - _Requirements: AC-06.18, AC-07.11, INV-04, INV-06, INV-07_

- [x] 6.9 Validate task and feature completion
  - Exercise all three task blocks, a successful completion, and user non-waiver, including review-off behavior. Observe the task checkbox and existing verification result.
  - Exercise the feature gate and read-only standalone validation; capture the reported evidence or missing references and the corresponding result.
  - _Depends: 6.5, 6.6, 6.7, 6.8_
  - _Boundary: Maintainer validation_
  - _Requirements: AC-04.8, AC-04.9, AC-04.10, AC-06.18, INV-04, INV-07, INV-08_

- [x] 6.10 Assess completed validation and scope conformance claims
  - Record the revision, installed rule and skills, surface, configuration, review route, and observed outcomes. For each claim, map every applicable criterion to runtime evidence on that integration and surface; justify inapplicability.
  - Require successful delivery and the complete approved behavioral scenario set on OpenCode Skills before release, including independent and inline review where available, under AC-08.3. Withhold an OpenCode conformance claim without sufficient runtime evidence under AC-08.6. Other profiles are out of scope.
  - Rerun affected checks after revalidation triggers and record the release assessment against the current evidence.
  - _Depends: 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9_
  - _Boundary: Maintainer validation_
  - _Requirements: REQ-08, AC-08.1, AC-08.2, AC-08.3, AC-08.4, AC-08.5, AC-08.6, INV-07_

## Implementation Notes

- Task 1.1 completed with Node.js `v24.23.0`, npm `11.21.3` (user-local portable runtime; official archive SHA-256 verified): `npm.cmd ci` passed (44 packages); `npm.cmd test` passed (41 files, 246 tests); `npm.cmd run build`, `node dist/cli.js --help`, and disposable `opencode-skills` installation passed (55/55 files written). Independent review reran tests, build, CLI help, and a fresh disposable install and approved the result. `npm ci` reported 8 audit vulnerabilities (1 moderate, 6 high, 1 critical) and an `esbuild@0.27.2` install-script approval warning; neither blocked this baseline. The earlier Node.js `v26.13.1` results are supplemental and recorded separately; they do not substitute for the CI Node 24 baseline.
