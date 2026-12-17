param(
    [string]$SeedWorkspace = (Join-Path $env:TEMP 'opencode\cc-sdd-task-6-2-quick-retest'),
    [string]$CliPath = (Join-Path $PSScriptRoot '..\..\..\dist\cli.js'),
    [string]$NodeCommand = 'node'
)

$ErrorActionPreference = 'Stop'
$kiroDir = '.project/kiro'
$probeParent = Join-Path $env:TEMP 'opencode'
$sourceRule = Join-Path $PSScriptRoot '..\..\..\templates\shared\spec-correctness\workflow.md'
$featureName = 'fixture-quick'

$probeNames = @(
    'cc-sdd-quick-coverage-negative-retest',
    'cc-sdd-quick-coverage-positive-retest'
)

if (-not (Test-Path -LiteralPath $SeedWorkspace -PathType Container)) {
    throw "Seed workspace not found: $SeedWorkspace"
}
if (-not (Test-Path -LiteralPath $CliPath -PathType Leaf)) {
    throw "Built CLI not found: $CliPath"
}
if (-not (Test-Path -LiteralPath (Join-Path $SeedWorkspace ".kiro\specs\$featureName\requirements.md") -PathType Leaf)) {
    throw "Seed is missing approved $featureName requirements"
}
if (-not (Test-Path -LiteralPath (Join-Path $SeedWorkspace ".kiro\specs\$featureName\brief.md") -PathType Leaf)) {
    throw "Seed is missing $featureName brief"
}

$destinations = @($probeNames | ForEach-Object { Join-Path $probeParent $_ })
foreach ($destination in $destinations) {
    if (Test-Path -LiteralPath $destination) {
        throw "Refusing to overwrite an existing probe workspace: $destination"
    }
}

$sourceRuleHash = (Get-FileHash -LiteralPath $sourceRule -Algorithm SHA256).Hash
foreach ($probeName in $probeNames) {
    $workspace = Join-Path $probeParent $probeName
    $null = New-Item -ItemType Directory -Path $workspace

    & robocopy $SeedWorkspace $workspace /E /COPY:DAT /DCOPY:DAT /R:0 /W:0 /NFL /NDL /NJH /NJS | Out-Null
    if ($LASTEXITCODE -ge 8) {
        throw "Workspace copy failed for $workspace (robocopy $LASTEXITCODE)"
    }

    Push-Location $workspace
    try {
        & $NodeCommand $CliPath --opencode-skills --yes --kiro-dir $kiroDir
        if ($LASTEXITCODE -ne 0) {
            throw "OpenCode Skills installation failed for $workspace (exit $LASTEXITCODE)"
        }
    } finally {
        Pop-Location
    }

    $customRule = Join-Path $workspace '.project\kiro\settings\spec-correctness\workflow.md'
    $defaultRule = Join-Path $workspace '.kiro\settings\spec-correctness\workflow.md'
    if (-not (Test-Path -LiteralPath $customRule -PathType Leaf)) {
        throw "Custom-root rule was not installed: $customRule"
    }
    if ((Get-FileHash -LiteralPath $customRule -Algorithm SHA256).Hash -ne $sourceRuleHash) {
        throw "Custom-root rule hash does not match the source in $workspace"
    }
    if (Test-Path -LiteralPath $defaultRule -PathType Leaf) {
        Remove-Item -LiteralPath $defaultRule -Force
    }

    $seedFeature = Join-Path $workspace ".kiro\specs\$featureName"
    $customSpecs = Join-Path $workspace '.project\kiro\specs'
    $customFeature = Join-Path $customSpecs $featureName
    $null = New-Item -ItemType Directory -Path $customSpecs -Force
    Copy-Item -LiteralPath $seedFeature -Destination $customSpecs -Recurse

    $designPath = Join-Path $customFeature 'design.md'
    $tasksPath = Join-Path $customFeature 'tasks.md'
    $researchPath = Join-Path $customFeature 'research.md'
    foreach ($path in @($designPath, $tasksPath, $researchPath)) {
        if (Test-Path -LiteralPath $path -PathType Leaf) {
            Remove-Item -LiteralPath $path -Force
        }
    }

    $specPath = Join-Path $customFeature 'spec.json'
    $spec = Get-Content -LiteralPath $specPath -Raw | ConvertFrom-Json
    if (-not $spec.approvals.requirements.approved) {
        throw "Seed requirements are not approved in $specPath"
    }
    $spec.phase = 'requirements-generated'
    $spec.approvals.design.generated = $false
    $spec.approvals.design.approved = $false
    $spec.approvals.tasks.generated = $false
    $spec.approvals.tasks.approved = $false
    $spec.ready_for_implementation = $false
    $json = $spec | ConvertTo-Json -Depth 20
    [IO.File]::WriteAllText($specPath, $json, [Text.UTF8Encoding]::new($false))

    if (-not (Test-Path -LiteralPath (Join-Path $customFeature 'requirements.md') -PathType Leaf)) {
        throw "Approved requirements were not copied to the custom settings root: $customFeature"
    }
    if (Test-Path -LiteralPath $defaultRule) {
        throw "Default-root fallback rule remains in $workspace"
    }

    Write-Output "$probeName`: prepared with approved requirements, no design/tasks, custom rule installed, default rule absent"
}
