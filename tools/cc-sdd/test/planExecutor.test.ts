import { makeTempDir } from './tempDir';
import { describe, it, expect } from 'vitest';
import { executeProcessedArtifacts } from '../src/plan/executor.js';
import type { ConflictInfo } from '../src/plan/executor.js';
import type { ProcessedArtifact } from '../src/manifest/processor.js';
import { mkdir, writeFile, readFile, stat, symlink } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { parseArgs } from '../src/cli/args.js';
import { mergeConfigAndArgs } from '../src/cli/config.js';

const runtimeDarwin = { platform: 'darwin' } as const;
const mkTmp = async (onTestFinished: Parameters<typeof makeTempDir>[1]) => makeTempDir('ccsdd-exec-', onTestFinished);

const baseResolved = () => mergeConfigAndArgs(parseArgs([]), {}, runtimeDarwin);

const fileContent = async (p: string) => (await readFile(p, 'utf8'));
const exists = async (p: string) => {
  try { await stat(p); return true; } catch { return false; }
};

describe('plan executor', () => {
  it('writes templateFile markdown with placeholders', async ({ onTestFinished }) => {
    const templatesRoot = await mkTmp(onTestFinished);
    const cwd = await mkTmp(onTestFinished);
    const tpl = join(templatesRoot, 'doc.tpl.md');
    await writeFile(tpl, '# Agent: {{AGENT}}', 'utf8');

    const items: ProcessedArtifact[] = [
      { id: 'doc', source: { type: 'templateFile', from: 'doc.tpl.md', toDir: 'out', outFile: 'README.md' } },
    ];

    const resolved = baseResolved();
    const res = await executeProcessedArtifacts(items, resolved, { cwd, templatesRoot });
    expect(res.written).toBe(1);
    const out = join(cwd, 'out/README.md');
    expect(await exists(out)).toBe(true);
    expect(await fileContent(out)).toMatch(/Agent: claude-code-skills/);
  });

  it('preserves write-if-missing template files even when overwrite is forced', async ({ onTestFinished }) => {
    const templatesRoot = await mkTmp(onTestFinished);
    const cwd = await mkTmp(onTestFinished);
    const tpl = join(templatesRoot, 'spec-tenets.md');
    const out = join(cwd, '.kiro/steering/spec-tenets.md');
    await writeFile(tpl, 'Default tenets', 'utf8');
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, 'User-customized tenets', 'utf8');

    const items: ProcessedArtifact[] = [
      {
        id: 'spec_tenets',
        source: {
          type: 'templateFile',
          from: 'spec-tenets.md',
          toDir: '.kiro/steering',
          outFile: 'spec-tenets.md',
          writeIfMissing: true,
        },
      },
    ];
    const resolved = mergeConfigAndArgs(parseArgs(['--overwrite', 'force']), {}, runtimeDarwin);
    const res = await executeProcessedArtifacts(items, resolved, { cwd, templatesRoot });

    expect(res.written).toBe(0);
    expect(res.skipped).toBe(1);
    expect(await fileContent(out)).toBe('User-customized tenets');
  });

  it('writes templateFile JSON with placeholders and pretty format', async ({ onTestFinished }) => {
    const templatesRoot = await mkTmp(onTestFinished);
    const cwd = await mkTmp(onTestFinished);
    const tpl = join(templatesRoot, 'cfg.tpl.json');
    await writeFile(tpl, '{"agent":"{{AGENT}}"}', 'utf8');

    const items: ProcessedArtifact[] = [
      { id: 'cfg', source: { type: 'templateFile', from: 'cfg.tpl.json', toDir: 'out', outFile: 'config.json' } },
    ];

    const resolved = baseResolved();
    const res = await executeProcessedArtifacts(items, resolved, { cwd, templatesRoot });
    expect(res.written).toBe(1);
    const out = join(cwd, 'out/config.json');
    const content = await fileContent(out);
    expect(JSON.parse(content)).toEqual({ agent: 'claude-code-skills' });
    expect(content.endsWith('\n')).toBe(true);
  });

  it('copies staticDir recursively', async ({ onTestFinished }) => {
    const templatesRoot = await mkTmp(onTestFinished);
    const cwd = await mkTmp(onTestFinished);
    await mkdir(join(templatesRoot, 'static/sub'), { recursive: true });
    await writeFile(join(templatesRoot, 'static/a.txt'), 'A', 'utf8');
    await writeFile(join(templatesRoot, 'static/sub/b.txt'), 'B', 'utf8');

    const items: ProcessedArtifact[] = [
      { id: 's', source: { type: 'staticDir', from: 'static', toDir: 'out/static' } },
    ];

    const resolved = baseResolved();
    const res = await executeProcessedArtifacts(items, resolved, { cwd, templatesRoot });
    expect(res.written).toBe(2);
    expect(await fileContent(join(cwd, 'out/static/a.txt'))).toBe('A');
    expect(await fileContent(join(cwd, 'out/static/sub/b.txt'))).toBe('B');
  });

  it('renders templateDir and derives output filenames', async ({ onTestFinished }) => {
    const templatesRoot = await mkTmp(onTestFinished);
    const cwd = await mkTmp(onTestFinished);
    await mkdir(join(templatesRoot, 'tdir'), { recursive: true });
    await writeFile(join(templatesRoot, 'tdir/a.tpl.md'), 'Hello {{AGENT}}', 'utf8');
    await writeFile(join(templatesRoot, 'tdir/b.tpl.json'), '{"x":"{{AGENT}}"}', 'utf8');
    await writeFile(join(templatesRoot, 'tdir/c.txt'), 'plain', 'utf8');

    const items: ProcessedArtifact[] = [
      { id: 'd', source: { type: 'templateDir', fromDir: 'tdir', toDir: 'out' } },
    ];

    const resolved = baseResolved();
    const res = await executeProcessedArtifacts(items, resolved, { cwd, templatesRoot });
    expect(res.written).toBe(3);
    expect(await fileContent(join(cwd, 'out/a.md'))).toMatch(/Hello claude-code-skills/);
    expect(JSON.parse(await fileContent(join(cwd, 'out/b.json')))).toEqual({ x: 'claude-code-skills' });
    expect(await fileContent(join(cwd, 'out/c.txt'))).toBe('plain');
  });

  it('skips when effectiveOverwrite is skip', async ({ onTestFinished }) => {
    const templatesRoot = await mkTmp(onTestFinished);
    const cwd = await mkTmp(onTestFinished);
    const out = join(cwd, 'out/file.txt');
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, 'OLD', 'utf8');
    await writeFile(join(templatesRoot, 'file.txt'), 'NEW', 'utf8');

    const items: ProcessedArtifact[] = [
      { id: 'f', source: { type: 'staticDir', from: '.', toDir: 'out' } },
    ];

    const resolved = mergeConfigAndArgs(parseArgs(['--overwrite', 'skip']), {}, runtimeDarwin);
    const res = await executeProcessedArtifacts(items, resolved, { cwd, templatesRoot });
    expect(res.skipped).toBeGreaterThan(0);
    expect(await fileContent(out)).toBe('OLD');
  });

  it('overwrites when effectiveOverwrite is force (via --yes + prompt)', async ({ onTestFinished }) => {
    const templatesRoot = await mkTmp(onTestFinished);
    const cwd = await mkTmp(onTestFinished);
    const out = join(cwd, 'out/file.txt');
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, 'OLD', 'utf8');
    await writeFile(join(templatesRoot, 'file.txt'), 'NEW', 'utf8');

    const items: ProcessedArtifact[] = [
      { id: 'f', source: { type: 'staticDir', from: '.', toDir: 'out' } },
    ];

    const resolved = mergeConfigAndArgs(parseArgs(['--yes']), {}, runtimeDarwin); // yes + prompt => force
    const res = await executeProcessedArtifacts(items, resolved, { cwd, templatesRoot });
    expect(res.written).toBeGreaterThan(0);
    expect(await fileContent(out)).toBe('NEW');
  });

  it('backs up and overwrites when backup enabled and overwrite force', async ({ onTestFinished }) => {
    const templatesRoot = await mkTmp(onTestFinished);
    const cwd = await mkTmp(onTestFinished);
    const out = join(cwd, 'out/file.txt');
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, 'OLD', 'utf8');
    await writeFile(join(templatesRoot, 'file.txt'), 'NEW', 'utf8');

    const items: ProcessedArtifact[] = [
      { id: 'f', source: { type: 'staticDir', from: '.', toDir: 'out' } },
    ];

    const resolved = mergeConfigAndArgs(parseArgs(['--backup', '--overwrite', 'force']), {}, runtimeDarwin);
    const res = await executeProcessedArtifacts(items, resolved, { cwd, templatesRoot });
    expect(res.written).toBeGreaterThan(0);
    expect(await fileContent(out)).toBe('NEW');
    const backup = join(cwd, resolved.backupDir, 'out/file.txt');
    expect(await exists(backup)).toBe(true);
    expect(await fileContent(backup)).toBe('OLD');
  });

  describe('onConflict callback in prompt mode', () => {
    it('calls onConflict when file exists and effectiveOverwrite is prompt', async ({ onTestFinished }) => {
      const templatesRoot = await mkTmp(onTestFinished);
      const cwd = await mkTmp(onTestFinished);
      const out = join(cwd, 'out/file.txt');
      await mkdir(dirname(out), { recursive: true });
      await writeFile(out, 'OLD', 'utf8');
      await writeFile(join(templatesRoot, 'file.txt'), 'NEW', 'utf8');

      const items: ProcessedArtifact[] = [
        { id: 'f', source: { type: 'staticDir', from: '.', toDir: 'out' } },
      ];

      const resolved = mergeConfigAndArgs(parseArgs(['--overwrite', 'prompt']), {}, runtimeDarwin);
      let conflictPath: string | undefined;
      const onConflict = async ({ relTargetPath }: ConflictInfo) => {
        conflictPath = relTargetPath;
        return 'overwrite' as const;
      };

      const res = await executeProcessedArtifacts(items, resolved, { cwd, templatesRoot, onConflict });
      expect(conflictPath).toBe(join('out', 'file.txt'));
      expect(res.written).toBeGreaterThan(0);
      expect(await fileContent(out)).toBe('NEW');
    });

    it('respects onConflict "skip" decision', async ({ onTestFinished }) => {
      const templatesRoot = await mkTmp(onTestFinished);
      const cwd = await mkTmp(onTestFinished);
      const out = join(cwd, 'out/file.txt');
      await mkdir(dirname(out), { recursive: true });
      await writeFile(out, 'OLD', 'utf8');
      await writeFile(join(templatesRoot, 'file.txt'), 'NEW', 'utf8');

      const items: ProcessedArtifact[] = [
        { id: 'f', source: { type: 'staticDir', from: '.', toDir: 'out' } },
      ];

      const resolved = mergeConfigAndArgs(parseArgs(['--overwrite', 'prompt']), {}, runtimeDarwin);
      const onConflict = async (_info: ConflictInfo) => 'skip' as const;

      const res = await executeProcessedArtifacts(items, resolved, { cwd, templatesRoot, onConflict });
      expect(res.skipped).toBeGreaterThan(0);
      expect(await fileContent(out)).toBe('OLD');
    });

    it('falls back to skip when onConflict undefined in prompt mode', async ({ onTestFinished }) => {
      const templatesRoot = await mkTmp(onTestFinished);
      const cwd = await mkTmp(onTestFinished);
      const out = join(cwd, 'out/file.txt');
      await mkdir(dirname(out), { recursive: true });
      await writeFile(out, 'OLD', 'utf8');
      await writeFile(join(templatesRoot, 'file.txt'), 'NEW', 'utf8');

      const items: ProcessedArtifact[] = [
        { id: 'f', source: { type: 'staticDir', from: '.', toDir: 'out' } },
      ];

      const resolved = mergeConfigAndArgs(parseArgs(['--overwrite', 'prompt']), {}, runtimeDarwin);
      // No onConflict provided

      const res = await executeProcessedArtifacts(items, resolved, { cwd, templatesRoot });
      expect(res.skipped).toBeGreaterThan(0);
      expect(await fileContent(out)).toBe('OLD');
    });

    it('works with templateFile in prompt mode', async ({ onTestFinished }) => {
      const templatesRoot = await mkTmp(onTestFinished);
      const cwd = await mkTmp(onTestFinished);
      const tpl = join(templatesRoot, 'doc.tpl.md');
      await writeFile(tpl, '# New: {{AGENT}}', 'utf8');
      
      const out = join(cwd, 'out/README.md');
      await mkdir(dirname(out), { recursive: true });
      await writeFile(out, '# Old content', 'utf8');

      const items: ProcessedArtifact[] = [
        { id: 'doc', source: { type: 'templateFile', from: 'doc.tpl.md', toDir: 'out', outFile: 'README.md' } },
      ];

      const resolved = mergeConfigAndArgs(parseArgs(['--overwrite', 'prompt']), {}, runtimeDarwin);
      const onConflict = async (_info: ConflictInfo) => 'overwrite' as const;

      const res = await executeProcessedArtifacts(items, resolved, { cwd, templatesRoot, onConflict });
      expect(res.written).toBe(1);
      expect(await fileContent(out)).toMatch(/New: claude-code-skills/);
    });

  it('creates new files automatically without prompts in prompt mode', async ({ onTestFinished }) => {
      const templatesRoot = await mkTmp(onTestFinished);
      const cwd = await mkTmp(onTestFinished);
      const tpl = join(templatesRoot, 'new-file.tpl.md');
      await writeFile(tpl, '# Brand New: {{AGENT}}', 'utf8');

      const items: ProcessedArtifact[] = [
        { id: 'newdoc', source: { type: 'templateFile', from: 'new-file.tpl.md', toDir: 'out', outFile: 'new-file.md' } },
      ];

      const resolved = mergeConfigAndArgs(parseArgs(['--overwrite', 'prompt']), {}, runtimeDarwin);
      let onConflictCalled = false;
      const onConflict = async (_info: ConflictInfo) => {
        onConflictCalled = true;
        return 'overwrite' as const;
      };

      const res = await executeProcessedArtifacts(items, resolved, { cwd, templatesRoot, onConflict });
      
      // Should create new file without calling onConflict
      expect(onConflictCalled).toBe(false);
      expect(res.written).toBe(1);
      expect(res.skipped).toBe(0);
      
      const out = join(cwd, 'out/new-file.md');
      expect(await exists(out)).toBe(true);
      expect(await fileContent(out)).toMatch(/Brand New: claude-code-skills/);
    });
  });

  it('rejects template destinations that escape the cwd', async ({ onTestFinished }) => {
    const templatesRoot = await mkTmp(onTestFinished);
    const cwd = await mkTmp(onTestFinished);
    await writeFile(join(templatesRoot, 'doc.tpl.md'), 'escape', 'utf8');

    const items: ProcessedArtifact[] = [
      { id: 'doc', source: { type: 'templateFile', from: 'doc.tpl.md', toDir: '..', outFile: 'escape.md' } },
    ];

    const resolved = baseResolved();
    await expect(executeProcessedArtifacts(items, resolved, { cwd, templatesRoot })).rejects.toThrow(/destination path/i);
  });

  it('rejects template sources that escape the templates root', async ({ onTestFinished }) => {
    const templatesRoot = await mkTmp(onTestFinished);
    const cwd = await mkTmp(onTestFinished);
    const outside = join(await mkTmp(onTestFinished), 'secret.tpl.md');
    await writeFile(outside, 'secret', 'utf8');

    const items: ProcessedArtifact[] = [
      { id: 'doc', source: { type: 'templateFile', from: '../secret.tpl.md', toDir: 'out', outFile: 'README.md' } },
    ];

    const resolved = baseResolved();
    await expect(executeProcessedArtifacts(items, resolved, { cwd, templatesRoot })).rejects.toThrow(/source path/i);
  });

  it('rejects writes through symlinked destinations', async ({ onTestFinished }) => {
    const templatesRoot = await mkTmp(onTestFinished);
    const cwd = await mkTmp(onTestFinished);
    const external = await mkTmp(onTestFinished);
    await writeFile(join(templatesRoot, 'doc.tpl.md'), 'symlink target', 'utf8');
    await symlink(external, join(cwd, 'out'), process.platform === 'win32' ? 'junction' : 'dir');

    const items: ProcessedArtifact[] = [
      { id: 'doc', source: { type: 'templateFile', from: 'doc.tpl.md', toDir: 'out', outFile: 'README.md' } },
    ];

    const resolved = baseResolved();
    await expect(executeProcessedArtifacts(items, resolved, { cwd, templatesRoot })).rejects.toThrow(/symlink/i);
  });
});
