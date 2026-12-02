const test = require('node:test');
const assert = require('node:assert/strict');
const {
  toTitleCaseName,
  validateNameCapitalization,
  isValidEmail,
  mapCapabilityTargetToService,
  parseCandidateIdFromQr
} = require('../public/js/home-helpers.js');

test('toTitleCaseName normalizes extra whitespace and mixed casing', () => {
  assert.equal(toTitleCaseName('  muhammad   UZAIR khan '), 'Muhammad Uzair Khan');
  assert.equal(toTitleCaseName('ali ahmed'), 'Ali Ahmed');
  assert.equal(toTitleCaseName(''), '');
});

test('validateNameCapitalization accepts Title Case and flags all-caps or lowercase', () => {
  assert.equal(validateNameCapitalization('Ali Ahmed Khan').status, 'valid');
  assert.equal(validateNameCapitalization('ALI AHMED KHAN').status, 'error');
  assert.equal(validateNameCapitalization('ali ahmed khan').status, 'error');
  assert.equal(validateNameCapitalization('Ali ahmed').status, 'error');
  assert.equal(validateNameCapitalization('').status, 'idle');
});

test('isValidEmail validates standard email addresses', () => {
  assert.equal(isValidEmail('founder@uzairaistudio.com'), true);
  assert.equal(isValidEmail('bad-email@'), false);
  assert.equal(isValidEmail('missing-at.com'), false);
});

test('mapCapabilityTargetToService resolves known keys and falls back cleanly', () => {
  assert.equal(mapCapabilityTargetToService('mobile'), 'Mobile App Development');
  assert.equal(mapCapabilityTargetToService('ai'), 'AI & Autonomous Agents');
  assert.equal(mapCapabilityTargetToService('software'), 'Custom Software Engineering');
  assert.equal(mapCapabilityTargetToService('web'), 'Website & E-Commerce');
  assert.equal(mapCapabilityTargetToService('unknown'), 'Full Digital Suite');
});

test('parseCandidateIdFromQr extracts candidate IDs from JSON, URLs, and raw strings', () => {
  assert.equal(parseCandidateIdFromQr('{"id":"uais-int-abc123"}'), 'UAIS-INT-ABC123');
  assert.equal(parseCandidateIdFromQr('https://uzairaistudio.com/verify.html?id=uz-int-9981'), 'UZ-INT-9981');
  assert.equal(parseCandidateIdFromQr('https://uzairaistudio.com/certificate/UAIS-INT-4421'), 'UAIS-INT-4421');
  assert.equal(parseCandidateIdFromQr('Verified Credential: UAIS-INT-XYZ99'), 'UAIS-INT-XYZ99');
});
