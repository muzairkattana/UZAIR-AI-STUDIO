/**
 * Pure Intern Record Validation, Normalization & Admin Update Helpers
 * Shared by server.js and unit-tested via node:test.
 */

const ALLOWED_DOMAINS = [
  'Mobile App Development',
  'Generative AI',
  'Web Development',
  'Python Development',
  'Data Science',
  'Cloud DevOps',
  'Cyber Security',
  'UI/UX Design',
  'Front-End Development'
];

const ALLOWED_QUALIFICATIONS = [
  'Matric',
  'Intermediate',
  'Bachelors',
  'Masters',
  'Ph.D. / Doctorate',
  'Any Other'
];

const ALLOWED_GENDERS = [
  'Male',
  'Female',
  'Prefer not to say',
  'Not Specified'
];

const TWO_MONTH_PERKS = [
  'Internship Completion Certificate',
  'Letter of Recommendation by Founder Muhammad Uzair',
  'MIT Artificial Intelligence Course (1080p Recorded Lectures, Slides & Books)',
  'Practical Experience with 4+ Real-World Projects',
  'Flexible Self-Paced Schedule'
];

const SIX_MONTH_PERKS = [
  'Official 6-Month Industry Experience Letter',
  'Internship Completion Certificate',
  'Letter of Recommendation by Founder Muhammad Uzair',
  'MIT Artificial Intelligence Course (1080p Recorded Lectures, Slides & Books)',
  'Enterprise Architecture & Production Portfolio',
  'Flexible Self-Paced Schedule'
];

function cleanStr(val, fallback = '') {
  if (val === undefined || val === null) return fallback;
  return String(val).trim();
}

