import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const templatesRoot = join(import.meta.dirname, '..', 'templates');
const agentRoot = join(templatesRoot, 'agents', 'opencode-skills');
const skills = {
  requirements: join(agentRoot, 'skills', 'kiro-spec-requirements', 'SKILL.md'),
  design: join(agentRoot, 'skills', 'kiro-spec-design', 'SKILL.md'),
  tasks: join(agentRoot, 'skills', 'kiro-spec-tasks', 'SKILL.md'),
};
const read = (path: string) => readFile(path, 'utf8');

describe('OpenCode Skills specification workflow guards', () => {
  it('documents OpenCode skill invocation and original-message argument parsing', async () => {
    const guide = await read(join(agentRoot, 'docs', 'AGENTS.md'));
    const registry = await read(join(templatesRoot, '..', 'src', 'agents', 'registry.ts'));
    expect(guide).toContain('mentioning its exact ID as `@kiro-<skill-name>`');
    expect(guide).toContain('`@kiro-spec-quick "<what to build>" [--auto]`');
    expect(guide).toContain('`@kiro-spec-status [feature-name]`');
    expect(guide).toContain('OpenCode does not substitute positional placeholders into a skill body');
    expect(guide).not.toMatch(/(?:^|[\s"`])\/kiro-(?:spec|validate)-/);

    const opencodeSkillsDefinition = registry.slice(
      registry.indexOf("'opencode-skills': {"),
      registry.indexOf("'antigravity-skills': {"),
    );
    expect(opencodeSkillsDefinition).toContain('`@kiro-spec-init <what-to-build>`');
    expect(opencodeSkillsDefinition).toContain('`@kiro-discovery <idea>`');
    expect(opencodeSkillsDefinition).toContain('`@kiro-spec-quick <what-to-build> [--auto]`');
    expect(opencodeSkillsDefinition).not.toContain('`/kiro-');
  });

  it('treats an empty initialized requirements stub as new, without legacy-ID mapping', async () => {
    const requirements = await read(skills.requirements);
    expect(requirements).toContain('An initialized requirements stub with no substantive requirements or acceptance criteria has no legacy IDs');
    expect(requirements).toContain('assign hierarchical IDs without asking for a mapping');
    expect(requirements).toContain('wait for approval before writing');
    expect(requirements).toContain('approvals.requirements.approved: false');
    expect(requirements).toContain('approvals.design.generated: false');
    expect(requirements).toContain('approvals.design.approved: false');
    expect(requirements).toContain('approvals.tasks.generated: false');
    expect(requirements).toContain('approvals.tasks.approved: false');
  });

  it('parses design skill arguments from the original invocation and gates approval writes', async () => {
    const design = await read(skills.design);
    expect(design).toContain('For a direct invocation, parse the original user message after `@kiro-spec-design`');
    expect(design).toContain('explicit `Skill invocation:` line in the parent task');
    expect(design).toContain('Require a full-token match for `^(?:');
    expect(design).not.toMatch(/specs\/\$1/);

    const preflight = design.indexOf('**Preflight requirements approval before any writes**');
    const discovery = design.indexOf('### Step 2: Discovery & Analysis');
    const finalize = design.indexOf('2. **Update Metadata**');
    expect(preflight).toBeGreaterThanOrEqual(0);
    expect(discovery).toBeGreaterThan(preflight);
    expect(finalize).toBeGreaterThan(discovery);
    expect(design.slice(preflight, discovery)).toContain('requirements.md');
    expect(design.slice(preflight, discovery)).toContain('approvals.requirements.generated === true');
    expect(design.slice(preflight, discovery)).toContain('approvals.tasks.approved: false');
    expect(design.slice(preflight, discovery)).toContain('Do not write an approval during preflight');
    expect(design.slice(finalize)).toContain('one complete update');
    expect(design.slice(preflight, discovery)).toContain('approvals.tasks.generated: false');
    expect(design).toContain('`-y` cannot approve these requirements');
  });

  it('validates both upstream approvals before task writes and applies sequential independently', async () => {
    const tasks = await read(skills.tasks);
    expect(tasks).toContain('For a direct invocation, parse the original user message after `@kiro-spec-tasks`');
    expect(tasks).toContain('explicit `Skill invocation:` line in the parent task');
    expect(tasks).toContain('Require a full-token match for `^(?:');
    expect(tasks).toContain('`-y` and `--sequential` independently');
    expect(tasks).toContain('regardless of order');
    expect(tasks).not.toMatch(/specs\/\$1/);

    const preflight = tasks.indexOf('**Preflight upstream artifacts and approvals before any writes**');
    const generate = tasks.indexOf('### Step 2: Generate Implementation Tasks');
    const finalize = tasks.indexOf('### Step 4: Finalize');
    expect(preflight).toBeGreaterThanOrEqual(0);
    expect(generate).toBeGreaterThan(preflight);
    expect(finalize).toBeGreaterThan(generate);
    const preflightText = tasks.slice(preflight, generate);
    expect(preflightText).toContain('requirements.md');
    expect(preflightText).toContain('design.md');
    expect(preflightText).toContain('approvals.requirements.generated === true');
    expect(preflightText).toContain('approvals.design.generated === true');
    expect(preflightText).toContain('Do not write approval metadata during preflight');
    expect(tasks.slice(finalize)).toContain('Update `spec.json` once for generation');
    expect(tasks.slice(finalize)).toContain('separate approval-only update to `spec.json`');
    expect(tasks).toContain('omit markers when sequential mode requested');
    expect(tasks).toContain('`-y` cannot approve that artifact');
    expect(tasks).toContain('Keep `--sequential` in either retry command');
  });

  it('uses the OpenCode skill form in recovery guidance and does not rely on command placeholders', async () => {
    for (const [phase, path] of Object.entries(skills)) {
      const content = await read(path);
      expect(content, phase).toContain(`@kiro-spec-${phase}`);
      expect(content, phase).not.toMatch(/(?:^|[\s"`])\/kiro-(?:spec|validate)-/);
      expect(content, phase).not.toMatch(/specs\/\$[0-9]/);
    }

    const requirements = await read(skills.requirements);
    const design = await read(skills.design);
    const tasks = await read(skills.tasks);
    expect(requirements).toContain('@kiro-spec-design <feature-name> -y');
    expect(design).toContain('@kiro-spec-tasks <feature-name> -y');
    expect(tasks).toContain('@kiro-impl <feature-name>');
  });

  it('passes explicit arguments to delegated specification phases', async () => {
    const skillRoot = join(agentRoot, 'skills');
    const quick = await read(join(skillRoot, 'kiro-spec-quick', 'SKILL.md'));
    const batch = await read(join(skillRoot, 'kiro-spec-batch', 'SKILL.md'));
    for (const invocation of ['requirements {feature-name}', 'design {feature-name} -y', 'tasks {feature-name} -y']) {
      expect(quick).toContain(`Skill invocation: @kiro-spec-${invocation}`);
      expect(batch).toContain(`Skill invocation: @kiro-spec-${invocation}`);
    }
    expect(batch).toContain('Skip generation for features marked `[x]` or with an existing `tasks.md`');
  });
});
