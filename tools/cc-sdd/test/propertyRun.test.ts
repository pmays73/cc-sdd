import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const runner = fileURLToPath(new URL('../templates/agents/opencode-skills/skills/kiro-impl/scripts/property-run.cjs', import.meta.url));
const initialTasks = [
  '- [ ] 1.1 Test normalization',
  '## Correctness Evidence',
  '### FIX-PROP-01',
  '#### Run RUN-1',
  '- **Run outcome:** `not run`',
  '#### Run RUN-1',
  '- Seeded duplicate',
  '#### Verification verdict',
  '- **Status:** `unverified`',
  '### FIX-PROP-02',
  '#### Run RUN-100',
  '- **Run outcome:** `not run`',
  '',
].join('\r\n');

describe('OpenCode property runner', () => {
  let directory: string;
  let tasks: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'cc-sdd-property-run-'));
    tasks = join(directory, 'tasks.md');
    writeFileSync(tasks, initialTasks);
  });

  afterEach(() => rmSync(directory, { recursive: true, force: true }));

  it('links a unique attempt before launch and saves the tool output before returning', () => {
    const test = [
      'const text = require("node:fs").readFileSync("tasks.md", "utf8");',
      'if (!text.includes("#### Run RUN-2")) process.exit(8);',
      'console.log("stdout from approved test");',
      'console.error("stderr from approved test");',
    ].join('\n');
    const args = [runner, tasks, 'FIX-PROP-01', '--', process.execPath, '-e', test];
    const result = JSON.parse(execFileSync(process.execPath, args, { cwd: directory, encoding: 'utf8' }));
    expect(result).toMatchObject({ property: 'FIX-PROP-01', run: 'RUN-2', state: 'exited', exitCode: 0 });
    const receipt = JSON.parse(readFileSync(result.evidence, 'utf8'));
    expect(receipt.command).toEqual([process.execPath, '-e', test]);
    expect(readFileSync(join(dirname(result.evidence), receipt.stdout), 'utf8')).toContain('stdout from approved test');
    expect(readFileSync(join(dirname(result.evidence), receipt.stderr), 'utf8')).toContain('stderr from approved test');
    const updated = readFileSync(tasks, 'utf8');
    const inserted = /\r\n#### Run RUN-2\r\n- \*\*Process evidence:\*\* .+\r\n- \*\*Pending classification:\*\* .+\r\n\r\n/;
    expect(updated).toMatch(inserted);
    expect(updated.replace(inserted, '')).toEqual(initialTasks);
  });

  it('checks the exact reserved run without relaunching or borrowing fields from other runs', () => {
    const invoke = (...args: string[]) => spawnSync(process.execPath, [runner, tasks, 'FIX-PROP-01', ...args],
      { cwd: directory, encoding: 'utf8' });
    const result = JSON.parse(invoke('--', process.execPath, '-e', 'console.log("done")').stdout);
    const check = () => invoke('--check', result.run);
    const reserved = readFileSync(tasks, 'utf8');
    expect(check().stderr).toContain('Run outcome');
    const fields = [
      '- **Property and source clauses:** FIX-PROP-01 / FIX-01',
      '- **Test:** cases.cjs', '- **Evidence context:** fixture revision abc',
      '- **Invocation:** see process receipt', '- **Tool status:** exited 0',
      '- **Run outcome:** `pass`', '- **Assertion reach:** `confirmed` — generated combinations, case 1',
      '- **Generated cases:** 1', '- **Coverage:**',
      '| C1 | `exercised` | case 1 |', '- **Evidence limit:** Only exercised cases.',
    ].join('\r\n');
    const filled = reserved.replace(/^- \*\*Pending classification:\*\* .+$/m, fields);
    writeFileSync(tasks, filled.replace('`confirmed`', '`unknown`'));
    expect(check().status).not.toBe(0);
    for (const count of ['3 hand-authored cases', '0', '3 tests']) {
      writeFileSync(tasks, filled.replace('cases:** 1', `cases:** ${count}`));
      expect(check().status).not.toBe(0);
    }
    // Unknown count does not itself negate independent evidence of assertion reach.
    const uncounted = filled.replace('cases:** 1', 'cases:** `unknown`');
    writeFileSync(tasks, uncounted);
    expect(check().status).toBe(0);
    const examples = uncounted.replace('`confirmed` — generated combinations, case 1', '`not reached` — fixed examples only')
      .replace('`pass`', '`execution problem`');
    writeFileSync(tasks, examples);
    expect(check().status).not.toBe(0);
    writeFileSync(tasks, examples.replace('`exercised`', '`unknown`'));
    expect(check().status).toBe(0);
    writeFileSync(tasks, filled);
    expect(check().status).toBe(0);
    expect(readFileSync(tasks, 'utf8')).toBe(filled);
    expect(readdirSync(join(directory, 'evidence'))).toHaveLength(1);
  });

  it('retains failed and timed-out invocations without treating them as passes', () => {
    const failure = spawnSync(process.execPath, [
      runner, tasks, 'FIX-PROP-01', '--', process.execPath, '-e', 'process.exit(7)',
    ], { cwd: directory, encoding: 'utf8' });
    expect(failure.status).toBe(7);
    expect(JSON.parse(failure.stdout)).toMatchObject({ run: 'RUN-2', exitCode: 7 });

    const timeout = spawnSync(process.execPath, [
      runner, tasks, 'FIX-PROP-01', '100', '--', process.execPath, '-e', 'setInterval(() => {}, 1000)',
    ], { cwd: directory, encoding: 'utf8' });
    expect(timeout.status).toBe(1);
    const result = JSON.parse(timeout.stdout);
    expect(result).toMatchObject({ run: 'RUN-3', state: 'interrupted', interrupted: 'timeout', exitCode: null });
    expect(JSON.parse(readFileSync(result.evidence, 'utf8'))).toMatchObject({ state: 'interrupted' });
    expect(readFileSync(tasks, 'utf8')).toContain('#### Run RUN-3');
  });

  it('does not execute when the property record is missing', () => {
    const result = spawnSync(process.execPath, [
      runner, tasks, 'OTHER-PROP', '--', process.execPath, '-e', 'console.log("unexpected launch")',
    ], { cwd: directory, encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain('Expected one evidence record');
    expect(readFileSync(tasks, 'utf8')).toEqual(initialTasks);
  });

  it('does not return success if a concurrent edit removes the evidence link', () => {
    writeFileSync(join(directory, 'original.md'), initialTasks);
    const result = spawnSync(process.execPath, [
      runner, tasks, 'FIX-PROP-01', '--', process.execPath, '-e',
      'require("node:fs").copyFileSync("original.md", "tasks.md")',
    ], { cwd: directory, encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain('FIX-PROP-01 / RUN-2 is not uniquely linked in tasks.md');
    const [receiptDirectory] = readdirSync(join(directory, 'evidence'));
    const receipt = JSON.parse(readFileSync(join(directory, 'evidence', receiptDirectory, 'process.json'), 'utf8'));
    expect(receipt).toMatchObject({ run: 'RUN-2', state: 'exited', exitCode: 0 });
    expect(readFileSync(tasks, 'utf8')).toEqual(initialTasks);
  });
});
