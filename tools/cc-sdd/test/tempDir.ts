import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TestContext } from 'vitest';

const keepTempDirsEnv = 'CC_SDD_KEEP_TEST_TEMP_DIRS';
type KeepTempDirsMode = 'failed' | 'all';

/**
 * For local test debugging, `failed` retains failed attempts and `all` retains
 * every directory. In either keep mode, log candidate paths so a worker crash
 * does not hide their location.
 *
 * Vitest runs `onTestFinished` hooks in reverse registration order. When using
 * `failed`, register this before other finish hooks that may fail (including
 * hooks registered by fixtures or `beforeEach`), so cleanup observes their result.
 */
function getKeepTempDirsMode(): KeepTempDirsMode | undefined {
  const value = process.env[keepTempDirsEnv];
  if (!value) {
    return undefined;
  }
  if (value === 'failed' || value === 'all') {
    return value;
  }
  throw new Error(`${keepTempDirsEnv} must be "failed" or "all", received "${value}"`);
}

export async function makeTempDir(
  prefix: string,
  onTestFinished: TestContext['onTestFinished'],
): Promise<string> {
  const keepMode = getKeepTempDirsMode();
  let directoryPromise: Promise<string> | undefined;
  onTestFinished(async ({ task }) => {
    const directory = await directoryPromise?.catch(() => undefined);
    if (!directory) {
      return;
    }

    if (keepMode === 'all') {
      return;
    }

    const failedAttempt = task.fails
      ? task.result?.state === 'pass'
      : task.result?.state === 'fail';
    if (keepMode === 'failed' && failedAttempt) {
      console.info(`[cc-sdd temp] Preserved failed attempt for test "${task.name}": ${directory}`);
      return;
    }

    try {
      await rm(directory, { recursive: true, force: true });
    } catch (error) {
      console.error(`[cc-sdd temp] Failed to remove temporary directory: ${directory}`, error);
      throw error;
    }
  });

  directoryPromise = mkdtemp(join(tmpdir(), prefix));
  const directory = await directoryPromise;
  if (keepMode) {
    console.info(
      `[cc-sdd temp] Created (${keepMode === 'all' ? 'keeping all' : 'keeping failures only'}): ${directory}`,
    );
  }

  return directory;
}
