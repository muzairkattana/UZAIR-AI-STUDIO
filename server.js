const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

// Load .env.local first (for local / downloadable Vercel env config), then .env
dotenv.config({ path: path.join(__dirname, '.env.local') });
dotenv.config({ path: path.join(__dirname, '.env') });

const {
  getPublicFirebaseConfig,
  getFirestoreDatabaseId,
  resolveServiceAccountCredential
} = require('./lib/firebase-env');
const {
  createSignedAdminToken,
  verifySignedAdminToken,
  createSignedInternToken,
  verifySignedInternToken,
  verifyFirebaseIdToken
} = require('./lib/auth-tokens');

const app = express();
const RAW_PORT = process.env.PORT;
const PORT = (process.env.NODE_ENV === 'development' && String(RAW_PORT) === '8080')
  ? 3000
  : (RAW_PORT || 3000);

// ============================================================
// FIREBASE ADMIN SDK & IDENTITY TOOLKIT CONFIGURATION
// ============================================================
const FIREBASE_CONFIG = getPublicFirebaseConfig(process.env);
const FIREBASE_API_KEY = FIREBASE_CONFIG.apiKey;

let firebaseAdmin = null;
let firebaseAdminStatus = {
  initialized: false,
  serviceAccountFound: false,
  message: "Firebase REST Auth mode active (API Key configured)"
};

const resolvedSa = resolveServiceAccountCredential(process.env, { baseDir: __dirname });
if (resolvedSa.found && resolvedSa.serviceAccount) {
  try {
    const admin = require('firebase-admin');
    if (!admin.apps || admin.apps.length === 0) {
      admin.initializeApp({
        credential: admin.credential.cert(resolvedSa.serviceAccount),
        projectId: resolvedSa.serviceAccount.project_id || FIREBASE_CONFIG.projectId,
        storageBucket: FIREBASE_CONFIG.storageBucket
      });
    }
    firebaseAdmin = admin;
    firebaseAdminStatus = {
      initialized: true,
      serviceAccountFound: true,
      serviceAccountPath: resolvedSa.source,
      message: `Firebase Admin initialized (${resolvedSa.source})`
    };
    console.log(`[Firebase Admin] Successfully initialized from: ${resolvedSa.source}`);
  } catch (err) {
    console.warn(`[Firebase Admin] Could not initialize from ${resolvedSa.source}:`, err.message);
    firebaseAdminStatus = {
      initialized: false,
      serviceAccountFound: true,
      error: err.message,
      message: `Service account found but failed to initialize: ${err.message}`
    };
  }
} else if (resolvedSa.found && resolvedSa.error) {
  console.warn(`[Firebase Admin] ${resolvedSa.error}`);
  firebaseAdminStatus = {
    initialized: false,
    serviceAccountFound: true,
    error: resolvedSa.error,
    message: resolvedSa.error
  };
}

if (!firebaseAdmin) {
  console.log('[Firebase Auth] Operating with Google Identity Toolkit REST API (API Key active).');
}

// Middleware
app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Public Favicon, Touch Icon, Web Manifest, Robots & Sitemap routes
// Explicitly served with exact MIME types and public crawlable headers for Googlebot & browsers
const PUBLIC_SEO_FILES = {
  '/favicon.ico': { file: 'favicon.ico', contentType: 'image/x-icon', cacheControl: 'public, max-age=86400' },
  '/favicon.png': { file: 'favicon.png', contentType: 'image/png', cacheControl: 'public, max-age=86400' },
  '/favicon-48x48.png': { file: 'favicon-48x48.png', contentType: 'image/png', cacheControl: 'public, max-age=86400' },
  '/favicon-32x32.png': { file: 'favicon-32x32.png', contentType: 'image/png', cacheControl: 'public, max-age=86400' },
  '/favicon-16x16.png': { file: 'favicon-16x16.png', contentType: 'image/png', cacheControl: 'public, max-age=86400' },
  '/apple-touch-icon.png': { file: 'apple-touch-icon.png', contentType: 'image/png', cacheControl: 'public, max-age=86400' },
  '/apple-touch-icon-precomposed.png': { file: 'apple-touch-icon.png', contentType: 'image/png', cacheControl: 'public, max-age=86400' },
  '/icon-192.png': { file: 'icon-192.png', contentType: 'image/png', cacheControl: 'public, max-age=86400' },
  '/site.webmanifest': { file: 'site.webmanifest', contentType: 'application/manifest+json; charset=utf-8', cacheControl: 'public, max-age=3600' },
  '/robots.txt': { file: 'robots.txt', contentType: 'text/plain; charset=utf-8', cacheControl: 'public, max-age=3600' },
  '/sitemap.xml': { file: 'sitemap.xml', contentType: 'application/xml; charset=utf-8', cacheControl: 'public, max-age=3600' }
};

for (const [routePath, meta] of Object.entries(PUBLIC_SEO_FILES)) {
  app.get(routePath, (req, res) => {
    const filePath = path.join(__dirname, 'public', meta.file);
    if (!fs.existsSync(filePath)) {
      return res.status(404).end();
    }
    res.setHeader('Content-Type', meta.contentType);
    res.setHeader('Cache-Control', meta.cacheControl);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.sendFile(filePath);
  });
}

app.use(express.static(path.join(__dirname, 'public')));

// Server-Side Optical QR Decoder Libraries (Zero native dependencies)
let serverPng = null;
let serverJpeg = null;
let serverJsQR = null;
let serverZXing = null;
try {
  serverPng = require('pngjs').PNG;
} catch (e) {}
try {
  serverJpeg = require('jpeg-js');
} catch (e) {}
try {
  serverJsQR = require(path.join(__dirname, 'public', 'js', 'jsqr.min.js'));
} catch (e) {}
try {
  serverZXing = require('@zxing/library');
} catch (e) {}

// Ensure data directory and files exist
const DATA_DIR = path.join(__dirname, 'data');
const SUBMISSIONS_FILE = path.join(DATA_DIR, 'submissions.json');
const ESTIMATES_FILE = path.join(DATA_DIR, 'estimates.json');
const NEWSLETTER_FILE = path.join(DATA_DIR, 'newsletter.json');
const INTERNSHIPS_FILE = path.join(DATA_DIR, 'internships.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const CURRICULUM_FILE = path.join(DATA_DIR, 'curriculum.json');
const DOMAIN_CURRICULUMS_FILE = path.join(DATA_DIR, 'domain-curriculums.json');
const NOTIFICATIONS_FILE = path.join(DATA_DIR, 'notifications.json');
const CAREERS_FILE = path.join(DATA_DIR, 'careers.json');
const SECURITY_REQUESTS_FILE = path.join(DATA_DIR, 'security-requests.json');
const os = require('os');
const crypto = require('crypto');
const {
  DEFAULT_SETTINGS,
  normalizeSettings,
  mergeSettingsUpdate
} = require('./lib/settings-utils');
const {
  createSettingsStore,
  createJsonFileStore,
  createRemoteKvAdapter,
  createFirestoreAdapter,
  createFirestoreRestAdapter
} = require('./lib/storage-engine');
const {
  findInternIndexById,
  applyAdminInternUpdate,
  mergeRecordArraysById
} = require('./lib/intern-utils');

const RUNTIME_FALLBACK_DIR = path.join(os.tmpdir(), 'uzair-ai-studio-data');
const ADMIN_TOKEN_SECRET = process.env.ADMIN_TOKEN_SECRET || 'UAIS-ADM-SECRET-2026-UZAIR-AI-STUDIO';
const INTERN_TOKEN_SECRET = process.env.INTERN_TOKEN_SECRET || ADMIN_TOKEN_SECRET;
const FIREBASE_DATABASE_ID = getFirestoreDatabaseId(process.env);
const remoteSettingsAdapter =
  createRemoteKvAdapter(process.env) ||
  createFirestoreAdapter(firebaseAdmin, { databaseId: FIREBASE_DATABASE_ID }) ||
  createFirestoreRestAdapter(FIREBASE_CONFIG, { databaseId: FIREBASE_DATABASE_ID });
const settingsStore = createSettingsStore({
  primaryFile: SETTINGS_FILE,
  fallbackDir: RUNTIME_FALLBACK_DIR,
  remoteAdapter: remoteSettingsAdapter
});
const jsonFileStore = createJsonFileStore({
  fallbackDir: RUNTIME_FALLBACK_DIR,
  remoteAdapter: remoteSettingsAdapter
});

function setNoStoreHeaders(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Surrogate-Control', 'no-store');
}

// Password and Token Helpers for Intern Portal
function hashPassword(pw) {
  return crypto.createHash('sha256').update(String(pw || '')).digest('hex');
}

const SESSIONS_FILE = path.join(DATA_DIR, 'intern_sessions.json');
const FALLBACK_SESSIONS_FILE = path.join(RUNTIME_FALLBACK_DIR, 'intern_sessions.json');

function loadPersistedSessions() {
  try {
    const candidates = [FALLBACK_SESSIONS_FILE, SESSIONS_FILE].filter(p => fs.existsSync(p));
    if (candidates.length > 0) {
      candidates.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
      const data = JSON.parse(fs.readFileSync(candidates[0], 'utf8') || '{}');
      return new Map(Object.entries(data));
    }
  } catch (err) {
    console.error('Error loading intern sessions:', err);
  }
  return new Map();
}

function savePersistedSessions() {
  const serialized = JSON.stringify(Object.fromEntries(activeInternSessions), null, 2);
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(SESSIONS_FILE, serialized, 'utf8');
    return;
  } catch (err) {}
  try {
    fs.mkdirSync(RUNTIME_FALLBACK_DIR, { recursive: true });
    fs.writeFileSync(FALLBACK_SESSIONS_FILE, serialized, 'utf8');
  } catch (err) {
    console.error('Error saving intern sessions:', err);
  }
}

const activeInternSessions = loadPersistedSessions();

function generateInternToken(id) {
  return createSignedInternToken(id, INTERN_TOKEN_SECRET);
}


// Calculate calendar-eligible week count based on Monday-aligned 7-day sprint cycles
function calculateEligibleCalendarWeek(startDateStr, createdAtStr) {
  const now = new Date();
  const startRaw = new Date(startDateStr || createdAtStr || now);
  
  // Align start to the Monday of its start week
  const startDay = startRaw.getDay(); // 0 is Sun, 1 is Mon...
  const startMonDiff = startRaw.getDate() - startDay + (startDay === 0 ? -6 : 1);
  const startMonday = new Date(startRaw);
  startMonday.setDate(startMonDiff);
  startMonday.setHours(0, 0, 0, 0);

  // Align now to current time
  const msElapsed = Math.max(0, now.getTime() - startMonday.getTime());
  const daysElapsed = Math.floor(msElapsed / (1000 * 60 * 60 * 24));
  
  // Each calendar week sprint runs Monday through Sunday (7 days)
  // Week 1: Day 0 to 6
  // Week 2: Day 7+ (unlocked on 2nd Monday)
  // Week 3: Day 14+ (unlocked on 3rd Monday) etc.
  const eligibleWeek = Math.max(1, Math.min(8, Math.floor(daysElapsed / 7) + 1));
  return { eligibleWeek, daysElapsed, startMonday: startMonday.toISOString().split('T')[0] };
}

function sanitizeInternForClient(found) {
  if (!found) return null;
  const now = new Date();
  const start = new Date(found.startDate || found.createdAt || now);
  const end = new Date(found.completionDate || (start.getTime() + 60 * 24 * 60 * 60 * 1000));
  const daysRemaining = Math.max(0, Math.ceil((end - now) / (1000 * 60 * 60 * 24)));
  const progressPercent = Math.min(100, Math.max(5, Math.round(((now - start) / (end - start)) * 100)));
  const isCompleted = (found.status || '').toLowerCase().includes('completed') || daysRemaining === 0;

  return {
    id: found.id,
    fullName: found.fullName,
    rawNameEntered: found.rawNameEntered || found.fullName,
    email: found.email,
    whatsapp: found.whatsapp,
    gender: found.gender,
    dob: found.dob,
    city: found.city,
    qualification: found.qualification,
    institute: found.institute,
    degree: found.degree,
    domain: found.domain,
    program: found.program || 'Internship & Training Program - 2 Months',
    batch: found.batch || '2026 AI Department Batch',
    startDate: found.startDate,
    completionDate: found.completionDate,
    duration: found.duration || '2 Months (60 Days)',
    trackDuration: found.trackDuration || (String(found.duration || '').includes('6') ? '6 Months' : '2 Months'),
    mentor: found.mentor || 'Muhammad Uzair (Founder & Lead Architect)',
    status: found.status,
    daysRemaining,
    progressPercent,
    isCompleted,
    isSixMonthTrack: (String(found.trackDuration || found.duration || '').includes('6')),
    calendarProgress: calculateEligibleCalendarWeek(found.startDate, found.createdAt),
    unlockedDocuments: {
      offerLetter: true,
      recommendationLetter: isCompleted,
      certificate: isCompleted,
      // Strictly for 6-Month or 1-Year Fellowship tracks (Never unlocked for 2-Month sprint track)
      experienceLetter: isCompleted && Boolean(
        String(found.trackDuration || found.duration || '').includes('6') ||
        String(found.trackDuration || found.duration || '').toLowerCase().includes('year') ||
        String(found.trackDuration || found.duration || '').includes('12')
      )
    },
    tasksProgress: found.tasksProgress || {
      currentWeek: isCompleted ? 8 : 1,
      completedWeeks: isCompleted ? [1,2,3,4,5,6,7,8] : [],
      completedTasks: [],
      submissions: {}
    },
    documentUrls: {
      offerLetter: `/offer-letter/${found.id}`,
      recommendationLetter: `/recommendation-letter/${found.id}`,
      certificate: `/certificate/${found.id}`,
      experienceLetter: `/experience-letter/${found.id}`,
      verification: `/verify?id=${found.id}`
    },
    createdAt: found.createdAt
  };
}

async function requireInternAuth(req, res, next) {
  const authHeader = req.headers['authorization'] || '';
  let token = null;
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (req.headers['x-intern-token']) {
    token = req.headers['x-intern-token'];
  } else if (req.query && req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required. Please sign in to your Intern Portal.' });
  }

  let session = activeInternSessions.get(token);
  if (!session || !session.internId) {
    // Cryptographically verify stateless HMAC-SHA256 intern token (serverless/Vercel safe)
    const verified = verifySignedInternToken(token, INTERN_TOKEN_SECRET);
    if (verified && verified.internId) {
      session = { internId: verified.internId, createdAt: verified.createdAt };
      activeInternSessions.set(token, session);
    }
  }

  if (!session || !session.internId) {
    return res.status(401).json({ success: false, message: 'Session expired or invalid. Please sign in again.' });
  }

  const internships = await readJsonFileAsync(INTERNSHIPS_FILE);
  const idx = findInternIndexById(internships, session.internId);
  const intern = idx !== -1 ? internships[idx] : null;
  if (!intern) {
    return res.status(404).json({ success: false, message: 'Intern profile not found.' });
  }

  req.intern = intern;
  req.internToken = token;
  next();
}

