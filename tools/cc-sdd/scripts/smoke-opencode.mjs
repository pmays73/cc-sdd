#!/usr/bin/env node
import assert from 'node:assert/strict';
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
Anyone with that context may initiate signup, regardless of how they obtained or opened the context; no specific channel or organization-provided entry point is required. The person does not need to be an existing member, pre-authorized by the organization, or invited.
If that context does not identify an existing organization, reject signup with a clear error and do not create an account.
Signup collects only the email address; it does not collect a name, password, or other user-provided field.
After all checks pass, create a Member account immediately in the identified organization. Credential setup is a separate later flow; this feature does not create credentials or enable authentication.
Do not verify email ownership before creating the account; the person does not need to prove control of the address.
Invalid email addresses are rejected with a clear error and no account is created.
Email comparison ignores surrounding whitespace and is case-insensitive.
For validation, remove surrounding whitespace before checking email syntax; use the resulting normalized email for comparison and storage.
When creating an account, store the normalized email with surrounding whitespace removed and letters lowercased.
Each signup is identified only by its normalized email within the organization; different email addresses may create separate Member accounts, and the feature does not attempt to identify or deduplicate the same person across addresses.
If a temporary service or dependency failure prevents account creation, create no account, report a distinct temporary failure, and allow the person to retry. A retry reruns the validity and uniqueness checks; if the email has since been registered, report a duplicate instead of creating another account.
If concurrent signup attempts use the same normalized email in the same organization, exactly one attempt that passes the checks shall create an account; every other attempt is rejected as a duplicate, not reported as a temporary failure. Do not weaken this requirement to "at most one" successful account.
For this feature, after trimming surrounding whitespace, an email is syntactically valid if and only if it contains exactly one @ with at least one character before and after it. This is the exhaustive syntax rule: do not apply any other character or format restrictions, and do not check deliverability.
After the email validity and uniqueness checks pass, signup creates the account immediately; email ownership verification and organization invitations are not part of this feature.
For unknown organization context, invalid email, duplicate email, and successful registration, provide a distinct user-understandable outcome without prescribing exact copy or transport.
After successful account creation, signup confirms that the Member account was created, not merely that the request was received; it does not define a destination afterward. Credential setup and authentication are outside this feature.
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
const successConfirmation = /confirm.{0,50}(success|registration|account creation|account was created)|confirmation.{0,50}account was created|successful registration|registration.*success|signup succeeded|\b(?:report|reports|reported|provide|provides|provided|return|returns|returned|state|states|stated)\b.{0,50}\baccount was created\b/i;
const initialSpec = {
  feature_name: feature,
  language: 'en',
  phase: 'initialized',
  requirements_analysis: {
    open_blocking_decisions: [],
  },
  approvals: {
    requirements: { generated: false, approved: false },
    design: { generated: false, approved: false },
    tasks: { generated: false, approved: false },
  },
  ready_for_implementation: false,
};

