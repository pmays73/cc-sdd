#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runCli } from '../dist/index.js';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const packageRoot = path.resolve(scriptDir, '..');
const manifestPath = path.join(packageRoot, 'templates/manifests/opencode-skills.json');
const modelIndex = process.argv.indexOf('--model');
const model = modelIndex >= 0 ? process.argv[modelIndex + 1] : undefined;

if (!model || model.startsWith('--')) {
  console.error('Usage: npm run smoke:opencode -- --model <provider/model>');
  process.exit(2);
}

const feature = 'team-signup';
const brief = `# Team Signup

Organization members can register with an email address. An email must be unique within its organization. If that email already belongs to a member of the same organization, reject signup and do not create an account. The same email may be used in a different organization.
Signup begins from an organization-specific context that identifies the organization before the email is submitted.
If that context does not identify an existing organization, reject signup with a clear error and do not create an account.
Signup collects only the email address; it does not collect a name, password, or other user-provided field.
After all checks pass, create a Member account immediately in the identified organization. Credential setup is a separate later flow; this feature does not create credentials or enable authentication.
Invalid email addresses are rejected with a clear error and no account is created.
Email comparison ignores surrounding whitespace and is case-insensitive.
For this feature, an email is syntactically valid when it contains exactly one @ with at least one character before and after it; signup does not check deliverability.
After the email validity and uniqueness checks pass, signup creates the account immediately; email ownership verification and organization invitations are not part of this feature.
For unknown organization context, invalid email, duplicate email, and successful registration, provide a distinct user-understandable outcome without prescribing exact copy or transport.
After successful account creation, signup confirms that registration succeeded; it does not define a destination afterward. Credential setup and authentication are outside this feature.
`;
const initialRequirements = `# Requirements Document

## Introduction
Allow organization members to register with an email address.

## Ubiquitous Language (Glossary)
- **Organization**: A customer group that manages members.
- **Member**: A person using an organization account.

## Global Invariants
None identified.

## Functional Requirements

## Non-Functional Requirements
None identified.

## Assumptions & External Dependencies
None identified.
`;
const initialSpec = {
  feature_name: feature,
  language: 'en',
  approvals: {
    requirements: { generated: false, approved: false },
    design: { generated: false, approved: false },
    tasks: { generated: false, approved: false },
  },
};

async function prepareFixture(cwd, specTenets) {
  const specDir = path.join(cwd, '.kiro/specs', feature);
  const steeringDir = path.join(cwd, '.kiro/steering');
  await mkdir(specDir, { recursive: true });
  await mkdir(steeringDir, { recursive: true });
  await writeFile(path.join(specDir, 'spec.json'), `${JSON.stringify(initialSpec, null, 2)}\n`);
  await writeFile(path.join(specDir, 'brief.md'), brief);
  await writeFile(path.join(specDir, 'requirements.md'), initialRequirements);
  await writeFile(path.join(steeringDir, 'product.md'), '# Product\nA greenfield organization signup flow.\n');
  await writeFile(path.join(steeringDir, 'tech.md'), '# Technology\nNo product behavior is decided here.\n');
  await writeFile(path.join(steeringDir, 'structure.md'), '# Structure\nGreenfield fixture; no existing code is relevant.\n');
  await writeFile(path.join(steeringDir, 'spec-tenets.md'), specTenets);

  const installErrors = [];
  const exitCode = await runCli(
    [
      '--lang', 'en',
      '--agent', 'opencode-skills',
      '--manifest', manifestPath,
      '--overwrite=force',
    ],
    { platform: process.platform, env: process.env },
    {
      log: () => {},
      error: (message) => installErrors.push(message),
      exit: () => {},
    },
    {},
    { cwd, templatesRoot: packageRoot },
  );
  if (exitCode !== 0 || installErrors.length > 0) {
    throw new Error(`Could not install OpenCode skills into smoke fixture:\n${installErrors.join('\n')}`);
  }
}

