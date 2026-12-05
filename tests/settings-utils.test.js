const test = require('node:test');
const assert = require('node:assert/strict');
const {
  DEFAULT_SETTINGS,
  parseBooleanStrict,
  normalizeSettings,
  mergeSettingsUpdate,
  isRegistrationOpen
} = require('../lib/settings-utils');

test('parseBooleanStrict preserves explicit false and parses string/number booleans safely', () => {
  assert.equal(parseBooleanStrict(false, true), false);
  assert.equal(parseBooleanStrict('false', true), false);
  assert.equal(parseBooleanStrict('0', true), false);
  assert.equal(parseBooleanStrict(0, true), false);
  assert.equal(parseBooleanStrict(true, false), true);
  assert.equal(parseBooleanStrict('true', false), true);
  assert.equal(parseBooleanStrict('1', false), true);
  assert.equal(parseBooleanStrict(1, false), true);
  assert.equal(parseBooleanStrict(undefined, false), false);
  assert.equal(parseBooleanStrict('unexpected', false), false);
});

test('normalizeSettings preserves registrationActive: false and fills missing defaults', () => {
  const normalized = normalizeSettings({ registrationActive: false, batchName: 'Fall 2026' });
  assert.equal(normalized.registrationActive, false);
  assert.equal(normalized.batchName, 'Fall 2026');
  assert.equal(normalized.instructorName, DEFAULT_SETTINGS.instructorName);
  assert.equal(normalized.coordinatorWhatsApp, DEFAULT_SETTINGS.coordinatorWhatsApp);
  assert.equal(isRegistrationOpen(normalized), false);
});

test('mergeSettingsUpdate toggles registrationActive OFF and persists all 11 settings fields', () => {
  const initial = normalizeSettings({ registrationActive: true });
  const updated = mergeSettingsUpdate(
    initial,
    {
      registrationActive: false,
      closedMessage: 'Applications are closed until May 15.',
      batchName: 'Summer 2026 AI Batch',
      programDuration: '8 Weeks (2 Months)',
      coordinatorWhatsApp: '+92 343 3885835',
      instructorName: 'Engr. Saad Khan',
      instructorTitle: 'Principal AI Instructor',
      studioLocation: '23200 MARDAN KPK',
      studioEmail: 'support@uzairaistudio.com',
      defaultStartDate: '2026-06-01',
      defaultEndDate: '2026-08-01'
    },
    '2026-05-01T12:00:00.000Z'
  );

  assert.equal(updated.registrationActive, false);
  assert.equal(updated.closedMessage, 'Applications are closed until May 15.');
  assert.equal(updated.batchName, 'Summer 2026 AI Batch');
  assert.equal(updated.instructorName, 'Engr. Saad Khan');
  assert.equal(updated.instructorTitle, 'Principal AI Instructor');
  assert.equal(updated.studioEmail, 'support@uzairaistudio.com');
  assert.equal(updated.defaultStartDate, '2026-06-01');
  assert.equal(updated.defaultEndDate, '2026-08-01');
  assert.equal(updated.updatedAt, '2026-05-01T12:00:00.000Z');
  assert.equal(isRegistrationOpen(updated), false);
});

test('mergeSettingsUpdate keeps registrationActive OFF if subsequent partial update omits it', () => {
  const closedState = mergeSettingsUpdate(DEFAULT_SETTINGS, { registrationActive: false }, '2026-05-01T12:00:00.000Z');
  const afterMessageEdit = mergeSettingsUpdate(
    closedState,
    { closedMessage: 'Next cohort opens soon.' },
    '2026-05-01T12:05:00.000Z'
  );

  assert.equal(afterMessageEdit.registrationActive, false);
  assert.equal(afterMessageEdit.closedMessage, 'Next cohort opens soon.');
  assert.equal(isRegistrationOpen(afterMessageEdit), false);
});

test('mergeSettingsUpdate reopens registration cleanly when toggled back to true', () => {
  const closedState = normalizeSettings({ registrationActive: false });
  const reopened = mergeSettingsUpdate(closedState, { registrationActive: true }, '2026-05-02T09:00:00.000Z');

  assert.equal(reopened.registrationActive, true);
  assert.equal(isRegistrationOpen(reopened), true);
});
