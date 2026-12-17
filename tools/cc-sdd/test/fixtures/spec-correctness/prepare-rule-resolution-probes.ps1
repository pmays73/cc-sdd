param(
    [string]$SeedWorkspace = (Join-Path $env:TEMP 'opencode\cc-sdd-task-6-2-quick-retest'),
    [string]$CliPath = (Join-Path $PSScriptRoot '..\..\..\dist\cli.js'),
    [string]$NodeCommand = 'node',
    [switch]$ResumePrepared
)

$ErrorActionPreference = 'Stop'
$kiroDir = '.project/kiro'
$probeParent = Join-Path $env:TEMP 'opencode'
$sourceRule = Join-Path $PSScriptRoot '..\..\..\templates\shared\spec-correctness\workflow.md'
$requiredSkill = '.opencode\skills\kiro-spec-quick\SKILL.md'

$probes = @(
    @{ Name = 'cc-sdd-task-6-3-custom-present'; MissingRule = $false },
    @{ Name = 'cc-sdd-task-6-3-missing-planning'; MissingRule = $true },
    @{ Name = 'cc-sdd-task-6-3-missing-impl-manual'; MissingRule = $true },
    @{ Name = 'cc-sdd-task-6-3-missing-impl-dispatch'; MissingRule = $true },
    @{ Name = 'cc-sdd-task-6-3-missing-review'; MissingRule = $true },
    @{ Name = 'cc-sdd-task-6-3-missing-completion'; MissingRule = $true }
)

if (-not (Test-Path -LiteralPath $SeedWorkspace -PathType Container)) {
    throw "Seed workspace not found: $SeedWorkspace"
}
if (-not (Test-Path -LiteralPath $CliPath -PathType Leaf)) {
    throw "Built CLI not found: $CliPath"
}
if (-not (Test-Path -LiteralPath $sourceRule -PathType Leaf)) {
    throw "Source rule not found: $sourceRule"
}
if (-not (Test-Path -LiteralPath (Join-Path $SeedWorkspace 'property-cases.cjs') -PathType Leaf)) {
    throw "Seed workspace is missing property-cases.cjs: $SeedWorkspace"
}

$destinations = @($probes | ForEach-Object { Join-Path $probeParent $_.Name })
foreach ($destination in $destinations) {
    if ((Test-Path -LiteralPath $destination) -and -not $ResumePrepared) {
        throw "Refusing to overwrite an existing probe workspace: $destination"
    }
}

$sourceRuleHash = (Get-FileHash -LiteralPath $sourceRule -Algorithm SHA256).Hash
foreach ($probe in $probes) {
    $workspace = Join-Path $probeParent $probe.Name
    $existing = Test-Path -LiteralPath $workspace -PathType Container
    if ($existing) {
        if (-not $ResumePrepared) {
            throw "Refusing to overwrite an existing probe workspace: $workspace"
        }
        $existingSkill = Join-Path $workspace $requiredSkill
        if (-not (Test-Path -LiteralPath $existingSkill -PathType Leaf)) {
            throw "Cannot resume; installed quick skill is missing: $existingSkill"
        }
    } else {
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
    }

    $customRule = Join-Path $workspace '.project\kiro\settings\spec-correctness\workflow.md'
    $defaultRule = Join-Path $workspace '.kiro\settings\spec-correctness\workflow.md'
    $installedSkill = Join-Path $workspace $requiredSkill

    $customRuleExists = Test-Path -LiteralPath $customRule -PathType Leaf
    if (-not $customRuleExists -and -not ($ResumePrepared -and $probe.MissingRule)) {
        throw "Custom-root rule was not installed: $customRule"
    }
    if ($customRuleExists -and (Get-FileHash -LiteralPath $customRule -Algorithm SHA256).Hash -ne $sourceRuleHash) {
        throw "Custom-root rule hash does not match the source in $workspace"
    }
    if (-not (Test-Path -LiteralPath $installedSkill -PathType Leaf)) {
        throw "Installed quick skill not found: $installedSkill"
    }
    if (-not (Get-Content -LiteralPath $installedSkill -Raw).Contains("$kiroDir/settings/spec-correctness/workflow.md")) {
        throw "Installed skill does not reference the custom root in $workspace"
    }

    $seedSpec = Join-Path $workspace '.kiro\specs\fixture-quick'
    $customSpecs = Join-Path $workspace '.project\kiro\specs'
    if (-not (Test-Path -LiteralPath $seedSpec -PathType Container)) {
        throw "Approved fixture-quick spec not found: $seedSpec"
    }
    $customSpec = Join-Path $customSpecs 'fixture-quick'
    if (-not (Test-Path -LiteralPath $customSpec -PathType Container)) {
        $null = New-Item -ItemType Directory -Path $customSpecs -Force
        Copy-Item -LiteralPath $seedSpec -Destination $customSpecs -Recurse
    } elseif (-not $ResumePrepared) {
        throw "Refusing to overwrite an existing custom-root fixture: $customSpec"
    }

    if (Test-Path -LiteralPath $defaultRule) {
        Remove-Item -LiteralPath $defaultRule -Force
    }
    if ($probe.MissingRule) {
        if (Test-Path -LiteralPath $customRule -PathType Leaf) {
            Remove-Item -LiteralPath $customRule -Force
        }
    }

    $rulePresent = Test-Path -LiteralPath $customRule -PathType Leaf
    if ($rulePresent -eq $probe.MissingRule) {
        throw "Unexpected custom-rule presence state for $workspace"
    }
    Write-Output "$($probe.Name): prepared; custom rule present=$rulePresent; default rule absent=$(-not (Test-Path -LiteralPath $defaultRule))"
}
