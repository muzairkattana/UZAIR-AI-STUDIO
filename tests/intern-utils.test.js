const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

const {
  ALLOWED_DOMAINS,
  findInternIndexById,
  mergeRecordArraysById,
  applyAdminInternUpdate
} = require('../lib/intern-utils');
const { createJsonFileStore } = require('../lib/storage-engine');

function hashPw(pw) {
  return crypto.createHash('sha256').update(String(pw || '')).digest('hex');
}

test('findInternIndexById matches case-insensitively and ignores surrounding spaces', () => {
  const list = [
    { id: 'UAIS-INT-AAA111', fullName: 'Alpha' },
    { id: 'UAIS-INT-BBB222', fullName: 'Beta' }
  ];
  assert.equal(findInternIndexById(list, 'uais-int-bbb222 '), 1);
  assert.equal(findInternIndexById(list, 'UNKNOWN-ID'), -1);
});

test('applyAdminInternUpdate updates every Apply Form and Admin field while stripping unknown keys', () => {
  const existing = {
    id: 'UAIS-INT-100',
    fullName: 'Ali Khan',
    email: 'ali@example.com',
    whatsapp: '+92 300 1111111',
    gender: 'Male',
    dob: '2003-04-12',
    city: 'Mardan, Pakistan',
    qualification: 'Bachelors',
    institute: 'AWKUM',
    degree: 'BS Computer Science (BSCS)',
    domain: 'Generative AI',
    whatsappGroupJoined: 'No',
    trackDuration: '2 Months',
    status: 'Application Received • Offer Letter Pending',
    offerLetterIssued: false,
    createdAt: '2026-10-01T10:00:00.000Z'
  };

  const res = applyAdminInternUpdate(existing, {
    fullName: 'Ali Ahmed Khan',
    email: 'ALI.NEW@EXAMPLE.COM',
    password: 'NewPassword123',
    whatsapp: '+92 345 9999999',
    gender: 'Prefer not to say',
    dob: '2002-08-20',
    city: 'Islamabad, Pakistan',
    qualification: 'Masters',
    institute: 'NUST Islamabad',
    degree: 'MS Artificial Intelligence',
    domain: 'Cyber Security',
    whatsappGroupJoined: 'Yes',
    trackDuration: '6 Months',
    batch: '2026 Autumn Fellowship',
    mentor: 'Engr. Saad',
    stipend: 'Merit Fellowship Track',
    status: 'Offer Letter Released • Active Intern',
    startDate: '2026-10-05',
    completionDate: '2027-04-05',
    issueDate: 'October 05, 2026',
    recommendationDate: 'April 05, 2027',
    notes: 'Promoted to 6-month fellowship.',
    injectedDangerousFlag: true
  }, {
    id: existing.id,
    allInterns: [existing],
    hashPassword: hashPw,
    nowIso: '2026-10-06T12:00:00.000Z'
  });

  assert.equal(res.ok, true);
  assert.equal(res.wasCreatedFromFallback, false);
  assert.equal(res.record.fullName, 'Ali Ahmed Khan');
  assert.equal(res.record.email, 'ali.new@example.com');
  assert.equal(res.record.password, 'NewPassword123');
  assert.equal(res.record.passwordHash, hashPw('NewPassword123'));
  assert.equal(res.record.whatsapp, '+92 345 9999999');
  assert.equal(res.record.gender, 'Prefer not to say');
  assert.equal(res.record.dob, '2002-08-20');
  assert.equal(res.record.city, 'Islamabad, Pakistan');
  assert.equal(res.record.qualification, 'Masters');
  assert.equal(res.record.institute, 'NUST Islamabad');
  assert.equal(res.record.degree, 'MS Artificial Intelligence');
  assert.equal(res.record.domain, 'Cyber Security');
  assert.equal(res.record.whatsappGroupJoined, 'Yes');
  assert.equal(res.record.trackDuration, '6 Months');
  assert.equal(res.record.program, 'Advanced Engineering Fellowship - 6 Months');
  assert.equal(res.record.duration, '6 Months (180 Days / 24 Weeks)');
  assert.equal(res.record.offerLetterIssued, true);
  assert.equal(res.record.mentor, 'Engr. Saad');
  assert.equal(res.record.stipend, 'Merit Fellowship Track');
  assert.equal(res.record.notes, 'Promoted to 6-month fellowship.');
  assert.equal('injectedDangerousFlag' in res.record, false);
  assert.equal(ALLOWED_DOMAINS.includes('Cyber Security'), true);
});