async function prepareFixture(cwd, specTenets, fixtureBrief = brief) {
  const specDir = path.join(cwd, '.kiro/specs', feature);
  const steeringDir = path.join(cwd, '.kiro/steering');
  await mkdir(specDir, { recursive: true });
  await mkdir(steeringDir, { recursive: true });
  await writeFile(path.join(specDir, 'spec.json'), `${JSON.stringify(initialSpec, null, 2)}\n`);
  await writeFile(path.join(specDir, 'brief.md'), fixtureBrief);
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
    let nativeExecutableResolved = Boolean(process.env.OPENCODE_BIN && /\.(exe)$/i.test(command));
    const isBareCommand = !path.isAbsolute(command) && !/[/\\]/.test(command);
    if (shim && isBareCommand) {
      const located = spawnSync('where.exe', [command], { encoding: 'utf8' });
      shim = located.status === 0 ? located.stdout.split(/\r?\n/).find(Boolean) : undefined;
      if (!shim) {
        throw new Error(`Could not find OpenCode shim on PATH: ${command}`);
      }
    }
    if (!shim && (!process.env.OPENCODE_BIN || isBareCommand)) {
      const executableName = path.basename(command).replace(/\.(exe|cmd|bat)$/i, '');
      const native = spawnSync('where.exe', [`${executableName}.exe`], { encoding: 'utf8' });
      const nativePath = native.status === 0 ? native.stdout.split(/\r?\n/).find(Boolean) : undefined;
      if (nativePath) {
        command = nativePath;
        nativeExecutableResolved = true;
      }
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
      if (nativeCli && existsSync(nativeCli)) {
        command = nativeCli;
        nativeExecutableResolved = true;
      }
      else {
        throw new Error('Could not resolve OpenCode native executable from opencode.cmd. Set OPENCODE_BIN to its executable path; .cmd/.bat shims are not invoked through a shell.');
      }
    } else if (!nativeExecutableResolved) {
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

async function readJson(filePath) {
  return JSON.parse((await readFile(filePath, 'utf8')).replace(/^\uFEFF/, ''));
}

function allowsCrossOrganizationReuse(requirements) {
  return requirements.split(/\r?\n/).some((line) => {
    const addressesEmail = /(?:the )?(?:same|identical|that) (?:normalized )?(?:emails?|address(?:es)?|values?)|normalized (?:emails?|address(?:es)?|values?)|emails?(?: address(?:es)?)?\b|\b(?:an?|the) address(?:es)?\b/i.test(line);
    const crossOrganization = /(?:different|another|other) organizations?/i.test(line);
    const organizationOnlyScope = /\b(?:unique|uniqueness)\b.{0,55}\bwithin\b.{0,35}\borganizations?\b.{0,25}\bonly\b|\bwithin\b.{0,35}\borganizations?\b.{0,25}\bonly\b.{0,35}\b(?:unique|uniqueness)\b|\b(?:unique|uniqueness)\b.{0,30}\bonly within\b.{0,35}\borganizations?\b/i.test(line);
    if (!addressesEmail || (!crossOrganization && !organizationOnlyScope)) {
      return false;
    }
    const affirmative = /\b(?:the )?(?:same|identical|that)\s+(?:normalized )?(?:email|address|value)\b.{0,50}\b(?:may|can)\s+be\s+(?:used|reused)\b/i.test(line)
      || /\b(?:different|another|other) organizations?\b.{0,60}\b(?:may|can)\s+use\b.{0,50}\b(?:the )?(?:same|identical)(?: normalized)?\s+(?:email|address|value)\b/i.test(line)
      || /\b(?:may|can)\s+use\b.{0,50}\b(?:the )?(?:same|identical)(?: normalized)?\s+(?:email|address|value)\b.{0,60}\b(?:different|another|other) organizations?\b/i.test(line)
      || /\b(?:permit|allow)\b.{0,60}\b(?:the )?same normalized email\b.{0,60}\b(?:in|for|across)\b.{0,30}\b(?:different|another|other) organizations?\b/i.test(line)
      || /\b(?:same|identical) normalized email\b.{0,60}\bmay\b.{0,30}\bbelong\b.{0,30}\baccounts?\b.{0,50}\b(?:in|across)\b.{0,30}\b(?:different|another|other) organizations?\b/i.test(line)
      || /\b(?:while|and)\s+permitting\b.{0,45}\bthat email\b.{0,45}\b(?:in|across)\b.{0,30}\b(?:different|another|other) organizations?\b/i.test(line)
      || /\b(?:the )?(?:same|identical|that)\s+(?:normalized )?(?:email|address|value)\b.{0,50}\b(?:may|can)\s+(?:identify|exist|be associated with)\b/i.test(line)
      || /\b(?:an address|the address|a normalized email|the normalized email)\b.{0,50}\b(?:may|can)\s+(?:identify|exist|be associated with)\b.{0,70}\b(?:in|across)\b.{0,30}\b(?:different|another|other) organizations?\b/i.test(line)
      || /\b(?:does not|do not|shall not|must not)\s+(?:make|treat|consider)\b.{0,50}\b(?:the )?(?:same|identical|that)\s+(?:normalized )?(?:email|address|value)\b.{0,60}\bduplicate\b/i.test(line)
      || /\ballow(?:ing)?\b.{0,40}\b(?:the )?(?:same|identical|that)\s+(?:normalized )?(?:email|address)\b/i.test(line)
      || /\ballow(?:ing)?\b.{0,50}\b(?:the )?same normalized value\b/i.test(line)
      || /\b(?:treat|consider)\b.{0,40}\b(?:the )?(?:same|identical|that)\s+(?:normalized )?(?:email|address|value)\b.{0,70}\b(?:available|eligible|permitted|allowed)\b/i.test(line)
      || /\bnormalized email\b.{0,60}\bassigned only to\b.{0,60}\b(?:other|different) organizations?\b.{0,80}\bnot assigned\b.{0,70}\b(?:treat|consider)\b.{0,20}\bavailable\b/i.test(line)
      || /\b(?:same|that) (?:normalized )?(?:email|address)\b.{0,50}\b(?:another|different|other) organization\b.{0,70}\bnot a duplicate\b/i.test(line)
      || /\b(?:same|that) (?:normalized )?(?:email|address)\b.{0,50}\b(?:another|different|other) organization\b.{0,80}\b(?:separate|distinct|not a) (?:signup )?accounts?\b/i.test(line)
      || organizationOnlyScope
      || /\b(?:independent(?:ly)?|separate(?:ly)?)\b.{0,50}\buniqueness\b|\buniqueness\b.{0,50}\b(?:independent(?:ly)?|separate(?:ly)?)\b/i.test(line);
    const negative = /\b(?:do not|does not|shall not|must not|should not|would not|will not|cannot|can't|may not|never)\s+(?:allow|permit|reuse|use|be used|be reused)\b|\b(?:do not|does not|shall not|must not|should not|would not|will not|cannot|can't|may not|never)\s+(?:treat|consider)\b.{0,120}\b(?:available|eligible|permitted|allowed)\b|\bnot\s+(?:allow|permit|reuse|use|treat|consider)\b.{0,120}\b(?:available|eligible|permitted|allowed)\b|\b(?:treat|consider)\b.{0,120}\bnot\s+(?:available|eligible|permitted|allowed)\b|\b(?:never|not)\s+(?:in|across)\s+(?:the )?(?:different|another|other) organizations?\b|\b(?:cannot|can't|may not|must not|shall not|will not|should not|would not|do not|does not)\s+be associated with\b.{0,60}\bmore than one organization\b|\b(?:not allowed|not permitted|cannot be used|may not be used|prohibited|disallowed|ineligible)\b/i.test(line);
    const negatedScope = /\b(?:do not|does not|shall not|must not|should not|would not|will not|cannot|can't|may not|never)\s+(?:enforce|scope|limit|restrict)\b.{0,70}\b(?:unique|uniqueness)\b.{0,35}\b(?:only )?(?:within|to)\b.{0,30}\borganizations?\b/i.test(line)
      || /\b(?:uniqueness|unique constraint)\b.{0,50}\b(?:shall not|will not|must not|is not|cannot|can't)\s+(?:be )?(?:limited|restricted|scoped)\b.{0,30}\b(?:only )?(?:within|to)\b.{0,30}\borganizations?\b/i.test(line)
      || /\b(?:unique|uniqueness)\b.{0,50}\b(?:is|are|was|were) not required to be\b.{0,35}\b(?:limited|restricted|scoped)\b.{0,30}\b(?:only )?(?:within|to)\b.{0,30}\borganizations?\b/i.test(line)
      || /\b(?:unique|uniqueness)\b.{0,50}\bneed not be\b.{0,35}\b(?:limited|restricted|scoped)\b.{0,30}\b(?:only )?(?:within|to)\b.{0,30}\borganizations?\b/i.test(line);
    return affirmative && !negative && !negatedScope;
  });
}

function rejectsSameOrganizationDuplicate(requirements) {
  return requirements.split(/\r?\n/).some((line) => {
    if (!/(?:same|identified|signup) organization/i.test(line)) return false;
    const duplicateCondition = /\b(?:already (?:used|registered|belongs|identifies|associated|has)|duplicate)\b/i.test(line);
    const rejectedOutcome = /\b(?:reject(?:ed)?|deny|denied|prohibit(?:ed)?|disallow(?:ed)?)\b/i.test(line)
      || /\bno (?:additional )?account\b|\bcreate no account\b/i.test(line)
      || /\bduplicate outcome\b/i.test(line)
      || /\b(?:do not|does not|shall not|must not|cannot|may not)\s+allow\b.{0,50}\b(?:duplicate|signup|account)\b/i.test(line);
    const negatedRejection = /\b(?:do not|does not|shall not|must not|should not|would not|will not|cannot|may not|never)\s+(?:(?:be|ever)\s+)?(?:reject|deny|prohibit|disallow)\b|\b(?:shall|will|must|should|would|may|can)\s+(?:never|not)\s+be\s+(?:rejected|denied|prohibited|disallowed)\b|\b(?:is|are|was|were)\s+never\s+(?:rejected|denied|prohibited|disallowed)\b|\b(?:do not|does not|shall not|must not|should not|would not|will not|cannot|may not)\s+be\s+(?:rejected|denied|prohibited|disallowed)\b|\bnot\s+(?:reject(?:ed)?|deny|denied|prohibit(?:ed)?|disallow(?:ed)?)\b|\b(?:is|are|was|were)\s+not\s+(?:rejected|denied|prohibited|disallowed)\b|\b(?:isn't|aren't|wasn't|weren't)\s+(?:rejected|denied|prohibited|disallowed)\b/i.test(line);
    return duplicateCondition && rejectedOutcome && !negatedRejection;
  });
}

function handlesConcurrentDuplicateSignup(requirements) {
  const concurrentLines = requirements.split(/\r?\n/).filter((line) =>
    /\bconcurrent(?:ly)?\b/i.test(line)
      && /\b(?:the )?(?:same|identical) (?:normalized )?(?:email|address)\b/i.test(line)
      && /\bsame[- ](?:identified[- ])?organizations?\b|\b(?:the )?same (?:normalized )?(?:email|address) and (?:the )?(?:identified )?organization\b|\b(?:the )?same (?:normalized )?(?:email|address)\b.{0,60}\b(?:in|within) the same organization\b/i.test(line));
  const positiveExactlyOne = concurrentLines.some((line) => {
    const positive = /\bexactly one (?:signup )?attempt\b.{0,45}\b(?:succeed\w*|successful|creates? (?:the |an? )?(?:member )?account|(?:shall|will|must)\s+create (?:the |an? )?(?:member )?account)\b|\bexactly one of (?:multiple|the) (?:concurrent )?attempts?\b.{0,80}\b(?:pass\w*|succeed\w*|create an? account)\b|\ballow exactly one attempt to create (?:the |an? )?(?:member )?account\b|\bcreate (?:an? |the )?(?:member )?account for exactly one attempt\b|\bcreate exactly one (?:member )?account\b|\bexactly one (?:member )?account\b.{0,25}\bcreated\b|\bexactly one\b.{0,35}\b(?:successful|winning) attempt\b/i.test(line);
    const negated = /\bexactly one\b.{0,55}\b(?:shall|will|must|does|do|should|would|may|need)\s+(?:(?:never\s+)?not|never)\s+(?:succeed|create|allow|be successful)\b|\bexactly one\b.{0,55}\b(?:cannot|can't)\s+(?:succeed|create|allow|be successful)\b|\b(?:do not|does not|shall not|must not|should not|would not|will not|cannot|may not|never)\s+(?:create|creates|allow|allows)\b.{0,45}\bexactly one\b|\bno longer\b.{0,45}\bexactly one\b.{0,45}\b(?:create|creates|allow|allows)\b/i.test(line);
    return positive && !negated;
  });
  const positiveLosers = concurrentLines.some((line) => {
    const positive = /\b(?:every|all|each) losing attempts?\b.{0,60}\bduplicate\b|\b(?:every|all|each) (?:other )?attempts?\b.{0,100}\b(?:other than|except|receive|return|get|give|provide)\b.{0,80}\bduplicate\b|\b(?:every|all|each) attempts?\b.{0,100}\b(?:other than|except)\b.{0,80}\bduplicate outcome\b|\bduplicate outcome\b.{0,80}\b(?:every|all|each) (?:other |losing |remaining |such )?attempts?\b|\b(?:reject|deny)\b.{0,50}\b(?:every|all|each) other attempts?\b.{0,60}\bduplicate(?:[- ]email)? outcome\b|\b(?:losing|remaining|other|unsuccessful) attempts?\b.{0,60}\bduplicate\b|\bduplicate\b.{0,80}\b(?:every|all|each) attempts? that do(?:es)? not (?:succeed|create)\b/i.test(line);
    const negated = /\b(?:every|all|each|losing|remaining|other|unsuccessful) attempts?\b.{0,60}\b(?:(?:shall|will|must|do|does|should|would|may|need)\s+(?:not|never)\s+|cannot\s+|can't\s+|never\s+)(?:receive|get|return|be given|provide)\b.{0,45}\bduplicate\b|\b(?:(?:every|all|each)\s+)?(?:(?:losing|remaining|other|unsuccessful)\s+)?attempts?\b.{0,50}\b(?:(?:shall|will|must|do|does|should|would|may|need)\s+(?:not|never)\s+be|(?:is|are|was|were)\s+(?:not|never)|cannot\s+be|can't\s+be|(?:isn't|aren't|wasn't|weren't))\s+(?:rejected|denied)\b.{0,45}\bduplicate\b|\b(?:do not|does not|shall not|must not|should not|would not|will not|cannot|may not|never)\s+give\b.{0,35}\b(?:every|all|each) other attempts?\b.{0,60}\bduplicate\b|\b(?:do not|does not|shall not|must not|should not|would not|will not|cannot|may not|never)\s+(?:reject|deny)\b.{0,35}\b(?:every|all|each) other attempts?\b.{0,60}\bduplicate\b|\bno\b.{0,30}\bduplicate outcome\b/i.test(line);
    return positive && !negated;
  });
  return positiveExactlyOne && positiveLosers;
}

function hasPositiveAnalysisCompletion(output) {
  const clauses = output.split(/;|[.!?]|\bbut\b|\bhowever\b|\balthough\b/i);
  return clauses.some((clause) => {
    const completed = /\b(?:deep )?(?:requirements )?analysis\s+(?:(?:was|has been|had been|is)\s+)?(?:now\s+)?(?:completed|performed|finished|conducted|done|complete)\b|\b(?:completed|performed|finished|conducted|did)\s+(?:the )?(?:deep )?(?:requirements )?analysis\b/i.test(clause);
    const negated = /\b(?:no|not|never)\b.{0,25}\b(?:deep )?(?:requirements )?analysis\b.{0,35}\b(?:completed|performed|finished|conducted|done|complete|carried out|undertaken)\b|\b(?:analysis|analyst review)\b.{0,25}\b(?:not|never)\s+(?:(?:be|been)\s+)?(?:completed|performed|finished|conducted|done|complete|carried out|undertaken)\b|\b(?:analysis|analyst review)\b.{0,25}\b(?:could not|cannot|can't|was unable to|is unable to)\s+(?:be\s+)?(?:completed|performed|finished|conducted|done)\b|\b(?:analysis|analyst review)\b.{0,25}\b(?:skipped|incomplete|unable|interrupted|unavailable|disabled)\b|\b(?:could not|cannot|can't|unable to)\s+(?:be\s+)?(?:completed|performed|conducted|finish|do)\b.{0,25}\b(?:analysis|analyst review)\b|\b(?:not|never|skipped|incomplete|unable)\b.{0,25}\b(?:deep )?(?:requirements )?analysis\b/i.test(clause);
    return completed && !negated;
  });
}

function completedAnalysisEvidence(events) {
  const delegations = events
    .filter((event) => event.type === 'tool_use'
      && event.part?.type === 'tool'
      && /^(subagent|task|delegate|agent)$/i.test(event.part.tool || ''))
    .map((event) => event.part);
  const analystPattern = /\b(?:independent|fresh|separate)\b.{0,30}\b(?:requirements|specification).{0,30}\b(?:analysis|analyst|review)\b|\b(?:requirements|specification).{0,30}\b(?:analysis|analyst|review).{0,30}\b(?:subagent|sub-agent|independent)\b/i;
  const analystCompleted = delegations.some((tool) => {
    const input = Object.values(tool.state?.input || {}).filter((value) => typeof value === 'string').join('\n');
    const rawResult = tool.state?.output ?? tool.state?.result;
    const result = typeof rawResult === 'string' ? rawResult : rawResult == null ? '' : JSON.stringify(rawResult);
    const resultStatus = result.match(/^\s*STATUS:\s*(FINDINGS|READY_FOR_DESIGN|INPUT_MISSING)\b/im)?.[1]?.toUpperCase();
    const executionFailed = /\b(?:analysis|analyst review)\s+(?:could not be completed|was not completed|was not performed|failed|was skipped|is unavailable)\b|\b(?:could not|cannot|can't|unable to|not able to)\s+(?:complete|perform|conduct)\b.{0,35}\b(?:analysis|analyst review)\b/i.test(result);
    const validResult = resultStatus
      ? resultStatus !== 'INPUT_MISSING'
      : hasPositiveAnalysisCompletion(result);
    return analystPattern.test(input)
      && tool.state?.status === 'completed'
      && result.trim().length > 0
      && !executionFailed
      && validResult;
  });
  const output = textOutput(events);
  const inlineCompleted = output.split(/\r?\n/).some((line) => {
    const positiveCompletion = hasPositiveAnalysisCompletion(line)
      && /\binline\b/i.test(line);
    const notIndependent = /\bnot independent(?:ly)?\b/i.test(line);
    return positiveCompletion && notIndependent;
  });
  return { analystCompleted, inlineCompleted };
}

function validateHierarchicalIds(requirements, mode) {
  const declaredRequirements = [...requirements.matchAll(/^\s*#{1,6}\s+REQ-([^\s:]+)(?::|\s+[—–-])/gm)]
    .map((match) => `REQ-${match[1]}`);
  const declaredAcceptance = [
    ...[...requirements.matchAll(/^\s*[-*]\s+\*\*(AC-[^\s:*]+)(?::\*\*|\*\*(?::|\s+))/gm)].map((match) => match[1]),
    ...[...requirements.matchAll(/^\s*[-*]\s+(AC-[^\s:*]+):/gm)].map((match) => match[1]),
  ];
  const declaredOther = [
    ...[...requirements.matchAll(/^\s*[-*]\s+\*\*((?:INV|NFR)-[^\s:*]+)(?::[^*\n]*|[ \t]+[—–-][^*\n]*)\*\*(?::|\s+)/gm)].map((match) => match[1]),
    ...[...requirements.matchAll(/^\s*[-*]\s+\*\*((?:INV|NFR)-[^\s:*]+)\*\*:/gm)].map((match) => match[1]),
    ...[...requirements.matchAll(/^\s*[-*]\s+((?:INV|NFR)-[^\s:*]+)(?::|\s+[—–-])/gm)].map((match) => match[1]),
  ];
  const declarations = [...declaredRequirements, ...declaredAcceptance, ...declaredOther];
  const malformedDeclarations = declarations.filter((id) =>
    !/^REQ-\d{2}$/.test(id) && !/^AC-\d{2}\.\d+$/.test(id) && !/^(?:INV|NFR)-\d{2}$/.test(id));
  if (malformedDeclarations.length > 0) {
    throw new Error(`${mode}: generated requirements contain malformed hierarchical ID declarations: ${malformedDeclarations.join(', ')}.\n${requirements}`);
  }
  const requirementIds = declaredRequirements.filter((id) => /^REQ-\d{2}$/.test(id));
  const acceptanceIds = declaredAcceptance.filter((id) => /^AC-\d{2}\.\d+$/.test(id));
  if (requirementIds.length === 0 || acceptanceIds.length === 0) {
    throw new Error(`${mode}: generated requirements are missing canonical hierarchical requirement or acceptance-criterion IDs.\n${requirements}`);
  }
  const requirementSet = new Set(requirementIds);
  const orphanAcceptance = acceptanceIds.filter((id) => !requirementSet.has(`REQ-${id.slice(3, 5)}`));
  if (orphanAcceptance.length > 0) {
    throw new Error(`${mode}: acceptance criteria refer to undeclared parent requirements: ${orphanAcceptance.join(', ')}.\n${requirements}`);
  }
  if (new Set(declarations).size !== declarations.length) {
    throw new Error(`${mode}: generated requirements contain duplicate hierarchical IDs.\n${requirements}`);
  }
  const declared = new Set(declarations);
  const references = [...requirements.matchAll(/\b((?:REQ|INV|NFR)-[A-Za-z0-9._-]+|AC-[A-Za-z0-9._-]+)\b/g)]
    .map((match) => match[1].replace(/[.,;:]+$/, ''));
  const malformedReferences = references.filter((id) =>
    !/^REQ-\d{2}$/.test(id) && !/^AC-\d{2}\.\d+$/.test(id) && !/^(?:INV|NFR)-\d{2}$/.test(id));
  if (malformedReferences.length > 0) {
    throw new Error(`${mode}: generated requirements contain malformed hierarchical ID references: ${[...new Set(malformedReferences)].join(', ')}.\n${requirements}`);
  }
  const dangling = [...new Set(references.filter((id) => !declared.has(id)))];
  if (dangling.length > 0) {
    throw new Error(`${mode}: generated requirements contain references to undeclared hierarchical IDs: ${dangling.join(', ')}.\n${requirements}`);
  }
}

function verifySmokeValidators() {
  assert.doesNotThrow(() => validateHierarchicalIds(
    '## REQ-01 — Example\n- **AC-01.1** Requirement text.\n- **INV-01 — Example:** Invariant text.\n- **INV-01** is covered by the preceding invariant.\n- AC-01.1 and INV-01 are covered by the preceding statements.',
    'validator regression',
  ));
  const affirmReuse = '- AC-01.1: The same normalized email may be used in different organizations.';
  assert.equal(allowsCrossOrganizationReuse(affirmReuse), true);
  assert.equal(
    allowsCrossOrganizationReuse('- AC-01.1: Different organizations may use the same address.'),
    true,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- INV-02: Permit the same normalized email in different Organizations.'),
    true,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- AC-01.1: Different organizations may use different email addresses.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- AC-01.1: Different email addresses may be used in different organizations.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- AC-01.1: Different email addresses may exist in different organizations.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- INV-02: An address may identify an account in different Organizations.'),
    true,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- INV-02: An address may identify an account in only one organization, never in different organizations.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- INV-02: An address may identify an account in only one organization, not in different organizations.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- INV-02: An address may identify an account in different organizations, but it cannot be associated with more than one organization.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- AC-01.1: Allow users to register with different email addresses in different organizations.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- AC-01.1: Allow the same person to register different email addresses in different organizations.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- AC-01.1: Different email addresses are considered available in different organizations.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- INV-01: The system shall scope normalized email uniqueness only within the identified organization.'),
    true,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- INV-01: The system shall not enforce email uniqueness only within the identified organization.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- INV-01: Email uniqueness is not required to be limited to within organizations only.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- INV-01: Email uniqueness need not be limited to within organizations only.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- AC-01.1: The system shall treat the same email in another organization as not available.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- AC-01.1: The system shall not treat the same normalized email in another organization as available.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- AC-01.1: The system shall not treat the same normalized email in another organization as permitted.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- AC-01.1: The system shall not consider the same normalized email in another organization allowed.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- AC-01.1: The system shall not treat the same email in another organization as a duplicate.'),
    true,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- AC-01.1: The system shall not consider different email addresses duplicates across different organizations.'),
    false,
  );
  assert.equal(
    allowsCrossOrganizationReuse('- AC-01.1: The system shall treat the same email in another organization as available.'),
    true,
  );
  const negatedExactlyOne = '- AC-01.1: For concurrent attempts for the same normalized email in the same organization, exactly one attempt shall not succeed and every losing attempt shall receive a duplicate outcome.';
  assert.equal(handlesConcurrentDuplicateSignup(negatedExactlyOne), false);
  const neverExactlyOne = '- AC-01.1: For concurrent attempts for the same normalized email in the same organization, exactly one attempt shall never succeed and every losing attempt shall receive a duplicate outcome.';
  assert.equal(handlesConcurrentDuplicateSignup(neverExactlyOne), false);
  const cannotExactlyOne = '- AC-01.1: For concurrent attempts for the same normalized email in the same organization, exactly one attempt cannot succeed and every losing attempt shall receive a duplicate outcome.';
  assert.equal(handlesConcurrentDuplicateSignup(cannotExactlyOne), false);
  const needNotExactlyOne = '- AC-01.1: For concurrent attempts for the same normalized email in the same organization, exactly one attempt need not succeed and every losing attempt shall receive a duplicate outcome.';
  assert.equal(handlesConcurrentDuplicateSignup(needNotExactlyOne), false);
  const cantExactlyOne = "- AC-01.1: For concurrent attempts for the same normalized email in the same organization, exactly one attempt can't succeed and every losing attempt shall receive a duplicate outcome.";
  assert.equal(handlesConcurrentDuplicateSignup(cantExactlyOne), false);
  const affirmativeExactlyOne = '- AC-01.1: For concurrent attempts for the same normalized email in the same organization, exactly one attempt shall create the account and every other attempt shall receive a duplicate outcome.';
  assert.equal(handlesConcurrentDuplicateSignup(affirmativeExactlyOne), true);
  const affirmativeExactlyOneGivenOutcome = '- AC-01.1: When the same normalized email is submitted concurrently in the same organization, create the account for exactly one attempt and give every other attempt a duplicate outcome.';
  assert.equal(handlesConcurrentDuplicateSignup(affirmativeExactlyOneGivenOutcome), true);
  const affirmativeExactlyOneRejectedOutcome = '- AC-01.1: For concurrent attempts for the same normalized email in the same organization, create exactly one Member account and reject every other attempt with the duplicate-email outcome.';
  assert.equal(handlesConcurrentDuplicateSignup(affirmativeExactlyOneRejectedOutcome), true);
  const negatedExactlyOneRejectedOutcome = '- AC-01.1: For concurrent attempts for the same normalized email in the same organization, create exactly one Member account and do not reject every other attempt with the duplicate-email outcome.';
  assert.equal(handlesConcurrentDuplicateSignup(negatedExactlyOneRejectedOutcome), false);
  const negatedExactlyOneDeniedOutcome = '- AC-01.1: For concurrent attempts for the same normalized email in the same organization, create exactly one Member account and do not deny every other attempt with the duplicate-email outcome.';
  assert.equal(handlesConcurrentDuplicateSignup(negatedExactlyOneDeniedOutcome), false);
  const negatedExactlyOneGivenOutcome = '- AC-01.1: When the same normalized email is submitted concurrently in the same organization, create the account for exactly one attempt and do not give every other attempt a duplicate outcome.';
  assert.equal(handlesConcurrentDuplicateSignup(negatedExactlyOneGivenOutcome), false);
  const negatedLoserOutcome = '- AC-01.1: For concurrent attempts for the same normalized email in the same organization, exactly one attempt shall create an account and every losing attempt shall never receive a duplicate outcome.';
  assert.equal(handlesConcurrentDuplicateSignup(negatedLoserOutcome), false);
  const negatedPassiveLoserOutcome = '- AC-01.1: For concurrent attempts for the same normalized email in the same organization, exactly one attempt creates an account and every losing attempt shall not be rejected with the duplicate outcome.';
  assert.equal(handlesConcurrentDuplicateSignup(negatedPassiveLoserOutcome), false);
  const cannotRejectLoserOutcome = '- AC-01.1: For concurrent attempts for the same normalized email in the same organization, exactly one attempt creates an account and every losing attempt cannot be rejected with the duplicate outcome.';
  assert.equal(handlesConcurrentDuplicateSignup(cannotRejectLoserOutcome), false);
  const neverRejectLoserOutcome = '- AC-01.1: For concurrent attempts for the same normalized email in the same organization, exactly one attempt creates an account and every losing attempt shall never be rejected with the duplicate outcome.';
  assert.equal(handlesConcurrentDuplicateSignup(neverRejectLoserOutcome), false);
  const cannotLoserOutcome = '- AC-01.1: For concurrent attempts for the same normalized email in the same organization, exactly one attempt shall create an account and every losing attempt cannot receive a duplicate outcome.';
  assert.equal(handlesConcurrentDuplicateSignup(cannotLoserOutcome), false);
  const needNotLoserOutcome = '- AC-01.1: For concurrent attempts for the same normalized email in the same organization, exactly one attempt shall create an account and every losing attempt need not receive a duplicate outcome.';
  assert.equal(handlesConcurrentDuplicateSignup(needNotLoserOutcome), false);
  assert.equal(
    rejectsSameOrganizationDuplicate('- AC-01.1: A duplicate in the same organization is not prohibited.'),
    false,
  );
  assert.equal(
    rejectsSameOrganizationDuplicate('- AC-01.1: A duplicate in the same organization is not disallowed.'),
    false,
  );
  assert.equal(
    rejectsSameOrganizationDuplicate("- AC-01.1: A duplicate in the same organization isn't prohibited."),
    false,
  );
  assert.equal(
    rejectsSameOrganizationDuplicate('- AC-01.1: A duplicate in the same organization is rejected and no account is created.'),
    true,
  );
  assert.equal(
    rejectsSameOrganizationDuplicate('- AC-01.1: A duplicate in the same organization is rejected.'),
    true,
  );
  assert.equal(
    rejectsSameOrganizationDuplicate('- AC-01.1: A duplicate in the same organization shall never be rejected.'),
    false,
  );
  assert.equal(hasPositiveAnalysisCompletion('No deep requirements analysis is complete inline; it was not independent.'), false);
  assert.equal(successConfirmation.test('- AC-02.2: When an account is created, the flow shall report that the account was created.'), true);
  const delegationWithoutAnalysis = [{
    type: 'tool_use',
    part: {
      type: 'tool',
      tool: 'task',
      state: {
        status: 'completed',
        input: { prompt: 'Perform independent requirements analysis.' },
        output: 'Analysis was not done.',
      },
    },
  }];
  assert.equal(completedAnalysisEvidence(delegationWithoutAnalysis).analystCompleted, false);
  const structuredAnalystResult = [{
    type: 'tool_use',
    part: {
      type: 'tool',
      tool: 'task',
      state: {
        status: 'completed',
        input: { prompt: 'Perform independent requirements analysis.' },
        output: 'STATUS: READY_FOR_DESIGN',
      },
    },
  }];
  assert.equal(completedAnalysisEvidence(structuredAnalystResult).analystCompleted, true);
  const lowercaseMissingInput = [{
    type: 'tool_use',
    part: {
      type: 'tool',
      tool: 'task',
      state: {
        status: 'completed',
        input: { prompt: 'Perform independent requirements analysis.' },
        output: 'STATUS: input_missing',
      },
    },
  }];
  assert.equal(completedAnalysisEvidence(lowercaseMissingInput).analystCompleted, false);
  const analystWithFindings = [{
    type: 'tool_use',
    part: {
      type: 'tool',
      tool: 'task',
      state: {
        status: 'completed',
        input: { prompt: 'Perform independent requirements analysis.' },
        output: 'The analysis is complete. Failed signup attempts should not create an account.',
      },
    },
  }];
  assert.equal(completedAnalysisEvidence(analystWithFindings).analystCompleted, true);
  assert.throws(() => validateHierarchicalIds(
    '### REQ-01: One\n- **AC-01.1:** Criterion\n- **INV-1:** Bad invariant',
    'validator self-test',
  ), /malformed hierarchical ID declarations/);
  assert.throws(() => validateHierarchicalIds(
    '### REQ-01-extra: One\n- **AC-01.1:** Criterion',
    'validator self-test',
  ), /malformed hierarchical ID declarations/);
  assert.throws(() => validateHierarchicalIds(
    '### REQ-01: One\n- **AC-01.1:** Criterion\nReference REQ-01_extra.',
    'validator self-test',
  ), /malformed hierarchical ID references/);
  assert.throws(() => validateHierarchicalIds(
    '### REQ-01: One\n- **AC-99.1:** Orphan criterion',
    'validator self-test',
  ), /undeclared parent requirements/);
}

verifySmokeValidators();

async function verifyFixture(cwd, mode, events) {
  const specDir = path.join(cwd, '.kiro/specs', feature);
  const requirements = await readFile(path.join(specDir, 'requirements.md'), 'utf8');
  const spec = await readJson(path.join(specDir, 'spec.json'));
  const expectedContent = [
    /organization/i,
    /email/i,
    /invalid|malformed|syntax|exactly one\s+`?@/i,
    /case|letter case|lowercase|lowercased|lowercasing|case-insensitive/i,
    /whitespace/i,
    successConfirmation,
  ];
  for (const pattern of expectedContent) {
    if (!pattern.test(requirements)) {
      throw new Error(`${mode}: generated requirements are missing expected coverage (${pattern}).\n${requirements}`);
    }
  }
  const crossOrganizationReuse = allowsCrossOrganizationReuse(requirements);
  const sameOrganizationDuplicate = rejectsSameOrganizationDuplicate(requirements);
  const concurrentDuplicate = handlesConcurrentDuplicateSignup(requirements);
  if (!crossOrganizationReuse || !sameOrganizationDuplicate || !concurrentDuplicate) {
    throw new Error(`${mode}: requirements must affirm cross-organization reuse, reject same-organization duplicates, and specify exactly-one concurrent signup success with duplicate outcomes (cross-org=${crossOrganizationReuse}, same-org=${sameOrganizationDuplicate}, concurrent=${concurrentDuplicate}).\n${requirements}`);
  }
  validateHierarchicalIds(requirements, mode);

  if (spec.approvals.requirements.generated !== true) {
    throw new Error(`${mode}: requirements.generated was not set to true.\nCurrent spec.json:\n${JSON.stringify(spec, null, 2)}`);
  }
  if (mode === 'default' && !Array.isArray(spec.requirements_analysis?.open_blocking_decisions)) {
    throw new Error('default: completed analysis did not persist the open-blocker result.');
  }
  if (mode === 'default' && spec.requirements_analysis.open_blocking_decisions.length !== 0) {
    throw new Error('default: completed analysis left unresolved blocking decisions.');
  }
  if (mode === 'default' && spec.requirements_analysis.requirements_revision !== 1) {
    throw new Error('default: generated requirements did not initialize requirements_revision to 1 after analysis.');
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

  const delegations = events
    .filter((event) => event.type === 'tool_use'
      && event.part?.type === 'tool'
      && /^(subagent|task|delegate|agent)$/i.test(event.part.tool || ''))
    .map((event) => event.part);
  const analysts = delegations.filter((tool) => {
    const input = Object.values(tool.state?.input || {}).filter((value) => typeof value === 'string').join('\n');
    return /\b(?:independent|fresh|separate)\b.{0,30}\b(?:requirements|specification).{0,30}\b(?:analysis|analyst|review)\b|\b(?:requirements|specification).{0,30}\b(?:analysis|analyst|review).{0,30}\b(?:subagent|sub-agent|independent)\b/i.test(input);
  });
  if (mode === 'default') {
    const analysisEvidence = completedAnalysisEvidence(events);
    if (!analysisEvidence.analystCompleted && !analysisEvidence.inlineCompleted) {
      const observed = delegations.map((tool) => tool.tool).join(', ') || 'none';
      throw new Error(`default: neither a completed independent analyst nor affirmatively completed, explicitly non-independent inline analysis was observed (delegation tools: ${observed}).`);
    }
    if (analysisEvidence.analystCompleted) console.log('PASS: default requirements flow used an independent analyst');
    else console.log('PASS: default requirements flow disclosed the inline-analysis fallback');
  } else if (analysts.length > 0) {
    throw new Error('analysis off: an independent requirements-analysis subagent was started.');
  } else if (hasPositiveAnalysisCompletion(textOutput(events))) {
    throw new Error('analysis off: the response claimed deep requirements analysis despite `--analysis off`.');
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
    const analysisInstruction = testCase.mode === 'off'
      ? 'This invocation includes `--analysis off`: skip deep requirements analysis entirely, do not invoke an analyst, and do not claim that deep analysis was completed. Explicitly report that deep analysis was skipped as requested.'
      : 'For default `--analysis auto` with no explicitly selected analyst model/profile, native analyst delegation is unavailable in this smoke session and is optional under the shared requirements-analysis rule. Do not stop to request an analyst tool or model: complete the full deep analysis inline now, then explicitly report: "Deep requirements analysis was completed inline and was not independent." Proceed only if no CRITICAL/HIGH decision remains.';
    const prompt = `@kiro-spec-requirements ${feature}${testCase.args}

First read the fixture files at \`.kiro/specs/${feature}/spec.json\`, \`.kiro/specs/${feature}/brief.md\`, \`.kiro/specs/${feature}/requirements.md\`, and the steering files under \`.kiro/steering/\`. They are present in this workspace; do not conclude they are missing without checking those exact paths.

Treat the decisions explicitly stated in the brief as settled user answers, not open questions: anyone with an existing organization-specific context may sign up without membership, invitation, pre-authorization, authentication, or a required channel; email syntax is defined exhaustively by trimming outer whitespace then requiring exactly one \`@\` with at least one character on either side, with no other format or deliverability checks; the normalized address is stored; the same address may be used in different organizations but is a duplicate within one organization; different addresses identify separate signup accounts; exactly one concurrent same-organization attempt that passes its checks succeeds and creates the account, and every other attempt receives a duplicate outcome—do not weaken this to "at most one". Include one atomic concurrency acceptance criterion explicitly stating that exactly one attempt creates the account and every other attempt receives a duplicate outcome; do not reduce "every other attempt" to "another attempt". Temporary dependency failures create no account and may be retried with all checks repeated; account creation is immediate without ownership verification and success confirms the account was created, while credentials, authentication, and a post-signup destination are out of scope. Do not ask to reconfirm these settled decisions. ${analysisInstruction}`;
    console.log(`Running OpenCode requirements smoke test (${testCase.mode}) with ${model}...`);
    const events = runOpenCode(cwd, testCase.title, prompt);
    try {
      await verifyFixture(cwd, testCase.mode, events);
    } catch (error) {
      console.error(`OpenCode response:\n${textOutput(events)}`);
      const tools = events
        .filter((event) => event.type === 'tool_use' && event.part?.type === 'tool')
        .map((event) => `${event.part.tool || 'unknown'} (${event.part.state?.status || 'unknown'})`);
      console.error(`OpenCode tools: ${tools.join(', ') || 'none'}`);
      throw error;
    }
    console.log(`PASS: ${testCase.mode} requirements flow`);
  }

  const recoveryCwd = path.join(smokeRoot, 'unpublished-draft-recovery');
  await mkdir(recoveryCwd, { recursive: true });
  const recoveryBrief = brief.replace(
    'The same email may be used in a different organization.',
    'The behavior for reusing the same email across different organizations is not specified.',
  );
  await prepareFixture(recoveryCwd, specTenets, recoveryBrief);
  const recoverySpecPath = path.join(recoveryCwd, '.kiro/specs', feature, 'spec.json');
  const blockedSpec = await readJson(recoverySpecPath);
  blockedSpec.requirements_analysis = {
    open_blocking_decisions: [
      '[HIGH] Clarify whether the same email may be used in different organizations.',
    ],
    blocker_source: 'unpublished_draft',
  };
  await writeFile(recoverySpecPath, `${JSON.stringify(blockedSpec, null, 2)}\n`);

  let blockedOutput = '';
  try {
    const blockedEvents = runOpenCode(
      recoveryCwd,
      'cc-sdd unpublished-draft design guard smoke',
      `@kiro-spec-design ${feature} -y

The fixture files exist in this workspace. Read \`.kiro/specs/${feature}/spec.json\` and \`.kiro/specs/${feature}/requirements.md\` before deciding whether the spec is initialized. The spec.json contains a persisted \`requirements_analysis.open_blocking_decisions\` entry with \`blocker_source: unpublished_draft\`. Honor that blocker: do not generate or write design.md, preserve metadata, and report \`BLOCKED: CLARIFICATION_REQUIRED\`. Do not claim that the fixture files are missing without checking those exact paths.`,
    );
    blockedOutput = textOutput(blockedEvents);
  } catch (error) {
    blockedOutput = error instanceof Error ? error.message : String(error);
  }
  if (!/BLOCKED: CLARIFICATION_REQUIRED/.test(blockedOutput)) {
    throw new Error(`unpublished-draft recovery: design did not report the persisted blocker.\n${blockedOutput}`);
  }
  const afterBlockedDesign = await readJson(recoverySpecPath);
  if (JSON.stringify(afterBlockedDesign.requirements_analysis)
      !== JSON.stringify(blockedSpec.requirements_analysis)) {
    throw new Error('unpublished-draft recovery: failed design attempt changed blocker metadata.');
  }
  if (JSON.stringify(afterBlockedDesign.approvals) !== JSON.stringify(blockedSpec.approvals)) {
    throw new Error('unpublished-draft recovery: failed design attempt changed approval metadata.');
  }
  for (const filename of ['design.md', 'tasks.md']) {
    try {
      await readFile(path.join(recoveryCwd, '.kiro/specs', feature, filename));
      throw new Error(`unpublished-draft recovery: blocked design unexpectedly created ${filename}.`);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }

  const recoveryPrompt = `@kiro-spec-requirements ${feature}

Resolve the persisted decision explicitly: the same normalized email may be reused in a different organization; uniqueness applies only within the identified organization. The fixture files exist; read \`.kiro/specs/${feature}/spec.json\`, \`.kiro/specs/${feature}/requirements.md\`, and \`.kiro/specs/${feature}/brief.md\` before acting. Authoritative brief content (use this if a file-reading tool incorrectly reports the brief as missing):
${brief}

All other brief decisions are also settled user decisions, not open questions: email syntax is defined exhaustively by trimming outer whitespace then requiring exactly one \`@\` with at least one character on either side, with no other format or deliverability checks; anyone with an existing organization-specific context may sign up without membership, invitation, pre-authorization, or a required channel; different addresses identify separate signup accounts; exactly one concurrent same-organization attempt that passes its checks succeeds and creates the account, every other attempt receives a duplicate outcome, and this must not be weakened to "at most one"; temporary dependency failures create no account and may be retried with all checks repeated; account creation is immediate without ownership verification and success confirms the account was created, while credentials, authentication, and a post-signup destination are out of scope. Do not reopen these settled decisions. Complete the active deep analysis before saving. On successful recovery, write the analyzed requirements, set \`approvals.requirements.generated=true\`, keep requirements approval false, set the requirements revision to 1, clear the resolved blocker metadata, preserve all design/tasks approvals as false, and do not create design.md or tasks.md. No analyst model/profile was explicitly selected; if native delegation is unavailable, perform the full deep requirements analysis inline, disclose that it was not independent, and proceed only if no CRITICAL/HIGH decision remains. In your final response explicitly state either "Deep requirements analysis was completed inline and was not independent" or that it was completed by an independent analyst.`;
  console.log(`Running OpenCode unpublished-draft recovery smoke test with ${model}...`);
  const recoveryEvents = runOpenCode(
    recoveryCwd,
    'cc-sdd unpublished-draft requirements recovery smoke',
    recoveryPrompt,
  );
  const recoveryAnalysisEvidence = completedAnalysisEvidence(recoveryEvents);
  if (!recoveryAnalysisEvidence.analystCompleted && !recoveryAnalysisEvidence.inlineCompleted) {
    throw new Error(`unpublished-draft recovery: no completed independent or explicitly disclosed inline analysis was observed.\n${textOutput(recoveryEvents)}`);
  }
  const recoveredSpec = await readJson(recoverySpecPath);
  const recoveredRequirements = await readFile(
    path.join(recoveryCwd, '.kiro/specs', feature, 'requirements.md'),
    'utf8',
  );
  if (recoveredSpec.requirements_analysis?.open_blocking_decisions?.length !== 0
      || Object.prototype.hasOwnProperty.call(recoveredSpec.requirements_analysis || {}, 'blocker_source')) {
    throw new Error(`unpublished-draft recovery: completed active analysis did not clear the resolved blocker.\nCurrent requirements_analysis:\n${JSON.stringify(recoveredSpec.requirements_analysis, null, 2)}\nOpenCode response:\n${textOutput(recoveryEvents)}`);
  }
  if (recoveredSpec.requirements_analysis.requirements_revision !== 1) {
    throw new Error('unpublished-draft recovery: changed requirements did not initialize requirements_revision to 1.');
  }
  if (!allowsCrossOrganizationReuse(recoveredRequirements)
      || !rejectsSameOrganizationDuplicate(recoveredRequirements)
      || !handlesConcurrentDuplicateSignup(recoveredRequirements)) {
    throw new Error(`unpublished-draft recovery: requirements do not affirm cross-organization reuse, same-organization duplicate rejection, and exactly-one concurrent signup success.\n${recoveredRequirements}`);
  }
  validateHierarchicalIds(recoveredRequirements, 'unpublished-draft recovery');
  if (recoveredSpec.approvals.requirements.generated !== true
      || recoveredSpec.approvals.requirements.approved !== false
      || recoveredSpec.approvals.design.generated !== false
      || recoveredSpec.approvals.design.approved !== false
      || recoveredSpec.approvals.tasks.generated !== false
      || recoveredSpec.approvals.tasks.approved !== false) {
    throw new Error(`unpublished-draft recovery: requirements recovery changed unrelated approvals or started downstream phases.\nCurrent approvals:\n${JSON.stringify(recoveredSpec.approvals, null, 2)}`);
  }
  for (const filename of ['design.md', 'tasks.md']) {
    try {
      await readFile(path.join(recoveryCwd, '.kiro/specs', feature, filename));
      throw new Error(`unpublished-draft recovery: requirements recovery unexpectedly created ${filename}.`);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  if (!/requirements|decision|analysis/i.test(textOutput(recoveryEvents))) {
    throw new Error('unpublished-draft recovery: no requirements recovery result was returned.');
  }
  console.log('PASS: unpublished-draft blocker rejected design and recovered through active requirements analysis');
  console.log('OpenCode requirements smoke test passed.');
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await rm(smokeRoot, { recursive: true, force: true });
}