function runOpenCode(cwd, title, prompt) {
  let command = process.env.OPENCODE_BIN || 'opencode';
  if (process.platform === 'win32') {
    let shim = /\.(cmd|bat)$/i.test(command) ? command : undefined;
    const isBareCommand = !path.isAbsolute(command) && !/[/\\]/.test(command);
    if (!shim && (!process.env.OPENCODE_BIN || isBareCommand)) {
      const executableName = path.basename(command).replace(/\.(exe|cmd|bat)$/i, '');
      const native = spawnSync('where.exe', [`${executableName}.exe`], { encoding: 'utf8' });
      const nativePath = native.status === 0 ? native.stdout.split(/\r?\n/).find(Boolean) : undefined;
      if (nativePath) command = nativePath;
      else {
        const where = spawnSync('where.exe', [`${executableName}.cmd`], { encoding: 'utf8' });
        shim = where.status === 0 ? where.stdout.split(/\r?\n/).find(Boolean) : undefined;
      }
    }
    if (shim) {
      shim = path.resolve(shim);
      const shimText = existsSync(shim) ? readFileSync(shim, 'utf8') : '';
      const executableReference = shimText.match(/["']?%dp0%\\([^"'\r\n]+?\.exe)["']?/i)?.[1];
      const nativeCli = executableReference
        ? path.resolve(path.dirname(shim), executableReference.replace(/\\/g, path.sep))
        : undefined;
      if (nativeCli && existsSync(nativeCli)) command = nativeCli;
      else {
        throw new Error('Could not resolve OpenCode native executable from opencode.cmd. Set OPENCODE_BIN to its executable path; .cmd/.bat shims are not invoked through a shell.');
      }
    } else if (!process.env.OPENCODE_BIN) {
      throw new Error('OpenCode native executable not found on Windows. Set OPENCODE_BIN to its executable path; .cmd/.bat shims are not invoked through a shell.');
    }
  }
  const result = spawnSync(command, [
    'run',
    '--standalone',
    '--model', model,
    '--auto',
    '--archived',
    '--title', title,
    '--format', 'json',
    prompt,
  ], {
    cwd,
    encoding: 'utf8',
    shell: false,
    timeout: 10 * 60 * 1000,
    maxBuffer: 32 * 1024 * 1024,
  });
  if (result.error) throw new Error(`Could not run OpenCode (${command}): ${result.error.message}`);
  if (result.status !== 0) {
    throw new Error(`OpenCode exited with status ${result.status}.\n${result.stderr || result.stdout}`);
  }

  const events = [];
  const invalidLines = [];
  const stdout = result.stdout.replace(/\uFEFF/g, '');
  for (const [index, line] of stdout.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    try {
      events.push(JSON.parse(line));
    } catch {
      invalidLines.push(index + 1);
    }
  }
  if (invalidLines.length > 0) {
    throw new Error(`OpenCode returned invalid JSONL at line(s): ${invalidLines.join(', ')}`);
  }
  return events;
}

function textOutput(events) {
  return events
    .filter((event) => event.type === 'text' && typeof event.part?.text === 'string')
    .map((event) => event.part.text)
    .join('\n');
}