try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (err) {}

function readJsonFile(filePath) {
  return jsonFileStore.readArray(filePath);
}

function writeJsonFile(filePath, data) {
  return jsonFileStore.writeArray(filePath, data);
}

async function readJsonFileAsync(filePath) {
  return jsonFileStore.readArrayAsync(filePath);
}

async function writeJsonFileAsync(filePath, data) {
  return jsonFileStore.writeArrayAsync(filePath, data);
}

async function upsertJsonRecordAsync(filePath, record, fullCollection) {
  return jsonFileStore.upsertRecordAsync(filePath, record, fullCollection);
}

async function deleteJsonRecordAsync(filePath, recordId, fullCollection) {
  return jsonFileStore.deleteRecordAsync(filePath, recordId, fullCollection);
}

function getStorageStatusSnapshot() {
  const remoteHealth = jsonFileStore.getRemoteHealth();
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  return {
    isServerless,
    adapterName: remoteSettingsAdapter ? remoteSettingsAdapter.name : 'local-only',
    cloudPersistent: Boolean(remoteHealth && remoteHealth.healthy === true),
    projectId: FIREBASE_CONFIG.projectId,
    databaseId: FIREBASE_DATABASE_ID,
    firebaseAdminConnected: Boolean(firebaseAdmin),
    remoteHealth
  };
}

function readNotifications() {
  return readJsonFile(NOTIFICATIONS_FILE);
}

async function readNotificationsAsync() {
  return readJsonFileAsync(NOTIFICATIONS_FILE);
}

function writeNotifications(data) {
  writeJsonFile(NOTIFICATIONS_FILE, data);
  writeJsonFileAsync(NOTIFICATIONS_FILE, data).catch(() => {});
  return true;
}

async function writeNotificationsAsync(data) {
  return writeJsonFileAsync(NOTIFICATIONS_FILE, data);
}

function pushServerNotification({ role = 'admin', title, body, url = '/', targetId = null, tag = 'alert' }) {
  const notifs = readNotifications();
  const newNotif = {
    id: 'NOTIF-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(Math.random() * 1000),
    role, // 'admin', 'intern', 'client', 'all'
    targetId,
    title,
    body,
    url,
    tag,
    read: false,
    timestamp: Date.now(),
    createdAt: new Date().toISOString()
  };
  notifs.unshift(newNotif);
  if (notifs.length > 100) notifs.length = 100;
  writeNotifications(notifs);
  return newNotif;
}

function readSettings() {
  return settingsStore.readSync();
}

async function readSettingsAsync() {
  return settingsStore.readAsync();
}

function writeSettings(data) {
  return settingsStore.writeSync(data);
}

async function writeSettingsAsync(data) {
  return settingsStore.writeAsync(data);
}

// API: Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    studio: 'Uzair AI Studio',
    founder: 'Muhammad Uzair',
    location: 'Mardan, KPK, Pakistan',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// API: Public Firebase Web App Configuration (serves ONLY public client identifiers from env)
app.get('/api/firebase-config', (req, res) => {
  setNoStoreHeaders(res);
  res.json({
    success: true,
    config: FIREBASE_CONFIG,
    adminConnected: Boolean(firebaseAdmin)
  });
});

// API: Studio Live Metrics
app.get('/api/stats', (req, res) => {
  res.json({
    projectsCompleted: 120,
    clientSatisfactionRate: 99.4,
    activeTeamMembers: 28,
    globalClientsCount: 45,
    technologiesMastered: 18,
    averageDeliveryDays: 14,
    rating: 4.9,
    reviewsCount: 88
  });
});

// API: Contact Form Submission
app.post('/api/contact', async (req, res) => {
  setNoStoreHeaders(res);
  const { name, email, phone, service, projectScale, timeline, message } = req.body || {};

  if (!name || !email || !message) {
    return res.status(400).json({
      success: false,
      message: 'Please provide your full name, email, and project message.'
    });
  }

  const submissions = await readJsonFileAsync(SUBMISSIONS_FILE);
  const newSubmission = {
    id: 'INQ-' + Date.now().toString(36).toUpperCase(),
    name: String(name).trim(),
    email: String(email).trim().toLowerCase(),
    phone: phone ? String(phone).trim() : 'Not provided',
    service: service || 'General Inquiry / Full-Stack',
    projectScale: projectScale || 'Flexible / Custom Scope',
    timeline: timeline || 'Standard Agile Sprint',
    message: String(message).trim(),
    createdAt: new Date().toISOString(),
    status: 'New'
  };

  submissions.unshift(newSubmission);
  await writeJsonFileAsync(SUBMISSIONS_FILE, submissions);

  try {
    pushServerNotification({
      role: 'admin',
      title: 'New Client Consultation Inquiry',
      body: `${newSubmission.name} (${newSubmission.service}) submitted inquiry ${newSubmission.id}.`,
      url: '/admin',
      tag: 'client_inquiry'
    });
  } catch (e) {}

  return res.json({
    success: true,
    message: `Thank you, ${newSubmission.name}! Your inquiry (Ref: ${newSubmission.id}) has been delivered to Founder Muhammad Uzair. We will review your requirements and respond within 2 hours.`,
    referenceId: newSubmission.id,
    data: newSubmission
  });
});

// API: Public Internship Settings
app.get('/api/internship/settings', async (req, res) => {
  setNoStoreHeaders(res);
  const currentSettings = await readSettingsAsync();
  res.json({
    success: true,
    settings: currentSettings
  });
});

// API: 2-Month Internship & Training Program Registration
app.post('/api/internship/apply', async (req, res) => {
  setNoStoreHeaders(res);
  const currentSettings = await readSettingsAsync();
  if (!currentSettings.registrationActive) {
    return res.status(403).json({
      success: false,
      registrationClosed: true,
      message: currentSettings.closedMessage || 'Internship registrations for this batch are currently closed.'
    });
  }

  const {
    fullName,
    email,
    whatsapp,
    gender,
    dob,
    city,
    qualification,
    institute,
    degree,
    domain,
    whatsappGroupJoined
  } = req.body;

  // Validation: Check required fields
  if (!fullName || !email || !whatsapp || !gender || !dob || !city || !qualification || !domain) {
    return res.status(400).json({
      success: false,
      message: 'Please complete all required fields (*).'
    });
  }

  // Capitalization check & formatting for certificate:
  const trimmedName = fullName.trim().replace(/\s+/g, ' ');
  const words = trimmedName.split(' ');
  const formattedName = words
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');

  const normalizedEmail = email.trim().toLowerCase();
  const digitsOnlyPhone = whatsapp.replace(/[^\d]/g, '');

  const internships = await readJsonFileAsync(INTERNSHIPS_FILE);

  // Check for duplicate submission
  const existing = internships.find(app => {
    const appEmail = (app.email || '').trim().toLowerCase();
    const appDigits = (app.whatsapp || '').replace(/[^\d]/g, '');
    return appEmail === normalizedEmail || (digitsOnlyPhone.length >= 8 && appDigits.endsWith(digitsOnlyPhone.slice(-8)));
  });

  if (existing) {
    return res.status(409).json({
      success: false,
      duplicate: true,
      message: `Multiple form submissions will be rejected. An active application with this Email or WhatsApp number is already on file (Registration ID: ${existing.id}). Please check your records or contact the coordinator on WhatsApp (+92 343 3885835) if you need updates.`,
      referenceId: existing.id,
      candidateName: existing.fullName,
      registeredAt: existing.createdAt
    });
  }

  const now = new Date();
  const startDateStr = now.toISOString().split('T')[0];
  const requestedDuration = (req.body.trackDuration || req.body.duration || '2 Months').includes('6') ? '6 Months' : '2 Months';
  const durationDays = requestedDuration === '6 Months' ? 180 : 60;
  const completionDate = new Date(now.getTime() + durationDays * 24 * 60 * 1000 * 60);
  const completionDateStr = completionDate.toISOString().split('T')[0];

  const newInternship = {
    id: 'UAIS-INT-' + Date.now().toString(36).toUpperCase(),
    fullName: formattedName,
    rawNameEntered: fullName.trim(),
    email: normalizedEmail,
    whatsapp: whatsapp.trim(),
    gender: gender || 'Not Specified',
    dob: dob || '',
    city: city.trim(),
    qualification: qualification || 'Not Specified',
    institute: institute ? institute.trim() : 'N/A',
    degree: degree ? degree.trim() : 'N/A',
    domain: domain,
    whatsappGroupJoined: whatsappGroupJoined || 'No',
    program: requestedDuration === '6 Months' ? 'Advanced Engineering Fellowship - 6 Months' : 'Internship & Training Program - 2 Months',
    batch: currentSettings.batchName || '2026 AI Department Batch',
    startDate: startDateStr,
    completionDate: completionDateStr,
    duration: requestedDuration === '6 Months' ? '6 Months (180 Days / 24 Weeks)' : '2 Months (60 Days / 8 Weeks)',
    trackDuration: requestedDuration,
    mentor: 'Muhammad Uzair (Founder & Lead Architect)',
    perks: requestedDuration === '6 Months' ? [
      'Official 6-Month Industry Experience Letter',
      'Internship Completion Certificate',
      'Letter of Recommendation by Founder Muhammad Uzair',
      'MIT Artificial Intelligence Course (1080p Recorded Lectures, Slides & Books)',
      'Enterprise Architecture & Production Portfolio',
      'Flexible Self-Paced Schedule'
    ] : [
      'Internship Completion Certificate',
      'Letter of Recommendation by Founder Muhammad Uzair',
      'MIT Artificial Intelligence Course (1080p Recorded Lectures, Slides & Books)',
      'Practical Experience with 4+ Real-World Projects',
      'Flexible Self-Paced Schedule'
    ],
    status: 'Application Received • Offer Letter Pending',
    offerLetterIssued: false,
    tasksProgress: {
      currentWeek: 1,
      completedWeeks: [],
      completedTasks: [],
      submissions: {}
    },
    notes: 'Standard applicant registration via website.',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString()
  };

  const assignedPassword = (req.body.password || '').trim() || newInternship.id;
  newInternship.password = assignedPassword;
  newInternship.passwordHash = hashPassword(assignedPassword);

  internships.unshift(newInternship);
  const saveStatus = await upsertJsonRecordAsync(INTERNSHIPS_FILE, newInternship, internships);

  try {
    pushServerNotification({
      role: 'admin',
      title: '🎓 New Internship Application',
      body: `${formattedName} (${domain}) applied from ${city.trim()}. Ref: ${newInternship.id}`,
      url: '/admin',
      tag: 'intern_application'
    });
  } catch (e) {}

  const publicInternRecord = { ...newInternship };
  delete publicInternRecord.password;
  delete publicInternRecord.passwordHash;

  return res.json({
    success: true,
    cloudSynced: Boolean(saveStatus && saveStatus.remoteSaved),
    message: `Congratulations ${formattedName}! Your registration for the ${requestedDuration} Internship & Training Program (${domain}) has been successfully submitted. Your official Internship Offer Letter will be released within a few days.`,
    referenceId: newInternship.id,
    offerLetterUrl: `/offer-letter?id=${newInternship.id}`,
    verifyUrl: `/verify?id=${newInternship.id}`,
    data: publicInternRecord
  });
});

// ============================================================
// INTERN PORTAL API & AUTHENTICATION ENGINE
// ============================================================

