const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  DEFAULT_PUBLIC_FIREBASE_CONFIG,
  getPublicFirebaseConfig,
  normalizePrivateKey,
  parseServiceAccountJson,
  resolveServiceAccountCredential
} = require('../lib/firebase-env');

test('getPublicFirebaseConfig falls back to uzair ai studio project defaults', () => {
  const cfg = getPublicFirebaseConfig({});
  assert.equal(cfg.projectId, 'muhammaduzair-portfolio');
  assert.equal(cfg.messagingSenderId, '1043771446882');
  assert.equal(cfg.appId, '1:1043771446882:web:ae8113ff264581879e633b');
  assert.equal(cfg.measurementId, 'G-F94Y7NWJJ5');
  assert.equal(cfg.authDomain, 'muhammaduzair-portfolio.firebaseapp.com');
  assert.equal(cfg.storageBucket, 'muhammaduzair-portfolio.firebasestorage.app');
  assert.equal(cfg.apiKey, DEFAULT_PUBLIC_FIREBASE_CONFIG.apiKey);
  assert.equal('private_key' in cfg, false);
  assert.equal('client_email' in cfg, false);
});

test('getPublicFirebaseConfig honors FIREBASE_* and NEXT_PUBLIC_FIREBASE_* env overrides without leaking private keys', () => {
  const cfg = getPublicFirebaseConfig({
    FIREBASE_PROJECT_ID: 'custom-proj',
    NEXT_PUBLIC_FIREBASE_API_KEY: 'custom-api-key',
    VITE_FIREBASE_APP_ID: '1:999:web:abc',
    FIREBASE_PRIVATE_KEY: '-----BEGIN PRIVATE KEY-----\nSECRET\n-----END PRIVATE KEY-----',
    FIREBASE_CLIENT_EMAIL: 'admin@custom-proj.iam.gserviceaccount.com'
  });

  assert.equal(cfg.projectId, 'custom-proj');
  assert.equal(cfg.apiKey, 'custom-api-key');
  assert.equal(cfg.appId, '1:999:web:abc');
  assert.deepEqual(Object.keys(cfg).sort(), [
    'apiKey',
    'appId',
    'authDomain',
    'measurementId',
    'messagingSenderId',
    'projectId',
    'storageBucket'
  ]);
});

test('normalizePrivateKey strips wrapping quotes and converts escaped newlines', () => {
  const raw = '"-----BEGIN PRIVATE KEY-----\\nLINE1\\nLINE2\\n-----END PRIVATE KEY-----\\n"';
  const normalized = normalizePrivateKey(raw);
  assert.equal(
    normalized,
    '-----BEGIN PRIVATE KEY-----\nLINE1\nLINE2\n-----END PRIVATE KEY-----\n'
  );
});

test('resolveServiceAccountCredential parses raw JSON and Base64 JSON in FIREBASE_SERVICE_ACCOUNT_JSON', () => {
  const sample = {
    type: 'service_account',
    project_id: 'muhammaduzair-portfolio',
    client_email: 'firebase-adminsdk@muhammaduzair-portfolio.iam.gserviceaccount.com',
    private_key: '-----BEGIN PRIVATE KEY-----\\nTESTKEY\\n-----END PRIVATE KEY-----\\n'
  };

  const fromRaw = resolveServiceAccountCredential({
    FIREBASE_SERVICE_ACCOUNT_JSON: JSON.stringify(sample)
  });
  assert.equal(fromRaw.found, true);
  assert.equal(fromRaw.error, null);
  assert.equal(fromRaw.source, 'env:FIREBASE_SERVICE_ACCOUNT_JSON');
  assert.equal(fromRaw.serviceAccount.client_email, sample.client_email);
  assert.ok(fromRaw.serviceAccount.private_key.includes('\nTESTKEY\n'));

  const encoded = Buffer.from(JSON.stringify(sample), 'utf8').toString('base64');
  const fromB64 = resolveServiceAccountCredential({
    FIREBASE_SERVICE_ACCOUNT_JSON: encoded
  });
  assert.equal(fromB64.found, true);
  assert.equal(fromB64.error, null);
  assert.equal(fromB64.serviceAccount.project_id, 'muhammaduzair-portfolio');
});

test('resolveServiceAccountCredential reports clean error for invalid FIREBASE_SERVICE_ACCOUNT_JSON', () => {
  const invalid = resolveServiceAccountCredential({
    FIREBASE_SERVICE_ACCOUNT_JSON: '{not-valid-json'
  });
  assert.equal(invalid.found, true);
  assert.equal(invalid.serviceAccount, null);
  assert.match(invalid.error, /could not be parsed/i);
});

test('resolveServiceAccountCredential resolves split Vercel FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY env vars', () => {
  const result = resolveServiceAccountCredential({
    FIREBASE_PROJECT_ID: 'muhammaduzair-portfolio',
    FIREBASE_CLIENT_EMAIL: 'svc@muhammaduzair-portfolio.iam.gserviceaccount.com',
    FIREBASE_PRIVATE_KEY: '"-----BEGIN PRIVATE KEY-----\\nABC\\n-----END PRIVATE KEY-----"'
  });
  assert.equal(result.found, true);
  assert.equal(result.error, null);
  assert.equal(result.source, 'env:FIREBASE_CLIENT_EMAIL+FIREBASE_PRIVATE_KEY');
  assert.equal(result.serviceAccount.project_id, 'muhammaduzair-portfolio');
  assert.equal(result.serviceAccount.client_email, 'svc@muhammaduzair-portfolio.iam.gserviceaccount.com');
  assert.equal(result.serviceAccount.private_key, '-----BEGIN PRIVATE KEY-----\nABC\n-----END PRIVATE KEY-----');
});

test('resolveServiceAccountCredential loads local serviceAccountKey.json file when present', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uzair-fb-test-'));
  const saFile = path.join(tmpDir, 'serviceAccountKey.json');
  try {
    fs.writeFileSync(
      saFile,
      JSON.stringify({
        type: 'service_account',
        project_id: 'muhammaduzair-portfolio',
        client_email: 'file-sa@muhammaduzair-portfolio.iam.gserviceaccount.com',
        private_key: '-----BEGIN PRIVATE KEY-----\\nFILEKEY\\n-----END PRIVATE KEY-----'
      })
    );

    const res = resolveServiceAccountCredential({}, { baseDir: tmpDir });
    assert.equal(res.found, true);
    assert.equal(res.error, null);
    assert.equal(res.source, saFile);
    assert.equal(res.serviceAccount.client_email, 'file-sa@muhammaduzair-portfolio.iam.gserviceaccount.com');
    assert.ok(res.serviceAccount.private_key.includes('\nFILEKEY\n'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('parseServiceAccountJson returns null on empty or incomplete objects', () => {
  assert.equal(parseServiceAccountJson(''), null);
  assert.equal(parseServiceAccountJson(JSON.stringify({ project_id: 'only-id' })), null);
});
