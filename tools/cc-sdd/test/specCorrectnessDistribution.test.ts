import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { runCli } from '../src/index';

const runtime = { platform: 'darwin' } as const;
const repoRoot = join(process.cwd(), '..', '..');
const templatesRoot = process.cwd();
const workflowSource = join(templatesRoot, 'templates/shared/spec-correctness/workflow.md');
const workspaces: string[] = [];

const openCodeProfile = 'opencode-skills';
const skillRoot = '.opencode/skills';

const expectedSkills = [
  'kiro-debug',
  'kiro-discovery',
  'kiro-impl',
  'kiro-review',
  'kiro-spec-batch',
  'kiro-spec-design',
  'kiro-spec-init',
  'kiro-spec-quick',
  'kiro-spec-requirements',
  'kiro-spec-status',
  'kiro-spec-tasks',
  'kiro-steering',
  'kiro-steering-custom',
  'kiro-validate-design',
  'kiro-validate-gap',
  'kiro-validate-impl',
  'kiro-verify-completion',
];

const hookFiles = [
  'kiro-spec-design/SKILL.md',
  'kiro-validate-design/SKILL.md',
  'kiro-spec-tasks/SKILL.md',
  'kiro-spec-quick/SKILL.md',
  'kiro-spec-batch/SKILL.md',
  'kiro-impl/SKILL.md',
  'kiro-review/SKILL.md',
  'kiro-verify-completion/SKILL.md',
  'kiro-validate-impl/SKILL.md',
  'kiro-impl/templates/implementer-prompt.md',
  'kiro-impl/templates/reviewer-prompt.md',
];

const fixedRecordText = [
  '## Correctness Properties',
  '### Source-clause assessments',
  '### PROP-01',
  '### Property definition',
  '## Correctness Evidence',
  '#### Run RUN-<n>',
  '**Task:**',
  '**Source clauses:**',
  '**Report links:**',
  '**Tool status:**',
  '**Run outcome:**',
  '**Assertion reach:**',
  '**Generated cases:**',
  '**Coverage:**',
  '**Verification verdict:**',
  'PROP-01',
  'R1',
  'C1',
  'RUN-1',
  '`property proposed`',
  '`no property`',
  '`unresolved`',
  '`not run`',
  '`execution problem`',
  '`assertion failure`',
  '`pass`',
  '`verified`',
  '`unverified`',
  '`independent`',
  '`inline`',
];

const requiredRuleSections = [
  '## Correctness Properties',
  '### Source-clause assessments',
  '### Property definition',
  '## Design review',
  '## Task planning',
  '## Correctness Evidence',
  '## Evidence context and input consistency',
  '## Property review and verification verdict',
  '## Evidence ownership, recovery, and completion',
];

const makeWorkspace = async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'ccsdd-spec-correctness-distribution-'));
  workspaces.push(cwd);
  return cwd;
};

const install = async (
  cwd: string,
  agent: string,
  options: { lang?: string; kiroDir?: string; manifest?: string } = {},
) => {
  const logs: string[] = [];
  const errors: string[] = [];
  const manifest = options.manifest ?? join(repoRoot, `tools/cc-sdd/templates/manifests/${agent}.json`);
  const args = [
    '--agent',
    agent,
    '--manifest',
    manifest,
    '--lang',
    options.lang ?? 'en',
    '--overwrite=force',
  ];
  if (options.kiroDir) args.push('--kiro-dir', options.kiroDir);
  const code = await runCli(
    args,
    runtime,
    { log: (value) => logs.push(value), error: (value) => errors.push(value), exit: () => {} },
    {},
    { cwd, templatesRoot },
  );
  expect(errors, `${agent} installer errors`).toEqual([]);
  expect(code, `${agent} install exit code`).toBe(0);
  return logs.join('\n');
};

const allFiles = async (directory: string): Promise<string[]> => {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory() ? allFiles(path) : [path];
    }),
  );
  return nested.flat();
};

const slashPath = (path: string) => path.split(sep).join('/');

const assertRuleAndHooks = async (
  cwd: string,
  kiroDir: string,
) => {
  const installedRule = join(cwd, kiroDir, 'settings/spec-correctness/workflow.md');
  const workspaceFiles = await allFiles(cwd);
  const ruleFiles = workspaceFiles.filter((path) => path.endsWith(`${sep}workflow.md`));
  expect(ruleFiles.map((path) => relative(cwd, path))).toEqual([
    join(kiroDir, 'settings/spec-correctness/workflow.md'),
  ]);
  const sourceRule = await readFile(workflowSource, 'utf8');
  const installedRuleText = await readFile(installedRule, 'utf8');
  expect(installedRuleText).toBe(sourceRule);
  for (const section of requiredRuleSections) expect(installedRuleText).toContain(section);

  const resourceReference = slashPath(join(kiroDir, 'settings/spec-correctness/workflow.md'));
  for (const hook of hookFiles) {
    const content = await readFile(join(cwd, skillRoot, hook), 'utf8');
    expect(content, `${hook} references the resolved rule`).toContain(resourceReference);
    expect(content, `${hook} has no unresolved settings placeholder`).not.toContain('{{KIRO_DIR}}');
  }
};