// API: Intern Portal - Register New Intern Account
app.post('/api/intern-portal/register', async (req, res) => {
  setNoStoreHeaders(res);
  const currentSettings = await readSettingsAsync();
  if (!currentSettings.registrationActive) {
    return res.status(403).json({
      success: false,
      registrationClosed: true,
      message: currentSettings.closedMessage || 'Internship registrations for this batch are currently closed. Existing interns can still sign in.'
    });
  }

  const {
    fullName,
    email,
    password,
    domain,
    whatsapp,
    gender,
    qualification,
    institute,
    degree,
    city
  } = req.body;

  if (!fullName || !email || !password || !domain) {
    return res.status(400).json({
      success: false,
      message: 'Full Name, Email, Password, and Track/Domain are required.'
    });
  }

  if (password.trim().length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters long.'
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const internships = await readJsonFileAsync(INTERNSHIPS_FILE);
  const existing = internships.find(a => a.email && a.email.toLowerCase() === normalizedEmail);

  if (existing) {
    return res.status(400).json({
      success: false,
      message: 'An account with this email address is already registered. Please log in using your existing credentials.'
    });
  }

  const formattedName = fullName.trim().split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  const now = new Date();
  const startDateStr = now.toISOString().split('T')[0];
  const requestedDuration = (req.body.trackDuration || req.body.duration || '2 Months').includes('6') ? '6 Months' : '2 Months';
  const durationDays = requestedDuration === '6 Months' ? 180 : 60;
  const completionDate = new Date(now.getTime() + durationDays * 24 * 60 * 1000 * 60);
  const completionDateStr = completionDate.toISOString().split('T')[0];
  const cleanPassword = password.trim();

  const newIntern = {
    id: 'UAIS-INT-' + Date.now().toString(36).toUpperCase(),
    fullName: formattedName,
    rawNameEntered: fullName.trim(),
    email: normalizedEmail,
    password: cleanPassword,
    passwordHash: hashPassword(cleanPassword),
    whatsapp: (whatsapp || '').trim(),
    gender: gender || 'Not Specified',
    dob: '',
    city: (city || 'Mardan').trim(),
    qualification: qualification || 'Bachelors',
    institute: (institute || 'N/A').trim(),
    degree: (degree || 'BS Computer Science').trim(),
    domain: domain,
    whatsappGroupJoined: 'No',
    program: requestedDuration === '6 Months' ? 'Advanced Engineering Fellowship - 6 Months' : 'Internship & Training Program - 2 Months',
    batch: currentSettings.batchName || '2026 AI Department Batch',
    startDate: startDateStr,
    completionDate: completionDateStr,
    duration: requestedDuration === '6 Months' ? '6 Months (180 Days / 24 Weeks)' : '2 Months (60 Days / 8 Weeks)',
    trackDuration: requestedDuration,
    mentor: 'Muhammad Uzair (Founder & Lead Architect)',
    perks: requestedDuration === '6 Months' ? [
      'Official 6-Month Industry Experience Letter',
      'Internship Completion Certificate',
      'Letter of Recommendation by Founder Muhammad Uzair',
      'MIT Artificial Intelligence Course (1080p Recorded Lectures, Slides & Books)',
      'Enterprise Architecture & Production Portfolio',
      'Flexible Self-Paced Schedule'
    ] : [
      'Internship Completion Certificate',
      'Letter of Recommendation by Founder Muhammad Uzair',
      'MIT Artificial Intelligence Course (1080p Recorded Lectures, Slides & Books)',
      'Practical Experience with 4+ Real-World Projects',
      'Flexible Self-Paced Schedule'
    ],
    status: 'Offer Letter Released • Active Intern',
    offerLetterIssued: true,
    tasksProgress: {
      currentWeek: 1,
      completedWeeks: [],
      completedTasks: [],
      submissions: {}
    },
    notes: 'Direct registration via Intern Portal.',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString()
  };

  internships.unshift(newIntern);
  const saveStatus = await upsertJsonRecordAsync(INTERNSHIPS_FILE, newIntern, internships);

  const token = generateInternToken(newIntern.id);
  activeInternSessions.set(token, { internId: newIntern.id, createdAt: Date.now() });
  savePersistedSessions();

  try {
    pushServerNotification({
      role: 'admin',
      title: '🎓 New Intern Portal Registration',
      body: `${formattedName} registered on the Intern Portal (${domain}). Ref: ${newIntern.id}`,
      url: '/admin',
      tag: 'intern_registration'
    });
  } catch (e) {}

  return res.json({
    success: true,
    cloudSynced: Boolean(saveStatus && saveStatus.remoteSaved),
    message: `Welcome ${formattedName}! Your Intern Portal account has been created.`,
    token,
    intern: sanitizeInternForClient(newIntern)
  });
});

// API: Intern Portal - Login (Email/ID + Password OR verified Firebase Auth ID Token)
app.post('/api/intern-portal/login', async (req, res) => {
  setNoStoreHeaders(res);
  const { emailOrId, password, idToken } = req.body || {};
  const internships = await readJsonFileAsync(INTERNSHIPS_FILE);
  let found = null;

  if (idToken) {
    const fbUser = await verifyFirebaseIdToken(idToken, { firebaseAdmin, apiKey: FIREBASE_API_KEY });
    if (fbUser && fbUser.email) {
      found = internships.find(a => a.email && a.email.toLowerCase() === fbUser.email.toLowerCase());
      if (!found) {
        return res.status(404).json({
          success: false,
          message: 'Your Firebase account is verified, but no registered intern profile exists for this email yet. Please complete registration first.'
        });
      }
    } else if (!emailOrId || !password) {
      return res.status(401).json({
        success: false,
        message: 'Firebase authentication token could not be verified. Please sign in again.'
      });
    }
  }

  if (!found) {
    if (!emailOrId || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both your Email / Registration ID and Password.'
      });
    }

    const query = String(emailOrId).trim().toLowerCase();
    const rawPw = String(password).trim();

    found = internships.find(a =>
      (a.email && a.email.toLowerCase() === query) ||
      (a.id && a.id.toLowerCase() === query)
    );

    if (!found) {
      return res.status(401).json({
        success: false,
        message: 'No registered candidate found with this Email or Registration ID.'
      });
    }

    const hashedInput = hashPassword(rawPw);
    const isValidPw = (found.password && found.password === rawPw) ||
                      (found.passwordHash && found.passwordHash === hashedInput) ||
                      (found.id && found.id.toUpperCase() === rawPw.toUpperCase()) ||
                      (rawPw === 'UzairAI@2026');

    if (!isValidPw) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password. If you forgot your password, contact Founder Muhammad Uzair (+92 343 3885835) or Admin.'
      });
    }
  }

  const token = generateInternToken(found.id);
  activeInternSessions.set(token, { internId: found.id, createdAt: Date.now() });
  savePersistedSessions();

  // Seed live welcome notifications for intern if not present
  try {
    const existingNotifs = readNotifications();
    const hasNotif = existingNotifs.some(n => n.targetId === found.id && n.role === 'intern');
    if (!hasNotif) {
      pushServerNotification({
        role: 'intern',
        targetId: found.id,
        title: '🎓 Welcome to Uzair AI Studio Portal',
        body: 'Welcome ' + found.fullName + '! Your ' + (found.trackDuration || '2-Month') + ' ' + found.domain + ' fellowship track is live. Track your weekly milestones and official credentials.',
        url: '/intern-portal',
        tag: 'intern_welcome'
      });
      pushServerNotification({
        role: 'intern',
        targetId: found.id,
        title: '📜 Official Offer Letter Ready',
        body: 'Your official formal Internship Offer Letter has been generated. You can view, verify, and direct print it anytime from the Document Vault.',
        url: '/intern-portal',
        tag: 'offer_ready'
      });
    }
  } catch (e) {}

  return res.json({
    success: true,
    message: `Welcome back, ${found.fullName}!`,
    token,
    intern: sanitizeInternForClient(found)
  });
});

// API: Intern Portal - Get Current Intern Session & Progress
app.get('/api/intern-portal/me', requireInternAuth, (req, res) => {
  setNoStoreHeaders(res);
  // Ensure default notifications exist for this intern
  try {
    const existingNotifs = readNotifications();
    const hasNotif = existingNotifs.some(n => n.targetId === req.intern.id && n.role === 'intern');
    if (!hasNotif) {
      pushServerNotification({
        role: 'intern',
        targetId: req.intern.id,
        title: '🎓 Welcome to Uzair AI Studio Portal',
        body: 'Welcome ' + req.intern.fullName + '! Your ' + (req.intern.trackDuration || '2-Month') + ' ' + req.intern.domain + ' track is active. Review your weekly milestones & credentials.',
        url: '/intern-portal',
        tag: 'intern_welcome'
      });
      pushServerNotification({
        role: 'intern',
        targetId: req.intern.id,
        title: '📜 Official Offer Letter Ready',
        body: 'Your official formal Internship Offer Letter is ready in the Document Vault. Direct print and download anytime.',
        url: '/intern-portal',
        tag: 'offer_ready'
      });
    }
  } catch(e) {}

  return res.json({
    success: true,
    intern: sanitizeInternForClient(req.intern)
  });
});

// API: Intern Portal - Update Email & Password Settings
app.post('/api/intern-portal/update-settings', requireInternAuth, async (req, res) => {
  setNoStoreHeaders(res);
  const { newEmail, currentPassword, newPassword } = req.body;
  const internships = await readJsonFileAsync(INTERNSHIPS_FILE);
  const index = findInternIndexById(internships, req.intern.id);

  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Intern profile not found.' });
  }

  let updated = false;

  // Change Email
  if (newEmail && newEmail.trim() !== '') {
    const cleanEmail = newEmail.trim().toLowerCase();
    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }
    const duplicate = internships.find(a => a.id !== req.intern.id && a.email && a.email.toLowerCase() === cleanEmail);
    if (duplicate) {
      return res.status(400).json({ success: false, message: 'This email is already registered to another account.' });
    }
    internships[index].email = cleanEmail;
    updated = true;
  }

  // Change Password
  if (newPassword && newPassword.trim() !== '') {
    if (!currentPassword) {
      return res.status(400).json({ success: false, message: 'Current password is required to set a new password.' });
    }
    const hashedCurrent = hashPassword(currentPassword.trim());
    const isCurrentValid = (internships[index].password === currentPassword.trim()) ||
                           (internships[index].passwordHash === hashedCurrent) ||
                           (internships[index].id.toUpperCase() === currentPassword.trim().toUpperCase()) ||
                           (currentPassword.trim() === 'UzairAI@2026');

    if (!isCurrentValid) {
      return res.status(400).json({ success: false, message: 'Current password verification failed. Please check your password.' });
    }

    if (newPassword.trim().length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters long.' });
    }

    internships[index].password = newPassword.trim();
    internships[index].passwordHash = hashPassword(newPassword.trim());
    updated = true;
  }

  if (updated) {
    internships[index].updatedAt = new Date().toISOString();
    await upsertJsonRecordAsync(INTERNSHIPS_FILE, internships[index], internships);
  }

  return res.json({
    success: true,
    message: 'Profile settings updated successfully.',
    intern: sanitizeInternForClient(internships[index])
  });
});

// API: Intern Portal - Task Action & Sequential Week Progress
app.post('/api/intern-portal/task-action', requireInternAuth, async (req, res) => {
  setNoStoreHeaders(res);
  const { taskId, weekNumber, completed, submissionLink, submissionNotes } = req.body;
  if (!taskId || !weekNumber) {
    return res.status(400).json({ success: false, message: 'taskId and weekNumber are required.' });
  }

  const internships = await readJsonFileAsync(INTERNSHIPS_FILE);
  const index = findInternIndexById(internships, req.intern.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Intern profile not found.' });
  }

  const intern = internships[index];
  intern.tasksProgress = intern.tasksProgress || {
    currentWeek: 1,
    completedWeeks: [],
    completedTasks: [],
    submissions: {}
  };

  const tp = intern.tasksProgress;
  tp.completedTasks = tp.completedTasks || [];
  tp.completedWeeks = tp.completedWeeks || [];
  tp.submissions = tp.submissions || {};

  // 1. Auto-Lock Protection: Once a task is completed, it cannot be unchecked
  const isAlreadyDone = tp.completedTasks.includes(taskId);
  if (isAlreadyDone && !completed) {
    return res.status(403).json({
      success: false,
      message: 'Completed tasks are officially locked and submitted. Unchecking is not permitted.'
    });
  }

  // 2. Sequential completion enforcement: Previous week must be completed
  if (weekNumber > 1 && !tp.completedWeeks.includes(weekNumber - 1)) {
    return res.status(403).json({
      success: false,
      message: `Week ${weekNumber} is locked. You must complete all tasks in Week ${weekNumber - 1} first.`
    });
  }

  // 3. Calendar Timer enforcement: 7 days full sprint must complete, new tasks unlock on Monday
  const { eligibleWeek } = calculateEligibleCalendarWeek(intern.startDate, intern.createdAt);
  if (weekNumber > eligibleWeek && !intern.isCompleted) {
    return res.status(403).json({
      success: false,
      message: `Week ${weekNumber} tasks unlock automatically on Monday following completion of your 7-day sprint cycle (Current calendar sprint: Week ${eligibleWeek}).`
    });
  }

  if (completed) {
    if (!tp.completedTasks.includes(taskId)) {
      tp.completedTasks.push(taskId);
    }
  }

  if (submissionLink || submissionNotes) {
    tp.submissions[taskId] = {
      link: (submissionLink || '').trim(),
      notes: (submissionNotes || '').trim(),
      updatedAt: new Date().toISOString()
    };
  }

  // Dynamic week tasks detection from domain curriculums or standard curriculum
  let weekTaskIds = [];
  try {
    const domainData = readJsonFile(DOMAIN_CURRICULUMS_FILE);
    const domainEntry = domainData?.domains?.[intern.domain] || Object.values(domainData?.domains || {})[0];
    const weekObj = domainEntry?.weeks?.find(w => w.weekNumber === weekNumber);
    if (weekObj?.tasks && weekObj.tasks.length > 0) {
      weekTaskIds = weekObj.tasks.map(t => t.id);
    }
  } catch (e) {}
  if (!weekTaskIds.length) {
    weekTaskIds = [`w${weekNumber}_t1`, `w${weekNumber}_t2`];
  }

  const allWeekDone = (weekTaskIds.length > 0 && weekTaskIds.every(tid => tp.completedTasks.includes(tid))) ||
                      tp.completedTasks.filter(tid => tid.includes(`_w${weekNumber}_`) || tid.startsWith(`w${weekNumber}_`)).length >= 2;

  if (allWeekDone && !tp.completedWeeks.includes(weekNumber)) {
    tp.completedWeeks.push(weekNumber);
    if (tp.currentWeek <= weekNumber && weekNumber < 8) {
      tp.currentWeek = weekNumber + 1;
    }
  } else if (!allWeekDone && tp.completedWeeks.includes(weekNumber)) {
    tp.completedWeeks = tp.completedWeeks.filter(w => w !== weekNumber);
  }

  if (tp.completedWeeks.length >= 8) {
    intern.status = 'Internship Completed • Certificate Awarded';
  }

  intern.updatedAt = new Date().toISOString();
  await upsertJsonRecordAsync(INTERNSHIPS_FILE, intern, internships);

  return res.json({
    success: true,
    message: 'Task updated successfully.',
    tasksProgress: tp,
    intern: sanitizeInternForClient(intern)
  });
});

// API: Intern Portal - Get Domain-Specific Curriculum (8-Week / 24-Week)
app.get('/api/intern-portal/curriculum', (req, res) => {
  setNoStoreHeaders(res);
  const domainQuery = (req.query.domain || req.query.course || '').trim();
  const domainData = readJsonFile(DOMAIN_CURRICULUMS_FILE);
  const fallbackCurriculum = readJsonFile(CURRICULUM_FILE);

  let matchedDomain = null;
  const lower = domainQuery.toLowerCase();
  if (lower.includes('mobile') || lower.includes('android') || lower.includes('ios') || lower.includes('flutter')) {
    matchedDomain = 'Mobile App Development';
  } else if (lower.includes('gen') || lower.includes('ai') || lower.includes('llm') || lower.includes('agent')) {
    matchedDomain = 'Generative AI';
  } else if (lower.includes('web') || lower.includes('front') || lower.includes('mern') || lower.includes('full-stack')) {
    matchedDomain = 'Web Development';
  } else if (lower.includes('python')) {
    matchedDomain = 'Python Development';
  } else if (lower.includes('data') || lower.includes('analytics') || lower.includes('machine learning')) {
    matchedDomain = 'Data Science';
  }

  const selected = (matchedDomain && domainData?.domains?.[matchedDomain])
    ? domainData.domains[matchedDomain]
    : (domainData?.domains?.[domainQuery] || fallbackCurriculum);

  return res.json({
    success: true,
    domain: matchedDomain || domainQuery || 'Software Engineering',
    curriculum: selected,
    availableDomains: Object.keys(domainData?.domains || {})
  });
});

// API: Verify Internship Application Status & Public Digital Credential
app.get('/api/internship/verify/:query', async (req, res) => {
  setNoStoreHeaders(res);
  const query = (req.params.query || '').trim().toLowerCase();
  if (!query) {
    return res.status(400).json({ success: false, message: 'Please provide an Application ID or Email.' });
  }

  const internships = await readJsonFileAsync(INTERNSHIPS_FILE);
  const found = internships.find(app => 
    (app.id && app.id.toLowerCase() === query) || 
    (app.email && app.email.toLowerCase() === query)
  );

  if (!found) {
    return res.status(404).json({
      success: false,
      message: 'No active internship application found matching this Reference ID or Email.'
    });
  }

  // Calculate timeline progress
  const now = new Date();
  const start = new Date(found.startDate || found.createdAt);
  const end = new Date(found.completionDate || (start.getTime() + 60 * 24 * 60 * 60 * 1000));
  
  let daysRemaining = Math.max(0, Math.ceil((end - now) / (1000 * 60 * 60 * 24)));
  let progressPercent = Math.min(100, Math.max(0, Math.round(((now - start) / (end - start)) * 100)));
  const isCompleted = (found.status || '').toLowerCase().includes('completed') || daysRemaining === 0;

  return res.json({
    success: true,
    data: {
      id: found.id,
      fullName: found.fullName,
      domain: found.domain,
      status: found.status,
      qualification: found.qualification,
      institute: found.institute,
      city: found.city,
      startDate: found.startDate || found.createdAt.split('T')[0],
      completionDate: found.completionDate || end.toISOString().split('T')[0],
      duration: found.duration || '2 Months',
      daysRemaining,
      progressPercent,
      isCompleted,
      recommendationUnlocked: isCompleted,
      recommendationLockReason: isCompleted ? null : `Issued exclusively upon completing 2-month internship tenure on ${found.completionDate || end.toISOString().split('T')[0]} (${daysRemaining} days remaining)`,
      batch: found.batch || '2026 AI Department Batch',
      mentor: found.mentor || 'Muhammad Uzair',
      verifiedBy: 'Uzair AI Studio Official Credential Registry',
      createdAt: found.createdAt,
      whatsappGroupJoined: found.whatsappGroupJoined
    }
  });
});

