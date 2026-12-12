# Contributing

## Development and tests

The CLI package is in `tools/cc-sdd`. From that directory, install dependencies
and run the test suite:

```sh
npm ci
npm test
npm run build
```

## Keeping test temporary directories

Tests normally remove their temporary directories automatically. To keep them
for debugging, set `CC_SDD_KEEP_TEST_TEMP_DIRS` when running the tests:

- `failed` keeps directories from failed test attempts, including timeouts.
- `all` keeps directories from every test attempt.
- Unset or empty uses the default automatic cleanup.

For example, on macOS or Linux:

```sh
CC_SDD_KEEP_TEST_TEMP_DIRS=failed npm test
CC_SDD_KEEP_TEST_TEMP_DIRS=all npm test
```

In PowerShell:

```powershell
$env:CC_SDD_KEEP_TEST_TEMP_DIRS = 'failed'
npm test
Remove-Item Env:CC_SDD_KEEP_TEST_TEMP_DIRS
```

The test output reports the directory paths. Retained directories are not
automatically removed afterward; delete them when you no longer need them. A
hard worker termination can bypass cleanup, so use the logged path to locate
any leftover directory.

Only `failed` and `all` are valid non-empty values.

## OpenCode requirements smoke test

The OpenCode smoke test exercises the generated skills with a real OpenCode
session and model. It is intentionally opt-in: it requires a working OpenCode
CLI, model access, network connectivity, and incurs model usage. It is not part
of `npm test` or routine CI.

From `tools/cc-sdd`, build the package and run the test with a model available
to your OpenCode installation:

```sh
npm run build
npm run smoke:opencode -- --model <provider/model>
```

For example:

```sh
npm run smoke:opencode -- --model openai/gpt-6-luna
```

The script runs the requirements flow once with deep analysis enabled by
default and once with `--analysis off`. It checks that the analyst runs only
in the default case, generated requirements contain the fixture's expected
behavior, generation metadata is set, and design/task approvals remain
untouched. Both OpenCode sessions are archived, and the temporary fixtures are
removed after the run.

Run this smoke test manually after changing the requirements-analysis protocol
or the OpenCode requirements skills, and when validating compatibility with a
new OpenCode release or model setup. It supplements, but does not replace,
`npm test`.
