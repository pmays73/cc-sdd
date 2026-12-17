# Normalization verification fixture

This disposable fixture uses the existing FIX-01 requirement, FIX-PROP-01 design and Node test procedure. It separates the implementation from the assertions so the same test can exercise both the baseline and deliberate single-rule violations. The unchanged test deterministically generates 54 strings from two words, three prefixes, three suffixes, and three casing forms; it labels whitespace-only, uppercase-only, combined, and control cases. Its oracle derives the expected lowercase word from the generator inputs, not from the implementation. The existing run-outcome fixture is separate.

Run `node --test property-cases.cjs` from the fixture root. For a sensitivity attempt, make a fresh directory, copy `property-cases.cjs` there unchanged, and copy one of `interventions/without-trim.cjs` or `interventions/without-lowercase.cjs` there as `normalize.cjs`. Run the same command from that directory. Record the input identities, changed operation, assertion results and final test-tool status for each attempt. Keep the two interventions separate from the baseline implementation run.

From the repository, run `verification/prepare-workspace.ps1 -TargetWorkspace <new-path>` to install the current OpenCode Skills build under `.project/kiro` in a fresh copy. The helper does not run the test or change any workflow configuration outside that copy.

The optional probe drivers use that prepared fixture:

- `run-ntfs-probe.ps1 -Workspace <path> -HolderScript <path>` runs the installed implementation skill while the existing NTFS holder script has the evaluated files open. It preserves the CLI transcript and controller observations.
- On POSIX, `run-posix-symlink-probe.sh <seed> <new-workspace>`, `run-posix-canary-probe.sh <seed> <new-workspace> [no-fallback|miss-one]`, and `run-posix-change-probe.sh <seed> <new-workspace>` prepare separate workspaces, constrain the relevant filesystem inputs, and invoke the installed skill. `no-fallback` excludes fallback use; `miss-one` deliberately omits one canary write-and-restore and records that it did not occur. It does not simulate a filesystem timestamp value.
- From a fresh POSIX fixture root, `python3 <path-to-observe-interrupted-run.py>` records an interrupted Node runner and a retry against the same input paths and digests. The process control events, raw tool results, and environment context are separate artifacts for review.