async function verifyFixture(cwd, mode, events) {
  const specDir = path.join(cwd, '.kiro/specs', feature);
  const requirements = await readFile(path.join(specDir, 'requirements.md'), 'utf8');
  const spec = JSON.parse(await readFile(path.join(specDir, 'spec.json'), 'utf8'));
  const expectedContent = [
    /organization/i,
    /email/i,
    /invalid|malformed|syntax|exactly one\s+`?@/i,
    /case|letter case/i,
    /whitespace/i,
    /different organization|another organization|(?:uniqueness|unique).{0,30}only within (?:the )?(?:identified )?organization|only within (?:the )?(?:identified )?organization/i,
    /confirm.{0,50}(success|registration)|successful registration|registration.*success|signup succeeded/i,
  ];
  for (const pattern of expectedContent) {
    if (!pattern.test(requirements)) {
      throw new Error(`${mode}: generated requirements are missing expected coverage (${pattern}).\n${requirements}`);
    }
  }

  if (spec.approvals.requirements.generated !== true) {
    throw new Error(`${mode}: requirements.generated was not set to true.`);
  }
  if (mode === 'default' && !Array.isArray(spec.requirements_analysis?.open_blocking_decisions)) {
    throw new Error('default: completed analysis did not persist the open-blocker result.');
  }
  if (mode === 'default' && spec.requirements_analysis.open_blocking_decisions.length !== 0) {
    throw new Error('default: completed analysis left unresolved blocking decisions.');
  }
  if (mode === 'off' && (spec.requirements_analysis?.open_blocking_decisions?.length ?? 0) > 0) {
    throw new Error('analysis off: unexpected blocker metadata was introduced.');
  }
  if (spec.approvals.requirements.approved !== false
      || spec.approvals.design.generated !== false
      || spec.approvals.design.approved !== false
      || spec.approvals.tasks.generated !== false
      || spec.approvals.tasks.approved !== false) {
    throw new Error(`${mode}: approval metadata changed or design/tasks were started.`);
  }
  for (const filename of ['design.md', 'tasks.md']) {
    try {
      await readFile(path.join(specDir, filename));
      throw new Error(`${mode}: unexpectedly created ${filename}.`);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }

  const analystPattern = /\b(?:independent|fresh|separate)\b.{0,30}\b(?:requirements|specification).{0,30}\b(?:analysis|analyst|review)\b|\b(?:requirements|specification).{0,30}\b(?:analysis|analyst|review).{0,30}\b(?:subagent|sub-agent|independent)\b/i;
  const delegations = events
    .filter((event) => event.type === 'tool_use'
      && event.part?.type === 'tool'
      && /^(subagent|task|delegate|agent)$/i.test(event.part.tool || ''))
    .map((event) => event.part);
  const analysts = delegations.filter((tool) => {
    const input = Object.values(tool.state?.input || {}).filter((value) => typeof value === 'string').join('\n');
    return analystPattern.test(input);
  });
  if (mode === 'default') {
    const analyst = analysts.find((tool) => tool.state?.status === 'completed');
    if (!analyst) {
      const observed = delegations.map((tool) => tool.tool).join(', ') || 'none';
      throw new Error(`default: no completed independent requirements-analysis subagent was observed (delegation tools: ${observed}).`);
    }
  } else if (analysts.length > 0) {
    throw new Error('analysis off: an independent requirements-analysis subagent was started.');
  }
}

const smokeRoot = await mkdtemp(path.join(os.tmpdir(), 'cc-sdd-opencode-analysis-'));
try {
  const specTenets = await readFile(
    path.join(packageRoot, 'templates/shared/settings/templates/steering/spec-tenets.md'),
    'utf8',
  );
  const cases = [
    {
      mode: 'default',
      title: 'cc-sdd requirements default-analysis smoke',
      args: '',
    },
    {
      mode: 'off',
      title: 'cc-sdd requirements analysis-off smoke',
      args: ' --analysis off',
    },
  ];

  for (const testCase of cases) {
    const cwd = path.join(smokeRoot, testCase.mode);
    await mkdir(cwd, { recursive: true });
    await prepareFixture(cwd, specTenets);
    const prompt = `@kiro-spec-requirements ${feature}${testCase.args}`;
    console.log(`Running OpenCode requirements smoke test (${testCase.mode}) with ${model}...`);
    const events = runOpenCode(cwd, testCase.title, prompt);
    try {
      await verifyFixture(cwd, testCase.mode, events);
    } catch (error) {
      console.error(`OpenCode response:\n${textOutput(events)}`);
      throw error;
    }
    console.log(`PASS: ${testCase.mode} requirements flow`);
  }
  console.log('OpenCode requirements smoke test passed.');
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await rm(smokeRoot, { recursive: true, force: true });
}