function isValidEmailFormat(email) {
  const s = cleanStr(email).toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

function normalizeTrackDuration(rawTrack, rawDuration) {
  const combined = `${rawTrack || ''} ${rawDuration || ''}`.toLowerCase();
  if (combined.includes('6') || combined.includes('180') || combined.includes('24 week') || combined.includes('fellowship')) {
    return '6 Months';
  }
  return '2 Months';
}

function buildPerksForTrack(trackDuration) {
  return trackDuration === '6 Months' ? [...SIX_MONTH_PERKS] : [...TWO_MONTH_PERKS];
}

function findInternIndexById(internships, id) {
  if (!Array.isArray(internships) || !id) return -1;
  const target = cleanStr(id).toUpperCase();
  if (!target) return -1;
  return internships.findIndex((item) => item && cleanStr(item.id).toUpperCase() === target);
}

function parseIsoMs(iso) {
  if (typeof iso !== 'string' || !iso.trim()) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Merges two arrays of records keyed by case-insensitive `id`.
 * For colliding IDs, keeps the record with the newest `updatedAt` (or `createdAt`).
 */
function mergeRecordArraysById(primaryList = [], secondaryList = []) {
  const map = new Map();

  function ingest(list, priority) {
    if (!Array.isArray(list)) return;
    for (const item of list) {
      if (!item || typeof item !== 'object' || !item.id) continue;
      const key = cleanStr(item.id).toUpperCase();
      if (!key) continue;

      const score = Math.max(parseIsoMs(item.updatedAt), parseIsoMs(item.createdAt));
      const existing = map.get(key);
      if (
        !existing ||
        score > existing.score ||
        (score === existing.score && priority > existing.priority)
      ) {
        map.set(key, { item, score, priority });
      }
    }
  }

  ingest(primaryList, 1);
  ingest(secondaryList, 2);

  return Array.from(map.values())
    .map((entry) => entry.item)
    .sort((a, b) => parseIsoMs(b.createdAt || b.updatedAt) - parseIsoMs(a.createdAt || a.updatedAt));
}

/**
 * Safely applies an authenticated Admin update onto an intern record.
 * Supports EVERY field from the public Apply Form plus Admin management fields,
 * and reconstructs a record from `fallbackRecord` if an ephemeral serverless instance
 * does not yet have the candidate in local `/tmp` storage.
 */
function applyAdminInternUpdate(existingIntern, rawUpdates = {}, options = {}) {
  const nowIso = options.nowIso || new Date().toISOString();
  const hashPasswordFn = typeof options.hashPassword === 'function' ? options.hashPassword : null;
  const allInterns = Array.isArray(options.allInterns) ? options.allInterns : [];
  const requestedId = cleanStr(options.id || (existingIntern && existingIntern.id) || (rawUpdates && rawUpdates.id));

  let base = existingIntern && typeof existingIntern === 'object' ? { ...existingIntern } : null;

  // Serverless reconciliation: if the record wasn't in this ephemeral container's /tmp,
  // allow authenticated admin to restore/upsert it using the provided fallback snapshot or full update fields.
  if (!base) {
    const fb = rawUpdates && typeof rawUpdates._fallbackRecord === 'object' && rawUpdates._fallbackRecord !== null
      ? rawUpdates._fallbackRecord
      : null;

    const candidateName = cleanStr(rawUpdates.fullName || (fb && fb.fullName));
    const candidateEmail = cleanStr(rawUpdates.email || (fb && fb.email)).toLowerCase();

    if (!requestedId || (!candidateName && !candidateEmail)) {
      return {
        ok: false,
        status: 404,
        message: 'Intern not found.'
      };
    }

    const defaultTrack = normalizeTrackDuration(
      rawUpdates.trackDuration || (fb && fb.trackDuration),
      rawUpdates.duration || (fb && fb.duration)
    );

    base = {
      id: requestedId,
      fullName: candidateName || 'Candidate',
      rawNameEntered: cleanStr((fb && fb.rawNameEntered) || candidateName),
      email: candidateEmail,
      whatsapp: cleanStr((fb && fb.whatsapp) || rawUpdates.whatsapp),
      gender: cleanStr((fb && fb.gender) || rawUpdates.gender || 'Not Specified'),
      dob: cleanStr((fb && fb.dob) || rawUpdates.dob),
      city: cleanStr((fb && fb.city) || rawUpdates.city),
      qualification: cleanStr((fb && fb.qualification) || rawUpdates.qualification || 'Bachelors'),
      institute: cleanStr((fb && fb.institute) || rawUpdates.institute || 'N/A'),
      degree: cleanStr((fb && fb.degree) || rawUpdates.degree || 'N/A'),
      domain: cleanStr((fb && fb.domain) || rawUpdates.domain || 'Generative AI'),
      whatsappGroupJoined: cleanStr((fb && fb.whatsappGroupJoined) || rawUpdates.whatsappGroupJoined || 'No'),
      trackDuration: defaultTrack,
      program: cleanStr((fb && fb.program) || (defaultTrack === '6 Months'
        ? 'Advanced Engineering Fellowship - 6 Months'
        : 'Internship & Training Program - 2 Months')),
      batch: cleanStr((fb && fb.batch) || rawUpdates.batch || '2026 AI Department Batch'),
      startDate: cleanStr((fb && fb.startDate) || rawUpdates.startDate || nowIso.split('T')[0]),
      completionDate: cleanStr((fb && fb.completionDate) || rawUpdates.completionDate),
      duration: cleanStr((fb && fb.duration) || rawUpdates.duration || (defaultTrack === '6 Months'
        ? '6 Months (180 Days / 24 Weeks)'
        : '2 Months (60 Days / 8 Weeks)')),
      mentor: cleanStr((fb && fb.mentor) || rawUpdates.mentor || 'Muhammad Uzair (Founder & Lead Architect)'),
      stipend: cleanStr((fb && fb.stipend) || rawUpdates.stipend || ''),
      perks: Array.isArray(fb && fb.perks) && fb.perks.length ? [...fb.perks] : buildPerksForTrack(defaultTrack),
      status: cleanStr((fb && fb.status) || rawUpdates.status || 'Application Received • Offer Letter Pending'),
      offerLetterIssued: Boolean(fb && fb.offerLetterIssued),
      tasksProgress: (fb && typeof fb.tasksProgress === 'object' && fb.tasksProgress) ? fb.tasksProgress : {
        currentWeek: 1,
        completedWeeks: [],
        completedTasks: [],
        submissions: {}
      },
      notes: cleanStr((fb && fb.notes) || rawUpdates.notes),
      createdAt: cleanStr((fb && fb.createdAt) || nowIso),
      password: cleanStr((fb && fb.password) || requestedId)
    };
  }

  const next = { ...base };
  const updates = rawUpdates && typeof rawUpdates === 'object' ? rawUpdates : {};

  // Explicitly allowlisted editable string fields (blocks prototype pollution / unsafe keys)
  const stringFieldMap = [
    'fullName',
    'rawNameEntered',
    'whatsapp',
    'gender',
    'dob',
    'city',
    'qualification',
    'institute',
    'degree',
    'domain',
    'whatsappGroupJoined',
    'program',
    'batch',
    'startDate',
    'completionDate',
    'issueDate',
    'recommendationDate',
    'duration',
    'trackDuration',
    'mentor',
    'stipend',
    'status',
    'notes'
  ];

  for (const field of stringFieldMap) {
    if (Object.prototype.hasOwnProperty.call(updates, field) && updates[field] !== undefined) {
      next[field] = cleanStr(updates[field]);
    }
  }

  // Validate & normalize email
  if (Object.prototype.hasOwnProperty.call(updates, 'email') && updates.email !== undefined) {
    const cleanEmail = cleanStr(updates.email).toLowerCase();
    if (!cleanEmail || !isValidEmailFormat(cleanEmail)) {
      return {
        ok: false,
        status: 400,
        message: 'Please provide a valid email address.'
      };
    }
    const duplicate = allInterns.find(
      (i) =>
        i &&
        cleanStr(i.id).toUpperCase() !== cleanStr(next.id).toUpperCase() &&
        cleanStr(i.email).toLowerCase() === cleanEmail
    );
    if (duplicate) {
      return {
        ok: false,
        status: 409,
        message: `Email ${cleanEmail} is already assigned to candidate ${duplicate.fullName} (${duplicate.id}).`
      };
    }
    next.email = cleanEmail;
  }

  // Validate Full Name if provided
  if (Object.prototype.hasOwnProperty.call(updates, 'fullName') && !next.fullName) {
    return {
      ok: false,
      status: 400,
      message: 'Full Name cannot be empty.'
    };
  }

  // Normalize WhatsApp group toggle
  if (Object.prototype.hasOwnProperty.call(updates, 'whatsappGroupJoined')) {
    next.whatsappGroupJoined = /^yes$/i.test(next.whatsappGroupJoined) ? 'Yes' : 'No';
  }

  // Synchronize trackDuration / program / perks cleanly when trackDuration is updated
  if (Object.prototype.hasOwnProperty.call(updates, 'trackDuration')) {
    const normalizedTrack = normalizeTrackDuration(updates.trackDuration, updates.duration);
    const prevTrack = normalizeTrackDuration(base.trackDuration, base.duration);
    next.trackDuration = normalizedTrack;
    if (normalizedTrack !== prevTrack || !Array.isArray(next.perks) || next.perks.length === 0) {
      next.perks = buildPerksForTrack(normalizedTrack);
    }
    if (!updates.program) {
      next.program = normalizedTrack === '6 Months'
        ? 'Advanced Engineering Fellowship - 6 Months'
        : 'Internship & Training Program - 2 Months';
    }
    if (!updates.duration) {
      next.duration = normalizedTrack === '6 Months'
        ? '6 Months (180 Days / 24 Weeks)'
        : '2 Months (60 Days / 8 Weeks)';
    }
  }

  // Synchronize offerLetterIssued boolean
  if (Object.prototype.hasOwnProperty.call(updates, 'offerLetterIssued') && typeof updates.offerLetterIssued === 'boolean') {
    next.offerLetterIssued = updates.offerLetterIssued;
  } else if (Object.prototype.hasOwnProperty.call(updates, 'status')) {
    const lowerStatus = (next.status || '').toLowerCase();
    if (lowerStatus.includes('released') || lowerStatus.includes('active') || lowerStatus.includes('completed')) {
      next.offerLetterIssued = true;
    } else if (lowerStatus.includes('pending') || lowerStatus.includes('rejected')) {
      next.offerLetterIssued = false;
    }
  }

  // Update password & passwordHash safely
  if (Object.prototype.hasOwnProperty.call(updates, 'password') && cleanStr(updates.password) !== '') {
    const cleanPw = cleanStr(updates.password);
    next.password = cleanPw;
    if (hashPasswordFn) {
      next.passwordHash = hashPasswordFn(cleanPw);
    }
  }

  next.updatedAt = nowIso;

  return {
    ok: true,
    wasCreatedFromFallback: !existingIntern,
    record: next
  };
}

module.exports = {
  ALLOWED_DOMAINS,
  ALLOWED_QUALIFICATIONS,
  ALLOWED_GENDERS,
  TWO_MONTH_PERKS,
  SIX_MONTH_PERKS,
  cleanStr,
  isValidEmailFormat,
  normalizeTrackDuration,
  buildPerksForTrack,
  findInternIndexById,
  mergeRecordArraysById,
  applyAdminInternUpdate
};
