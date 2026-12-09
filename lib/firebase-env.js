/**
 * Pure Firebase Environment Configuration & Admin Credential Resolver
 * Supports .env.local, Vercel Environment Variables, Base64/JSON Service Accounts,
 * split Vercel Admin variables, and local serviceAccountKey.json files.
 */

const fs = require('fs');
const path = require('path');

const DEFAULT_PUBLIC_FIREBASE_CONFIG = Object.freeze({
  projectName: 'uzair ai studio',
  appNickname: 'uzair ai studio',
  apiKey: 'AIzaSyBPCRI9xumOWGe2smioiOCsowLZM0-XQ5M',
  authDomain: 'muhammaduzair-portfolio.firebaseapp.com',
  projectId: 'muhammaduzair-portfolio',
  storageBucket: 'muhammaduzair-portfolio.firebasestorage.app',
  messagingSenderId: '1043771446882',
  appId: '1:1043771446882:web:ae8113ff264581879e633b',
  measurementId: 'G-F94Y7NWJJ5'
});

function pickEnv(env, keys, fallback = '') {
  const source = env && typeof env === 'object' ? env : {};
  for (const key of keys) {
    const val = source[key];
    if (typeof val === 'string' && val.trim() !== '') {
      return val.trim();
    }
  }
  return fallback;
}

/**
 * Returns ONLY public Firebase Web App config safe to serve to browser clients.
 */
function getPublicFirebaseConfig(env = process.env) {
  return {
    apiKey: pickEnv(
      env,
      ['FIREBASE_API_KEY', 'NEXT_PUBLIC_FIREBASE_API_KEY', 'VITE_FIREBASE_API_KEY'],
      DEFAULT_PUBLIC_FIREBASE_CONFIG.apiKey
    ),
    authDomain: pickEnv(
      env,
      ['FIREBASE_AUTH_DOMAIN', 'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_AUTH_DOMAIN'],
      DEFAULT_PUBLIC_FIREBASE_CONFIG.authDomain
    ),
    projectId: pickEnv(
      env,
      ['FIREBASE_PROJECT_ID', 'NEXT_PUBLIC_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_PROJECT_ID'],
      DEFAULT_PUBLIC_FIREBASE_CONFIG.projectId
    ),
    storageBucket: pickEnv(
      env,
      ['FIREBASE_STORAGE_BUCKET', 'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET', 'VITE_FIREBASE_STORAGE_BUCKET'],
      DEFAULT_PUBLIC_FIREBASE_CONFIG.storageBucket
    ),
    messagingSenderId: pickEnv(
      env,
      ['FIREBASE_MESSAGING_SENDER_ID', 'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID', 'VITE_FIREBASE_MESSAGING_SENDER_ID', 'FIREBASE_PROJECT_NUMBER'],
      DEFAULT_PUBLIC_FIREBASE_CONFIG.messagingSenderId
    ),
    appId: pickEnv(
      env,
      ['FIREBASE_APP_ID', 'NEXT_PUBLIC_FIREBASE_APP_ID', 'VITE_FIREBASE_APP_ID'],
      DEFAULT_PUBLIC_FIREBASE_CONFIG.appId
    ),
    measurementId: pickEnv(
      env,
      ['FIREBASE_MEASUREMENT_ID', 'NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID', 'VITE_FIREBASE_MEASUREMENT_ID'],
      DEFAULT_PUBLIC_FIREBASE_CONFIG.measurementId
    )
  };
}

function getFirestoreDatabaseId(env = process.env) {
  return pickEnv(
    env,
    ['FIREBASE_DATABASE_ID', 'FIRESTORE_DATABASE_ID', 'NEXT_PUBLIC_FIREBASE_DATABASE_ID'],
    '(default)'
  );
}

function normalizePrivateKey(rawKey) {
  if (typeof rawKey !== 'string') return '';
  let key = rawKey.trim();
  if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\n/g, '\n');
}

function parseServiceAccountJson(rawValue) {
  if (typeof rawValue !== 'string' || !rawValue.trim()) return null;
  const trimmed = rawValue.trim();

  // Attempt 1: direct JSON string
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object' && parsed.client_email && parsed.private_key) {
      return {
        ...parsed,
        private_key: normalizePrivateKey(parsed.private_key)
      };
    }
  } catch (e) {}

  // Attempt 2: Base64-encoded JSON string (handy for single-line Vercel env vars)
  try {
    const decoded = Buffer.from(trimmed, 'base64').toString('utf8').trim();
    if (decoded.startsWith('{')) {
      const parsed = JSON.parse(decoded);
      if (parsed && typeof parsed === 'object' && parsed.client_email && parsed.private_key) {
        return {
          ...parsed,
          private_key: normalizePrivateKey(parsed.private_key)
        };
      }
    }
  } catch (e) {}

  return null;
}

