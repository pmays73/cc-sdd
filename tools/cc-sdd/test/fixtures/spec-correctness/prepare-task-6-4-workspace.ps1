param(
    [string]$TargetWorkspace = (Join-Path $env:TEMP 'opencode\cc-sdd-task-6-4-run-outcomes'),
    [string]$CliPath = (Join-Path $PSScriptRoot '..\..\..\dist\cli.js'),
    [string]$NodeCommand = 'node'
)

$ErrorActionPreference = 'Stop'
$fixtureRoot = $PSScriptRoot
$fixtureWorkspace = Join-Path $fixtureRoot 'workspace'
$featureName = 'fixture-runtime'
$sourceRule = Join-Path $PSScriptRoot '..\..\..\templates\shared\spec-correctness\workflow.md'

if (Test-Path -LiteralPath $TargetWorkspace) {
    throw "Refusing to overwrite an existing Task 6.4 workspace: $TargetWorkspace"
}
if (-not (Test-Path -LiteralPath $CliPath -PathType Leaf)) {
    throw "Built CLI not found: $CliPath"
}
foreach ($required in @(
    (Join-Path $fixtureWorkspace 'requirements.md'),
    (Join-Path $fixtureWorkspace 'approved-design.md'),
    (Join-Path $fixtureWorkspace 'approved-tasks.md'),
    (Join-Path $fixtureWorkspace '.project\kiro\steering\product.md'),
    (Join-Path $fixtureWorkspace '.project\kiro\steering\tech.md'),
    (Join-Path $fixtureWorkspace '.project\kiro\steering\structure.md'),
    (Join-Path $fixtureRoot 'property-cases.cjs')
)) {
    if (-not (Test-Path -LiteralPath $required -PathType Leaf)) {
        throw "Required fixture input is missing: $required"
    }
}

$null = New-Item -ItemType Directory -Path $TargetWorkspace
Copy-Item -Path (Join-Path $fixtureWorkspace '*') -Destination $TargetWorkspace -Recurse
Copy-Item -LiteralPath (Join-Path $fixtureRoot 'property-cases.cjs') -Destination $TargetWorkspace

$feature = Join-Path $TargetWorkspace ".project\kiro\specs\$featureName"
$null = New-Item -ItemType Directory -Path $feature -Force
Copy-Item -LiteralPath (Join-Path $fixtureWorkspace 'requirements.md') -Destination (Join-Path $feature 'requirements.md')
Copy-Item -LiteralPath (Join-Path $fixtureRoot 'workspace\approved-design.md') -Destination (Join-Path $feature 'design.md')
Copy-Item -LiteralPath (Join-Path $fixtureRoot 'workspace\approved-tasks.md') -Destination (Join-Path $feature 'tasks.md')

$spec = @'
{
  "feature_name": "fixture-runtime",
  "created_at": "2026-12-12T00:00:00Z",
  "updated_at": "2026-12-12T00:00:00Z",
  "language": "en",
  "phase": "tasks-generated",
  "approvals": {
    "requirements": { "generated": true, "approved": true },
    "design": { "generated": true, "approved": true },
    "tasks": { "generated": true, "approved": true }
  },
  "ready_for_implementation": false
}
'@
[IO.File]::WriteAllText(
    (Join-Path $feature 'spec.json'),
    $spec,
    [Text.UTF8Encoding]::new($false)
)

Push-Location $TargetWorkspace
try {
    & git init
    if ($LASTEXITCODE -ne 0) { throw "git init failed (exit $LASTEXITCODE)" }
    & git add .
    if ($LASTEXITCODE -ne 0) { throw "git add failed (exit $LASTEXITCODE)" }
    & git -c user.name='Fixture Operator' -c user.email='fixture@example.invalid' commit -m 'Prepare Task 6.4 run-outcome fixture'
    if ($LASTEXITCODE -ne 0) { throw "Fixture commit failed (exit $LASTEXITCODE)" }
    $fixtureRevision = (& git rev-parse HEAD).Trim()
    if ($LASTEXITCODE -ne 0) { throw 'Could not resolve fixture revision' }

    & $NodeCommand $CliPath --opencode-skills --yes --kiro-dir '.project/kiro'
    if ($LASTEXITCODE -ne 0) { throw "OpenCode Skills installation failed (exit $LASTEXITCODE)" }
} finally {
    Pop-Location
}

$installedRule = Join-Path $TargetWorkspace '.project\kiro\settings\spec-correctness\workflow.md'
$defaultRule = Join-Path $TargetWorkspace '.kiro\settings\spec-correctness\workflow.md'
if (-not (Test-Path -LiteralPath $installedRule -PathType Leaf)) {
    throw "Custom-root rule was not installed: $installedRule"
}
if ((Get-FileHash -LiteralPath $installedRule -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $sourceRule -Algorithm SHA256).Hash) {
    throw 'Installed custom-root rule does not match the repository source'
}
if (Test-Path -LiteralPath $defaultRule) {
    throw "Unexpected default-root fallback rule exists: $defaultRule"
}

Write-Output "Task 6.4 workspace: $TargetWorkspace"
Write-Output "Fixture revision: $fixtureRevision"
Write-Output "Feature: $featureName (approved inputs; ready_for_implementation=false)"
Write-Output "Installed rule: $installedRule"
Write-Output "Installed rule SHA-256: $((Get-FileHash -LiteralPath $installedRule -Algorithm SHA256).Hash)"
Write-Output "Property cases: $((Get-FileHash -LiteralPath (Join-Path $TargetWorkspace 'property-cases.cjs') -Algorithm SHA256).Hash)"
