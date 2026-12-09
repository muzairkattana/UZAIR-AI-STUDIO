/**
 * Pure Cryptographic Stateless Token Engine & Firebase REST ID Token Verifier
 * - Uses HMAC-SHA256 + timing-safe comparison (serverless / Vercel compatible)
 * - Verifies Firebase Auth ID tokens via Admin SDK OR Google Identity Toolkit accounts:lookup
 * - Supports both Admin tokens (UZ-ADM-...) and Intern tokens (UAIS-INT-S2....)
 */

const crypto = require('crypto');

const DEFAULT_ADMIN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const DEFAULT_INTERN_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

function toBase64Url(input) {
  return Buffer.from(input, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(input) {
  let str = String(input || '').replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4 !== 0) str += '=';
  return Buffer.from(str, 'base64').toString('utf8');
}

function hmacSignature(secret, payload) {
  return crypto
    .createHmac('sha256', String(secret))
    .update(String(payload))
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function safeEqualString(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function createSignedAdminToken(email, secret, nowMs = Date.now()) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const payload = toBase64Url(JSON.stringify({ email: cleanEmail, iat: nowMs }));
  const sig = hmacSignature(secret, `admin:${payload}`);
  return `UZ-ADM2.${payload}.${sig}`;
}

function verifySignedAdminToken(token, secret, { nowMs = Date.now(), ttlMs = DEFAULT_ADMIN_TTL_MS } = {}) {
  if (typeof token !== 'string' || !token.startsWith('UZ-ADM2.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = hmacSignature(secret, `admin:${payload}`);
  if (!safeEqualString(sig, expectedSig)) return null;

  try {
    const data = JSON.parse(fromBase64Url(payload));
    if (!data || !data.email || !data.iat) return null;
    if (nowMs - Number(data.iat) > ttlMs || nowMs - Number(data.iat) < -60000) return null;
    return {
      email: String(data.email).toLowerCase(),
      createdAt: Number(data.iat)
    };
  } catch (e) {
    return null;
  }
}

function createSignedInternToken(internId, secret, nowMs = Date.now()) {
  const cleanId = String(internId || '').trim();
  const payload = toBase64Url(JSON.stringify({ id: cleanId, iat: nowMs }));
  const sig = hmacSignature(secret, `intern:${payload}`);
  return `UAIS-INT-S2.${payload}.${sig}`;
}

function verifySignedInternToken(token, secret, { nowMs = Date.now(), ttlMs = DEFAULT_INTERN_TTL_MS } = {}) {
  if (typeof token !== 'string' || !token.startsWith('UAIS-INT-S2.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = hmacSignature(secret, `intern:${payload}`);
  if (!safeEqualString(sig, expectedSig)) return null;

  try {
    const data = JSON.parse(fromBase64Url(payload));
    if (!data || !data.id || !data.iat) return null;
    if (nowMs - Number(data.iat) > ttlMs || nowMs - Number(data.iat) < -60000) return null;
    return {
      internId: String(data.id),
      createdAt: Number(data.iat)
    };
  } catch (e) {
    return null;
  }
}

/**
 * Verifies a Firebase Auth ID token using:
 * 1. Firebase Admin SDK (if initialized)
 * 2. Official Firebase Identity Toolkit REST API (accounts:lookup)
 */
async function verifyFirebaseIdToken(idToken, { firebaseAdmin = null, apiKey = '', fetchImpl = globalThis.fetch } = {}) {
  if (typeof idToken !== 'string' || !idToken.trim()) return null;
  const cleanToken = idToken.trim();

  if (firebaseAdmin && typeof firebaseAdmin.auth === 'function') {
    try {
      const decoded = await firebaseAdmin.auth().verifyIdToken(cleanToken);
      if (decoded && decoded.uid) {
        return {
          uid: decoded.uid,
          email: decoded.email ? String(decoded.email).toLowerCase() : '',
          name: decoded.name || (decoded.email ? decoded.email.split('@')[0] : 'User'),
          emailVerified: Boolean(decoded.email_verified),
          provider: 'firebase-admin'
        };
      }
    } catch (err) {
      // Fall through to REST lookup only if Admin SDK wasn't matching project
    }
  }

  if (apiKey && typeof fetchImpl === 'function') {
    try {
      const res = await fetchImpl(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: cleanToken })
        }
      );
      if (res.ok) {
        const data = await res.json();
        const user = data && Array.isArray(data.users) ? data.users[0] : null;
        if (user && user.localId) {
          return {
            uid: user.localId,
            email: user.email ? String(user.email).toLowerCase() : '',
            name: user.displayName || (user.email ? user.email.split('@')[0] : 'User'),
            emailVerified: Boolean(user.emailVerified),
            provider: 'firebase-identity-toolkit'
          };
        }
      }
    } catch (err) {}
  }

  return null;
}

module.exports = {
  createSignedAdminToken,
  verifySignedAdminToken,
  createSignedInternToken,
  verifySignedInternToken,
  verifyFirebaseIdToken
};
