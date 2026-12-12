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

  it('allows disclosed inline analysis when native delegation is unavailable', async () => {
    const files = await Promise.all(activeProfiles.map((profile) => readFile(
      join(templatesRoot, profile, 'skills/kiro-spec-requirements/SKILL.md'),
      'utf8',
    )));
    for (const file of files) {
      expect(file).toContain('native delegation is optional, not a prerequisite');
      expect(file).toContain('complete the full deep analysis inline and explicitly state in the final report');
      expect(file).toContain('it was completed inline and was not independent');
      expect(file).toContain('Inline analysis satisfies the active-analysis requirement');
      expect(file).toContain('If an explicitly requested analyst model/profile cannot be selected, stop');
    }
  });

  it('requires active analysis and blocker recovery in command and agent profiles', async () => {
    const requirementCommands = [
      ['claude-code', 'commands/spec-requirements.md'],
      ['codex', 'commands/kiro-spec-requirements.md'],
      ['cursor', 'commands/spec-requirements.md'],
      ['gemini-cli', 'commands/spec-requirements.toml'],
      ['github-copilot', 'commands/kiro-spec-requirements.prompt.md'],
      ['opencode', 'commands/kiro-spec-requirements.md'],
      ['windsurf', 'commands/kiro-spec-requirements.md'],
      ['claude-code-agent', 'agents/spec-requirements.md'],
      ['opencode-agent', 'agents/spec-requirements.md'],
      ['claude-code-agent', 'commands/spec-requirements.md'],
      ['opencode-agent', 'commands/kiro-spec-requirements.md'],
    ] as const;
    for (const [profile, relativePath] of requirementCommands) {
      const file = await readFile(join(templatesRoot, profile, relativePath), 'utf8');
      expect(file).toContain('`--analysis auto|off`');
      expect(file).toContain('requirements-analysis.md');
      expect(file).toContain('persisted blockers');
      expect(file).toContain('unpublished_draft');
      expect(file).toContain('full analysis inline');
      expect(file).toContain('bypass');
    }
    for (const [profile, relativePath] of [
      ['claude-code-agent', 'commands/spec-requirements.md'],
      ['opencode-agent', 'commands/kiro-spec-requirements.md'],
    ] as const) {
      const file = await readFile(join(templatesRoot, profile, relativePath), 'utf8');
      expect(file).toContain('Invocation arguments: $ARGUMENTS');
      expect(file).toContain('Pass the original flags through to the subagent');
    }
    const wrappers = [
      ['claude-code-agent', 'commands/spec-requirements.md'],
      ['opencode-agent', 'commands/kiro-spec-requirements.md'],
    ] as const;
    for (const [profile, relativePath] of wrappers) {
      const command = await readFile(join(templatesRoot, profile, relativePath), 'utf8');
      expect(command).toContain('First extract and remove the supported');
      expect(command).toContain('Resolve the feature name as the first remaining positional argument');
      expect(command).toContain('Use this resolved feature consistently below; do not use `$1`');
      expect(command).not.toContain('specs/$1/');
      expect(command).not.toContain('validate-gap $1');
    }
    const directCommands = [
      ['claude-code', 'commands/spec-requirements.md'],
      ['codex', 'commands/kiro-spec-requirements.md'],
      ['cursor', 'commands/spec-requirements.md'],
      ['gemini-cli', 'commands/spec-requirements.toml'],
      ['github-copilot', 'commands/kiro-spec-requirements.prompt.md'],
      ['opencode', 'commands/kiro-spec-requirements.md'],
      ['windsurf', 'commands/kiro-spec-requirements.md'],
    ] as const;
    for (const [profile, relativePath] of directCommands) {
      const command = await readFile(join(templatesRoot, profile, relativePath), 'utf8');
      if (profile === 'gemini-cli') {
        expect(command).toContain('Parse the full invocation string supplied in the `arguments` field (`{{args}}`)');
      } else {
        expect(command).toContain('Parse the full invocation string in `$ARGUMENTS`');
      }
      expect(command).toContain('resolve the feature as the first remaining positional argument');
      expect(command).toContain('specs/<resolved-feature>/spec.json');
      expect(command).not.toContain('specs/$1/');
    }
  });

  it('keeps command-mode clarification gates aligned with the shared ambiguity gate', async () => {
    const commandPaths = [
      ['claude-code', 'commands/spec-requirements.md'],
      ['codex', 'commands/kiro-spec-requirements.md'],
      ['cursor', 'commands/spec-requirements.md'],
      ['gemini-cli', 'commands/spec-requirements.toml'],
      ['github-copilot', 'commands/kiro-spec-requirements.prompt.md'],
      ['opencode', 'commands/kiro-spec-requirements.md'],
      ['windsurf', 'commands/kiro-spec-requirements.md'],
      ['claude-code-agent', 'agents/spec-requirements.md'],
      ['opencode-agent', 'agents/spec-requirements.md'],
    ] as const;
    for (const [profile, relativePath] of commandPaths) {
      const file = await readFile(join(templatesRoot, profile, relativePath), 'utf8');
      expect(file).toContain('unspecified dimensions alone do not require clarification');
      expect(file).toContain('materially changes behavior, scope, permissions, or verification');
    }
    const windsurfSkills = await readFile(
      join(templatesRoot, 'windsurf-skills/skills/kiro-spec-requirements/SKILL.md'),
      'utf8',
    );
    expect(windsurfSkills).toContain('Unspecified dimensions alone do not require clarification');
    expect(windsurfSkills).toContain('materially changes behavior, scope, permissions, or verification');
  });

  it('treats initialization stubs as new specs for requirement IDs across all profiles', async () => {
    const requirementTemplates = [
      ['antigravity-skills', 'skills/kiro-spec-requirements/SKILL.md'],
      ['claude-code-skills', 'skills/kiro-spec-requirements/SKILL.md'],
      ['codex-skills', 'skills/kiro-spec-requirements/SKILL.md'],
      ['cursor-skills', 'skills/kiro-spec-requirements/SKILL.md'],
      ['devin-skills', 'skills/kiro-spec-requirements/SKILL.md'],
      ['gemini-cli-skills', 'skills/kiro-spec-requirements/SKILL.md'],
      ['github-copilot-skills', 'skills/kiro-spec-requirements/SKILL.md'],
      ['opencode-skills', 'skills/kiro-spec-requirements/SKILL.md'],
      ['windsurf-skills', 'skills/kiro-spec-requirements/SKILL.md'],
      ['claude-code', 'commands/spec-requirements.md'],
      ['codex', 'commands/kiro-spec-requirements.md'],
      ['cursor', 'commands/spec-requirements.md'],
      ['gemini-cli', 'commands/spec-requirements.toml'],
      ['github-copilot', 'commands/kiro-spec-requirements.prompt.md'],
      ['opencode', 'commands/kiro-spec-requirements.md'],
      ['windsurf', 'commands/kiro-spec-requirements.md'],
      ['claude-code-agent', 'agents/spec-requirements.md'],
      ['opencode-agent', 'agents/spec-requirements.md'],
    ] as const;
    for (const [profile, relativePath] of requirementTemplates) {
      const file = await readFile(join(templatesRoot, profile, relativePath), 'utf8');
      expect(file).toContain('For a new spec or an initialization stub with no substantive requirements');
      expect(file).toContain('do not treat absent stub IDs as legacy defects or ask for an ID mapping');
      expect(file).toContain('Preserve valid numeric IDs in substantive existing specs');
      expect(file).toContain('Only for a substantive legacy spec with missing or malformed IDs');
      expect(file).toContain('**Requirement IDs**: Use unique hierarchical IDs for new specs and initialization stubs with no substantive requirements');
    }

    const tenets = await readFile(
      join(templatesRoot, '../shared/settings/templates/steering/spec-tenets.md'),
      'utf8',
    );
    const reviewGate = await readFile(
      join(templatesRoot, '../shared/settings/rules/requirements-review-gate.md'),
      'utf8',
    );
    expect(tenets).toContain('Treat an initialization stub with no substantive requirements as a new document');
    expect(reviewGate).toContain('Treat an initialization stub with no substantive requirements or criteria as a new specification');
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
      expect(file).toContain('require `design_revision` to exist');
      expect(file).toContain('`requirements_analysis.design_revision` exists');
      expect(file).toContain('treat tasks as stale and regenerate them now');
      expect(file).toContain('`"unpublished_draft"`');
      expect(file).toContain('standalone analysis cannot clear a blocker');
      expect(file).toContain('`-y` bypass this check');
    }
    for (const file of implementations) {
      expect(file).toContain('**Check blocker and downstream revision state before task selection or execution**');
      expect(file).toContain('`BLOCKED: STALE_SPEC` before selecting or executing even one task');
      expect(file).toContain('`requirements_analysis.open_blocking_decisions`');
      expect(file).toContain('Independently, whenever `design_revision` exists');
    }
    for (const file of statuses) {
      expect(file).toContain('requirements_analysis.open_blocking_decisions');
      expect(file).toContain('rerun design, approve it, regenerate and approve tasks, then implement');
    }
    for (const file of validators) {
      expect(file).toContain('Any open blocker is an independent `NO-GO`');
      expect(file).toContain('Any applicable stale/missing downstream stamp');
    }
  });

  it('keeps blocker recovery source-aware and delegated-agent revisions guarded', async () => {
    const designSkills = await Promise.all(activeProfiles.map((profile) => readFile(
      join(templatesRoot, profile, 'skills/kiro-spec-design/SKILL.md'),
      'utf8',
    )));
    for (const file of designSkills) {
      expect(file).toContain('`"unpublished_draft"`');
      expect(file).toContain('standalone analysis cannot clear a blocker');
    }

    for (const profile of ['claude-code-agent', 'opencode-agent']) {
      const requirements = await readFile(join(templatesRoot, profile, 'agents/spec-requirements.md'), 'utf8');
      const design = await readFile(join(templatesRoot, profile, 'agents/spec-design.md'), 'utf8');
      const tasks = await readFile(join(templatesRoot, profile, 'agents/spec-tasks.md'), 'utf8');
      const validator = await readFile(join(templatesRoot, profile, 'agents/validate-impl.md'), 'utf8');
      expect(requirements).toContain('increment `requirements_analysis.requirements_revision`');
      expect(design).toContain('Increment `requirements_analysis.design_revision`');
      expect(tasks).toContain('`tasks_design_revision`');
      expect(tasks).toContain('require `design_revision` to exist');
      expect(validator).toContain('Persisted requirements-analysis gate');
      expect(validator).toContain('even when `requirements_revision` is absent');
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
      expect(design).toContain('Always increment `design_revision`');
      expect(tasks).toContain('Check persisted requirements-analysis blockers before approvals');
      expect(tasks).toContain('`-y` cannot bypass the blocker');
      expect(tasks).toContain('only when both `approvals.requirements.generated` and `approvals.design.generated` are true');
      expect(design).toContain('Record the current `requirements_analysis.requirements_revision`');
      expect(tasks).toContain('Record the current requirements revision in `tasks_requirements_revision`');
      expect(tasks).toContain('require `design_revision` to exist');
    }
  });

  it('enforces legacy implementation freshness independently of requirements revisions', async () => {
    const commandImplementations = [
      ['claude-code', 'commands/spec-impl.md'],
      ['codex', 'commands/kiro-spec-impl.md'],
      ['cursor', 'commands/spec-impl.md'],
      ['gemini-cli', 'commands/spec-impl.toml'],
      ['github-copilot', 'commands/kiro-spec-impl.prompt.md'],
      ['opencode', 'commands/kiro-spec-impl.md'],
      ['windsurf', 'commands/kiro-spec-impl.md'],
    ];
    for (const [profile, relativePath] of commandImplementations) {
      const file = await readFile(join(templatesRoot, profile, relativePath), 'utf8');
      expect(file).toContain('Independently, whenever `design_revision` exists');
      expect(file).toContain('require `tasks_design_revision` to equal it');
    }

    for (const profile of ['claude-code-agent', 'opencode-agent']) {
      const file = await readFile(join(templatesRoot, profile, 'agents/spec-impl.md'), 'utf8');
      expect(file).toContain('Independently, whenever `design_revision` exists');
      expect(file).toContain('require `tasks_design_revision` to equal it');
    }
  });

  it('requires design revisions in validators and checks legacy status freshness independently', async () => {
    const activeValidators = await Promise.all(activeProfiles.map((profile) => readFile(
      join(templatesRoot, profile, 'skills/kiro-validate-impl/SKILL.md'),
      'utf8',
    )));
    for (const file of activeValidators) {
      expect(file).toContain('Whenever `requirements_revision` exists, `design_revision` must also exist');
    }

    const commandValidators = [
      ['claude-code', 'commands/validate-impl.md'],
      ['codex', 'commands/kiro-validate-impl.md'],
      ['cursor', 'commands/validate-impl.md'],
      ['gemini-cli', 'commands/validate-impl.toml'],
      ['github-copilot', 'commands/kiro-validate-impl.prompt.md'],
      ['opencode', 'commands/kiro-validate-impl.md'],
      ['windsurf', 'commands/kiro-validate-impl.md'],
    ];
    for (const [profile, relativePath] of commandValidators) {
      const file = await readFile(join(templatesRoot, profile, relativePath), 'utf8');
      expect(file).toContain('Whenever `requirements_revision` exists, require `design_revision` to exist');
    }
    for (const profile of ['claude-code-agent', 'opencode-agent']) {
      const file = await readFile(join(templatesRoot, profile, 'agents/validate-impl.md'), 'utf8');
      expect(file).toContain('Whenever `requirements_revision` exists, require `design_revision` to exist');
    }
    const opencodeAgentCommand = await readFile(
      join(templatesRoot, 'opencode-agent/commands/kiro-validate-impl.md'),
      'utf8',
    );
    expect(opencodeAgentCommand).toContain('Whenever `requirements_revision` exists, `design_revision` must also exist');

    for (const [profile, relativePath] of [
      ['claude-code', 'commands/spec-status.md'],
      ['claude-code-agent', 'commands/spec-status.md'],
      ['codex', 'commands/kiro-spec-status.md'],
      ['cursor', 'commands/spec-status.md'],
      ['gemini-cli', 'commands/spec-status.toml'],
      ['github-copilot', 'commands/kiro-spec-status.prompt.md'],
      ['opencode-agent', 'commands/kiro-spec-status.md'],
      ['opencode', 'commands/kiro-spec-status.md'],
      ['windsurf', 'commands/kiro-spec-status.md'],
    ]) {
      const status = await readFile(join(templatesRoot, profile, relativePath), 'utf8');
      expect(status).toContain('Whenever `requirements_revision` exists, require `design_revision` to exist');
      expect(status).toContain('`design_requirements_revision` and `tasks_requirements_revision` must each equal `requirements_revision`');
      expect(status).toContain('Independently, whenever `design_revision` exists');
      expect(status).toContain('`tasks_design_revision` to equal `design_revision`');
    }

    for (const profile of [...activeProfiles, 'windsurf-skills']) {
      const status = await readFile(
        join(templatesRoot, profile, 'skills/kiro-spec-status/SKILL.md'),
        'utf8',
      );
      expect(status).toContain('Whenever `requirements_revision` exists, require `design_revision` to exist');
      expect(status).toContain('`design_requirements_revision` and `tasks_requirements_revision` must each equal `requirements_revision`');
      expect(status).toContain('Independently, whenever `design_revision` exists');
      expect(status).toContain('`tasks_design_revision` to equal `design_revision`');
    }
  });
});