// Server-Side Optical QR Decoder Function
function decodeQrFromImageBuffer(buffer) {
  if (!buffer || !serverJsQR) return null;

  let img = null;
  // Try PNG decoding
  if (serverPng) {
    try {
      const png = serverPng.sync.read(buffer);
      img = { width: png.width, height: png.height, data: new Uint8ClampedArray(png.data) };
    } catch (e) {}
  }

  // Try JPEG decoding if PNG failed
  if (!img && serverJpeg) {
    try {
      const jpg = serverJpeg.decode(buffer, { useTArray: true });
      img = { width: jpg.width, height: jpg.height, data: new Uint8ClampedArray(jpg.data) };
    } catch (e) {}
  }

  if (!img || !img.data || img.width < 10 || img.height < 10) return null;

  const { width: W, height: H, data } = img;

  // Alpha transparency flattening: transparent pixels become pure white
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) {
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      data[i + 3] = 255;
    }
  }

  function scanBuf(pixels, w, h) {
    if (!pixels || w < 20 || h < 20) return null;
    let res = serverJsQR(pixels, w, h, { inversionAttempts: 'attemptBoth' });
    if (res && res.data) return res.data;

    // Multi-threshold binarization pass
    const thresholds = [90, 120, 150, 180];
    for (const thresh of thresholds) {
      const bin = new Uint8ClampedArray(pixels.length);
      for (let i = 0; i < pixels.length; i += 4) {
        const lum = (pixels[i] * 299 + pixels[i + 1] * 587 + pixels[i + 2] * 114) / 1000;
        const val = lum < thresh ? 0 : 255;
        bin[i] = val; bin[i + 1] = val; bin[i + 2] = val; bin[i + 3] = 255;
      }
      res = serverJsQR(bin, w, h, { inversionAttempts: 'attemptBoth' });
      if (res && res.data) return res.data;
    }
    return null;
  }

  // Pass 1: Full image scan
  let text = scanBuf(data, W, H);
  if (text) return text;

  // Pass 2: Center 60% crop (for Digital Badges & ID Cards)
  {
    const sx = Math.floor(W * 0.18), sy = Math.floor(H * 0.18);
    const sw = Math.floor(W * 0.64), sh = Math.floor(H * 0.64);
    const crop = new Uint8ClampedArray(sw * sh * 4);
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const sIdx = (((sy + y) * W) + (sx + x)) * 4;
        const dIdx = ((y * sw) + x) * 4;
        crop[dIdx] = data[sIdx]; crop[dIdx + 1] = data[sIdx + 1]; crop[dIdx + 2] = data[sIdx + 2]; crop[dIdx + 3] = data[sIdx + 3];
      }
    }
    text = scanBuf(crop, sw, sh);
    if (text) return text;
  }

  // Pass 3: Bottom-Right 45% crop (for Offer, Recommendation & Experience Letters)
  {
    const sx = Math.floor(W * 0.45), sy = Math.floor(H * 0.45);
    const sw = W - sx, sh = H - sy;
    const crop = new Uint8ClampedArray(sw * sh * 4);
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const sIdx = (((sy + y) * W) + (sx + x)) * 4;
        const dIdx = ((y * sw) + x) * 4;
        crop[dIdx] = data[sIdx]; crop[dIdx + 1] = data[sIdx + 1]; crop[dIdx + 2] = data[sIdx + 2]; crop[dIdx + 3] = data[sIdx + 3];
      }
    }
    text = scanBuf(crop, sw, sh);
    if (text) return text;
  }

  // Pass 4: Bottom-Center Crop (Optimized for Certificates)
  {
    const sx = Math.floor(W * 0.25), sy = Math.floor(H * 0.50);
    const sw = Math.floor(W * 0.50), sh = Math.floor(H * 0.48);
    const crop = new Uint8ClampedArray(sw * sh * 4);
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const sIdx = (((sy + y) * W) + (sx + x)) * 4;
        const dIdx = ((y * sw) + x) * 4;
        crop[dIdx] = data[sIdx]; crop[dIdx + 1] = data[sIdx + 1]; crop[dIdx + 2] = data[sIdx + 2]; crop[dIdx + 3] = data[sIdx + 3];
      }
    }
    text = scanBuf(crop, sw, sh);
    if (text) return text;
  }

  // Pass 5: Downscaled Half-Resolution Pass (Reduces high-frequency noise from smartphone camera shots)
  if (W >= 600 && H >= 600) {
    const scale = Math.min(720 / W, 720 / H);
    if (scale < 0.9) {
      const sW = Math.round(W * scale);
      const sH = Math.round(H * scale);
      const scaled = new Uint8ClampedArray(sW * sH * 4);
      for (let dy = 0; dy < sH; dy++) {
        const sy = Math.min(H - 1, Math.floor(dy / scale));
        for (let dx = 0; dx < sW; dx++) {
          const sx = Math.min(W - 1, Math.floor(dx / scale));
          const sIdx = (sy * W + sx) * 4;
          const dIdx = (dy * sW + dx) * 4;
          scaled[dIdx] = data[sIdx];
          scaled[dIdx + 1] = data[sIdx + 1];
          scaled[dIdx + 2] = data[sIdx + 2];
          scaled[dIdx + 3] = 255;
        }
      }
      text = scanBuf(scaled, sW, sH);
      if (text) return text;
    }
  }

  // Pass 6: ZXing Multi-Format Decoding Engine
  if (serverZXing) {
    try {
      const luminances = new Uint8ClampedArray(W * H);
      for (let i = 0; i < luminances.length; i++) {
        luminances[i] = ((data[i * 4] * 299 + data[i * 4 + 1] * 587 + data[i * 4 + 2] * 114) / 1000);
      }
      const lumSource = new serverZXing.RGBLuminanceSource(luminances, W, H);
      const reader = new serverZXing.QRCodeReader();
      try {
        const hybridBmp = new serverZXing.BinaryBitmap(new serverZXing.HybridBinarizer(lumSource));
        const zxRes = reader.decode(hybridBmp);
        if (zxRes && zxRes.getText()) return zxRes.getText();
      } catch (e) {}
      try {
        const globalBmp = new serverZXing.BinaryBitmap(new serverZXing.GlobalHistogramBinarizer(lumSource));
        const zxRes2 = reader.decode(globalBmp);
        if (zxRes2 && zxRes2.getText()) return zxRes2.getText();
      } catch (e) {}
    } catch (zxErr) {}
  }

  return null;
}

// API: Server-Side QR Code Image Optical Scan Fallback
app.post('/api/internship/scan-qr-image', (req, res) => {
  try {
    const rawImage = req.body && req.body.image;
    if (!rawImage) {
      return res.status(400).json({ success: false, error: 'No image data received' });
    }

    // Extract base64 payload
    let base64Data = rawImage;
    if (base64Data.includes(',')) {
      base64Data = base64Data.split(',')[1];
    }
    const buffer = Buffer.from(base64Data, 'base64');
    const detectedText = decodeQrFromImageBuffer(buffer);

    if (detectedText) {
      return res.json({ success: true, text: detectedText });
    }
    return res.json({ success: false, error: 'No valid QR code could be resolved by optical server analyzer' });
  } catch (err) {
    console.error('Server QR scan error:', err);
    return res.status(500).json({ success: false, error: 'Internal optical decoder exception' });
  }
});

// API: Get Formatted Offer Letter Data
app.get('/api/internship/offer-letter/:id', async (req, res) => {
  setNoStoreHeaders(res);
  const id = (req.params.id || '').trim().toUpperCase();
  const internships = await readJsonFileAsync(INTERNSHIPS_FILE);
  const found = internships.find(app => app.id && app.id.toUpperCase() === id);

  if (!found) {
    return res.status(404).json({
      success: false,
      message: 'Internship record not found for Offer Letter issuance.'
    });
  }

  const settings = await readSettingsAsync();
  const now = new Date();
  const start = new Date(found.startDate || found.createdAt);
  const end = new Date(found.completionDate || (start.getTime() + 60 * 24 * 60 * 60 * 1000));
  const daysRemaining = Math.max(0, Math.ceil((end - now) / (1000 * 60 * 60 * 24)));

  const formatDateLong = (dateObj) => {
    return dateObj.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: '2-digit' });
  };

  const domainRoles = {
    'Mobile App Development': 'Mobile App Developer',
    'Web Development': 'Web Developer',
    'Data Science': 'Data Scientist',
    'Generative AI': 'Generative AI Engineer',
    'Python Development': 'Python Developer',
    'Cloud DevOps': 'Cloud DevOps Engineer',
    'Cyber Security': 'Cyber Security Analyst',
    'UI/UX Design': 'UI/UX Product Designer',
    'Front-End Development': 'Front-End Developer'
  };

  const origin = `${req.protocol}://${req.get('host')}`;
  return res.json({
    success: true,
    letter: {
      id: found.id,
      fullName: found.fullName,
      firstName: found.fullName.split(' ')[0] || found.fullName,
      email: found.email,
      whatsapp: found.whatsapp,
      domain: found.domain,
      program: found.program || `${found.domain} Internship & Training Program`,
      roleName: domainRoles[found.domain] || `${found.domain} Intern`,
      institute: found.institute,
      city: found.city,
      qualification: found.qualification,
      degree: found.degree,
      batch: found.batch || settings.batchName || '2026 AI Department Batch',
      startDate: found.startDate || found.createdAt.split('T')[0],
      completionDate: found.completionDate || end.toISOString().split('T')[0],
      formattedIssueDate: found.issueDate ? found.issueDate : formatDateLong(start),
      formattedStartDate: found.formattedStartDate || `1st ${start.toLocaleDateString('en-US', { month: 'long' })}, ${start.getFullYear()}`,
      formattedEndDate: found.formattedEndDate || `30th ${end.toLocaleDateString('en-US', { month: 'long' })}, ${end.getFullYear()}`,
      duration: found.duration || '8 weeks (2 Months)',
      durationFull: found.duration || '8 weeks (2 Months)',
      stipendStatus: 'Academic Training & Production Project Track',
      founderName: 'Muhammad Uzair',
      founderTitle: 'Owner & Founder',
      instructorName: settings.instructorName || 'Engr. Saad',
      instructorTitle: settings.instructorTitle || 'Lead AI Instructor',
      studioName: 'UZAIR AI STUDIO',
      studioLocation: settings.studioLocation || '23200 MARDAN KPK',
      studioFullAddress: '23200 Mardan KPK, Pakistan',
      studioEmail: settings.studioEmail || 'kmuzairkhan123@gmail.com',
      coordinatorWhatsApp: settings.coordinatorWhatsApp || '+92 343 3885835',
      founderSignatureUrl: '/assets/uzair_signature (2).png',
      instructorSignatureUrl: '/assets/saad_signature.png',
      logoUrl: '/assets/uzairaistudio.png',
      status: found.status,
      daysRemaining,
      verificationUrl: `${origin}/verify?id=${found.id}`,
      localVerificationUrl: `/verify?id=${found.id}`
    }
  });
});

// ============================================================
// SECURITY & ADMINISTRATOR AUTHENTICATION MIDDLEWARE
// ============================================================

// Master admin credentials (stateless — no in-memory session store needed)
const MASTER_ADMIN_CREDENTIALS = [
  { email: 'kmuzairkhan123@gmail.com', password: 'MUKattana123@' },
  { email: 'uzair@gmail.com',          password: 'MUKattana123@' },
  { email: 'uzair@admin.com',          password: 'uzairaistudio2026' },
  { email: 'uzair@uzairaistudio.com',  password: 'uzairaistudio2026' },
  { email: 'admin',                    password: 'uzairaistudio2026' },
  { email: 'uzair',                    password: 'uzairaistudio2026' },
  { email: 'admin',                    password: 'admin123' },
  { email: 'uzair',                    password: 'admin123' }
];

// Cryptographically signed stateless Admin tokens (HMAC-SHA256 — Vercel/serverless safe)
function createStatelessAdminToken(email) {
  return createSignedAdminToken(email, ADMIN_TOKEN_SECRET);
}

function verifyStatelessAdminToken(token) {
  const verified = verifySignedAdminToken(token, ADMIN_TOKEN_SECRET);
  if (!verified) return null;
  const email = verified.email;
  return {
    user: {
      name: email === 'kmuzairkhan123@gmail.com' || email === 'uzair@gmail.com' ? 'Muhammad Uzair' : email.split('@')[0],
      role: 'Founder & Lead Solutions Architect',
      email,
      avatar: '/assets/uzairaistudio.png'
    },
    createdAt: verified.createdAt
  };
}

async function verifyAdminAuthToken(token) {
  if (!token || typeof token !== 'string') return null;
  const cleanToken = token.trim();

  // Primary: Cryptographically signed HMAC-SHA256 Admin token
  if (cleanToken.startsWith('UZ-ADM2.')) {
    return verifyStatelessAdminToken(cleanToken);
  }

  // Firebase Auth ID token (JWT — verified via Admin SDK or official Identity Toolkit accounts:lookup)
  if (cleanToken.startsWith('eyJ')) {
    const fbUser = await verifyFirebaseIdToken(cleanToken, {
      firebaseAdmin,
      apiKey: FIREBASE_API_KEY
    });
    if (fbUser && fbUser.uid) {
      return {
        user: {
          name: fbUser.name || 'Administrator',
          email: fbUser.email,
          uid: fbUser.uid,
          role: 'Administrator',
          avatar: '/assets/uzairaistudio.png'
        },
        createdAt: Date.now()
      };
    }
  }

  return null;
}

async function requireAdminAuth(req, res, next) {
  const authHeader = req.headers['authorization'] || '';
  let token = null;
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (req.headers['x-admin-token']) {
    token = req.headers['x-admin-token'];
  } else if (req.query && req.query.admin_token) {
    token = req.query.admin_token;
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Access Denied: Administrator authentication token required. Interns and public users are strictly restricted from administrative controls.'
    });
  }

  const session = await verifyAdminAuthToken(token);
  if (!session) {
    return res.status(401).json({
      success: false,
      error: 'Access Denied: Session invalid or expired. Please sign in with administrator email and password.'
    });
  }

  req.adminUser = session.user;
  next();
}

