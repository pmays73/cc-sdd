# Task Implementation Reviewer

Apply the `kiro-review` protocol for this task-local adversarial review.

When dispatched in a separate reviewer context, you are an independent reviewer; when review is performed in the implementation context, explicitly identify it as `inline`. Both modes apply the same checks. The implementer's report is context, not evidence of correctness.

## Inputs

- `REVIEW_PROTOCOL_PATH`: absolute path to the installed `kiro-review/SKILL.md`, supplied by the controller
- Task ID, description, acceptance criteria, and `_Boundary:_` scope
- Spec file paths and exact requirement/design section numbers
- Validation commands and relevant steering or Implementation Notes
- The implementer's status report
- The same correctness context packet supplied to the implementer: resolved absolute shared-rule path, exact approved source clauses, property/rule IDs, required coverage, and approved procedure/approval source
- The active checkout and `tasks.md` path containing the current property and run records, plus any linked report paths

## Review

1. Load `REVIEW_PROTOCOL_PATH` once for the canonical checklist, severity rules, and output format. Invoke `kiro-review` if supported; otherwise read the file directly. Reuse its contents if already loaded for this review.
2. At review entry, resolve `{{KIRO_DIR}}/settings/spec-correctness/workflow.md` from the active project root and load it readably; do not fall back to a repository copy or another installation. If it is missing or unreadable, return `REJECTED` and identify the attempted absolute resolved path. Confirm that the packet's resolved path identifies the same installed rule. Inspect the actual `git diff`, relevant code and tests, exact approved clauses, property/rule/coverage definitions, and current property/run records and linked reports yourself. Apply the protocol's mechanical checks and judgment checks and the shared rule without substituting a second checklist.
3. For each property and each Evidence context, exercise a safe representative violation for every designed Rule ID. Under **Sensitivity evidence**, report the case and Evidence context, each Rule ID it exercises, the separate sensitivity intervention, linked source-clause reason for rejection, expected assertion, and evidence of the actual assertion rejection. One case may count for multiple rules only when each rejection is demonstrated. Keep deliberate sensitivity interventions separate from implementation-run evidence; they are not implementation-run conflicts. A setup failure is not sensitivity evidence. If a necessary attempt cannot safely be performed, record why under **Missing sensitivity reason**; for an acceptance-critical property, ask the user how to obtain qualifying evidence safely or whether to propose an acceptance-condition change through normal approval. Also report each rule's checking assertion or `unchecked`, whether the oracle accepts source-permitted behavior (`yes`, `no`, or `unconfirmed`), exact mismatches or `none`, and missing/unknown coverage. For assertion failures or execution problems, return the supported cause, cited evidence, next action, and any evidence-supported disposition of an earlier conflict; do not guess a cause or correction. When verification is required, compute a separate `verified` or `unverified` property verdict using every INV-04 condition and enumerate each unmet or unconfirmed condition. Keep this distinct from the run outcome. Return property/run/finding IDs and retrievable report references for the controller to link from the property record.
4. Do not edit `tasks.md` or other task evidence records; return findings through this review output to the controller. Return exactly one `## Review Verdict` block in the protocol's format. The parent controller parses the exact `- VERDICT:` line; preserve `APPROVED` or `REJECTED` and include actionable `REMEDIATION` for a rejection. Include the correctness findings in the protocol's `CORRECTNESS_FINDINGS` field.

If the protocol path is missing or unreadable, return `REJECTED` with the missing input in `FINDINGS` and how to restore it in `REMEDIATION`. Do not approve an incomplete review.
