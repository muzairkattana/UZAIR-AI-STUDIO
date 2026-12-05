/**
 * Pure settings normalization and merge utilities for Uzair AI Studio.
 * Keeps registrationActive boolean state and portal configuration consistent
 * across server persistence, admin updates, and public submission gates.
 */

const DEFAULT_SETTINGS = Object.freeze({
  registrationActive: true,
  closedMessage: 'Internship registrations for this batch are currently closed. All seats have been filled. The next batch will be announced soon. Please contact Founder Muhammad Uzair on WhatsApp (+92 343 3885835) for upcoming schedules.',
  coordinatorWhatsApp: '+92 343 3885835',
  programDuration: '2 Months',
  batchName: '2026 AI Department Batch',
  instructorName: 'Engr. Saad',
  instructorTitle: 'Lead AI & Technical Instructor',
  studioLocation: '23200 MARDAN KPK',
  studioEmail: 'kmuzairkhan123@gmail.com',
  defaultStartDate: '',
  defaultEndDate: ''
});

const STRING_FIELDS = [
  { key: 'closedMessage', maxLength: 1000, allowEmpty: false },
  { key: 'coordinatorWhatsApp', maxLength: 80, allowEmpty: false },
  { key: 'programDuration', maxLength: 120, allowEmpty: false },
  { key: 'batchName', maxLength: 160, allowEmpty: false },
  { key: 'instructorName', maxLength: 120, allowEmpty: false },
  { key: 'instructorTitle', maxLength: 160, allowEmpty: false },
  { key: 'studioLocation', maxLength: 160, allowEmpty: false },
  { key: 'studioEmail', maxLength: 160, allowEmpty: false },
  { key: 'defaultStartDate', maxLength: 40, allowEmpty: true },
  { key: 'defaultEndDate', maxLength: 40, allowEmpty: true }
];

function parseBooleanStrict(value, fallback) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
  }
  if (typeof value === 'number') {
    if (value === 1) return true;
    if (value === 0) return false;
  }
  return Boolean(fallback);
}

function sanitizeString(value, maxLength) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

function normalizeSettings(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const result = {
    ...DEFAULT_SETTINGS,
    registrationActive: Object.prototype.hasOwnProperty.call(source, 'registrationActive')
      ? parseBooleanStrict(source.registrationActive, DEFAULT_SETTINGS.registrationActive)
      : DEFAULT_SETTINGS.registrationActive
  };

  for (const field of STRING_FIELDS) {
    const cleaned = sanitizeString(source[field.key], field.maxLength);
    if (cleaned !== null && (field.allowEmpty || cleaned.length > 0)) {
      result[field.key] = cleaned;
    }
  }

  if (typeof source.updatedAt === 'string' && source.updatedAt.trim()) {
    result.updatedAt = source.updatedAt.trim();
  }

  return result;
}

function mergeSettingsUpdate(currentRaw, incomingRaw, nowIso) {
  const base = normalizeSettings(currentRaw);
  const incoming = incomingRaw && typeof incomingRaw === 'object' ? incomingRaw : {};
  const updated = { ...base };

  if (Object.prototype.hasOwnProperty.call(incoming, 'registrationActive')) {
    updated.registrationActive = parseBooleanStrict(incoming.registrationActive, base.registrationActive);
  }

  for (const field of STRING_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(incoming, field.key)) {
      const cleaned = sanitizeString(incoming[field.key], field.maxLength);
      if (cleaned !== null && (field.allowEmpty || cleaned.length > 0)) {
        updated[field.key] = cleaned;
      }
    }
  }

  updated.updatedAt = nowIso || new Date().toISOString();
  return updated;
}

function isRegistrationOpen(settings) {
  return normalizeSettings(settings).registrationActive === true;
}

module.exports = {
  DEFAULT_SETTINGS,
  parseBooleanStrict,
  normalizeSettings,
  mergeSettingsUpdate,
  isRegistrationOpen
};