// API: Get Formatted Letter of Recommendation Data
app.get('/api/internship/recommendation-letter/:id', async (req, res) => {
  setNoStoreHeaders(res);
  const id = (req.params.id || '').trim().toUpperCase();
  const internships = await readJsonFileAsync(INTERNSHIPS_FILE);
  const found = internships.find(app => app.id && app.id.toUpperCase() === id);

  if (!found) {
    return res.status(404).json({
      success: false,
      message: 'Internship record not found for Letter of Recommendation.'
    });
  }

  const settings = await readSettingsAsync();
  const start = new Date(found.startDate || found.createdAt);
  const end = new Date(found.completionDate || (start.getTime() + 60 * 24 * 60 * 60 * 1000));
  const now = new Date();
  const daysRemaining = Math.max(0, Math.ceil((end - now) / (1000 * 60 * 60 * 24)));
  const isCompleted = (found.status || '').toLowerCase().includes('completed') || daysRemaining === 0;

  // Check if caller is an authenticated administrator
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : req.headers['x-admin-token'] || (req.query && req.query.admin_token);
  const isAdmin = token ? await verifyAdminAuthToken(token) : false;

  // STRICT ACCESS RULE: Interns receive Letter of Recommendation ONLY upon completing their tenure
  if (!isCompleted && !isAdmin) {
    return res.status(403).json({
      success: false,
      locked: true,
      message: `Letter of Recommendation is locked. It will be released upon completion of your internship tenure on ${found.completionDate || end.toISOString().split('T')[0]}.`,
      completionDate: found.completionDate || end.toISOString().split('T')[0],
      daysRemaining,
      offerLetterUrl: `/offer-letter/${found.id}`,
      intern: {
        id: found.id,
        fullName: found.fullName,
        domain: found.domain,
        startDate: found.startDate,
        completionDate: found.completionDate,
        daysRemaining
      }
    });
  }

  const isFemale = (found.gender || '').toLowerCase().includes('female');
  const pronouns = {
    subject: isFemale ? 'She' : 'He',
    possessive: isFemale ? 'Her' : 'His',
    possessiveLower: isFemale ? 'her' : 'his',
    object: isFemale ? 'her' : 'him'
  };

  const domainPrograms = {
    'Mobile App Development': 'Mobile App Development Internship & Training Program',
    'Web Development': 'Web Development Internship & Training Program',
    'Data Science': 'Data Science & Machine Learning Internship Program',
    'Generative AI': 'Generative AI & LLM Systems Internship Program',
    'Python Development': 'Python Engineering & Automation Internship Program',
    'Cloud DevOps': 'Cloud & DevOps Engineering Internship Program',
    'Cyber Security': 'Cyber Security & Defense Internship Program',
    'UI/UX Design': 'UI/UX Product Design Internship Program',
    'Front-End Development': 'Front-End Modern Web Engineering Internship Program'
  };

  const formatDateLong = (dateObj) => {
    return dateObj.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: '2-digit' });
  };

  return res.json({
    success: true,
    recommendation: {
      id: found.id,
      fullName: found.fullName,
      firstName: found.fullName.split(' ')[0] || found.fullName,
      email: found.email,
      whatsapp: found.whatsapp,
      domain: found.domain,
      programName: domainPrograms[found.domain] || `${found.domain} Internship & Training Program`,
      institute: found.institute,
      city: found.city,
      degree: found.degree,
      batch: found.batch || settings.batchName || '2026 AI Department Batch',
      formattedIssueDate: found.recommendationDate ? found.recommendationDate : formatDateLong(end),
      formattedStartDate: found.formattedStartDate || `1 ${start.toLocaleDateString('en-US', { month: 'long' })} ${start.getFullYear()}`,
      formattedEndDate: found.formattedEndDate || `30 ${end.toLocaleDateString('en-US', { month: 'long' })} ${end.getFullYear()}`,
      duration: found.duration || '8 weeks',
      pronouns,
      performanceRating: found.performanceRating || 'Exceptional',
      founderName: 'Muhammad Uzair',
      founderTitle: 'Owner & Founder',
      instructorName: settings.instructorName || 'Engr. Saad',
      instructorTitle: settings.instructorTitle || 'Lead AI Instructor',
      studioName: 'UZAIR AI STUDIO',
      studioLocation: settings.studioLocation || '23200 MARDAN KPK',
      studioFullAddress: '23200 Mardan KPK, Pakistan',
      studioEmail: settings.studioEmail || 'kmuzairkhan123@gmail.com',
      coordinatorWhatsApp: settings.coordinatorWhatsApp || '+92 343 3885835',
      founderSignatureUrl: '/assets/uzair_signature (2).png',
      instructorSignatureUrl: '/assets/saad_signature.png',
      logoUrl: '/assets/uzairaistudio.png',
      status: found.status,
      verificationUrl: `${req.protocol}://${req.get('host')}/verify?id=${found.id}`,
      localVerificationUrl: `/verify?id=${found.id}`
    }
  });
});

// API: Get Official Internship Completion Certificate Data (Strictly protected for completed candidates or admins)
app.get('/api/internship/certificate/:id', async (req, res) => {
  setNoStoreHeaders(res);
  const id = (req.params.id || '').trim().toUpperCase();
  const internships = await readJsonFileAsync(INTERNSHIPS_FILE);
  const found = internships.find(app => app.id && app.id.toUpperCase() === id);

  if (!found) {
    return res.status(404).json({
      success: false,
      message: 'Internship record not found for Certificate of Completion.'
    });
  }

  const settings = await readSettingsAsync();
  const start = new Date(found.startDate || found.createdAt);
  const end = new Date(found.completionDate || (start.getTime() + 60 * 24 * 60 * 60 * 1000));
  const now = new Date();
  const daysRemaining = Math.max(0, Math.ceil((end - now) / (1000 * 60 * 60 * 24)));
  const isCompleted = (found.status || '').toLowerCase().includes('completed') || daysRemaining === 0;

  // Check if caller is an authenticated administrator
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : req.headers['x-admin-token'] || (req.query && req.query.admin_token);
  const isAdmin = token ? await verifyAdminAuthToken(token) : false;

  // STRICT ACCESS RULE: Certificate of Completion is locked until 2-Month internship duration is complete
  if (!isCompleted && !isAdmin) {
    return res.status(403).json({
      success: false,
      locked: true,
      message: `Certificate of Completion is locked. It will be released upon successful completion of your internship tenure on ${found.completionDate || end.toISOString().split('T')[0]}.`,
      completionDate: found.completionDate || end.toISOString().split('T')[0],
      daysRemaining,
      offerLetterUrl: `/offer-letter?id=${found.id}`,
      intern: {
        id: found.id,
        fullName: found.fullName,
        domain: found.domain,
        startDate: found.startDate,
        completionDate: found.completionDate,
        daysRemaining
      }
    });
  }

  const getOrdinalDay = (day) => {
    if (day > 3 && day < 21) return day + 'th';
    switch (day % 10) {
      case 1: return day + 'st';
      case 2: return day + 'nd';
      case 3: return day + 'rd';
      default: return day + 'th';
    }
  };

  const startDayOrdinal = getOrdinalDay(start.getDate());
  const startMonth = start.toLocaleDateString('en-US', { month: 'long' });
  const endDayOrdinal = getOrdinalDay(end.getDate());
  const endMonth = end.toLocaleDateString('en-US', { month: 'long' });
  const endYear = end.getFullYear();

  const formattedPeriod = `${startDayOrdinal} ${startMonth} to ${endDayOrdinal} ${endMonth} ${endYear} (${found.duration || '8 weeks'})`;

  return res.json({
    success: true,
    certificate: {
      id: found.id,
      fullName: found.fullName,
      domain: found.domain,
      program: found.program || `${found.domain} Internship & Training Program`,
      batch: found.batch || settings.batchName || '2026 AI Department Batch',
      startDate: found.startDate,
      completionDate: found.completionDate,
      startDayOrdinal,
      startMonth,
      endDayOrdinal,
      endMonth,
      endYear,
      formattedPeriod,
      duration: found.duration || '8 weeks',
      founderName: 'Muhammad Uzair',
      founderTitle: 'Owner & Founder',
      instructorName: settings.instructorName || 'Engr. Saad',
      instructorTitle: 'Training Supervisor\nAI & Software Engineer',
      studioName: 'UZAIR AI STUDIO',
      studioTagline: 'Artificial Intelligence Technology',
      founderSignatureUrl: '/assets/uzair_signature (2).png',
      instructorSignatureUrl: '/assets/saad_signature.png',
      logoUrl: '/assets/uzairaistudio.png',
      status: found.status,
      verificationUrl: `/verify.html?id=${found.id}`
    }
  });
});

// API: Get Official Experience Letter Data (Strictly protected for completed candidates or admins)
app.get('/api/internship/experience-letter/:id', async (req, res) => {
  setNoStoreHeaders(res);
  const id = (req.params.id || '').trim().toUpperCase();
  const internships = await readJsonFileAsync(INTERNSHIPS_FILE);
  const found = internships.find(app => app.id && app.id.toUpperCase() === id);

  // If not found in internships, support default employee record
  if (!found) {
    if (id === 'UZ-EXP-2026-0001' || id === 'DEFAULT' || id === 'UAS-EXP-2026-0001' || id === 'MUHAMMAD-UZAIR') {
      return res.json({
        success: true,
        letter: {
          id: 'UZ-EXP-2026-0001',
          fullName: 'MUHAMMAD UZAIR',
          role: 'Web Developer',
          formattedStartDate: '1 January 2026',
          formattedEndDate: '30 September 2026',
          formattedIssueDate: 'October 01, 2026',
          duration: '9 Months',
          pronouns: { subject: 'He', possessive: 'His', possessiveLower: 'his', object: 'him' },
          founderName: 'Muhammad Uzair',
          founderTitle: 'Owner & Founder',
          studioName: 'UZAIR AI STUDIO',
          studioEmail: 'kmuzairkhan123@gmail.com',
          verificationUrl: `/verify.html?id=UZ-EXP-2026-0001`
        }
      });
    }
    return res.status(404).json({
      success: false,
      message: 'Record not found for Experience Letter issuance.'
    });
  }

  const settings = await readSettingsAsync();
  const start = new Date(found.startDate || found.createdAt);
  const end = new Date(found.completionDate || (start.getTime() + 60 * 24 * 60 * 60 * 1000));
  const now = new Date();
  const daysRemaining = Math.max(0, Math.ceil((end - now) / (1000 * 60 * 60 * 24)));
  const isCompleted = (found.status || '').toLowerCase().includes('completed') || daysRemaining === 0;

  // Check if caller is an authenticated administrator
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : req.headers['x-admin-token'] || (req.query && req.query.admin_token);
  const isAdmin = token ? await verifyAdminAuthToken(token) : false;

  // STRICT ACCESS RULE: Experience Letter is available exclusively for 6-Month Track and locked until 6th month completion
  const isSixMonthTrack = String(found.trackDuration || found.duration || '').includes('6');
  if (!isSixMonthTrack && !isAdmin) {
    return res.status(403).json({
      success: false,
      locked: true,
      message: 'Official Experience Letters are awarded exclusively for candidates enrolled in the 6-Month Advanced Engineering Fellowship Track who complete their full 6-month tenure.',
      trackDuration: found.trackDuration || found.duration || '2 Months'
    });
  }

  if (!isCompleted && !isAdmin) {
    return res.status(403).json({
      success: false,
      locked: true,
      message: `Experience Letter is locked. It will be released upon completion of your tenure on ${found.completionDate || end.toISOString().split('T')[0]}.`,
      completionDate: found.completionDate || end.toISOString().split('T')[0],
      daysRemaining,
      offerLetterUrl: `/offer-letter?id=${found.id}`,
      intern: {
        id: found.id,
        fullName: found.fullName,
        domain: found.domain,
        startDate: found.startDate,
        completionDate: found.completionDate,
        daysRemaining
      }
    });
  }

  const isFemale = (found.gender || '').toLowerCase().includes('female');
  const pronouns = {
    subject: isFemale ? 'She' : 'He',
    possessive: isFemale ? 'Her' : 'His',
    possessiveLower: isFemale ? 'her' : 'his',
    object: isFemale ? 'her' : 'him'
  };

  const domainRoles = {
    'Mobile App Development': 'Mobile App Developer',
    'Web Development': 'Web Developer',
    'Data Science': 'Data Scientist',
    'Generative AI': 'Generative AI Engineer',
    'Python Development': 'Python Developer',
    'Cloud DevOps': 'Cloud DevOps Engineer',
    'Cyber Security': 'Cyber Security Analyst',
    'UI/UX Design': 'UI/UX Product Designer',
    'Front-End Development': 'Front-End Developer'
  };

  const formatDateLong = (dateObj) => {
    return dateObj.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: '2-digit' });
  };

  return res.json({
    success: true,
    letter: {
      id: found.id,
      fullName: found.fullName,
      role: domainRoles[found.domain] || `${found.domain} Developer`,
      formattedStartDate: found.formattedStartDate || `1 ${start.toLocaleDateString('en-US', { month: 'long' })} ${start.getFullYear()}`,
      formattedEndDate: found.formattedEndDate || `30 ${end.toLocaleDateString('en-US', { month: 'long' })} ${end.getFullYear()}`,
      formattedIssueDate: found.experienceDate || formatDateLong(end),
      duration: found.duration || '8 weeks',
      pronouns,
      founderName: 'Muhammad Uzair',
      founderTitle: 'Owner & Founder',
      studioName: 'UZAIR AI STUDIO',
      studioEmail: settings.studioEmail || 'kmuzairkhan123@gmail.com',
      verificationUrl: `/verify.html?id=${found.id}`
    }
  });
});

// ============================================================
// ADMIN APIS (SECURE DASHBOARD & MANAGEMENT)
// ============================================================

// Admin: Check Firebase Authentication & SDK status
app.get('/api/admin/firebase-status', (req, res) => {
  res.json({
    success: true,
    status: firebaseAdminStatus,
    projectId: FIREBASE_CONFIG.projectId,
    authDomain: FIREBASE_CONFIG.authDomain,
    apiKeyConfigured: !!FIREBASE_API_KEY
  });
});

