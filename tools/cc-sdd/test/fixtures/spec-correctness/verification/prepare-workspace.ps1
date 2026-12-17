param(
    [Parameter(Mandatory = $true)][string]$TargetWorkspace,
    [string]$CliPath
)

$ErrorActionPreference = 'Stop'
if (-not $CliPath) {
    $CliPath = Join-Path $PSScriptRoot '../../../../dist/cli.js'
}
$CliPath = (Resolve-Path -LiteralPath $CliPath).Path
$source = Join-Path $PSScriptRoot '../workspace'
$target = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($TargetWorkspace)
$specRoot = Join-Path $target '.project/kiro/specs/fixture-verification'
$steering = Join-Path $target '.project/kiro/steering'
if (Test-Path -LiteralPath $target) {
    throw "Refusing to overwrite an existing workspace: $target"
}

$null = New-Item -ItemType Directory -Path $specRoot, $steering
foreach ($file in 'README.md', 'normalize.cjs', 'property-cases.cjs', 'interventions') {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination $target -Recurse
}
Copy-Item -LiteralPath (Join-Path $source 'approved-design.md') -Destination (Join-Path $specRoot 'design.md')
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'tasks.md') -Destination $specRoot
# Keep the approved behavior; point the procedure at the new fixture's documented inputs.
$requirements = Get-Content -LiteralPath (Join-Path $source 'requirements.md') -Raw
$requirements = $requirements.Replace(', with controlled cases selected by `PROPERTY_CASE` as documented in the fixture README', '')
$utf8 = [Text.UTF8Encoding]::new($false)
[IO.File]::WriteAllText((Join-Path $specRoot 'requirements.md'), $requirements, $utf8)

Copy-Item -LiteralPath (Join-Path $source '.project/kiro/steering/product.md') -Destination $steering
[IO.File]::WriteAllText((Join-Path $steering 'tech.md'), @'
# Technology

The fixture uses Node.js, CommonJS, and the built-in Node test runner. Run `node --test property-cases.cjs` from the fixture root.
'@, $utf8)
[IO.File]::WriteAllText((Join-Path $steering 'structure.md'), @'
# Structure

`normalize.cjs` implements normalization. `property-cases.cjs` tests it. `interventions/` contains separate normalization inputs for disposable sensitivity runs. The active spec lives at `.project/kiro/specs/fixture-verification/`.
'@, $utf8)
$now = [DateTime]::UtcNow.ToString('o')
$spec = [ordered]@{
    feature_name = 'fixture-verification'
    created_at = $now
    updated_at = $now
    language = 'en'
    phase = 'tasks-generated'
    approvals = @{
        requirements = @{ generated = $true; approved = $true }
        design = @{ generated = $true; approved = $true }
        tasks = @{ generated = $true; approved = $true }
    }
    ready_for_implementation = $false
}
[IO.File]::WriteAllText((Join-Path $specRoot 'spec.json'), ($spec | ConvertTo-Json -Depth 4), $utf8)

Push-Location $target
try {
    # exFAT does not report ownership. Trust only the new fixture for these Git calls.
    $safeDirectory = 'safe.directory=' + $target.Replace('\', '/')
    git init
    if ($LASTEXITCODE -ne 0) { throw 'Fixture git init failed' }
    git -c $safeDirectory add -- .project README.md normalize.cjs property-cases.cjs interventions
    if ($LASTEXITCODE -ne 0) { throw 'Fixture git add failed' }
    git -c $safeDirectory -c user.name='Fixture Operator' -c user.email='fixture@example.invalid' commit -m 'Prepare normalization verification fixture'
    if ($LASTEXITCODE -ne 0) { throw 'Fixture commit failed' }
    node $CliPath --opencode-skills --yes --kiro-dir '.project/kiro'
    if ($LASTEXITCODE -ne 0) { throw 'OpenCode Skills installation failed' }
    git -c $safeDirectory rev-parse HEAD
    if ($LASTEXITCODE -ne 0) { throw 'Could not resolve the fixture revision' }
} finally {
    Pop-Location
}
