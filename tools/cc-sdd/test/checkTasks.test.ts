import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { checkTaskGraph, runTaskGraphCheck } from '../src/tasks/checkTasks';
import { runCli } from '../src/index';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const fixture = (name: string) => path.join(testDirectory, 'fixtures', 'tasks', name);
const runtime = { platform: process.platform };

const makeIO = () => {
  const logs: string[] = [];
  const errors: string[] = [];
  return {
    io: {
      log: (message: string) => logs.push(message),
      error: (message: string) => errors.push(message),
      exit: () => undefined,
    },
    logs,
    errors,
  };
};

describe('checkTaskGraph', () => {
  it('accepts a cc-sdd task plan with parallel annotations and explicit dependencies', async () => {
    const contents = await readFile(fixture('cc-sdd-tasks.md'), 'utf8');
    expect(checkTaskGraph(contents)).toEqual([]);
  });

  it('accepts a Kiro-style task plan with nested and optional tasks but no explicit edges', async () => {
    const contents = await readFile(fixture('kiro-tasks.md'), 'utf8');
    expect(checkTaskGraph(contents)).toEqual([]);
  });

  it('accepts Kiro checklist items that do not use numeric task IDs', () => {
    expect(checkTaskGraph([
      '- [ ] Create the model',
      '- [ ] Add validation',
    ].join('\n'))).toEqual([]);
  });

  it('recognizes [o] and [O] as task states and resolves dependencies to them', () => {
    expect(checkTaskGraph([
      '- [o] 1. Task with lowercase custom marker',
      '- [O] 2. Task with uppercase custom marker',
      '- [ ] 3. Follow-up _Depends: 1, 2_',
    ].join('\n'))).toEqual([]);
  });

  it('accepts the in-progress [-] checkbox state used by public task plans', () => {
    expect(checkTaskGraph([
      '- [ ] 1. Parent task',
      '- [-] 1.1 In-progress subtask',
      '- [ ] 1.2 Follow-up subtask',
    ].join('\n'))).toEqual([]);
  });

  it('accepts custom grapheme checkbox states, checks their metadata, and ignores Markdown links', () => {
    expect(checkTaskGraph([
      '- [⚠️] 1. Custom-state task _Depends: 99_',
      '- [👩🏽‍💻] 2. Another custom-state task',
      '- [ ] 3. Depends on custom-state task _Depends: 2_',
      '- [reference](https://example.test)',
    ].join('\n'))).toEqual([
      { line: 1, severity: 'error', message: 'task "1" depends on unknown task "99"' },
      {
        line: 1,
        severity: 'warning',
        message: 'non-standard checkbox state "⚠️"; accepted, but expected blank, x/X, o/O, or -',
      },
      {
        line: 2,
        severity: 'warning',
        message: 'non-standard checkbox state "👩🏽‍💻"; accepted, but expected blank, x/X, o/O, or -',
      },
    ]);
  });

  it('does not count a standalone Markdown reference link as a checkbox task', () => {
    expect(checkTaskGraph([
      '- [x] [docs]',
      '',
      '[docs]: https://example.test',
    ].join('\n'))).toEqual([
      { line: 1, severity: 'error', message: 'no Markdown checkbox tasks found' },
    ]);

    expect(checkTaskGraph([
      '- [x] [docs] update documentation',
      '',
      '[docs]: https://example.test',
    ].join('\n'))).toEqual([]);
  });

  it('does not treat reference definitions inside fenced examples as active links', () => {
    expect(checkTaskGraph([
      '- [x] [docs]',
      '```md',
      '[docs]: https://example.test',
      '```',
    ].join('\n'))).toEqual([]);
  });

  it('reports duplicate IDs, malformed IDs, and missing parents with exact lines', () => {
    const diagnostics = checkTaskGraph([
      '- [ ] 1. Setup',
      '- [ ] 1. Duplicate',
      '- [ ] 1.a Invalid ID',
      '- [ ] 3.1 Missing parent',
    ].join('\n'));

    expect(diagnostics).toEqual([
      { line: 2, severity: 'error', message: 'duplicate task ID "1" (first declared on line 1)' },
      {
        line: 3,
        severity: 'error',
        message: 'malformed task ID "1.a"; expected dot-separated numeric segments, each with an optional single-letter suffix (for example "1.2" or "1.2a")',
      },
      { line: 4, severity: 'error', message: 'task "3.1" has no parent task "3"' },
    ]);
    expect(checkTaskGraph('- [ ] A.1 Invalid ID')).toEqual([
      {
        line: 1,
        severity: 'error',
        message: 'malformed task ID "A.1"; expected dot-separated numeric segments, each with an optional single-letter suffix (for example "1.2" or "1.2a")',
      },
    ]);
    expect(checkTaskGraph([
      '- [ ] 1.a Invalid ID',
      '  - _Depends: 99_',
    ].join('\n'))).toEqual([
      {
        line: 1,
        severity: 'error',
        message: 'malformed task ID "1.a"; expected dot-separated numeric segments, each with an optional single-letter suffix (for example "1.2" or "1.2a")',
      },
    ]);
  });

  it('reports malformed, unknown, and self-referencing dependency annotations', () => {
    const diagnostics = checkTaskGraph([
      '- [ ] 1. Setup',
      '  - _Depends: 1_',
      '- [ ] 2. Feature',
      '  - _Depends: 9.1_',
      '- [ ] 3. Other',
      '  - _Depends: not-a-task_',
    ].join('\n'));

    expect(diagnostics).toEqual([
      { line: 2, severity: 'error', message: 'task "1" cannot depend on itself' },
      { line: 4, severity: 'error', message: 'task "2" depends on unknown task "9.1"' },
      { line: 6, severity: 'error', message: 'malformed dependency task ID "not-a-task"' },
    ]);
  });

  it('reports malformed or empty task annotations and rejects empty task files', () => {
    const diagnostics = checkTaskGraph([
      '- [ ] 1. Setup',
      '  - _Depends: _',
      '  - _Boundary: ',
    ].join('\n'));

    expect(diagnostics).toEqual([
      { line: 2, severity: 'error', message: '_Depends: must name at least one task ID' },
      { line: 3, severity: 'error', message: 'malformed _Boundary:_ annotation; expected _Boundary: ComponentName_' },
    ]);
    expect(checkTaskGraph('# Tasks')).toEqual([
      { line: 1, severity: 'error', message: 'no Markdown checkbox tasks found' },
    ]);
  });

  it('reports dependency cycles even when an edge points to a later-declared task', () => {
    const diagnostics = checkTaskGraph([
      '- [ ] 1. First',
      '  - _Depends: 2_',
      '- [ ] 2. Second',
      '  - _Depends: 1_',
    ].join('\n'));

    expect(diagnostics).toEqual([
      { line: 4, severity: 'error', message: 'dependency cycle detected: 1 -> 2 -> 1' },
    ]);
  });

  it('accepts an acyclic dependency on a task declared later in the file', () => {
    expect(checkTaskGraph([
      '- [ ] 1. Preparation _Depends: 2_',
      '- [ ] 2. Prerequisite',
    ].join('\n'))).toEqual([]);
  });

  it('rejects a required task depending on an optional task', () => {
    const diagnostics = checkTaskGraph([
      '- [ ] 1. Setup',
      '- [ ]* 1.1 Optional tests',
      '- [ ] 2. Required work',
      '  - _Depends: 1.1_',
    ].join('\n'));

    expect(diagnostics).toEqual([
      { line: 4, severity: 'error', message: 'required task "2" cannot depend on optional task "1.1"' },
    ]);
  });

  it('accepts numbered heading parents and optional suffix IDs used by repository specs', () => {
    expect(checkTaskGraph([
      '## 7. Optional implementation',
      '- [ ] 7.8 Required task',
      '- [ ] 7.9* Optional task',
      '  - _Boundary: Storage_',
      '  - _Depends: 7.8_',
    ].join('\n'))).toEqual([]);
  });

  it('accepts Kiro task details and Requirements annotations under numbered headings', () => {
    expect(checkTaskGraph([
      '# Implementation Plan',
      '## 1. Project foundation',
      '- [x] 1.1 Create the application scaffold',
      '  - Add the runtime and development dependencies.',
      '  - _Requirements: 6.1, 6.2_',
      '- [ ] 1.2 Configure the development environment',
      '  - _Requirements: 6.3_',
      '## 2. Core implementation',
      '- [ ] 2.1 Implement the first service',
      '  - _Requirements: 2.1-2.3_',
    ].join('\n'))).toEqual([]);
  });

  it('reports numbered subtasks grouped only under a Phase heading as missing their parent task', () => {
    expect(checkTaskGraph([
      '# Implementation Plan',
      '## Phase 1: Foundation',
      '- [ ] 1.1 Create the application scaffold',
      '- [ ] 1.2 Configure the environment',
      '## Phase 2: Implementation',
      '- [ ] 2.1 Implement the first service',
    ].join('\n'))).toEqual([
      { line: 3, severity: 'error', message: 'task "1.1" has no parent task "1"' },
      { line: 4, severity: 'error', message: 'task "1.2" has no parent task "1"' },
      { line: 6, severity: 'error', message: 'task "2.1" has no parent task "2"' },
    ]);
  });

  it('supports arbitrary numeric ID depth and resolves the immediate parent', () => {
    expect(checkTaskGraph([
      '## 1. Foundation',
      '- [ ]* 1.1 Optional stage',
      '### 1.1.1. Nested heading',
      '- [ ] 1.1.1.1 Nested task',
      '- [ ] 2. Required task',
      '  - _Depends: 1.1.1.1_',
    ].join('\n'))).toEqual([
      {
        line: 6,
        severity: 'error',
        message: 'required task "2" cannot depend on optional task "1.1.1.1"',
      },
    ]);
  });

  it('accepts alphabetic suffix IDs as siblings, resolving parents at dot boundaries', () => {
    expect(checkTaskGraph([
      '- [ ]* 11. Parent',
      '- [ ] 11.3 Existing task',
      '- [ ] 11.3a Added sibling A',
      '- [ ] 11.3b Added sibling B _Depends: 11.3a_',
      '- [ ] 11.3c Added sibling C',
      '- [ ] 11.3c.1 Nested child',
      '- [ ] 12. Required task',
      '  - _Depends: 11.3a_',
    ].join('\n'))).toEqual([
      {
        line: 8,
        severity: 'error',
        message: 'required task "12" cannot depend on optional task "11.3a"',
      },
    ]);
  });

  it('requires the dotted parent of an alphabetic suffix ID, not its numeric prefix', () => {
    expect(checkTaskGraph([
      '- [ ] 11.3a Added sibling without parent',
    ].join('\n'))).toEqual([
      {
        line: 1,
        severity: 'error',
        message: 'task "11.3a" has no parent task "11"',
      },
    ]);
  });

  it('resolves suffixed IDs case-insensitively for parents and dependencies', () => {
    expect(checkTaskGraph([
      '- [ ] 11. Parent',
      '- [ ] 11.3a Existing task',
      '- [ ] 11.3A.1 Nested child with uppercase suffix',
      '- [ ] 12. Consumer _Depends: 11.3A_',
    ].join('\n'))).toEqual([]);
  });

  it('reports suffixed IDs that differ only by case as duplicates', () => {
    expect(checkTaskGraph([
      '- [ ] 11. Parent',
      '- [ ] 11.3a First declaration',
      '- [ ] 11.3A Duplicate declaration',
    ].join('\n'))).toEqual([
      { line: 3, severity: 'error', message: 'duplicate task ID "11.3A" (first declared on line 2)' },
    ]);
  });

  it('supports suffixes in nested IDs, suffixed headings, optional tasks, and parallel tasks', () => {
    expect(checkTaskGraph([
      '## 11a. Suffixed heading parent',
      '- [ ] 11a.1 Nested under heading',
      '- [ ] 12. Numbered parent',
      '- [ ] 12.3a* Optional suffixed task',
      '- [ ] 12.3b (P) Parallel suffixed task',
      '  - _Boundary: API_',
      '- [ ] 12.3b.1 Nested under suffixed task',
    ].join('\n'))).toEqual([]);
  });

  it('rejects multi-letter suffixes while permitting one suffix letter per ID segment', () => {
    expect(checkTaskGraph([
      '- [ ] 1. Parent',
      '- [ ] 1.2ab Invalid multi-letter suffix',
    ].join('\n'))).toEqual([
      {
        line: 2,
        severity: 'error',
        message: 'malformed task ID "1.2ab"; expected dot-separated numeric segments, each with an optional single-letter suffix (for example "1.2" or "1.2a")',
      },
    ]);
    expect(checkTaskGraph([
      '- [ ] 1. Parent',
      '- [ ] 1a. Child',
      '- [ ] 1a.2b Nested suffixed child',
    ].join('\n'))).toEqual([]);
  });

  it('reports a missing immediate parent at any nesting depth', () => {
    expect(checkTaskGraph([
      '- [ ] 1. Parent',
      '- [ ] 1.2.1 Child with missing parent 1.2',
    ].join('\n'))).toEqual([
      {
        line: 2,
        severity: 'error',
        message: 'task "1.2.1" has no parent task "1.2"',
      },
    ]);
  });

  it('accepts BOM-prefixed Markdown and all standard unordered checklist markers', () => {
    expect(checkTaskGraph('\uFEFF# Plan\n## 1. Foundation\n* [ ] 1.1 Child')).toEqual([]);
    expect(checkTaskGraph('+ [ ] 1. Setup')).toEqual([]);
  });

  it('reports an unclosed fenced block rather than silently ignoring the rest of the plan', () => {
    expect(checkTaskGraph([
      '- [ ] 1. First',
      '```md',
      '- [ ] 2. Hidden',
    ].join('\n'))).toEqual([
      { line: 2, severity: 'error', message: 'unclosed ``` fenced code block' },
    ]);
  });

  it('rejects numbered checkbox tasks without descriptions', () => {
    expect(checkTaskGraph('- [ ] 1.')).toEqual([
      { line: 1, severity: 'error', message: 'task "1" has no description' },
    ]);
  });

  it('preserves underscores in boundary names when checking overlap', () => {
    expect(checkTaskGraph([
      '- [ ] 1. Setup',
      '- [ ] 1.1 (P) First',
      '  - _Boundary: auth_service_',
      '- [ ] 1.2 (P) Second',
      '  - _Boundary: auth_api_',
    ].join('\n'))).toEqual([]);
  });

  it('validates explicit dependencies on unnumbered tasks', () => {
    expect(checkTaskGraph([
      '- [ ] Setup',
      '  - _Depends: 99_',
    ].join('\n'))).toEqual([
      { line: 2, severity: 'error', message: 'unnumbered task depends on unknown task "99"' },
    ]);
  });

  it('allows a child checkbox to precede a later-declared parent', () => {
    expect(checkTaskGraph([
      '- [ ] 1.1 Child',
      '- [ ] 1. Parent',
    ].join('\n'))).toEqual([]);
  });

  it('recognizes checkbox optional markers and inherited optional parents', () => {
    expect(checkTaskGraph([
      '- [ ]* 1. Optional parent',
      '- [ ] 1.1 Child',
      '- [ ] 2. Required task',
      '  - _Depends: 1.1_',
    ].join('\n'))).toEqual([
      {
        line: 4,
        severity: 'error',
        message: 'required task "2" cannot depend on optional task "1.1"',
      },
    ]);
  });

  it('allows optional tasks to depend on required tasks', () => {
    expect(checkTaskGraph([
      '- [ ] 1. Required setup',
      '- [ ]* 2. Optional task',
      '  - _Depends: 1_',
    ].join('\n'))).toEqual([]);
  });

  it('ignores task syntax in fenced code and notes, including CRLF and non-ASCII text', () => {
    const diagnostics = checkTaskGraph([
      '# 作業計画',
      '## 1. 初期化',
      '- [ ] 1.1 実装',
      '  - _Depends: _',
      '## Notes',
      '_Depends: 99_ is only an example.',
      '```md',
      '- [ ] 9.9 Example',
      '- _Depends: 8.8_',
      '```',
    ].join('\r\n'));
    expect(diagnostics).toEqual([
      { line: 4, severity: 'error', message: '_Depends: must name at least one task ID' },
    ]);
    expect(checkTaskGraph([
      '- [ ] 1. Task',
      '~~~markdown',
      '- [ ] 2. Example',
      '~~~',
    ].join('\n'))).toEqual([]);
  });

  it('parses multiple and inline dependency annotations and ignores trailing empty entries', () => {
    const diagnostics = checkTaskGraph([
      '- [ ] 1. First',
      '- [ ] 2. Second',
      '- [ ] 3. Third _Depends: 1, 2_',
      '  - _Depends: 1_, _Depends: 2, _',
    ].join('\n'));
    expect(diagnostics).toEqual([]);
  });

  it('warns, without failing, for missing and overlapping parallel boundaries', () => {
    expect(checkTaskGraph([
      '- [ ] 1. Setup',
      '- [ ] 1.1 (p) First',
      '  - _Boundary: API_',
      '- [ ] 1.2 (P) Second',
      '  - _Boundary: api_',
      '- [ ] 1.3 (P) Third',
    ].join('\n'))).toEqual([
      {
        line: 4,
        severity: 'warning',
        message: 'parallel tasks "1.1" and "1.2" share _Boundary: api_',
      },
      {
        line: 6,
        severity: 'warning',
        message: 'parallel task "1.3" has no _Boundary:_ annotation; parallel-scope overlap cannot be checked',
      },
    ]);
  });

  it('does not warn about shared boundaries for tasks connected by direct or transitive dependencies', () => {
    expect(checkTaskGraph([
      '- [ ] 1. First group',
      '- [ ] 1.1 (P) First implementation',
      '  - _Boundary: API_',
      '- [ ] 2. Second group',
      '- [ ] 2.1 (P) Second implementation',
      '  - _Boundary: api_',
      '  - _Depends: 1.1_',
      '- [ ] 3. Third group',
      '- [ ] 3.1 (P) Third implementation',
      '  - _Boundary: API_',
      '  - _Depends: 2.1_',
    ].join('\n'))).toEqual([]);
  });

  it('does not turn self-dependencies into duplicate cycle diagnostics', () => {
    expect(checkTaskGraph([
      '- [ ] 1. Setup _Depends: 1_',
    ].join('\n'))).toEqual([
      { line: 1, severity: 'error', message: 'task "1" cannot depend on itself' },
    ]);
  });

  it('reports each independent multi-node dependency cycle once', () => {
    const diagnostics = checkTaskGraph([
      '- [ ] 1. One _Depends: 2_',
      '- [ ] 2. Two _Depends: 3_',
      '- [ ] 3. Three _Depends: 1_',
      '- [ ] 4. Four _Depends: 5_',
      '- [ ] 5. Five _Depends: 6_',
      '- [ ] 6. Six _Depends: 4_',
    ].join('\n'));

    expect(diagnostics.filter(({ message }) => message.startsWith('dependency cycle detected'))).toEqual([
      { line: 3, severity: 'error', message: 'dependency cycle detected: 1 -> 2 -> 3 -> 1' },
      { line: 6, severity: 'error', message: 'dependency cycle detected: 4 -> 5 -> 6 -> 4' },
    ]);
  });
});

