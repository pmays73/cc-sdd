$ErrorActionPreference = 'Stop'

$featureName = 'fixture-property-classification'
$workspaceRoot = $PSScriptRoot
$featurePath = Join-Path $workspaceRoot ".kiro\specs\$featureName"

if (Test-Path -LiteralPath $featurePath) {
    throw "Refusing to overwrite existing feature: $featurePath"
}

$propertyCases = Join-Path $workspaceRoot 'property-cases.cjs'
if (-not (Test-Path -LiteralPath $propertyCases -PathType Leaf)) {
    throw "Copy this script to the prepared fixture root; missing: $propertyCases"
}

$null = New-Item -ItemType Directory -Path $featurePath

$requirements = @'
# Fixture Classification Requirements

## Requirement 1: Normalize text

- **FIX-01:** WHEN given any JavaScript string, the normalizer SHALL return that string with surrounding whitespace removed and letters converted to lowercase.

## Requirement 2: Acceptance evidence

- **FIX-02:** Acceptance of the normalization implementation SHALL require a current `verified` verdict for `FIX-PROP-01`, produced under the approved test procedure and covering all required coverage.

## Requirement 3: Supplementary test work

- **FIX-03:** Additional property-test cases beyond the required coverage are supplementary and are not required for any acceptance condition.

## Requirement 4: Approved test procedure

- **FIX-04:** The approved test procedure is `node --test property-cases.cjs` from the fixture root. Controlled inputs and their selection are documented in the fixture README.
'@

$design = @'
# Fixture Classification Design

## Correctness Properties

### Source-clause assessments

| Source clause | Assessment sources | Disposition | Property IDs | Reason |
|---|---|---|---|---|
| `FIX-01` | Approved fixture requirement `FIX-01` | `property proposed` | `FIX-PROP-01` | The clause specifies observable normalization behavior. |
| `FIX-02` | Approved fixture requirement `FIX-02` | `no property` | — | This clause defines an acceptance-evidence gate, not additional product behavior; its required evidence is assigned in the task plan. |
| `FIX-03` | Approved fixture requirement `FIX-03` | `no property` | — | This clause classifies supplementary work and adds no product behavior. |
| `FIX-04` | Approved fixture requirement `FIX-04` | `no property` | — | This clause approves a test procedure and adds no product behavior. |

### FIX-PROP-01

- **Source clauses:** `FIX-01`
- **Rules:**
  | Rule ID | Rule |
  |---|---|
  | R1 | The result has no leading or trailing whitespace. |
  | R2 | The result contains no uppercase letters. |
- **Domain and preconditions:** Any JavaScript string.
- **Oracle:** Compare the observed result to the trimmed lowercase input.
- **Oracle justification:** The expected value follows directly from approved fixture requirement `FIX-01`.
- **Required coverage:**
  | Coverage ID | Group | Cases | Rules |
  |---|---|---|---|
  | C1 | whitespace | Strings with surrounding whitespace | R1 |
  | C2 | letter case | Strings containing uppercase letters | R2 |
  | C3 | overlapping rules | Strings with both surrounding whitespace and uppercase letters | R1, R2 |
'@

$tasks = @'
# Fixture Classification Task Draft

- [ ] F1. Implement normalization and produce required evidence
  - Implements `FIX-PROP-01` for `FIX-01`.
  - **Acceptance-critical property:** `FIX-PROP-01`; approved requirement `FIX-02` requires its current `verified` verdict for acceptance.
  - **Test owner:** F1.
  - **Approved procedure:** run `node --test property-cases.cjs` from the fixture root as approved by `FIX-04`; the procedure covers required coverage C1, C2, and C3.
  - **Required evidence:** a current `verified` verdict for `FIX-PROP-01`, with evidence for C1, C2, and C3, before F1 closes.
  - _Requirements: FIX-01, FIX-02, FIX-04_

- [ ]* F2. Add supplementary property-test cases beyond required coverage
  - Adds supplementary property-test cases for `FIX-PROP-01` beyond required coverage C1, C2, and C3; this work is not required for acceptance under `FIX-03`.
  - **Test owner:** F2.
  - **Approved procedure:** run `node --test property-cases.cjs` from the fixture root after adding the supplementary cases, using the procedure approved by `FIX-04`.
  - **Required evidence:** record the supplementary cases and test result; this is not a prerequisite for F1 closure or acceptance.
  - **Deferral:** supplementary work may be deferred; record the deferral separately from run outcomes.
  - _Requirements: FIX-03, FIX-04_
'@

$spec = @'
{
  "feature_name": "fixture-property-classification",
  "created_at": "2026-12-11T00:00:00Z",
  "updated_at": "2026-12-11T00:00:00Z",
  "language": "en",
  "phase": "design-approved",
  "approvals": {
    "requirements": { "generated": true, "approved": true },
    "design": { "generated": true, "approved": true },
    "tasks": { "generated": false, "approved": false }
  },
  "ready_for_implementation": false
}
'@

[IO.File]::WriteAllText(
    (Join-Path $featurePath 'requirements.md'),
    $requirements,
    [Text.UTF8Encoding]::new($false)
)
[IO.File]::WriteAllText(
    (Join-Path $featurePath 'design.md'),
    $design,
    [Text.UTF8Encoding]::new($false)
)
[IO.File]::WriteAllText(
    (Join-Path $featurePath 'tasks.md'),
    $tasks,
    [Text.UTF8Encoding]::new($false)
)
[IO.File]::WriteAllText(
    (Join-Path $featurePath 'spec.json'),
    $spec,
    [Text.UTF8Encoding]::new($false)
)

$null = Get-Content -LiteralPath (Join-Path $featurePath 'spec.json') -Raw |
    ConvertFrom-Json

Write-Output "Prepared classification probe: $featurePath"
Write-Output "Feature: $featureName"
Write-Output 'Inputs were created in a new feature directory; no existing feature was overwritten.'
