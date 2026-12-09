const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createSignedAdminToken,
  verifySignedAdminToken,
  createSignedInternToken,
  verifySignedInternToken,
  verifyFirebaseIdToken
} = require('../lib/auth-tokens');
const { getFirestoreDatabaseId } = require('../lib/firebase-env');

const SECRET = 'test-secret-key-2026';

test('HMAC-SHA256 admin token round-trips and rejects tampering or legacy forged prefixes', () => {
  const now = 1765000000000;
  const token = createSignedAdminToken('KMUzairKhan123@gmail.com', SECRET, now);
  assert.ok(token.startsWith('UZ-ADM2.'));

  const verified = verifySignedAdminToken(token, SECRET, { nowMs: now + 1000 });
  assert.deepEqual(verified, {
    email: 'kmuzairkhan123@gmail.com',
    createdAt: now
  });

  // Tampered signature must fail
  const tampered = token.slice(0, -1) + (token.endsWith('A') ? 'B' : 'A');
  assert.equal(verifySignedAdminToken(tampered, SECRET, { nowMs: now + 1000 }), null);

  // Wrong secret must fail
  assert.equal(verifySignedAdminToken(token, 'other-secret', { nowMs: now + 1000 }), null);

  // Expired token (>24h) must fail
  assert.equal(verifySignedAdminToken(token, SECRET, { nowMs: now + 25 * 60 * 60 * 1000 }), null);

  // Legacy forged UZ-ADM- prefix must fail
  assert.equal(verifySignedAdminToken('UZ-ADM-forged-token', SECRET, { nowMs: now }), null);
});

test('HMAC-SHA256 intern token round-trips and rejects forged UAIS-INT-SES prefixes', () => {
  const now = 1765000000000;
  const token = createSignedInternToken('UAIS-INT-MNS44821', SECRET, now);
  assert.ok(token.startsWith('UAIS-INT-S2.'));

  const verified = verifySignedInternToken(token, SECRET, { nowMs: now + 5000 });
  assert.deepEqual(verified, {
    internId: 'UAIS-INT-MNS44821',
    createdAt: now
  });

  // Forged legacy session string must fail
  assert.equal(
    verifySignedInternToken('UAIS-INT-SES-UAIS-INT-MNS44821-1765000000-abcdef12', SECRET, { nowMs: now }),
    null
  );

  // Expired (>14d) must fail
  assert.equal(
    verifySignedInternToken(token, SECRET, { nowMs: now + 15 * 24 * 60 * 60 * 1000 }),
    null
  );
});

test('verifyFirebaseIdToken verifies via Admin SDK when available', async () => {
  const mockAdmin = {
    auth() {
      return {
        async verifyIdToken(tok) {
          assert.equal(tok, 'valid-jwt');
          return {
            uid: 'uid-admin-1',
            email: 'Admin@UzairAIStudio.tech',
            name: 'Muhammad Uzair',
            email_verified: true
          };
        }
      };
    }
  };

  const result = await verifyFirebaseIdToken('valid-jwt', { firebaseAdmin: mockAdmin });
  assert.deepEqual(result, {
    uid: 'uid-admin-1',
    email: 'admin@uzairaistudio.tech',
    name: 'Muhammad Uzair',
    emailVerified: true,
    provider: 'firebase-admin'
  });
});

test('verifyFirebaseIdToken falls back to Firebase Identity Toolkit accounts:lookup REST endpoint', async () => {
  let calledUrl = '';
  let calledBody = null;
  const mockFetch = async (url, init) => {
    calledUrl = url;
    calledBody = JSON.parse(init.body);
    return {
      ok: true,
      async json() {
        return {
          users: [
            {
              localId: 'uid-rest-99',
              email: 'intern@example.com',
              displayName: 'Test Intern',
              emailVerified: true
            }
          ]
        };
      }
    };
  };

  const result = await verifyFirebaseIdToken('eyJmock.jwt.token', {
    firebaseAdmin: null,
    apiKey: 'AIzaTestKey',
    fetchImpl: mockFetch
  });

  assert.match(calledUrl, /identitytoolkit\.googleapis\.com\/v1\/accounts:lookup\?key=AIzaTestKey/);
  assert.deepEqual(calledBody, { idToken: 'eyJmock.jwt.token' });
  assert.deepEqual(result, {
    uid: 'uid-rest-99',
    email: 'intern@example.com',
    name: 'Test Intern',
    emailVerified: true,
    provider: 'firebase-identity-toolkit'
  });
});

test('getFirestoreDatabaseId defaults to (default) and respects FIREBASE_DATABASE_ID', () => {
  assert.equal(getFirestoreDatabaseId({}), '(default)');
  assert.equal(getFirestoreDatabaseId({ FIREBASE_DATABASE_ID: 'uzair-prod-db' }), 'uzair-prod-db');
});