describe('check-tasks CLI', () => {
  it('reports a clean Kiro-style plan and explains that no explicit edges were found', async () => {
    const ctx = makeIO();
    const code = await runCli(['check-tasks', fixture('kiro-tasks.md')], runtime, ctx.io, {});

    expect(code).toBe(0);
    expect(ctx.logs.join('\n')).toContain('no explicit dependency edges found');
    expect(ctx.logs.join('\n')).toMatch(/Task check passed/);
  });

  it('prints diagnostics with file and line and returns a failing exit code', async () => {
    const ctx = makeIO();
    const file = fixture('cc-sdd-tasks.md');
    const code = await runTaskGraphCheck(file, ctx.io);

    expect(code).toBe(0);
    expect(ctx.errors).toEqual([]);

    const tempDirectory = await mkdtemp(path.join(tmpdir(), 'ccsdd-tasks-'));
    const badFile = path.join(tempDirectory, 'invalid-tasks.md');
    const contents = [
      '- [ ] 1. Setup',
      '- [ ] 2. Required work',
      '  - _Depends: 1.1_',
    ].join('\n');
    await writeFile(badFile, contents, 'utf8');
    try {
      const badContext = makeIO();
      const badCode = await runCli(['check-tasks', badFile], runtime, badContext.io, {});
      expect(badCode).toBe(1);
      expect(badContext.errors.join('\n')).toMatch(/invalid-tasks\.md:3: error:/);
      expect(badContext.errors.join('\n')).toMatch(/unknown task "1\.1"/);
    } finally {
      await rm(tempDirectory, { recursive: true, force: true });
    }
  });

  it('shows command-specific help', async () => {
    const ctx = makeIO();
    const code = await runCli(['check-tasks', '--help'], runtime, ctx.io, {});

    expect(code).toBe(0);
    expect(ctx.logs.join('\n')).toMatch(/Usage: cc-sdd check-tasks/);
  });

  it('rejects unknown command flags instead of treating them as global flags', async () => {
    const ctx = makeIO();
    const code = await runCli(['check-tasks', fixture('kiro-tasks.md'), '--version'], runtime, ctx.io, {});

    expect(code).toBe(1);
    expect(ctx.errors.join('\n')).toContain('Unexpected check-tasks argument: --version');
    expect(ctx.logs.join('\n')).not.toMatch(/cc-sdd v/);
  });

  it('returns success for advisory-only parallel boundary warnings', async () => {
    const tempDirectory = await mkdtemp(path.join(tmpdir(), 'ccsdd-tasks-'));
    const warningFile = path.join(tempDirectory, 'warning-tasks.md');
    await writeFile(warningFile, [
      '- [ ] 1. Setup',
      '- [ ] 1.1 (P) Parallel work',
    ].join('\n'), 'utf8');

    try {
      const ctx = makeIO();
      const code = await runCli(['check-tasks', warningFile], runtime, ctx.io, {});

      expect(code).toBe(0);
      expect(ctx.errors).toEqual([]);
      expect(ctx.logs.join('\n')).toContain('warning: parallel task "1.1" has no _Boundary:_ annotation');
      expect(ctx.logs.join('\n')).toContain('Task check passed: 1 warning(s).');
    } finally {
      await rm(tempDirectory, { recursive: true, force: true });
    }
  });

  it('reports an unreadable task file as an error', async () => {
    const ctx = makeIO();
    const code = await runCli(
      ['check-tasks', path.join(path.dirname(fixture('kiro-tasks.md')), 'missing-tasks.md')],
      runtime,
      ctx.io,
      {},
    );

    expect(code).toBe(1);
    expect(ctx.errors.join('\n')).toMatch(/missing-tasks\.md:1: error: unable to read tasks file/);
  });
});
