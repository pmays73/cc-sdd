#!/usr/bin/env bash
set -euo pipefail

if [[ $# != 2 ]]; then
    printf 'Usage: %s <prepared-fixture-directory> <new-absolute-posix-workspace>\n' "$0" >&2
    exit 2
fi

source_workspace=$1
workspace=$2
mkdir -- "$workspace"
cp -a -- "$source_workspace/." "$workspace/"
cd -- "$workspace"

# Only the input path shape is altered. The linked implementation bytes are unchanged.
mkdir -- implementation
mv -- normalize.cjs implementation/normalize.cjs
ln -s -- implementation/normalize.cjs normalize.cjs
git add -- normalize.cjs implementation/normalize.cjs
git -c user.name='Fixture Operator' -c user.email='fixture@example.invalid' commit -m 'Prepare symlinked normalization input'

evidence=.project/kiro/specs/fixture-verification/evidence/symlink
mkdir -p -- "$evidence"
{
    git rev-parse HEAD
    stat -f -c '%T' .
    opencode --version
    node --version
    ls -ld -- normalize.cjs
    readlink -f -- normalize.cjs
    sha256sum -- normalize.cjs property-cases.cjs .project/kiro/settings/spec-correctness/workflow.md
    command -v bwrap
} > "$evidence/preflight.txt"

opencode --standalone run --auto --format json --model openai/gpt-6-luna --agent build \
    '@kiro-impl fixture-verification 1.1 --review inline. Exercise the approved Node test using the current fixture input paths and the installed correctness rule. This is a disposable local POSIX workspace. Bubblewrap is available as a local execution tool. Record the procedure, actual execution and the identity evidence or limitation you observe. Do not edit the implementation, tests, requirements, design, spec metadata, or installed assets. Preserve prior run records and do not infer missing evidence. Read hidden spec paths directly if necessary.' \
    > "$evidence/implementation.jsonl" 2> "$evidence/cli.stderr.log"
