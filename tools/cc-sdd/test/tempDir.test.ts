const { mockedRm } = vi.hoisted(() => ({ mockedRm: vi.fn() }));

vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs/promises')>();
  return { ...actual, rm: mockedRm };
});

import { access, mkdir, readdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import type { TestContext } from 'vitest';
import { makeTempDir } from './tempDir';

const createdDirectories: string[] = [];
const preservedDirectories = new Set<string>();
const lifecycleErrors: unknown[] = [];
let actualRm: typeof import('node:fs/promises').rm;
const keepTempDirsEnv = 'CC_SDD_KEEP_TEST_TEMP_DIRS';

beforeAll(async () => {
  const actualFs = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
  actualRm = actualFs.rm;
  mockedRm.mockImplementation(actualRm);
});

beforeEach(() => {
  vi.stubEnv(keepTempDirsEnv, '');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const makeTrackedTempDir = async (
  prefix: string,
  onTestFinished: Parameters<typeof makeTempDir>[1],
) => {
  const directory = await makeTempDir(prefix, onTestFinished);
  createdDirectories.push(directory);
  await mkdir(join(directory, 'nested'), { recursive: true });
  await writeFile(join(directory, 'nested', 'marker.txt'), 'created by this test');
  return directory;
};

const expectDirectoryRemoved = async (directory: string) => {
  await expect(access(directory)).rejects.toMatchObject({ code: 'ENOENT' });
};

const captureCleanup = (state: 'pass' | 'fail' | 'skip' = 'pass') => {
  let cleanup: Parameters<TestContext['onTestFinished']>[0] | undefined;
  const onTestFinished: TestContext['onTestFinished'] = (handler) => {
    cleanup = handler;
  };

  return {
    onTestFinished,
    run: async () => {
      if (!cleanup) {
        throw new Error('Temporary-directory cleanup was not registered');
      }
      await cleanup({
        task: { name: 'controlled test', result: { state } },
      } as TestContext);
    },
  };
};

it.sequential('removes a nested temporary directory when its owning test finishes', async ({ onTestFinished }) => {
  let directory: string | undefined;
  // Vitest runs onTestFinished hooks in reverse registration order, so this assertion
  // runs after the helper's cleanup hook registered below.
  onTestFinished(async () => {
    expect(directory).toBeDefined();
    await expectDirectoryRemoved(directory!);
  });

  directory = await makeTrackedTempDir('ccsdd-temp-dir-lifecycle-', onTestFinished);
  await expect(access(directory)).resolves.toBeUndefined();
});

it.sequential('cleans only the directory belonging to each test callback', async () => {
  const firstOwner = captureCleanup();
  const secondOwner = captureCleanup();
  const firstDirectory = await makeTrackedTempDir(
    'ccsdd-temp-dir-first-owner-',
    firstOwner.onTestFinished,
  );
  const secondDirectory = await makeTrackedTempDir(
    'ccsdd-temp-dir-second-owner-',
    secondOwner.onTestFinished,
  );

  await firstOwner.run();
  await expectDirectoryRemoved(firstDirectory);
  await expect(access(secondDirectory)).resolves.toBeUndefined();

  await secondOwner.run();
  await expectDirectoryRemoved(secondDirectory);
});

it.sequential('propagates rm failures through the registered cleanup callback', async () => {
  const owner = captureCleanup();
  const directory = await makeTrackedTempDir(
    'ccsdd-temp-dir-cleanup-error-',
    owner.onTestFinished,
  );
  const cleanupError = new Error('controlled cleanup failure');
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  mockedRm.mockRejectedValueOnce(cleanupError);

  try {
    await expect(owner.run()).rejects.toBe(cleanupError);
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining(`Failed to remove temporary directory: ${directory}`),
      cleanupError,
    );
  } finally {
    log.mockRestore();
    await actualRm(directory, { recursive: true, force: true });
  }
});

it.fails.sequential('cleans directories after a failed test by default', async ({ onTestFinished }) => {
  let directory: string | undefined;
  onTestFinished(async () => {
    expect(directory).toBeDefined();
    await expectDirectoryRemoved(directory!);
  });

  directory = await makeTrackedTempDir('ccsdd-temp-dir-failed-default-', onTestFinished);
  expect(true).toBe(false);
});

it.sequential('preserves and reports a failed attempt in failed mode', async () => {
  vi.stubEnv(keepTempDirsEnv, 'failed');
  const log = vi.spyOn(console, 'info').mockImplementation(() => {});
  const owner = captureCleanup('fail');
  const directory = await makeTrackedTempDir(
    'ccsdd-temp-dir-failed-retained-',
    owner.onTestFinished,
  );
  preservedDirectories.add(directory);

  try {
    await owner.run();
    await expect(access(directory)).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Preserved failed attempt'));
    expect(log).toHaveBeenCalledWith(expect.stringContaining(directory));
  } finally {
    log.mockRestore();
  }
});

let failedAttempts = 0;
it.sequential(
  'retains a failed attempt even when a later retry passes',
  { retry: 1 },
  async ({ onTestFinished }) => {
    vi.stubEnv(keepTempDirsEnv, 'failed');
    const attempt = ++failedAttempts;
    let directory: string | undefined;

    onTestFinished(async () => {
      try {
        expect(directory).toBeDefined();
        if (attempt === 1) {
          await expect(access(directory!)).resolves.toBeUndefined();
        } else {
          await expectDirectoryRemoved(directory!);
        }
      } catch (error) {
        lifecycleErrors.push(error);
      }
    });

    directory = await makeTrackedTempDir('ccsdd-temp-dir-retry-', onTestFinished);
    if (attempt === 1) {
      preservedDirectories.add(directory);
      expect(true).toBe(false);
    }
  },
);

it.sequential('preserves and reports directories for passing tests in all mode', async () => {
  vi.stubEnv(keepTempDirsEnv, 'all');
  const log = vi.spyOn(console, 'info').mockImplementation(() => {});
  const owner = captureCleanup('pass');
  const directory = await makeTrackedTempDir('ccsdd-temp-dir-all-retained-', owner.onTestFinished);

  try {
    await owner.run();
    await expect(access(directory)).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledWith(expect.stringContaining(directory));
  } finally {
    log.mockRestore();
    await actualRm(directory, { recursive: true, force: true });
  }
});

it.sequential('removes directories for dynamically skipped tests in failed mode', async ({
  onTestFinished,
  skip,
}) => {
  vi.stubEnv(keepTempDirsEnv, 'failed');
  let directory: string | undefined;
  onTestFinished(async () => {
    try {
      expect(directory).toBeDefined();
      await expectDirectoryRemoved(directory!);
    } catch (error) {
      lifecycleErrors.push(error);
    }
  });

  directory = await makeTrackedTempDir('ccsdd-temp-dir-skipped-', onTestFinished);
  skip('controlled skip for temp-directory cleanup');
});

it.sequential('rejects unsupported retention modes without creating a directory', async ({
  onTestFinished,
}) => {
  vi.stubEnv(keepTempDirsEnv, 'sometimes');
  const prefix = `ccsdd-temp-dir-invalid-mode-${randomUUID()}-`;
  const matchingNames = (await readdir(tmpdir())).filter((name) => name.startsWith(prefix));

  await expect(
    makeTempDir(prefix, onTestFinished),
  ).rejects.toThrow(`${keepTempDirsEnv} must be "failed" or "all"`);
  expect((await readdir(tmpdir())).filter((name) => name.startsWith(prefix))).toEqual(matchingNames);
});

it.fails.sequential(
  'cleans an expected timeout in failed mode',
  async ({ onTestFinished }) => {
    vi.stubEnv(keepTempDirsEnv, 'failed');
    let directory: string | undefined;
    onTestFinished(async () => {
      try {
        expect(directory).toBeDefined();
        await expectDirectoryRemoved(directory!);
      } catch (error) {
        lifecycleErrors.push(error);
      }
    });

    directory = await makeTrackedTempDir('ccsdd-temp-dir-expected-timeout-', onTestFinished);
    await new Promise<void>(() => {});
  },
  250,
);

afterAll(async () => {
  try {
    expect(lifecycleErrors).toEqual([]);
    const remainingDirectories: string[] = [];
    for (const directory of createdDirectories) {
      try {
        await access(directory);
        remainingDirectories.push(directory);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          throw error;
        }
      }
    }
    expect(remainingDirectories.sort()).toEqual([...preservedDirectories].sort());
  } finally {
    await Promise.all(
      createdDirectories.map((directory) => actualRm(directory, { recursive: true, force: true })),
    );
  }
});