afterEach(async () => {
  await Promise.all(workspaces.splice(0).map((cwd) => rm(cwd, { recursive: true, force: true })));
});

describe('shared correctness workflow distribution', () => {
  it('installs exactly one rule and preserves OpenCode Skills assets', async () => {
    const cwd = await makeWorkspace();
    const output = await install(cwd, openCodeProfile);
    const installedSkills = join(cwd, skillRoot);

    expect((await readdir(installedSkills, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort())
      .toEqual([...expectedSkills].sort());
    await assertRuleAndHooks(cwd, '.kiro');
    expect(await readFile(join(cwd, '.kiro/settings/templates/specs/init.json'), 'utf8')).toContain('"language": "en"');
    expect(await readFile(join(installedSkills, 'kiro-spec-quick/SKILL.md'), 'utf8')).toContain('**Strict write hold:**');
    expect(output).toMatch(/\d+\/\d+ files written/);
  });

  it('instructs OpenCode to persist manual run evidence before review or an incomplete return', async () => {
    const cwd = await makeWorkspace();
    await install(cwd, 'opencode-skills', { kiroDir: '.project/kiro' });
    const skill = await readFile(join(cwd, '.opencode/skills/kiro-impl/SKILL.md'), 'utf8');
    const manualMode = skill.split('### Manual Mode (main context)')[1];
    expect(manualMode).toContain('scripts/property-run.cjs');
    expect(manualMode).toContain('before review or any blocked/incomplete return, including `--review off`');
    expect(manualMode.indexOf('**RECORD THE ATTEMPT**')).toBeLessThan(manualMode.indexOf('**REVIEW**'));
    expect(manualMode).toContain('**Run record check before reporting:** In manual mode, re-read `tasks.md` before returning.');
    const runner = 'skills/kiro-impl/scripts/property-run.cjs';
    expect(await readFile(join(cwd, '.opencode', runner), 'utf8')).toBe(
      await readFile(join(templatesRoot, 'templates/agents/opencode-skills', runner), 'utf8'),
    );
  });

  it('keeps fixed English record keys, IDs, and status tokens in a Japanese custom-root install', async () => {
    const cwd = await makeWorkspace();
    const customKiroDir = '.project/kiro';
    await install(cwd, openCodeProfile, { lang: 'ja', kiroDir: customKiroDir });

    const installedRule = await readFile(
      join(cwd, customKiroDir, 'settings/spec-correctness/workflow.md'),
      'utf8',
    );
    for (const token of fixedRecordText) expect(installedRule).toContain(token);
    await assertRuleAndHooks(cwd, customKiroDir);
    expect(await readdir(join(cwd, '.kiro'), { withFileTypes: true }).catch(() => [])).toEqual([]);
    const settings = JSON.parse(await readFile(join(cwd, customKiroDir, 'settings/templates/specs/init.json'), 'utf8'));
    expect(settings.language).toBe('ja');
  });

  it.each([
    { id: 'antigravity-skills', manifest: 'antigravity-skills.json' },
    { id: 'claude-code-skills', manifest: 'claude-code-skills.json' },
    { id: 'codex-skills', manifest: 'codex-skills.json' },
    { id: 'cursor-skills', manifest: 'cursor-skills.json' },
    { id: 'devin-skills', manifest: 'devin-skills.json' },
    { id: 'gemini-cli-skills', manifest: 'gemini-cli-skills.json' },
    { id: 'github-copilot-skills', manifest: 'github-copilot-skills.json' },
    { id: 'windsurf', manifest: 'windsurf.json' },
    { id: 'windsurf-skills', manifest: 'windsurf-skills.json' },
    { id: 'qwen-code', manifest: 'qwen-code.json' },
  ])('does not distribute the correctness rule through excluded $id assets', async (profile) => {
    const cwd = await makeWorkspace();
    await install(cwd, profile.id, {
      manifest: join(repoRoot, `tools/cc-sdd/templates/manifests/${profile.manifest}`),
    });
    const workspaceFiles = await allFiles(cwd);
    expect(workspaceFiles.some((path) => path.endsWith(`${sep}workflow.md`))).toBe(false);
    expect(workspaceFiles.length).toBeGreaterThan(0);
    expect(await readFile(join(cwd, '.kiro/settings/templates/specs/init.json'), 'utf8')).toContain('"language": "en"');
  });
});
