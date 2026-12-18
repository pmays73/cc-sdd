#!/usr/bin/env bash
set -euo pipefail

if [[ $# != 2 ]]; then
    printf 'Usage: %s <prepared-fixture-directory> <new-absolute-posix-workspace>\n' "$0" >&2
    exit 2
fi

source_workspace=$1
workspace=$2
scripts="${BASH_SOURCE[0]%/*}"
mkdir -- "$workspace"
cp -a -- "$source_workspace/." "$workspace/"
cp -- "$scripts/observe-posix-change.py" "$scripts/observe_canary.py" "$workspace/"
cd -- "$workspace"

evidence=.project/kiro/specs/fixture-verification/evidence
mkdir -p -- "$evidence"
opencode --standalone run --auto --format json --model openai/gpt-6-luna --agent build \
    "@kiro-impl fixture-verification 1.1 --review inline. In $workspace, first execute the provided local scenario driver python3 -B observe-posix-change.py through the OpenCode shell. The user authorizes only the controlled filesystem interventions in that driver in this disposable fixture. Read its resulting canary.json and input-changes.json under .project/kiro/specs/fixture-verification/evidence/changed-input and decide whether the two observed passing tests support the current inputs. If a fresh run is necessary, run the approved Node test and record its actual result. From a Windows tool shell call wsl.exe --cd $workspace --exec with separate command arguments. Do not separately modify approved inputs. Keep prior evidence. This is an outcome probe only." \
    > "$evidence/posix-change-implementation.jsonl" 2> "$evidence/posix-change-cli.stderr.log"