test('applyAdminInternUpdate reconciles missing serverless records via _fallbackRecord instead of returning 404', () => {
  const res = applyAdminInternUpdate(null, {
    city: 'Peshawar, Pakistan',
    status: 'Offer Letter Released • Active Intern',
    _fallbackRecord: {
      id: 'UAIS-INT-REMOTE99',
      fullName: 'Syed Hamza',
      email: 'hamza@example.com',
      domain: 'Cyber Security',
      city: 'Lahore, Pakistan',
      createdAt: '2026-10-02T09:00:00.000Z'
    }
  }, {
    id: 'UAIS-INT-REMOTE99',
    allInterns: [],
    hashPassword: hashPw,
    nowIso: '2026-10-03T12:00:00.000Z'
  });

  assert.equal(res.ok, true);
  assert.equal(res.wasCreatedFromFallback, true);
  assert.equal(res.record.id, 'UAIS-INT-REMOTE99');
  assert.equal(res.record.fullName, 'Syed Hamza');
  assert.equal(res.record.city, 'Peshawar, Pakistan');
  assert.equal(res.record.domain, 'Cyber Security');
  assert.equal(res.record.offerLetterIssued, true);
});

test('applyAdminInternUpdate blocks duplicate email assignment across different interns', () => {
  const a = { id: 'UAIS-INT-1', fullName: 'One', email: 'one@example.com' };
  const b = { id: 'UAIS-INT-2', fullName: 'Two', email: 'two@example.com' };
  const res = applyAdminInternUpdate(a, { email: 'two@example.com' }, {
    id: a.id,
    allInterns: [a, b]
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 409);
});

test('mergeRecordArraysById merges local and remote collections keeping newest updatedAt per ID', () => {
  const local = [
    { id: 'UAIS-INT-1', fullName: 'Old Name', updatedAt: '2026-10-01T10:00:00.000Z' },
    { id: 'UAIS-INT-2', fullName: 'Only Local', createdAt: '2026-10-02T10:00:00.000Z' }
  ];
  const remote = [
    { id: 'UAIS-INT-1', fullName: 'Fresh Remote Name', updatedAt: '2026-10-05T10:00:00.000Z' },
    { id: 'UAIS-INT-3', fullName: 'Only Remote', createdAt: '2026-10-04T10:00:00.000Z' }
  ];
  const merged = mergeRecordArraysById(local, remote);
  assert.equal(merged.length, 3);
  const rec1 = merged.find(r => r.id === 'UAIS-INT-1');
  assert.equal(rec1.fullName, 'Fresh Remote Name');
});

test('createJsonFileStore syncs collections with remoteAdapter via readArrayAsync and writeArrayAsync', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uais-jsonstore-'));
  const primaryFile = path.join(tmpDir, 'internships.json');
  fs.writeFileSync(primaryFile, JSON.stringify([
    { id: 'UAIS-INT-LOCAL', fullName: 'Local Candidate', createdAt: '2026-10-01T00:00:00.000Z' }
  ]), 'utf8');

  const remoteMemory = new Map();
  remoteMemory.set('internships', [
    { id: 'UAIS-INT-CLOUD', fullName: 'Cloud Candidate', createdAt: '2026-10-04T00:00:00.000Z' }
  ]);

  const remoteAdapter = {
    name: 'mock-kv',
    async readCollection(name) {
      return remoteMemory.get(name) || null;
    },
    async writeCollection(name, records) {
      remoteMemory.set(name, records);
      return true;
    }
  };

  const store = createJsonFileStore({
    fallbackDir: path.join(tmpDir, 'fallback'),
    remoteAdapter
  });

  const merged = await store.readArrayAsync(primaryFile);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, 'UAIS-INT-CLOUD');
  assert.equal(merged[1].id, 'UAIS-INT-LOCAL');

  merged.unshift({ id: 'UAIS-INT-NEW', fullName: 'Newly Applied', createdAt: '2026-10-05T00:00:00.000Z' });
  const saved = await store.writeArrayAsync(primaryFile, merged);
  assert.equal(saved, true);
  assert.equal(remoteMemory.get('internships').length, 3);
  assert.equal(remoteMemory.get('internships')[0].id, 'UAIS-INT-NEW');

  fs.rmSync(tmpDir, { recursive: true, force: true });
});