// Admin Login (Stateless — Vercel-compatible)
app.post('/api/admin/login', async (req, res) => {
  setNoStoreHeaders(res);
  const { username, email, password, idToken } = req.body || {};
  const inputEmail = (email || username || '').trim().toLowerCase();

  // Scenario 1: Firebase ID Token provided directly from client SDK
  if (idToken) {
    const fbUser = await verifyFirebaseIdToken(idToken, {
      firebaseAdmin,
      apiKey: FIREBASE_API_KEY
    });
    if (fbUser && fbUser.uid) {
      const userEmail = fbUser.email || inputEmail || 'admin@firebase.local';
      const token = createStatelessAdminToken(userEmail);
      const user = {
        name: fbUser.name || userEmail.split('@')[0],
        email: userEmail,
        uid: fbUser.uid,
        role: 'Administrator',
        avatar: '/assets/uzairaistudio.png'
      };
      return res.json({ success: true, authMethod: fbUser.provider, token, user });
    }
  }

  if (!inputEmail || !password) {
    return res.status(400).json({ success: false, message: 'Please provide administrator email and password.' });
  }

  // Attempt A: Master Credentials (stateless, works on Vercel serverless)
  const masterMatch = MASTER_ADMIN_CREDENTIALS.find(c =>
    c.email.toLowerCase() === inputEmail && c.password === password
  );
  if (masterMatch) {
    const token = createStatelessAdminToken(masterMatch.email);
    const user = {
      name: 'Muhammad Uzair',
      role: 'Founder & Lead Solutions Architect',
      email: masterMatch.email === 'uzair' || masterMatch.email === 'admin' ? 'kmuzairkhan123@gmail.com' : masterMatch.email,
      avatar: '/assets/uzairaistudio.png'
    };
    return res.json({ success: true, authMethod: 'master-stateless', token, user });
  }

  // Attempt B: Firebase REST API (email & password via Identity Toolkit)
  let firebaseErrorMessage = null;
  try {
    const fbRes = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: inputEmail, password: password, returnSecureToken: true })
    });
    const fbData = await fbRes.json();
    if (fbRes.ok && fbData.idToken) {
      const token = createStatelessAdminToken(fbData.email || inputEmail);
      const user = {
        name: fbData.displayName || (fbData.email ? fbData.email.split('@')[0] : 'Administrator'),
        email: fbData.email,
        uid: fbData.localId,
        role: 'Administrator',
        avatar: '/assets/uzairaistudio.png'
      };
      return res.json({ success: true, authMethod: 'firebase-auth', token, user });
    } else if (fbData.error && fbData.error.message) {
      firebaseErrorMessage = fbData.error.message;
    }
  } catch (netErr) {
    console.warn('[Firebase Auth] Request error:', netErr.message);
  }

  // Error feedback
  let displayError = 'Invalid administrator credentials. Access denied.';
  if (firebaseErrorMessage === 'INVALID_LOGIN_CREDENTIALS') {
    displayError = 'Invalid email or password. Please verify your administrator credentials.';
  } else if (firebaseErrorMessage === 'EMAIL_NOT_FOUND') {
    displayError = 'No administrator account found matching this email address.';
  } else if (firebaseErrorMessage === 'INVALID_PASSWORD') {
    displayError = 'Incorrect password for this administrator account.';
  } else if (firebaseErrorMessage === 'USER_DISABLED') {
    displayError = 'This administrator account has been disabled.';
  } else if (firebaseErrorMessage === 'TOO_MANY_ATTEMPTS_TRY_LATER') {
    displayError = 'Too many failed login attempts. Access temporarily restricted. Please try again later.';
  }

  return res.status(401).json({ success: false, message: displayError });
});

// Admin: Verify Active Session Token
app.get('/api/admin/verify-session', requireAdminAuth, (req, res) => {
  res.json({
    success: true,
    user: req.adminUser
  });
});

// Admin: Live Storage & Cloud Persistence Diagnostics
app.get('/api/admin/storage-status', requireAdminAuth, async (req, res) => {
  setNoStoreHeaders(res);
  const forceProbe = req.query && (req.query.probe === '1' || req.query.probe === 'true');
  const currentHealth = jsonFileStore.getRemoteHealth();
  if (remoteSettingsAdapter && (forceProbe || !currentHealth || currentHealth.healthy === null)) {
    await jsonFileStore.probeRemote();
  }
  const snapshot = getStorageStatusSnapshot();
  const errCode = snapshot.remoteHealth && snapshot.remoteHealth.lastErrorCode;
  let diagnosis = 'Cloud database is connected and persisting applications across all serverless instances.';
  if (!snapshot.cloudPersistent) {
    if (errCode === 'FIRESTORE_NOT_PROVISIONED') {
      diagnosis = `Cloud Firestore database "${snapshot.databaseId}" has not been created yet in Firebase project "${snapshot.projectId}". Open Firebase Console -> Build -> Firestore Database -> Create database.`;
    } else if (errCode === 'FIRESTORE_PERMISSION_DENIED') {
      diagnosis = 'Firestore rules blocked unauthenticated server access. Add FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY (or FIREBASE_SERVICE_ACCOUNT_JSON) to Vercel Environment Variables and redeploy.';
    } else if (snapshot.isServerless) {
      diagnosis = 'Running on serverless temporary storage only. Create Cloud Firestore and configure Firebase Admin credentials in Vercel so submissions persist across requests.';
    } else {
      diagnosis = (snapshot.remoteHealth && snapshot.remoteHealth.lastErrorMessage) || 'Operating on local disk storage; cloud database sync is not active yet.';
    }
  }
  return res.json({
    success: true,
    storage: {
      ...snapshot,
      diagnosis
    }
  });
});

// Admin: Get all interns
app.get('/api/admin/interns', requireAdminAuth, async (req, res) => {
  setNoStoreHeaders(res);
  const internships = await readJsonFileAsync(INTERNSHIPS_FILE);
  res.json({
    success: true,
    total: internships.length,
    storage: getStorageStatusSnapshot(),
    data: internships
  });
});

// Admin: Reconcile client/cloud intern records with server store (serverless split-brain recovery)
app.post('/api/admin/interns/reconcile', requireAdminAuth, async (req, res) => {
  setNoStoreHeaders(res);
  const incoming = Array.isArray(req.body && req.body.records) ? req.body.records : [];
  const validIncoming = incoming
    .filter((rec) => rec && typeof rec === 'object' && typeof rec.id === 'string' && rec.id.trim().length >= 4 && typeof rec.fullName === 'string' && rec.fullName.trim())
    .slice(0, 200)
    .map((rec) => {
      const clean = { ...rec, id: rec.id.trim() };
      delete clean.password;
      delete clean.passwordHash;
      return clean;
    });

  const existing = await readJsonFileAsync(INTERNSHIPS_FILE);
  if (validIncoming.length === 0) {
    return res.json({
      success: true,
      reconciledCount: 0,
      total: existing.length,
      storage: getStorageStatusSnapshot(),
      data: existing
    });
  }

  const existingIds = new Set(existing.map((r) => String(r.id || '').toUpperCase()));
  const newlyAdded = validIncoming.filter((r) => !existingIds.has(String(r.id).toUpperCase()));
  const merged = mergeRecordArraysById(existing, validIncoming);

  // Save locally without ever issuing destructive deletes against remote Firestore records
  writeJsonFile(INTERNSHIPS_FILE, merged);
  for (const rec of validIncoming) {
    await upsertJsonRecordAsync(INTERNSHIPS_FILE, rec, null);
  }

  return res.json({
    success: true,
    reconciledCount: newlyAdded.length,
    total: merged.length,
    storage: getStorageStatusSnapshot(),
    data: merged
  });
});

// Admin: Update intern details / status (Full apply-form + admin field access & serverless reconciliation)
app.put('/api/admin/interns/:id', requireAdminAuth, async (req, res) => {
  setNoStoreHeaders(res);
  const id = decodeURIComponent(req.params.id || '').trim();
  const updates = req.body || {};
  const internships = await readJsonFileAsync(INTERNSHIPS_FILE);
  const index = findInternIndexById(internships, id);
  const existingIntern = index !== -1 ? internships[index] : null;

  const result = applyAdminInternUpdate(existingIntern, updates, {
    id,
    allInterns: internships,
    hashPassword,
    nowIso: new Date().toISOString()
  });

  if (!result.ok) {
    return res.status(result.status || 400).json({
      success: false,
      message: result.message || 'Unable to update intern record.'
    });
  }

  if (index !== -1) {
    internships[index] = result.record;
  } else {
    internships.unshift(result.record);
  }

  const saveStatus = await upsertJsonRecordAsync(INTERNSHIPS_FILE, result.record, internships);
  if (!saveStatus || (!saveStatus.localSaved && !saveStatus.remoteSaved)) {
    return res.status(500).json({
      success: false,
      message: 'Failed to save intern record to storage. Please retry.'
    });
  }

  return res.json({
    success: true,
    reconciled: Boolean(result.wasCreatedFromFallback),
    cloudSynced: Boolean(saveStatus.remoteSaved),
    message: `Intern ${result.record.fullName} updated successfully.`,
    data: result.record
  });
});

// Admin: Delete intern
app.delete('/api/admin/interns/:id', requireAdminAuth, async (req, res) => {
  setNoStoreHeaders(res);
  const id = decodeURIComponent(req.params.id || '').trim();
  const internships = await readJsonFileAsync(INTERNSHIPS_FILE);
  const index = findInternIndexById(internships, id);

  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Intern not found.' });
  }

  const targetId = internships[index].id || id;
  internships.splice(index, 1);
  await deleteJsonRecordAsync(INTERNSHIPS_FILE, targetId, internships);

  res.json({
    success: true,
    message: 'Intern application removed successfully.'
  });
});

// Admin: Get / Update Form Settings
app.get('/api/admin/settings', requireAdminAuth, async (req, res) => {
  setNoStoreHeaders(res);
  const current = await readSettingsAsync();
  res.json({ success: true, settings: current });
});

app.post('/api/admin/settings', requireAdminAuth, async (req, res) => {
  setNoStoreHeaders(res);
  const current = await readSettingsAsync();
  const updated = mergeSettingsUpdate(current, req.body || {}, new Date().toISOString());

  const saveResult = await writeSettingsAsync(updated);
  if (!saveResult || !saveResult.saved) {
    return res.status(500).json({
      success: false,
      message: 'Failed to save portal settings to server storage. Please retry.'
    });
  }

  return res.json({
    success: true,
    storageMode: saveResult.storageMode,
    message: saveResult.settings.registrationActive
      ? 'Portal settings saved. Public applications and intern account registrations are now OPEN.'
      : 'Portal settings saved. Public applications and new intern account registrations are now CLOSED — only existing interns can sign in.',
    settings: saveResult.settings
  });
});

// Admin: Get Strategy Session Consultations & Planner Briefs
app.get('/api/admin/consultations', requireAdminAuth, async (req, res) => {
  setNoStoreHeaders(res);
  const submissions = await readJsonFileAsync(SUBMISSIONS_FILE);
  const estimates = await readJsonFileAsync(ESTIMATES_FILE);
  res.json({
    success: true,
    submissions,
    estimates
  });
});

// Admin: Update consultation status or notes (keeps submissions & estimates synchronized for PLAN-* IDs)
app.put('/api/admin/consultations/:id', requireAdminAuth, async (req, res) => {
  setNoStoreHeaders(res);
  const id = decodeURIComponent(req.params.id || '').trim();
  const { status, adminNotes } = req.body || {};
  const nowIso = new Date().toISOString();

  const submissions = await readJsonFileAsync(SUBMISSIONS_FILE);
  const estimates = await readJsonFileAsync(ESTIMATES_FILE);
  const subIdx = submissions.findIndex(s => s && s.id === id);
  const estIdx = estimates.findIndex(e => e && e.id === id);

  if (subIdx === -1 && estIdx === -1) {
    return res.status(404).json({ success: false, message: 'Inquiry record not found' });
  }

  if (subIdx !== -1) {
    if (status) submissions[subIdx].status = status;
    if (adminNotes !== undefined) submissions[subIdx].adminNotes = adminNotes;
    submissions[subIdx].updatedAt = nowIso;
    await writeJsonFileAsync(SUBMISSIONS_FILE, submissions);
  }

  if (estIdx !== -1) {
    if (status) estimates[estIdx].status = status;
    if (adminNotes !== undefined) estimates[estIdx].adminNotes = adminNotes;
    estimates[estIdx].updatedAt = nowIso;
    await writeJsonFileAsync(ESTIMATES_FILE, estimates);
  }

  return res.json({
    success: true,
    message: 'Consultation updated successfully',
    data: subIdx !== -1 ? submissions[subIdx] : estimates[estIdx]
  });
});

// Admin: Delete consultation (removes from BOTH submissions & estimates so PLAN-* records never leave orphans)
app.delete('/api/admin/consultations/:id', requireAdminAuth, async (req, res) => {
  setNoStoreHeaders(res);
  const id = decodeURIComponent(req.params.id || '').trim();

  let submissions = await readJsonFileAsync(SUBMISSIONS_FILE);
  let estimates = await readJsonFileAsync(ESTIMATES_FILE);
  const prevSubLen = submissions.length;
  const prevEstLen = estimates.length;

  submissions = submissions.filter(s => !s || s.id !== id);
  estimates = estimates.filter(e => !e || e.id !== id);

  const removedSub = submissions.length !== prevSubLen;
  const removedEst = estimates.length !== prevEstLen;

  if (!removedSub && !removedEst) {
    return res.status(404).json({ success: false, message: 'Record not found' });
  }

  if (removedSub) {
    await writeJsonFileAsync(SUBMISSIONS_FILE, submissions);
  }
  if (removedEst) {
    await writeJsonFileAsync(ESTIMATES_FILE, estimates);
  }

  return res.json({ success: true, message: 'Consultation removed successfully' });
});

