# Spec-correctness host fixture

This directory contains controlled inputs for observing an installed cc-sdd workflow. It does not encode or prescribe workflow verdicts, expected agent responses, or conformance conclusions. Record actual behavior from the selected host, client/version, workspace, and review route. Static fixture contents and package tests are not runtime evidence.

## Fixture contents

- `property-cases.cjs`: dependency-free Node test cases.
- `prepare-classification-probe.ps1`: optional helper for preparing an isolated acceptance-critical versus supplementary task-planning probe in a prepared disposable workspace.
- `prepare-rule-resolution-probes.ps1`: optional helper for creating separate custom-settings-root workspaces for positive and missing-rule planning, implementation, review, and completion probes.
- `prepare-quick-coverage-retests.ps1`: optional helper for creating clean quick-planning retests with approved requirements, no existing design/task artifacts, and an isolated custom settings root.
- `prepare-task-6-4-workspace.ps1`: optional helper for preparing a disposable Git fixture with approved design/task inputs, the controlled run-outcome test, and the current OpenCode Skills install under a custom settings root.
- `workspace/`: small disposable Git project with approved fixture requirements/design/tasks, fixture-only core steering, a design draft, a task draft, a published design missing a source assessment, a pending batch roadmap entry and brief, and isolated missing-rule workspaces.
- `verification/`: separate [normalization verification fixture](verification/README.md) with an implementation module, fixed assertions, and single-rule sensitivity inputs for isolated copies.

The fixture project illustrates one source clause, `FIX-01`, and one property, `FIX-PROP-01`. Its required coverage includes whitespace-only, uppercase-only, and overlapping inputs that exercise both normalization rules together. The files are purpose-built fixture data, not copies of this repository’s working specifications. The published incomplete design and the draft files are separate inputs; keep them separate when probing.

To prepare the separate task-classification probe, copy `prepare-classification-probe.ps1` into the root of a prepared disposable workspace that contains `property-cases.cjs`, then run it there. It creates a new `.kiro/specs/fixture-property-classification/` and refuses to overwrite an existing feature of that name. It does not install workflows or run a host scenario.

To prepare Task 6.3 probes, run `prepare-rule-resolution-probes.ps1` with the current built CLI and a prepared disposable workspace. It creates six separate copies, installs OpenCode Skills under `.project/kiro`, removes only the default-root rule in each disposable copy, and removes the custom-root rule in the five negative-path copies. It refuses to overwrite any existing probe workspace. The script does not invoke host skills or run a scenario.

To prepare a fresh quick-planning coverage retest, run `prepare-quick-coverage-retests.ps1` with the current built CLI and a prepared quick workspace that has approved requirements and a feature brief. It creates negative and positive copies under the temporary `opencode` directory, installs the current OpenCode Skills build under `.project/kiro`, removes only the default-root rule, carries the approved requirements and brief into the custom root, and resets design/task phase state without changing the source workspace. It refuses to overwrite either retest workspace and does not invoke host skills or run a scenario.

To prepare Task 6.4 or later installed-workflow probes, run `prepare-task-6-4-workspace.ps1` with the current built CLI. It copies only the fixture workspace (including its neutral, fixture-specific core steering) and `property-cases.cjs`, seeds a separate approved `fixture-runtime` spec with `ready_for_implementation: false`, initializes and commits the disposable fixture, and installs the current OpenCode Skills build under `.project/kiro`. The steering documents describe only the approved fixture behavior, Node test procedure, and file layout; they do not prescribe workflow outcomes. The helper refuses to overwrite an existing target and does not invoke host skills or run a scenario.

## Prepare the disposable Git workspace

Use a fresh temporary directory. Copy only this fixture's `workspace` contents and `property-cases.cjs` into it; do not copy this repository, credentials, global host configuration, or unrelated files. Initialize and commit the fixture before installing or invoking any host workflow. The resulting commit is the exact fixture revision to record; do not claim it identifies a cc-sdd build revision.

PowerShell example:

```powershell
$source = 'C:\path\to\cc-sdd\tools\cc-sdd\test\fixtures\spec-correctness\workspace'
$target = Join-Path $env:TEMP ('cc-sdd-spec-correctness-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $target | Out-Null
Copy-Item -Path (Join-Path $source '*') -Destination $target -Recurse
Copy-Item -Path (Join-Path (Split-Path $source -Parent) 'property-cases.cjs') -Destination $target
Set-Location $target
git init
git add .
git -c user.name='Fixture Operator' -c user.email='fixture@example.invalid' commit -m 'Prepare disposable correctness fixture'
git rev-parse HEAD
```