/**
 * Resolves Firebase Admin SDK service account credentials from:
 * 1. FIREBASE_SERVICE_ACCOUNT_JSON (raw JSON or Base64 JSON)
 * 2. Split env vars (FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY)
 * 3. File path via FIREBASE_SERVICE_ACCOUNT_KEY or workspace serviceAccountKey.json
 */
function resolveServiceAccountCredential(env = process.env, options = {}) {
  const baseDir = options.baseDir || process.cwd();
  const sourceEnv = env && typeof env === 'object' ? env : {};

  // 1. Inline or Base64 JSON string
  const rawJson = pickEnv(sourceEnv, ['FIREBASE_SERVICE_ACCOUNT_JSON']);
  if (rawJson) {
    const parsed = parseServiceAccountJson(rawJson);
    if (parsed) {
      return {
        found: true,
        source: 'env:FIREBASE_SERVICE_ACCOUNT_JSON',
        serviceAccount: parsed,
        error: null
      };
    }
    return {
      found: true,
      source: 'env:FIREBASE_SERVICE_ACCOUNT_JSON',
      serviceAccount: null,
      error: 'FIREBASE_SERVICE_ACCOUNT_JSON is set but could not be parsed as valid Firebase service account JSON.'
    };
  }

  // 2. Individual Vercel-friendly Admin fields
  const clientEmail = pickEnv(sourceEnv, ['FIREBASE_CLIENT_EMAIL', 'FIREBASE_ADMIN_CLIENT_EMAIL']);
  const privateKey = normalizePrivateKey(pickEnv(sourceEnv, ['FIREBASE_PRIVATE_KEY', 'FIREBASE_ADMIN_PRIVATE_KEY']));
  if (clientEmail && privateKey) {
    const projectId = pickEnv(
      sourceEnv,
      ['FIREBASE_PROJECT_ID', 'NEXT_PUBLIC_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_PROJECT_ID'],
      DEFAULT_PUBLIC_FIREBASE_CONFIG.projectId
    );
    return {
      found: true,
      source: 'env:FIREBASE_CLIENT_EMAIL+FIREBASE_PRIVATE_KEY',
      serviceAccount: {
        type: 'service_account',
        project_id: projectId,
        client_email: clientEmail,
        private_key: privateKey
      },
      error: null
    };
  }

  // 3. Service account JSON file path
  const candidatePaths = [
    pickEnv(sourceEnv, ['FIREBASE_SERVICE_ACCOUNT_KEY', 'GOOGLE_APPLICATION_CREDENTIALS']),
    path.join(baseDir, 'serviceAccountKey.json'),
    path.join(baseDir, 'config', 'serviceAccountKey.json'),
    path.join(baseDir, 'firebase-service-account.json')
  ].filter(Boolean);

  for (const saPath of candidatePaths) {
    const resolvedPath = path.isAbsolute(saPath) ? saPath : path.resolve(baseDir, saPath);
    if (fs.existsSync(resolvedPath)) {
      try {
        const raw = fs.readFileSync(resolvedPath, 'utf8');
        const parsed = parseServiceAccountJson(raw);
        if (parsed) {
          return {
            found: true,
            source: resolvedPath,
            serviceAccount: parsed,
            error: null
          };
        }
        return {
          found: true,
          source: resolvedPath,
          serviceAccount: null,
          error: `Service account file at ${resolvedPath} is missing client_email or private_key.`
        };
      } catch (err) {
        return {
          found: true,
          source: resolvedPath,
          serviceAccount: null,
          error: err.message
        };
      }
    }
  }

  return {
    found: false,
    source: null,
    serviceAccount: null,
    error: null
  };
}

module.exports = {
  DEFAULT_PUBLIC_FIREBASE_CONFIG,
  getPublicFirebaseConfig,
  getFirestoreDatabaseId,
  normalizePrivateKey,
  parseServiceAccountJson,
  resolveServiceAccountCredential
};