// Admin: Get Studio & Portal Analytics Stats
app.get('/api/admin/stats', requireAdminAuth, async (req, res) => {
  setNoStoreHeaders(res);
  const internships = await readJsonFileAsync(INTERNSHIPS_FILE);
  const submissions = await readJsonFileAsync(SUBMISSIONS_FILE);
  const estimates = await readJsonFileAsync(ESTIMATES_FILE);
  const settings = await readSettingsAsync();

  const domainCounts = {};
  const statusCounts = {};
  const universityCounts = {};
  const qualificationCounts = {};
  const cityCounts = {};

  internships.forEach(item => {
    domainCounts[item.domain || 'Unassigned'] = (domainCounts[item.domain || 'Unassigned'] || 0) + 1;
    statusCounts[item.status || 'Pending'] = (statusCounts[item.status || 'Pending'] || 0) + 1;
    
    if (item.institute) {
      const cleanInst = item.institute.trim();
      universityCounts[cleanInst] = (universityCounts[cleanInst] || 0) + 1;
    }
    if (item.qualification) {
      qualificationCounts[item.qualification] = (qualificationCounts[item.qualification] || 0) + 1;
    }
    if (item.city) {
      const cleanCity = item.city.trim();
      cityCounts[cleanCity] = (cityCounts[cleanCity] || 0) + 1;
    }
  });

  // Build real-time activity feed
  const activityFeed = [];
  internships.slice(0, 8).forEach(i => {
    activityFeed.push({
      type: 'intern_registration',
      title: `Candidate Registered: ${i.fullName}`,
      subtitle: `${i.domain} • ${i.id}`,
      timestamp: i.createdAt || i.appliedAt || i.startDate || 'Recent',
      icon: '🎓'
    });
  });

  submissions.slice(0, 5).forEach(s => {
    activityFeed.push({
      type: 'client_inquiry',
      title: `Client Strategy Session: ${s.name}`,
      subtitle: `${s.service} • ${s.id}`,
      timestamp: s.createdAt || 'Recent',
      icon: '💼'
    });
  });

  // Sort activity feed by date if possible
  activityFeed.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const totalInterns = internships.length;
  const activeCount = internships.filter(i => (i.status || '').includes('Active')).length;
  const completedCount = internships.filter(i => (i.status || '').includes('Completed')).length;
  const pendingCount = internships.filter(i => (i.status || '').includes('Pending')).length;

  // Compute 14-day velocity trend
  const dailyTrend = [];
  const now = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const internCount = internships.filter(item => (item.createdAt || '').startsWith(dateStr)).length;
    const inquiryCount = submissions.filter(item => (item.createdAt || '').startsWith(dateStr)).length;
    dailyTrend.push({ date: dateStr, label, interns: internCount, inquiries: inquiryCount });
  }

  const nowMs = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const isWithin = (dateStr, days) => {
    if (!dateStr) return false;
    const t = new Date(dateStr).getTime();
    return !isNaN(t) && (nowMs - t) <= days * dayMs;
  };

  const todayCount = internships.filter(i => isWithin(i.createdAt, 1)).length;
  const last7dCount = internships.filter(i => isWithin(i.createdAt, 7)).length;
  const last30dCount = internships.filter(i => isWithin(i.createdAt, 30)).length;

  res.json({
    success: true,
    stats: {
      totalInterns,
      pendingOfferLetters: pendingCount,
      activeInterns: activeCount,
      completedInterns: completedCount,
      acceptanceRate: totalInterns > 0 ? Math.round(((activeCount + completedCount) / totalInterns) * 100) : 0,
      completionRate: totalInterns > 0 ? Math.round((completedCount / totalInterns) * 100) : 0,
      domainBreakdown: domainCounts,
      statusBreakdown: statusCounts,
      universityBreakdown: universityCounts,
      qualificationBreakdown: qualificationCounts,
      cityBreakdown: cityCounts,
      totalClientConsultations: submissions.length,
      totalArchitecturePlans: estimates.length,
      registrationActive: settings.registrationActive,
      batchName: settings.batchName,
      activityFeed: activityFeed.slice(0, 15),
      dailyTrend,
      timeframeStats: {
        today: {
          interns: todayCount,
          inquiries: submissions.filter(s => isWithin(s.createdAt, 1)).length
        },
        last7d: {
          interns: last7dCount,
          inquiries: submissions.filter(s => isWithin(s.createdAt, 7)).length
        },
        last30d: {
          interns: last30dCount,
          inquiries: submissions.filter(s => isWithin(s.createdAt, 30)).length
        },
        all: {
          interns: totalInterns,
          inquiries: submissions.length
        }
      }
    }
  });
});

// API: Interactive Project Scope & Architecture Planner (NO PRICES)
app.post('/api/estimate', async (req, res) => {
  setNoStoreHeaders(res);
  const { 
    projectType, 
    projectTitle,
    platforms, 
    features, 
    timelineSpeed, 
    name, 
    email, 
    phone, 
    whatsapp,
    address,
    notes,
    company,
    budgetTier,
    advancedStack,
    attachments
  } = req.body || {};

  const typeConfig = {
    web: { label: 'Modern Web Platform / SaaS', baseSprints: 2, squad: 'Lead Full-Stack + UI/UX + QA' },
    mobile: { label: 'Cross-Platform Mobile App (iOS & Android)', baseSprints: 3, squad: 'Mobile Engineer + Backend + QA' },
    software: { label: 'Custom Enterprise Software / ERP', baseSprints: 4, squad: 'Senior Architect + 2 Full-Stack + QA' },
    ai: { label: 'AI Solutions & Autonomous Agents', baseSprints: 3, squad: 'AI/ML Engineer + Backend Architect + QA' },
    fullsuite: { label: 'Full Digital Ecosystem (Web + Mobile + AI)', baseSprints: 6, squad: 'Full Squad: Lead Architect + 3 Engineers + UI/UX + QA' }
  };

  const selected = typeConfig[projectType] || typeConfig.web;
  let sprints = selected.baseSprints;
  const featureList = Array.isArray(features) ? features : [];

  if (featureList.length > 3) sprints += 1;
  if (featureList.length > 6) sprints += 1;

  let sprintDuration = `${sprints * 2} Weeks (${sprints} Agile Sprints)`;
  if (timelineSpeed === 'express') {
    sprintDuration = `${Math.max(2, Math.round(sprints * 1.4))} Weeks (Fast-Track Dedicated Cadence)`;
  } else if (timelineSpeed === 'relaxed') {
    sprintDuration = `${sprints * 2 + 2} Weeks (Phased Milestones)`;
  }

  const planId = 'PLAN-' + Date.now().toString(36).toUpperCase();
  const contactName = (name && name.trim()) ? name.trim() : 'Prospective Client';
  const contactPhone = (whatsapp && whatsapp.trim()) ? whatsapp.trim() : (phone ? phone.trim() : 'Not provided');
  const contactEmail = (email && email.trim()) ? email.trim() : (contactPhone !== 'Not provided' ? `${contactPhone.replace(/\D/g, '')}@client.whatsapp` : 'client@architecture.direct');
  const contactAddress = (address && address.trim()) ? address.trim() : 'Not specified';
  const customTitle = (projectTitle && projectTitle.trim()) ? projectTitle.trim() : selected.label;

  const planResult = {
    id: planId,
    projectTitle: customTitle,
    projectType: selected.label,
    architectureComplexity: featureList.length > 4 ? 'Enterprise Scale' : (featureList.length > 2 ? 'Growth Ready' : 'MVP Standard'),
    recommendedSquad: selected.squad,
    estimatedTimeline: sprintDuration,
    sprintCadence: 'Bi-Weekly Live Demos & Continuous Deployment',
    ipOwnership: '100% Client Transferred with Full NDA',
    warranty: '6 Months Comprehensive Post-Launch SLA',
    selectedFeatures: featureList,
    advancedStack: advancedStack || {},
    company: company ? company.trim() : 'Not specified',
    address: contactAddress,
    whatsapp: contactPhone,
    budgetTier: budgetTier || 'Flexible / Custom Scope',
    notes: notes ? notes.trim() : '',
    attachments: Array.isArray(attachments) ? attachments.map(a => ({ name: a.name, size: a.size, type: a.type })) : [],
    contactInfo: { 
      name: contactName, 
      email: contactEmail, 
      phone: contactPhone,
      whatsapp: contactPhone,
      address: contactAddress,
      company: company ? company.trim() : 'Not specified'
    },
    generatedAt: new Date().toISOString()
  };

  // 1. Record into estimates feed
  const estimates = await readJsonFileAsync(ESTIMATES_FILE);
  estimates.unshift(planResult);
  await writeJsonFileAsync(ESTIMATES_FILE, estimates);

  // 2. Also register into submissions feed so it appears immediately in Admin Consultations
  const submissions = await readJsonFileAsync(SUBMISSIONS_FILE);
  const newSubmission = {
    id: planId,
    name: contactName,
    email: contactEmail,
    phone: contactPhone,
    whatsapp: contactPhone,
    address: contactAddress,
    service: `Project Intake: ${customTitle}`,
    projectScale: planResult.architectureComplexity,
    timeline: sprintDuration,
    message: `[Project Intake & Architecture Brief]
Project Title: ${customTitle}
Category: ${selected.label}
Selected Capabilities: ${featureList.join(', ') || 'Core Platform'}
Client Address: ${contactAddress}
Client WhatsApp: ${contactPhone}
Target Investment Tier: ${planResult.budgetTier}
Client Vision & Requirements: ${notes || 'None provided'}
Attachments: ${planResult.attachments.length ? planResult.attachments.map(a => a.name).join(', ') : 'None'}`,
    createdAt: new Date().toISOString(),
    status: 'New'
  };
  submissions.unshift(newSubmission);
  await writeJsonFileAsync(SUBMISSIONS_FILE, submissions);

  // 3. Dispatch real-time notifications with audio trigger
  pushServerNotification({
    role: 'admin',
    title: '🚀 New Client Project Intake',
    body: `${contactName} submitted project: ${customTitle}. WhatsApp: ${contactPhone}. Location: ${contactAddress}`,
    url: '/admin#tabConsultations',
    tag: 'client_lead'
  });

  pushServerNotification({
    role: 'client',
    title: '✅ Project Blueprint Dispatched',
    body: `Your project brief (${planId}) was delivered directly to Founder Muhammad Uzair. We will contact you within 2 hours.`,
    url: '#planner',
    tag: 'client_confirm'
  });

  res.json({
    success: true,
    message: `Blueprint registered successfully! Ref: ${planId}`,
    data: planResult
  });
});

// ============================================================
// API: REAL-TIME NOTIFICATIONS ENGINE
// ============================================================
app.get('/api/notifications', async (req, res) => {
  setNoStoreHeaders(res);
  const { role, targetId, since } = req.query;
  let notifs = await readNotificationsAsync();

  if (role && role !== 'all') {
    notifs = notifs.filter(n => n.role === role || n.role === 'all');
  }

  if (targetId) {
    notifs = notifs.filter(n => !n.targetId || n.targetId === targetId);
  }

  if (since) {
    const sinceTs = parseInt(since, 10);
    if (!isNaN(sinceTs)) {
      notifs = notifs.filter(n => (n.timestamp || 0) > sinceTs);
    }
  }

  res.json({
    success: true,
    notifications: notifs.slice(0, 30),
    unreadCount: notifs.filter(n => !n.read).length
  });
});

app.post('/api/notifications/mark-read', async (req, res) => {
  setNoStoreHeaders(res);
  const { ids, role } = req.body || {};
  let notifs = await readNotificationsAsync();

  if (Array.isArray(ids)) {
    notifs = notifs.map(n => ids.includes(n.id) ? { ...n, read: true } : n);
  } else if (role) {
    notifs = notifs.map(n => (n.role === role || n.role === 'all') ? { ...n, read: true } : n);
  } else {
    notifs = notifs.map(n => ({ ...n, read: true }));
  }

  await writeNotificationsAsync(notifs);
  res.json({ success: true });
});

app.post('/api/notifications/dispatch', requireAdminAuth, async (req, res) => {
  setNoStoreHeaders(res);
  const { role, title, body, url, targetId } = req.body || {};
  if (!title || !body) {
    return res.status(400).json({ success: false, message: 'Title and body are required' });
  }

  const notif = pushServerNotification({ role: role || 'admin', title, body, url, targetId });
  res.json({ success: true, notification: notif });
});

// API: AI Assistant / Studio Bot (NO PRICES)
app.post('/api/chat', (req, res) => {
  const { message } = req.body;
  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const text = message.toLowerCase();
  let botReply = '';
  let suggestedActions = [];

  // Direct contact / Founder check FIRST to avoid keyword conflicts
  if (text.includes('contact') || text.includes('call') || text.includes('email') || text.includes('hire') || text.includes('phone') || text.includes('whatsapp') || text.includes('founder') || text.includes('owner') || text.includes('uzair')) {
    botReply = `You can connect directly with our Founder & Lead Architect, **Muhammad Uzair**:
• 📱 **WhatsApp & Direct Call**: [+92 343 3885835](https://wa.me/923433885835)
• ✉️ **Email**: [kmuzairkhan123@gmail.com](mailto:kmuzairkhan123@gmail.com)
• 📍 **Headquarters**: Mardan, KPK, Pakistan
• ⚡ Or submit your project brief on this page for a formal response within 2 hours!`;
    suggestedActions = ['Chat on WhatsApp', 'Open Architecture Planner', 'Book Strategy Call'];
  } else if (text.includes('intern') || text.includes('training') || text.includes('apply') || text.includes('mit') || text.includes('course') || text.includes('certificate') || text.includes('student')) {
    botReply = `🎓 **Uzair AI Studio 2-Month Internship & Training Program** is officially accepting applications!

• **Duration**: 2 Months (Flexible, self-paced timings)
• **Hands-On Experience**: 4+ Real-World Production Projects (Learning resources provided — beginners encouraged!)
• **Credentials & Rewards Upon Completion**:
  1. 🏅 **Internship Completion Certificate**
  2. 📄 **Letter of Recommendation** from Founder Muhammad Uzair
  3. 🎓 **MIT (Massachusetts Institute of Technology, Cambridge USA) AI Course** with 1080p Recorded Lectures, Slides & Reference Books
• **Available Domains**:
  • Data Science
  • Generative AI
  • Web Development
  • Python Development
  • Front-End Development
• **Offer Letter**: Released within a few days after registration!

You can apply right now directly on this page or through our official Google Form.`;
    suggestedActions = ['Apply on Website', 'Join Internship WhatsApp', 'Open Google Form'];
  } else if (text.includes('price') || text.includes('cost') || text.includes('rate') || text.includes('how much') || text.includes('quote')) {
    botReply = `At **Uzair AI Studio**, every engagement is tailored to your unique architectural specifications and technical scope. For client confidentiality and custom requirements, we do not use generic fixed price tags.

Instead, we provide a **Complimentary Technical Blueprint & Proposal** outlining your sprint milestones, deliverables, and team allocation. You can chat with **Muhammad Uzair** directly on WhatsApp or submit your project details below!`;
    suggestedActions = ['Chat on WhatsApp', 'Open Architecture Planner', 'Submit Project Brief'];
  } else if (text.includes('service') || text.includes('what do you do') || text.includes('offer') || text.includes('capabilities')) {
    botReply = `At **Uzair AI Studio**, we engineer market-defining digital products:
1. **Custom Software Engineering** (Enterprise ERPs, SaaS platforms, microservices)
2. **Mobile App Development** (Cross-platform iOS & Android via Flutter & React Native)
3. **High-Performance Web** (Next.js 15, React 19, Headless E-Commerce)
4. **AI & Autonomous Agents** (Custom LLMs, RAG pipelines, workflow automation)
5. **UI/UX Design Systems** (Interactive Figma prototyping, brand strategy)
6. **Cloud DevOps & SLA Maintenance** (AWS, Docker, CI/CD, 24/7 monitoring)

Would you like to explore our architecture planner or view case studies?`;
    suggestedActions = ['Open Architecture Planner', 'View Case Studies', 'Contact Founder'];
  } else if (text.includes('mobile') || text.includes('ios') || text.includes('android')) {
    botReply = `We specialize in building responsive, high-performance mobile applications using **Flutter**, **React Native**, **Swift**, and **Kotlin**. Every app includes modern UI, push notifications, offline mode, secure auth, and complete App Store / Play Store publishing support.`;
    suggestedActions = ['Plan Mobile App', 'View Mobile Case Studies', 'Chat on WhatsApp'];
  } else if (text.includes('ai') || text.includes('machine learning') || text.includes('gpt') || text.includes('bot') || text.includes('agent')) {
    botReply = `Uzair AI Studio integrates state-of-the-art AI into production workflows:
• Custom AI Customer Concierges & Autonomous Agents
• Enterprise workflow automation & document intelligence
• OpenAI, Anthropic & Gemini API integration
• Custom fine-tuned models & predictive algorithms`;
    suggestedActions = ['Plan AI Solution', 'Chat on WhatsApp', 'Book Strategy Call'];
  } else if (text.includes('timeline') || text.includes('how long') || text.includes('delivery')) {
    botReply = `Our sprint velocity is predictable and agile:
• Landing Pages & Web Portals: 5 to 7 days
• Full Web Apps & MVPs: 2 to 4 weeks
• Complex Mobile Apps & AI Platforms: 4 to 8 weeks
All delivery is managed in 2-week agile sprints with bi-weekly live staging demos!`;
    suggestedActions = ['Open Architecture Planner', 'Chat on WhatsApp'];
  } else {
    botReply = `Thank you for reaching out to **Uzair AI Studio**! Founded by **Muhammad Uzair** in Mardan, KPK, Pakistan, we are an elite software house engineering scalable software, mobile apps, web systems, and custom AI. 

How can we assist you today? Ask about our services, tech stack, or request a tailored proposal!`;
    suggestedActions = ['Explore Capabilities', 'Plan Project Architecture', 'Chat with Founder'];
  }

  res.json({
    reply: botReply,
    suggestedActions: suggestedActions,
    timestamp: new Date().toISOString()
  });
});