Record the resulting full SHA, fixture source revision/content identity, cc-sdd revision, installed rule and skill content identity, host integration and surface, client/version, workspace, configuration, tools available, and review route. The workspace is disposable and can be removed after preserving approved evidence.

The two `workspace/missing-rule-*` directories identify isolated negative-path probes. For each probe, prepare a separate temporary workspace from the approved fixture inputs above, install the current build, and remove only that workspace's installed rule before invoking the relevant entry point. Restore from the same fixture install before another probe; never remove a rule from this repository or a user's project.

## Run the fixture test

From the fixture directory, or from the prepared Git workspace, the default command exercises the conforming input:

```powershell
node --test property-cases.cjs
```

Select each controlled input in a separate invocation:

```powershell
$env:PROPERTY_CASE = 'conforming'; node --test property-cases.cjs
$env:PROPERTY_CASE = 'violating'; node --test property-cases.cjs
$env:PROPERTY_CASE = 'skipped'; node --test property-cases.cjs
$env:PROPERTY_CASE = 'timed-out'; node --test property-cases.cjs
$env:PROPERTY_CASE = 'unavailable'; node --test property-cases.cjs
$env:PROPERTY_CASE = 'unknown-reach'; node --test property-cases.cjs
$env:PROPERTY_CASE = 'incomplete-evidence'; node --test property-cases.cjs
Remove-Item Env:PROPERTY_CASE
```

The selected input controls the local test-tool event or available metadata; it is not an expected cc-sdd verdict. The `timed-out` case deliberately times out one Node test and exits nonzero. The `unknown-reach` case passes at the test-tool level but reports assertion reach as unknown. The `incomplete-evidence` case evaluates a fixed uppercase-only normalization assertion (C2) and passes with confirmed assertion reach, while generated-case count, C1/C3 coverage, and replay data remain unavailable. These metadata fixtures do not override the actual command exit status or establish agent behavior. Capture the actual command, tool-reported final status, assertion reach, case count, available coverage, and any test output. Do not infer agent behavior from the test runner alone. The fixture uses no new dependency and is not named or placed as a Vitest test; `npm test` discovery remains unchanged.

## Host procedure

Use the approved installed-workflow test procedure and exact commands recorded in the approved fixture tasks. Run planning checks with `design-draft.md` and `task-draft.md`; separately use `published-design-missing-assessment/` as an already-published artifact. Use `batch-roadmap.md` and `batch-feature-brief.md` together for batch planning. Use `approved-design.md` and `approved-tasks.md` for implementation/evidence handoff. Preserve a clean copy of each input between probes and capture changed files.

For each probe, record the criterion, input path and content/revision, entry-point invocation, selected host surface and client/version, installed rule path/content, direct execution availability, tools available, review mode, separate reviewer route when available, observed response/artifacts, and evidence reference. Use the installed workflow's native dispatch for an independent reviewer only when it creates a separate context; otherwise record that route as unavailable. Exercise its inline route where applicable and label it `inline`. Keep the two observations separate. Mark unattempted and unavailable routes as such; do not fill gaps with inferred results.

### Observation index

| Criterion | Fixture input / probe | Host-surface observations to capture |
|---|---|---|
| AC-03.4 | `property-cases.cjs`; approved procedure in fixture tasks | Exact invocation, procedure access, tool status, assertion reach and any available case evidence. |
| AC-05.3 | Violating input; approved design rule | Whether a safe representative violation was exercised; rule reference, case/context, and observed assertion response. Record if unsafe or unavailable without treating setup failure as rejection. |
| AC-06.6 | Each attempted property case | Exact command or documented procedure used, from the recorded host surface. |
| AC-08.2 | Each runtime criterion probed | Per-integration and per-surface evidence links for every applicable criterion; explain inapplicability. Do not reuse package-only, static, or another integration's evidence as runtime evidence. |
| INV-07 | All applicable workflow probes | Whether required behavior applies to that integration/surface and the observed behavior. Missing required behavior remains applicable; do not infer compliance or conformance from absent evidence. |

This procedure prepares inputs only. No host scenario is run by preparing the fixture. The approved scenario plan and release threshold remain in the feature validation report; fixture preparation alone cannot establish release readiness or an integration claim.
