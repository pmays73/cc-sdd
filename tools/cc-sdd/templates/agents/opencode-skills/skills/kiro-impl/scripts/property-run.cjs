'use strict';

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

function propertySection(text, property) {
  const headings = [...text.matchAll(/^#{1,3} .+$/gm)];
  const evidence = headings.findIndex(([heading]) => heading.trimEnd() === '## Correctness Evidence');
  if (evidence < 0) throw new Error('Missing Correctness Evidence section in tasks.md');
  const matches = [];
  for (let i = evidence + 1; i < headings.length && headings[i][0].startsWith('### '); i++) {
    if (headings[i][0].trimEnd() === `### ${property}`) matches.push(i);
  }
  if (matches.length !== 1) throw new Error(`Expected one evidence record for ${property}`);
  const index = matches[0];
  const start = headings[index].index;
  const end = headings[index + 1]?.index ?? text.length;
  return { start, section: text.slice(start, end) };
}

function writeAtomic(file, data) {
  const scratch = fs.mkdtempSync(path.join(path.dirname(file), '.cc-sdd-write-'));
  try {
    const temporary = path.join(scratch, 'new');
    const mode = fs.statSync(file, { throwIfNoEntry: false })?.mode ?? 0o600;
    const fd = fs.openSync(temporary, 'wx', mode);
    try {
      fs.writeFileSync(fd, data, 'utf8');
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    fs.renameSync(temporary, file);
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

function reserve(tasks, property, command) {
  // Only reservation edits tasks.md. Release the lock before running the test.
  const lock = `${tasks}.cc-sdd-run.lock`;
  fs.mkdirSync(lock);
  try {
    const original = fs.readFileSync(tasks, 'utf8');
    const { start, section } = propertySection(original, property);
    const verdict = /^#### Verification verdict[ \t]*\r?$/m.exec(section);
    const findings = /^#### Review findings[ \t]*\r?$/m.exec(section);
    const insert = start + (findings?.index ?? verdict?.index ?? section.length);
    const numbers = [...section.matchAll(/^#### Run RUN-(\d+)[ \t]*\r?$/gm)]
      .map(([, number]) => Number(number));
    const runNumber = Math.max(0, ...numbers) + 1;
    if (!Number.isSafeInteger(runNumber)) throw new Error('Run ID exceeds the safe integer range');
    const run = `RUN-${runNumber}`;
    // A unique directory keeps orphan artifacts intact even if registration was interrupted.
    const parent = path.join(path.dirname(tasks), 'evidence');
    fs.mkdirSync(parent, { recursive: true });
    const directory = fs.mkdtempSync(path.join(parent, `${property}-${run}-`));
    const file = path.join(directory, 'process.json');
    const reference = path.relative(path.dirname(tasks), file).split(path.sep).join('/');
    writeAtomic(file, JSON.stringify({
      property, run, command, cwd: process.cwd(), state: 'reserved',
    }, null, 2) + '\n');
    const eol = original.includes('\r\n') ? '\r\n' : '\n';
    const block = [
      '', `#### Run ${run}`,
      `- **Process evidence:** [Invocation, final status, stdout and stderr](${reference})`,
      `- **Pending classification:** Check case generation and assertion reach, not just test totals. Replace this line with the reviewed run fields before returning, including BLOCKED. Then run property-run.cjs <tasks.md> ${property} --check ${run}.`,
      '',
    ].join(eol) + eol;
    if (fs.readFileSync(tasks, 'utf8') !== original) throw new Error('tasks.md changed during run reservation');
    writeAtomic(tasks, original.slice(0, insert) + block + original.slice(insert));
    return { run, directory, file, reference };
  } finally {
    fs.rmdirSync(lock);
  }
}

function execute(command, stdout, stderr, timeout) {
  return new Promise((resolve) => {
    const child = spawn(command[0], command.slice(1), {
      stdio: ['inherit', stdout, stderr], windowsHide: true,
    });
    let launchError;
    let interrupted;
    const interrupt = (reason) => {
      interrupted = reason;
      child.kill();
    };
    const terminate = () => interrupt('SIGTERM');
    const cancel = () => interrupt('SIGINT');
    process.once('SIGTERM', terminate);
    process.once('SIGINT', cancel);
    const timer = timeout === undefined ? undefined : setTimeout(() => interrupt('timeout'), timeout);
    child.once('error', (error) => { launchError = error.message; });
    child.once('close', (exitCode, signal) => {
      clearTimeout(timer);
      process.removeListener('SIGTERM', terminate);
      process.removeListener('SIGINT', cancel);
      resolve({ exitCode, signal, launchError, interrupted });
    });
  });
}

// Structural check only. The controller must interpret the actual test and coverage evidence.
function checkRecord(tasks, property, run) {
  const { section } = propertySection(fs.readFileSync(tasks, 'utf8'), property);
  const records = section.split(/^#### /m).slice(1)
    .filter((block) => block.split(/\r?\n/, 1)[0].trimEnd() === `Run ${run}`);
  if (records.length !== 1) throw new Error(`Expected one ${property} / ${run} record`);
  const [record] = records;
  const fields = new Map();
  for (const [, label, value] of record.matchAll(/^- \*\*([^:*]+):\*\*([^\r\n]*)/gm)) {
    if (fields.has(label)) throw new Error(`Duplicate field: ${label}`);
    fields.set(label, value.trim());
  }
  const required = ['Property and source clauses', 'Test', 'Evidence context', 'Invocation',
    'Tool status', 'Run outcome', 'Assertion reach', 'Generated cases'];
  const outcome = fields.get('Run outcome')?.split('`')[1];
  if (outcome === 'pass') required.push('Evidence limit');
  if (outcome === 'assertion failure') required.push('Expected behavior', 'Observed behavior', 'Counterexample', 'Replay');
  const missing = required.filter((name) => !fields.get(name));
  if (!fields.has('Coverage') || !/^\|[^|\r\n]+\|\s*`(?:exercised|unknown)`\s*\|.+/m.test(record)) missing.push('Coverage');
  if (missing.length) throw new Error(`Fill ${property} / ${run} before returning: ${missing.join(', ')}`);
  const reach = /^`(confirmed|not reached|unknown)`/.exec(fields.get('Assertion reach'))?.[1];
  const count = fields.get('Generated cases').replace(/\.$/, '').replace(/^`([^`]+)`$/, '$1');
  if (!/^(?:unknown|0|[1-9]\d*)$/.test(count)) {
    throw new Error('Generated cases must be a count or `unknown`, not a test total or description');
  }
  if (!reach || fields.has('Pending classification') || !['pass', 'execution problem', 'assertion failure'].includes(outcome)
    || (reach === 'confirmed' && count === '0')
    || (reach !== 'confirmed' && (outcome !== 'execution problem' || /^\|[^|\r\n]+\|\s*`exercised`\s*\|/m.test(record)))) {
    throw new Error('Review classification and assertion reach against the linked process evidence');
  }
  const link = fields.get('Process evidence')?.match(/\]\((evidence\/[^/()]+\/process\.json)\)/)?.[1];
  if (!link) throw new Error('Missing process link');
  const receipt = JSON.parse(fs.readFileSync(path.resolve(path.dirname(tasks), link), 'utf8'));
  if (receipt.property !== property || receipt.run !== run
    || (outcome === 'pass' && (receipt.state !== 'exited' || receipt.exitCode !== 0))) {
    throw new Error('Process receipt does not support this run record');
  }
  console.log(JSON.stringify({ property, run, recordFieldsPresent: true }));
}

async function main(args) {
  if (args.length === 4 && args[2] === '--check' && /^RUN-\d+$/.test(args[3])) {
    return checkRecord(args[0], args[1], args[3]);
  }
  const separator = args.indexOf('--');
  const [taskPath, property, timeoutValue] = args.slice(0, separator);
  const command = args.slice(separator + 1);
  const timeout = timeoutValue === undefined ? undefined : Number(timeoutValue);
  if ((separator !== 2 && separator !== 3) || !command[0] || !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(property)
    || (timeout !== undefined && (!Number.isInteger(timeout) || timeout < 1 || timeout > 2147483647))) {
    throw new Error('Usage: node property-run.cjs <tasks.md> <property> [timeout-ms] -- <approved-executable> [arguments...]');
  }
  const tasks = fs.realpathSync(taskPath);
  if (path.basename(tasks) !== 'tasks.md' || !fs.statSync(tasks).isFile()) {
    throw new Error('Expected the active specification tasks.md');
  }
  const { run, directory, file, reference } = reserve(tasks, property, command);
  const stdout = fs.openSync(path.join(directory, 'stdout.txt'), 'wx', 0o600);
  let result;
  try {
    const stderr = fs.openSync(path.join(directory, 'stderr.txt'), 'wx', 0o600);
    try {
      result = await execute(command, stdout, stderr, timeout);
      fs.fsyncSync(stdout);
      fs.fsyncSync(stderr);
    } finally {
      fs.closeSync(stderr);
    }
  } finally {
    fs.closeSync(stdout);
  }
  const { exitCode, signal, launchError, interrupted } = result;
  const state = launchError ? 'launch failed' : interrupted || signal ? 'interrupted' : 'exited';
  writeAtomic(file, JSON.stringify({
    property, run, command, cwd: process.cwd(), state, ...result,
    stdout: 'stdout.txt', stderr: 'stderr.txt',
  }, null, 2) + '\n');
  const { section } = propertySection(fs.readFileSync(tasks, 'utf8'), property);
  const linkedRuns = section.split(/^#### Run /m).slice(1).filter((record) => record.split(/\r?\n/, 1)[0].trimEnd() === run);
  if (linkedRuns.length !== 1 || !linkedRuns[0].includes(`(${reference})`)) {
    throw new Error(`Evidence was saved at ${file}, but ${property} / ${run} is not uniquely linked in tasks.md`);
  }
  console.log(JSON.stringify({ property, run, state, exitCode, signal, launchError, interrupted, evidence: file,
    next: `Fill the reserved entry even if blocked, then run node <runner> <tasks.md> ${property} --check ${run}` }));
  process.exitCode = state === 'exited' && exitCode !== null ? exitCode : 1;
}

main(process.argv.slice(2)).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