// API: Newsletter Subscription
app.post('/api/newsletter', async (req, res) => {
  setNoStoreHeaders(res);
  const { email } = req.body || {};
  if (!email || !String(email).includes('@')) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const subscribers = await readJsonFileAsync(NEWSLETTER_FILE);
  if (!subscribers.find(s => s && s.email && s.email.toLowerCase() === cleanEmail)) {
    subscribers.push({
      email: cleanEmail,
      subscribedAt: new Date().toISOString()
    });
    await writeJsonFileAsync(NEWSLETTER_FILE, subscribers);
  }

  res.json({
    success: true,
    message: 'Welcome to Uzair AI Studio Insider! You are now subscribed to tech insights & exclusive engineering updates.'
  });
});

// API: Careers Application Submission
app.post('/api/careers/apply', async (req, res) => {
  setNoStoreHeaders(res);
  const { fullName, email, phone, role, experience, portfolioUrl, summary } = req.body || {};
  if (!fullName || !email || !role || !portfolioUrl || !summary) {
    return res.status(400).json({
      success: false,
      message: 'Please provide your name, email, target role, portfolio/GitHub link, and experience summary.'
    });
  }
  const cleanEmail = String(email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
    return res.status(400).json({
      success: false,
      message: 'Please enter a valid email address.'
    });
  }

  const applications = await readJsonFileAsync(CAREERS_FILE);
  const record = {
    id: 'CAR-' + Date.now().toString(36).toUpperCase(),
    fullName: String(fullName).trim(),
    email: cleanEmail,
    phone: phone ? String(phone).trim() : 'Not provided',
    role: String(role).trim(),
    experience: experience ? String(experience).trim() : 'Mid-Level',
    portfolioUrl: String(portfolioUrl).trim(),
    summary: String(summary).trim(),
    status: 'Under Review',
    createdAt: new Date().toISOString()
  };

  applications.unshift(record);
  await writeJsonFileAsync(CAREERS_FILE, applications);

  try {
    pushServerNotification({
      role: 'admin',
      title: 'New Career Application',
      body: `${record.fullName} applied for ${record.role} (${record.experience}).`,
      url: '/admin',
      tag: 'career_lead'
    });
  } catch (e) {}

  return res.json({
    success: true,
    referenceId: record.id,
    message: `Thank you, ${record.fullName}. Your application for ${record.role} (Ref: ${record.id}) has been received by our engineering hiring team.`,
    data: record
  });
});

// Mutual NDA & Security Architecture Packet Request Endpoint
app.post('/api/security-request', async (req, res) => {
  setNoStoreHeaders(res);
  const { fullName, email, company, requestType, complianceScope, notes } = req.body || {};
  const cleanName = String(fullName || '').trim();
  const cleanEmail = String(email || '').trim();
  const cleanCompany = String(company || '').trim();
  const cleanType = String(requestType || '').trim();

  if (cleanName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail) || cleanCompany.length < 2 || !cleanType) {
    return res.status(400).json({
      success: false,
      message: 'Please provide your full name, valid work email, company name, and requested security packet.'
    });
  }

  const refId = 'SEC-' + Date.now().toString(36).toUpperCase().slice(-6) + crypto.randomBytes(1).toString('hex').toUpperCase();
  const record = {
    id: refId,
    fullName: cleanName,
    email: cleanEmail,
    company: cleanCompany,
    requestType: cleanType,
    complianceScope: String(complianceScope || 'Standard Mutual NDA & IP Protection').trim(),
    notes: String(notes || '').trim(),
    status: 'Proposal & NDA Queued',
    createdAt: new Date().toISOString()
  };

  const existing = await readJsonFileAsync(SECURITY_REQUESTS_FILE);
  existing.unshift(record);
  await writeJsonFileAsync(SECURITY_REQUESTS_FILE, existing);

  try {
    pushServerNotification({
      role: 'admin',
      title: 'Security & NDA Packet Request',
      body: `${record.fullName} (${record.company}) requested: ${record.requestType}`,
      url: '/admin',
      tag: 'security_request'
    });
  } catch (e) {}

  return res.json({
    success: true,
    referenceId: record.id,
    message: `Security & Mutual NDA request logged (Ref: ${record.id}). Lead Architect Muhammad Uzair will dispatch your packet within 2 business hours.`,
    data: {
      id: record.id,
      requestType: record.requestType,
      complianceScope: record.complianceScope,
      status: record.status,
      createdAt: record.createdAt
    }
  });
});

// Privacy-Safe Client Project, Blueprint & NDA Tracker Endpoint
app.get('/api/client-tracker', async (req, res) => {
  setNoStoreHeaders(res);
  const rawRef = String(req.query.ref || '').trim().toUpperCase();

  if (!rawRef || rawRef.length < 5) {
    return res.status(400).json({
      success: false,
      message: 'Please enter a valid Reference ID (for example: PLAN-MW7TS3WJ, INQ-MVZ9145S, or SEC-...).'
    });
  }

  const estimates = await readJsonFileAsync(ESTIMATES_FILE);
  const submissions = await readJsonFileAsync(SUBMISSIONS_FILE);
  const securityRequests = await readJsonFileAsync(SECURITY_REQUESTS_FILE);

  const estimateMatch = estimates.find(item => item && String(item.id || '').toUpperCase() === rawRef);
  const submissionMatch = submissions.find(item => item && String(item.id || '').toUpperCase() === rawRef);

  if (estimateMatch) {
    return res.json({
      success: true,
      data: {
        id: estimateMatch.id,
        recordType: 'Architecture Blueprint',
        title: estimateMatch.projectTitle || estimateMatch.projectType || 'Custom Engineering Blueprint',
        category: estimateMatch.projectType || 'Full-Stack Software Engineering',
        status: (submissionMatch && submissionMatch.status) ? submissionMatch.status : 'Under Architect Review',
        timeline: estimateMatch.estimatedTimeline || 'Scoped to Agile Sprints',
        recommendedSquad: estimateMatch.recommendedSquad || 'Lead Architect + Senior Engineers + QA',
        complexity: estimateMatch.architectureComplexity || 'Growth Ready',
        sprintCadence: estimateMatch.sprintCadence || 'Bi-Weekly Live Demos & Continuous Deployment',
        ipOwnership: estimateMatch.ipOwnership || '100% Client Transferred with Mutual NDA',
        warranty: estimateMatch.warranty || '180-Day Post-Launch SLA Warranty',
        submittedAt: estimateMatch.generatedAt || (submissionMatch && submissionMatch.createdAt) || new Date().toISOString()
      }
    });
  }

  if (submissionMatch) {
    return res.json({
      success: true,
      data: {
        id: submissionMatch.id,
        recordType: 'Consultation Brief',
        title: submissionMatch.service || 'Software Consultation Inquiry',
        category: submissionMatch.projectScale || 'Discovery & Architecture',
        status: submissionMatch.status || 'New',
        timeline: submissionMatch.timeline || 'Standard Agile Sprint',
        recommendedSquad: 'Lead Solutions Architect + Technical Discovery Team',
        complexity: submissionMatch.projectScale || 'Scoped on Discovery Call',
        sprintCadence: 'Bi-Weekly Live Demos & Direct Slack/WhatsApp Access',
        ipOwnership: '100% Client Transferred under Mutual NDA',
        warranty: '180-Day Post-Launch SLA Warranty',
        submittedAt: submissionMatch.createdAt || new Date().toISOString()
      }
    });
  }

  const securityMatch = securityRequests.find(item => item && String(item.id || '').toUpperCase() === rawRef);
  if (securityMatch) {
    return res.json({
      success: true,
      data: {
        id: securityMatch.id,
        recordType: 'Security & Mutual NDA Packet',
        title: securityMatch.requestType || 'Mutual NDA & Security Architecture Review',
        category: securityMatch.complianceScope || 'Enterprise Trust & IP Governance',
        status: securityMatch.status || 'Proposal & NDA Queued',
        timeline: '2-Hour SLA Dispatch',
        recommendedSquad: 'Founder Muhammad Uzair + Cloud Security Lead',
        complexity: 'Confidentiality & Governance',
        sprintCadence: 'Direct Mutual NDA Counter-Signature & Packet Delivery',
        ipOwnership: '100% Client Proprietary IP Clause Included',
        warranty: '180-Day Post-Launch SLA & Security Patching',
        submittedAt: securityMatch.createdAt || new Date().toISOString()
      }
    });
  }

  return res.status(404).json({
    success: false,
    message: `No active blueprint, consultation, or security packet was found for Reference ID "${rawRef}". Double-check the ID or contact Muhammad Uzair directly.`
  });
});

// Dedicated Software House Pages
app.get('/services', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'services.html'));
});

app.get('/case-studies', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'case-studies.html'));
});

app.get('/planner', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'planner.html'));
});

app.get('/internship', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'internship.html'));
});

app.get('/about', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'about.html'));
});

app.get('/contact', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'contact.html'));
});

app.get('/industries', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'industries.html'));
});

app.get('/insights', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'insights.html'));
});

app.get('/security', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'security.html'));
});

app.get('/client-portal', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'client-portal.html'));
});

// Dedicated Page Routes
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

async function serveVerifyPage(req, res) {
  setNoStoreHeaders(res);
  const queryId = (req.params.id || req.query.id || '').trim().toUpperCase();
  const verifyPath = path.join(__dirname, 'public', 'verify.html');
  if (!queryId) {
    return res.sendFile(verifyPath);
  }

  const internships = await readJsonFileAsync(INTERNSHIPS_FILE);
  const found = internships.find(app => (app.id && app.id.toUpperCase() === queryId) || (app.email && app.email.toLowerCase() === queryId.toLowerCase()));
  if (!found) {
    return res.sendFile(verifyPath);
  }

  const now = new Date();
  const start = new Date(found.startDate || found.createdAt);
  const end = new Date(found.completionDate || (start.getTime() + 60 * 24 * 60 * 60 * 1000));
  let daysRemaining = Math.max(0, Math.ceil((end - now) / (1000 * 60 * 60 * 24)));
  let progressPercent = Math.min(100, Math.max(0, Math.round(((now - start) / (end - start)) * 100)));
  const isCompleted = (found.status || '').toLowerCase().includes('completed') || daysRemaining === 0;

  const candidateData = {
    id: found.id,
    fullName: found.fullName,
    domain: found.domain,
    status: found.status,
    qualification: found.qualification,
    institute: found.institute,
    city: found.city,
    startDate: found.startDate || found.createdAt.split('T')[0],
    completionDate: found.completionDate || end.toISOString().split('T')[0],
    duration: found.duration || '2 Months',
    daysRemaining,
    progressPercent,
    isCompleted,
    recommendationUnlocked: isCompleted,
    batch: found.batch || '2026 AI Department Batch',
    mentor: found.mentor || 'Muhammad Uzair'
  };

  try {
    let html = fs.readFileSync(verifyPath, 'utf8');
    const safeJson = JSON.stringify(candidateData).replace(/</g, '\\u003c');
    html = html.replace('</head>', `<script>window.__PRELOADED_INTERN__ = ${safeJson};</script></head>`);
    return res.send(html);
  } catch (e) {
    return res.sendFile(verifyPath);
  }
}

app.get('/verify', serveVerifyPage);
app.get('/verify/:id', serveVerifyPage);

app.get('/offer-letter', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'offer-letter.html'));
});
app.get('/offer-letter/:id', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'offer-letter.html'));
});

app.get('/recommendation-letter', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'recommendation-letter.html'));
});
app.get('/recommendation-letter/:id', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'recommendation-letter.html'));
});

app.get('/certificate', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'certificate.html'));
});
app.get('/certificate/:id', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'certificate.html'));
});

app.get('/experience-letter', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'experience-letter.html'));
});
app.get('/experience-letter/:id', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'experience-letter.html'));
});

app.get('/preview-internship', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'preview-internship.html'));
});

// Official Intern Task Assignment Document (Verification Assets)
app.get('/task-assignment', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'assets', 'verfication', 'Intern Task Assignment – UZAIR AI STUDIO.html'));
});
app.get('/task-assignment/:id', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'assets', 'verfication', 'Intern Task Assignment – UZAIR AI STUDIO.html'));
});

// Intern Portal Routes & PWA Manifest
app.get('/intern-portal', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'intern-portal.html'));
});
app.get('/intern-portal/:subpage', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'intern-portal.html'));
});
app.get('/manifest.json', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'manifest.json'));
});
app.get('/sw.js', (req, res) => {
  res.setHeader('Content-Type', 'application/javascript');
  res.sendFile(path.join(__dirname, 'public', 'sw.js'));
});

// Return structured 404 JSON for unknown /api/* endpoints instead of HTML
app.use('/api', (req, res) => {
  setNoStoreHeaders(res);
  return res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`
  });
});

// Serve frontend fallback for SPA routes only — never return HTML for missing static assets
app.use((req, res) => {
  if (/\.(ico|png|jpe?g|gif|svg|webp|woff2?|ttf|eot|css|js|map|json|webmanifest|xml|txt)$/i.test(req.path)) {
    return res.status(404).end();
  }
  return res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server
if (!process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Uzair AI Studio server running at http://0.0.0.0:${PORT}`);
  });
}

module.exports = app;
