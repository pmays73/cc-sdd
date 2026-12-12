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
