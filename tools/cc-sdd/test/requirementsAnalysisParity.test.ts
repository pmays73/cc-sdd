import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const templatesRoot = join(process.cwd(), 'templates/agents');
const activeProfiles = [
  'antigravity-skills',
  'claude-code-skills',
  'codex-skills',
  'cursor-skills',
  'devin-skills',
  'gemini-cli-skills',
  'github-copilot-skills',
  'opencode-skills',
];

describe('requirements analysis skill parity', () => {
  it('keeps the pre-draft ambiguity guardrails on every active profile', async () => {
    const files = await Promise.all(activeProfiles.map((profile) => readFile(
      join(templatesRoot, profile, 'skills/kiro-spec-requirements/SKILL.md'),
      'utf8',
    )));

    for (const file of files) {
      expect(file).toContain('Actors & Permissions');
      expect(file).toContain('Boundaries & Quotas');
      expect(file).toContain('Failure & Recovery Modes');
      expect(file).toContain('Out-of-Scope Limits');
      expect(file).toContain('`--auto`, `-y`, and `--analysis off` do not authorize assumptions');
      expect(file).toContain('do not write `requirements.md`');
      expect(file).toContain('do not modify `spec.json`');
      expect(file).toContain('Persist their concise descriptions to `requirements_analysis.open_blocking_decisions`');
      const analysisBullet = file.match(/^([ \t]*)- Unless `--analysis off` was supplied/m)?.[1];
      const persistenceBullet = file.match(/^([ \t]*)- If post-draft analysis leaves CRITICAL\/HIGH/m)?.[1];
      expect(persistenceBullet).toBe(analysisBullet);
    }
  });

  it('keeps analyzer instructions identical across active Skills Mode profiles', async () => {
    const files = await Promise.all(activeProfiles.map((profile) => readFile(
      join(templatesRoot, profile, 'skills/kiro-analyze-requirements/SKILL.md'),
      'utf8',
    )));

    const normalized = files.map((file) => file.replace(/^allowed-tools:.*\n/m, ''));
    expect(new Set(normalized).size).toBe(1);
    expect(files[0]).toContain('requirements_analysis.open_blocking_decisions');
    expect(files[0]).toContain('preserve all approval metadata');
  });

  it('checks persisted blockers before design approval on every Skills Mode profile', async () => {
    const files = await Promise.all(activeProfiles.map((profile) => readFile(
      join(templatesRoot, profile, 'skills/kiro-spec-design/SKILL.md'),
      'utf8',
    )));

    for (const file of files) {
      expect(file).toContain('Check persisted requirements-analysis blockers before approvals');
      expect(file).toContain('`-y` cannot bypass this block');
      expect(file).toContain('only if `approvals.requirements.generated` is true');
    }
  });

  it('prevents task generation shortcuts from bypassing persisted blockers', async () => {
    const files = await Promise.all(activeProfiles.map((profile) => readFile(
      join(templatesRoot, profile, 'skills/kiro-spec-tasks/SKILL.md'),
      'utf8',
    )));

    for (const file of files) {
      expect(file).toContain('Check persisted requirements-analysis blockers before approvals');
      expect(file).toContain('`-y` cannot bypass the blocker');
    }
  });

  it('persists revision checks across design, tasks, implementation, and status', async () => {
    const [designs, tasks, implementations, statuses, validators] = await Promise.all([
      Promise.all(activeProfiles.map((profile) => readFile(
        join(templatesRoot, profile, 'skills/kiro-spec-design/SKILL.md'),
        'utf8',
      ))),
      Promise.all(activeProfiles.map((profile) => readFile(
        join(templatesRoot, profile, 'skills/kiro-spec-tasks/SKILL.md'),
        'utf8',
      ))),
      Promise.all(activeProfiles.map((profile) => readFile(
        join(templatesRoot, profile, 'skills/kiro-impl/SKILL.md'),
        'utf8',
      ))),
      Promise.all(activeProfiles.map((profile) => readFile(
        join(templatesRoot, profile, 'skills/kiro-spec-status/SKILL.md'),
        'utf8',
      ))),
      Promise.all(activeProfiles.map((profile) => readFile(
        join(templatesRoot, profile, 'skills/kiro-validate-impl/SKILL.md'),
        'utf8',
      ))),
    ]);

    for (const file of designs) {
      expect(file).toContain('**Check downstream revision state**');
      expect(file).toContain('Record `requirements_analysis.design_requirements_revision`');
    }
    for (const file of tasks) {
      expect(file).toContain('**Check downstream revision state before approvals**');
      expect(file).toContain('Record `requirements_analysis.tasks_requirements_revision`');
      expect(file).toContain('`-y` bypass this check');
    }
    for (const file of implementations) {
      expect(file).toContain('**Check blocker and downstream revision state before task selection or execution**');
      expect(file).toContain('`BLOCKED: STALE_SPEC` before selecting or executing even one task');
      expect(file).toContain('`requirements_analysis.open_blocking_decisions`');
    }
    for (const file of statuses) {
      expect(file).toContain('requirements_analysis.open_blocking_decisions');
      expect(file).toContain('rerun design, approve it, regenerate and approve tasks, then implement');
    }
    for (const file of validators) {
      expect(file).toContain('Any open blocker or stale/missing downstream stamp');
      expect(file).toContain('independent `NO-GO` finding');
    }
  });

  it('keeps unpublished-draft blockers recoverable only through requirements generation', async () => {
    const requirements = await Promise.all(activeProfiles.map((profile) => readFile(
      join(templatesRoot, profile, 'skills/kiro-spec-requirements/SKILL.md'),
      'utf8',
    )));
    const analyzers = await Promise.all(activeProfiles.map((profile) => readFile(
      join(templatesRoot, profile, 'skills/kiro-analyze-requirements/SKILL.md'),
      'utf8',
    )));

    for (const file of requirements) {
      expect(file).toContain('Carry every persisted decision into this run');
      expect(file).toContain('do not discard it or proceed with `--analysis off`');
      expect(file).toContain('When no blocker is already persisted, continue under the normal requirements review gate');
      expect(file).toContain('`requirements_analysis.blocker_source: "unpublished_draft"`');
      expect(file).toContain('increment `requirements_analysis.requirements_revision`');
      expect(file.indexOf('Unless `--analysis off` was supplied')).toBeLessThan(
        file.indexOf('If post-draft analysis leaves CRITICAL/HIGH'),
      );
    }
    for (const file of analyzers) {
      expect(file).toContain('do not analyze the stub or clear the array');
      expect(file).toContain('Never clear an `unpublished_draft` blocker here');
    }
  });

  it('stops Quick when the design phase returns a persisted blocker', async () => {
    const files = await Promise.all(activeProfiles.map((profile) => readFile(
      join(templatesRoot, profile, 'skills/kiro-spec-quick/SKILL.md'),
      'utf8',
    )));

    for (const file of files) {
      expect(file).toContain('If design reports `BLOCKED: CLARIFICATION_REQUIRED`, stop this feature immediately');
      expect(file).toContain('`--auto` does not bypass the block');
    }
  });

  it('keeps deprecated Windsurf from bypassing persisted blockers or fabricating approvals', async () => {
    const design = await readFile(join(templatesRoot, 'windsurf-skills/skills/kiro-spec-design/SKILL.md'), 'utf8');
    const tasks = await readFile(join(templatesRoot, 'windsurf-skills/skills/kiro-spec-tasks/SKILL.md'), 'utf8');

    expect(design).toContain('Check persisted requirements-analysis blockers before approvals');
    expect(design).toContain('only if `approvals.requirements.generated` is true');
    expect(tasks).toContain('Check persisted requirements-analysis blockers before approvals');
    expect(tasks).toContain('`-y` cannot bypass the blocker');
    expect(tasks).toContain('only when both `approvals.requirements.generated` and `approvals.design.generated` are true');
  });

  it('guards persisted blockers in legacy command-mode design and task generators', async () => {
    const commandProfiles = [
      ['claude-code', 'commands/spec-design.md', 'commands/spec-tasks.md'],
      ['codex', 'commands/kiro-spec-design.md', 'commands/kiro-spec-tasks.md'],
      ['cursor', 'commands/spec-design.md', 'commands/spec-tasks.md'],
      ['gemini-cli', 'commands/spec-design.toml', 'commands/spec-tasks.toml'],
      ['github-copilot', 'commands/kiro-spec-design.prompt.md', 'commands/kiro-spec-tasks.prompt.md'],
      ['opencode', 'commands/kiro-spec-design.md', 'commands/kiro-spec-tasks.md'],
      ['windsurf', 'commands/kiro-spec-design.md', 'commands/kiro-spec-tasks.md'],
    ];

    for (const [profile, designPath, tasksPath] of commandProfiles) {
      const design = await readFile(join(templatesRoot, profile, designPath), 'utf8');
      const tasks = await readFile(join(templatesRoot, profile, tasksPath), 'utf8');
      expect(design).toContain('Check persisted requirements-analysis blockers before approvals');
      expect(design).toContain('only if `approvals.requirements.generated` is true');
      expect(tasks).toContain('Check persisted requirements-analysis blockers before approvals');
      expect(tasks).toContain('`-y` cannot bypass the blocker');
      expect(tasks).toContain('only when both `approvals.requirements.generated` and `approvals.design.generated` are true');
      expect(design).toContain('Record the current `requirements_analysis.requirements_revision`');
      expect(tasks).toContain('Record the current requirements revision in `tasks_requirements_revision`');
    }
  });
});
