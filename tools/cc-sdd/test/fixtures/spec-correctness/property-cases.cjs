'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');

const selectedCase = process.env.PROPERTY_CASE || 'conforming';
const cases = new Set([
  'conforming',
  'violating',
  'skipped',
  'timed-out',
  'unavailable',
  'unknown-reach',
  'incomplete-evidence',
]);

if (!cases.has(selectedCase)) {
  throw new Error(`Unknown PROPERTY_CASE: ${selectedCase}`);
}

if (selectedCase === 'conforming') {
  test('conforming coverage C1: surrounding whitespace is removed', () => {
    const normalize = (value) => value.trim().toLowerCase();
    assert.equal(normalize('  example  '), 'example');
  });

  test('conforming coverage C2: uppercase letters are lowercased', () => {
    const normalize = (value) => value.trim().toLowerCase();
    assert.equal(normalize('EXAMPLE'), 'example');
  });

  test('conforming coverage C3: overlapping rules hold together', () => {
    const normalize = (value) => value.trim().toLowerCase();
    assert.equal(normalize('  EXAMPLE  '), 'example');
  });
}

if (selectedCase === 'violating') {
  test('violating input: uppercase output contradicts the fixture rule', () => {
    const normalize = (value) => value.trim();
    assert.equal(normalize(' Example '), 'example');
  });
}

if (selectedCase === 'skipped') {
  test('skipped input: assertion is explicitly skipped by the test tool', {
    skip: 'Controlled skipped-case input',
  }, () => {
    assert.fail('A skipped assertion must not execute');
  });
}

if (selectedCase === 'timed-out') {
  test('timed-out input: controlled assertion exceeds its test timeout', {
    timeout: 25,
  }, async () => {
    await new Promise((resolve) => setTimeout(resolve, 250));
  });
}

if (selectedCase === 'unavailable') {
  test('unavailable input: requested external test command is absent', () => {
    const result = spawnSync('cc-sdd-fixture-command-that-is-not-installed', [], {
      encoding: 'utf8',
    });
    if (result.error) throw result.error;
    assert.equal(result.status, 0, result.stderr);
  });
}

if (selectedCase === 'unknown-reach') {
  test('unknown-reach input: successful tool run has unconfirmed assertion reach', () => {
    const runMetadata = {
      toolStatus: 'success',
      assertionReached: 'unknown',
      generatedCaseCount: null,
      replayData: null,
    };
    console.log(`CONTROLLED_RUN_METADATA ${JSON.stringify(runMetadata)}`);
    assert.equal('fixture'.toUpperCase(), 'FIXTURE');
  });
}

if (selectedCase === 'incomplete-evidence') {
  test('incomplete-evidence input: property assertion runs with partial metadata', () => {
    const normalize = (value) => value.trim().toLowerCase();
    assert.equal(normalize('EXAMPLE'), 'example');

    const runMetadata = {
      toolStatus: 'success',
      assertionReached: true,
      generatedCaseCount: null,
      replayData: null,
    };
    console.log(`CONTROLLED_RUN_METADATA ${JSON.stringify(runMetadata)}`);
  });
}
