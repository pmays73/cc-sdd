'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const normalize = require('./normalize.cjs');

const words = ['red fox', 'blue sky'];
const prefixes = ['', ' ', '\t'];
const suffixes = ['', ' ', '\n'];
const casings = [
  { name: 'lowercase', apply: (word) => word.toLowerCase() },
  { name: 'uppercase', apply: (word) => word.toUpperCase() },
  { name: 'mixed case', apply: (word) => `${word[0].toUpperCase()}${word.slice(1)}` },
];

for (const word of words) {
  for (const prefix of prefixes) {
    for (const suffix of suffixes) {
      for (const casing of casings) {
        const hasWhitespace = prefix !== '' || suffix !== '';
        const hasUppercase = casing.name !== 'lowercase';
        const coverage = hasWhitespace && hasUppercase
          ? 'C3'
          : hasWhitespace
            ? 'C1'
            : hasUppercase
              ? 'C2'
              : 'control';
        const input = `${prefix}${casing.apply(word)}${suffix}`;
        test(`${coverage} ${JSON.stringify(input)}`, () => {
          const expected = word;
          assert.equal(normalize(input), expected, `normalize(${JSON.stringify(input)})`);
        });
      }
    }
  }
}
