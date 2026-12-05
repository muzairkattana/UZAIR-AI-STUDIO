const test = require('node:test');
const assert = require('node:assert/strict');
const {
  toTitleCaseName,
  validateNameCapitalization,
  isValidEmail,
  mapCapabilityTargetToService,
  parseCandidateIdFromQr,
  validateInternshipStep,
  calculateFormCompletionPercent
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

test('validateInternshipStep validates Step 1 personal info and capitalization', () => {
  const emptyRes = validateInternshipStep(1, {});
  assert.equal(emptyRes.valid, false);
  assert.ok(emptyRes.errors.internFullName);
  assert.ok(emptyRes.errors.internEmail);
  assert.ok(emptyRes.errors.internWhatsapp);
  assert.ok(emptyRes.errors.internDob);
  assert.ok(emptyRes.errors.internCity);
  assert.ok(emptyRes.errors.internGender);

  const badCap = validateInternshipStep(1, {
    fullName: 'ALI AHMED',
    email: 'ali@example.com',
    whatsapp: '+923001234567',
    dob: '2002-05-14',
    city: 'Mardan, Pakistan',
    gender: 'Male'
  });
  assert.equal(badCap.valid, false);
  assert.ok(badCap.errors.internFullName);

  const validStep1 = validateInternshipStep(1, {
    fullName: 'Ali Ahmed Khan',
    email: 'ali@example.com',
    whatsapp: '+92 300 1234567',
    dob: '2002-05-14',
    city: 'Mardan, Pakistan',
    gender: 'Male'
  });
  assert.equal(validStep1.valid, true);
});

test('validateInternshipStep validates Step 2 academic info and Step 3 confirmation', () => {
  const badStep2 = validateInternshipStep(2, { qualification: 'Bachelors', institute: '', degree: '' });
  assert.equal(badStep2.valid, false);
  assert.ok(badStep2.errors.internInstitute);
  assert.ok(badStep2.errors.internDegree);

  const okStep2 = validateInternshipStep(2, {
    qualification: 'Bachelors',
    institute: 'AWKUM',
    degree: 'BS Computer Science (BSCS)'
  });
  assert.equal(okStep2.valid, true);

  const badStep3 = validateInternshipStep(3, {
    trackDuration: '2 Months',
    domain: 'Generative AI',
    joinedWa: 'No',
    confirmed: false
  });
  assert.equal(badStep3.valid, false);
  assert.ok(badStep3.errors.internConfirmPolicy);

  const okStep3 = validateInternshipStep(3, {
    trackDuration: '2 Months',
    domain: 'Generative AI',
    joinedWa: 'Yes',
    confirmed: true
  });
  assert.equal(okStep3.valid, true);
});

test('calculateFormCompletionPercent reflects filled fields from 0 to 100', () => {
  assert.equal(calculateFormCompletionPercent({}), 0);
  const full = calculateFormCompletionPercent({
    fullName: 'Ali Ahmed Khan',
    email: 'ali@example.com',
    whatsapp: '+92 300 1234567',
    dob: '2002-05-14',
    city: 'Mardan, Pakistan',
    gender: 'Male',
    qualification: 'Bachelors',
    institute: 'AWKUM',
    degree: 'BS Computer Science (BSCS)',
    trackDuration: '2 Months',
    domain: 'Generative AI',
    confirmed: true
  });
  assert.equal(full, 100);
});
