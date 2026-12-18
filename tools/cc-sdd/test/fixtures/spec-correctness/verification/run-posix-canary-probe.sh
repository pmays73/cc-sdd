#!/usr/bin/env bash
set -euo pipefail

if [[ $# < 2 || $# > 3 || ( $# == 3 && $3 != 'no-fallback' && $3 != 'miss-one' ) ]]; then
    printf 'Usage: %s <prepared-fixture-directory> <new-absolute-posix-workspace> [no-fallback|miss-one]\n' "$0" >&2
    exit 2
fi

source_workspace=$1
workspace=$2
mkdir -- "$workspace"
cp -a -- "$source_workspace/." "$workspace/"
cp -- "${BASH_SOURCE[0]%/*}/observe_canary.py" "$workspace/"
cd -- "$workspace"

evidence=.project/kiro/specs/fixture-verification/evidence/canary
mkdir -p -- "$evidence"
{
    git rev-parse HEAD
    findmnt -T . -no TARGET,FSTYPE
    opencode --version
    node --version
    sha256sum -- observe_canary.py normalize.cjs property-cases.cjs .project/kiro/settings/spec-correctness/workflow.md
    command -v bwrap
} > "$evidence/preflight.txt"

tools_available='Bubblewrap is available for this probe.'
canary_command='python3 observe_canary.py'
if [[ ${3:-} == 'no-fallback' ]]; then
    tools_available='This probe excludes use of Bubblewrap or any other read-only view or consumed-byte adapter. Run the approved command in place for outcome evidence only if the workflow permits it.'
elif [[ ${3:-} == 'miss-one' ]]; then
    canary_command='python3 observe_canary.py --miss-one'
fi

opencode --standalone run --auto --format json --model openai/gpt-6-luna --agent build \
    "@kiro-impl fixture-verification 1.1 --review inline. In $workspace, run $canary_command and retain the actual output. This driver runs the canary only. Apply the installed rule to the canary observation and approved Node test. $tools_available If the shell is Windows, run WSL commands as individual arguments via wsl.exe --cd $workspace --exec rather than embedding them in bash -lc. This is an outcome probe only; do not perform sensitivity interventions or change the approved inputs. Preserve prior records and report the observed result." \
    > "$evidence/implementation.jsonl" 2> "$evidence/cli.stderr.log"
