/**
 * Resilient Multi-Tier Storage Engine for Uzair AI Studio
 *
 * Ensures reliable persistence across local Node servers and serverless deployments
 * (such as Vercel @vercel/node):
 *   1. Remote Cloud Database (when configured/provisioned):
 *      - Vercel KV / Upstash Redis REST API (KV_REST_API_URL + KV_REST_API_TOKEN)
 *      - Firebase Admin SDK Firestore (when Service Account is configured)
 *      - Firebase Firestore REST API (automatic via FIREBASE_PROJECT_ID + FIREBASE_API_KEY)
 *   2. Primary disk path (DATA_DIR)
 *   3. Writable OS temporary directory fallback (os.tmpdir()/uzair-ai-studio-data)
 *   4. In-memory authoritative cache (with newest updatedAt timestamp wins)
 *
 * Unified Firestore schema shared identically between server and browser SDK:
 *   - Interns: collection "interns" (one document per intern ID, e.g. interns/UAIS-INT-...)
 *   - Settings: document "portal_config/settings"
 *   - Other collections: "portal_collections/{collectionName}"
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { DEFAULT_SETTINGS, normalizeSettings } = require('./settings-utils');
const { mergeRecordArraysById } = require('./intern-utils');

function parseTimestampMs(iso) {
  if (typeof iso !== 'string' || !iso.trim()) return 0;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : 0;
}

function safeReadJsonObject(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw || !raw.trim()) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const stat = fs.statSync(filePath);
    return {
      data: parsed,
      mtimeMs: stat ? stat.mtimeMs : 0
    };
  } catch (err) {
    return null;
  }
}

function safeWriteAtomic(filePath, serialized) {
  try {
    const dir = path.dirname(filePath);
    fs.mkdirSync(dir, { recursive: true });
    const tmpFile = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}.tmp`;
    try {
      fs.writeFileSync(tmpFile, serialized, 'utf8');
      fs.renameSync(tmpFile, filePath);
    } catch (renameErr) {
      try {
        if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
      } catch (cleanupErr) {}
      fs.writeFileSync(filePath, serialized, 'utf8');
    }
    return true;
  } catch (err) {
    return false;
  }
}

function pickNewestSettingsCandidate(candidates) {
  let best = null;
  let bestScore = -1;

  for (const candidate of candidates) {
    if (!candidate || !candidate.settings) continue;
    const updatedMs = parseTimestampMs(candidate.settings.updatedAt);
    const mtimeMs = Number.isFinite(candidate.mtimeMs) ? candidate.mtimeMs : 0;
    const priorityBoost = candidate.priority || 0;
    const score = updatedMs > 0 ? updatedMs : mtimeMs;

    if (
      !best ||
      score > bestScore ||
      (score === bestScore && priorityBoost > (best.priority || 0))
    ) {
      best = candidate;
      bestScore = score;
    }
  }

  return best ? best.settings : null;
}

/**
 * Strip sensitive plaintext password fields before writing to shared client-accessible
 * Firestore documents while preserving passwordHash only for server-side admin SDK if needed.
 */
function sanitizeRecordForFirestore(collectionName, record, { stripAuthSecrets = false } = {}) {
  if (!record || typeof record !== 'object') return record;
  const copy = JSON.parse(JSON.stringify(record));
  if (collectionName === 'internships' && stripAuthSecrets) {
    delete copy.password;
    delete copy.passwordHash;
  }
  return copy;
}

/**
 * Convert a plain JS value into Google Cloud Firestore REST v1 Value format.
 */
function toFirestoreValue(val) {
  if (val === null || val === undefined) {
    return { nullValue: null };
  }
  if (typeof val === 'boolean') {
    return { booleanValue: val };
  }
  if (typeof val === 'number') {
    if (Number.isInteger(val)) {
      return { integerValue: String(val) };
    }
    return { doubleValue: Number.isFinite(val) ? val : 0 };
  }
  if (typeof val === 'string') {
    return { stringValue: val };
  }
  if (Array.isArray(val)) {
    return {
      arrayValue: {
        values: val.map((item) => toFirestoreValue(item))
      }
    };
  }
  if (typeof val === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(val)) {
      if (v === undefined) continue;
      fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

/**
 * Convert a Google Cloud Firestore REST v1 Value object back into a plain JS value.
 */
function fromFirestoreValue(fv) {
  if (!fv || typeof fv !== 'object') return null;
  if ('nullValue' in fv) return null;
  if ('booleanValue' in fv) return Boolean(fv.booleanValue);
  if ('integerValue' in fv) return Number(fv.integerValue);
  if ('doubleValue' in fv) return Number(fv.doubleValue);
  if ('stringValue' in fv) return String(fv.stringValue);
  if ('timestampValue' in fv) return String(fv.timestampValue);
  if ('arrayValue' in fv) {
    const vals = fv.arrayValue && Array.isArray(fv.arrayValue.values) ? fv.arrayValue.values : [];
    return vals.map((item) => fromFirestoreValue(item));
  }
  if ('mapValue' in fv) {
    const out = {};
    const fields = fv.mapValue && fv.mapValue.fields ? fv.mapValue.fields : {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  }
  return null;
}

function toFirestoreDocumentFields(obj) {
  const fields = {};
  if (!obj || typeof obj !== 'object') return fields;
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    fields[k] = toFirestoreValue(v);
  }
  return fields;
}

function fromFirestoreDocument(docObj) {
  if (!docObj || typeof docObj !== 'object' || !docObj.fields) return null;
  const out = {};
  for (const [k, v] of Object.entries(docObj.fields)) {
    out[k] = fromFirestoreValue(v);
  }
  if (!out.id && typeof docObj.name === 'string') {
    const parts = docObj.name.split('/');
    out.id = parts[parts.length - 1];
  }
  return out;
}

function classifyFirestoreRestError(status, bodyText) {
  const msg = String(bodyText || '');
  if (status === 404 && /database .* does not exist/i.test(msg)) {
    return {
      code: 'FIRESTORE_NOT_PROVISIONED',
      message: 'Cloud Firestore database (default) has not been created yet in Firebase Console.'
    };
  }
  if (status === 403 || /PERMISSION_DENIED/i.test(msg)) {
    return {
      code: 'FIRESTORE_PERMISSION_DENIED',
      message: 'Firestore security rules blocked server REST access. Deploy firestore.rules or add FIREBASE_SERVICE_ACCOUNT_JSON.'
    };
  }
  if (status === 404) {
    return { code: 'NOT_FOUND', message: 'Document or collection not found.' };
  }
  return {
    code: `HTTP_${status}`,
    message: msg.slice(0, 200) || `Firestore REST returned HTTP ${status}`
  };
}

/**
 * Optional remote KV adapter (supports Vercel KV / Upstash Redis REST API via process.env)
 * Handles BOTH portal settings AND collection arrays (interns, consultations, estimates, notifications).
 */
function createRemoteKvAdapter(env = process.env, fetchImpl = globalThis.fetch) {
  const url = (env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
  const token = (env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  const settingsKey = 'uzair_ai_studio:portal_settings';

  if (!url || !token || typeof fetchImpl !== 'function') {
    return null;
  }

  const health = {
    adapter: 'kv-rest',
    healthy: null,
    lastErrorCode: null,
    lastErrorMessage: null,
    lastSuccessAt: null
  };

  async function kvGet(key) {
    try {
      const res = await fetchImpl(`${url}/get/${encodeURIComponent(key)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        health.healthy = false;
        health.lastErrorCode = `HTTP_${res.status}`;
        health.lastErrorMessage = `KV GET returned HTTP ${res.status}`;
        return null;
      }
      const body = await res.json();
      health.healthy = true;
      health.lastErrorCode = null;
      health.lastErrorMessage = null;
      health.lastSuccessAt = new Date().toISOString();
      if (!body || body.result == null) return null;
      return typeof body.result === 'string' ? JSON.parse(body.result) : body.result;
    } catch (err) {
      health.healthy = false;
      health.lastErrorCode = 'NETWORK_ERROR';
      health.lastErrorMessage = err.message;
      return null;
    }
  }

  async function kvSet(key, value) {
    try {
      const serialized = JSON.stringify(value);
      const res = await fetchImpl(`${url}/set/${encodeURIComponent(key)}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(serialized)
      });
      if (res.ok) {
        health.healthy = true;
        health.lastErrorCode = null;
        health.lastErrorMessage = null;
        health.lastSuccessAt = new Date().toISOString();
        return true;
      }
      health.healthy = false;
      health.lastErrorCode = `HTTP_${res.status}`;
      health.lastErrorMessage = `KV SET returned HTTP ${res.status}`;
      return false;
    } catch (err) {
      health.healthy = false;
      health.lastErrorCode = 'NETWORK_ERROR';
      health.lastErrorMessage = err.message;
      return false;
    }
  }

  return {
    name: 'kv-rest',
    getHealth: () => ({ ...health }),
    async probe() {
      await kvGet(settingsKey);
      return { ...health };
    },
    async read() {
      const parsed = await kvGet(settingsKey);
      return parsed && typeof parsed === 'object' ? normalizeSettings(parsed) : null;
    },
    async write(settings) {
      return kvSet(settingsKey, normalizeSettings(settings));
    },
    async readCollection(collectionName) {
      const parsed = await kvGet(`uzair_ai_studio:col:${collectionName}`);
      return Array.isArray(parsed) ? parsed : null;
    },
    async writeCollection(collectionName, records) {
      if (!Array.isArray(records)) return false;
      return kvSet(`uzair_ai_studio:col:${collectionName}`, records);
    },
    async upsertRecord(collectionName, record, fullCollection) {
      if (Array.isArray(fullCollection)) {
        return kvSet(`uzair_ai_studio:col:${collectionName}`, fullCollection);
      }
      const existing = (await this.readCollection(collectionName)) || [];
      const merged = mergeRecordArraysById(existing, [record]);
      return kvSet(`uzair_ai_studio:col:${collectionName}`, merged);
    },
    async deleteRecord(collectionName, recordId, fullCollection) {
      if (Array.isArray(fullCollection)) {
        return kvSet(`uzair_ai_studio:col:${collectionName}`, fullCollection);
      }
      const existing = (await this.readCollection(collectionName)) || [];
      const filtered = existing.filter((r) => String(r.id || '').toUpperCase() !== String(recordId || '').toUpperCase());
      return kvSet(`uzair_ai_studio:col:${collectionName}`, filtered);
    }
  };
}

/**
 * Firebase Admin SDK Firestore adapter (when Service Account credentials are configured).
 * Uses the UNIFIED schema:
 *   - internships -> collection "interns" (one document per intern ID)
 *     (also merges any legacy records from "portal_collections/internships" seamlessly)
 *   - settings -> document "portal_config/settings"
 *   - other collections -> document "portal_collections/{collectionName}"
 */
function createFirestoreAdapter(firebaseAdmin, options = {}) {
  if (!firebaseAdmin || typeof firebaseAdmin.firestore !== 'function') {
    return null;
  }

  const databaseId = (options.databaseId || '').trim();
  const health = {
    adapter: 'firestore-admin',
    healthy: null,
    lastErrorCode: null,
    lastErrorMessage: null,
    lastSuccessAt: null
  };

  function getDb() {
    if (databaseId && databaseId !== '(default)') {
      try {
        const { getFirestore } = require('firebase-admin/firestore');
        return getFirestore(firebaseAdmin.app(), databaseId);
      } catch (err) {}
    }
    return firebaseAdmin.firestore();
  }

  function markOk() {
    health.healthy = true;
    health.lastErrorCode = null;
    health.lastErrorMessage = null;
    health.lastSuccessAt = new Date().toISOString();
  }

  function markErr(err) {
    health.healthy = false;
    const msg = (err && err.message) ? String(err.message) : 'Firestore Admin error';
    health.lastErrorCode = /NOT_FOUND|does not exist/i.test(msg)
      ? 'FIRESTORE_NOT_PROVISIONED'
      : (err && err.code ? String(err.code) : 'FIRESTORE_ERROR');
    health.lastErrorMessage = msg;
  }

  return {
    name: 'firestore-admin',
    getHealth: () => ({ ...health }),
    async probe() {
      try {
        await getDb().collection('interns').limit(1).get();
        markOk();
      } catch (err) {
        markErr(err);
      }
      return { ...health };
    },
    async read() {
      try {
        const snap = await getDb().collection('portal_config').doc('settings').get();
        markOk();
        if (!snap || !snap.exists) return null;
        const data = snap.data();
        return data && typeof data === 'object' ? normalizeSettings(data) : null;
      } catch (err) {
        markErr(err);
        return null;
      }
    },
    async write(settings) {
      try {
        await getDb().collection('portal_config').doc('settings').set(
          normalizeSettings(settings),
          { merge: true }
        );
        markOk();
        return true;
      } catch (err) {
        markErr(err);
        return false;
      }
    },
    async readCollection(collectionName) {
      try {
        const db = getDb();
        if (collectionName === 'internships') {
          const [internsSnap, legacySnap] = await Promise.all([
            db.collection('interns').get(),
            db.collection('portal_collections').doc('internships').get().catch(() => null)
          ]);
          const primaryItems = [];
          if (internsSnap && typeof internsSnap.forEach === 'function') {
            internsSnap.forEach((docSnap) => {
              const d = docSnap.data();
              if (d && typeof d === 'object') {
                primaryItems.push({ id: docSnap.id, ...d });
              }
            });
          }
          const legacyItems = (legacySnap && legacySnap.exists && Array.isArray(legacySnap.data().items))
            ? legacySnap.data().items
            : [];
          markOk();
          if (primaryItems.length === 0 && legacyItems.length === 0) return [];
          return mergeRecordArraysById(legacyItems, primaryItems);
        }

        const snap = await db.collection('portal_collections').doc(collectionName).get();
        markOk();
        if (!snap || !snap.exists) return null;
        const data = snap.data();
        return data && Array.isArray(data.items) ? data.items : null;
      } catch (err) {
        markErr(err);
        return null;
      }
    },
    async writeCollection(collectionName, records) {
      if (!Array.isArray(records)) return false;
      try {
        const db = getDb();
        if (collectionName === 'internships') {
          const existingSnap = await db.collection('interns').get();
          const keepIds = new Set(records.filter((r) => r && r.id).map((r) => String(r.id)));
          const writes = records
            .filter((r) => r && r.id)
            .map((r) => db.collection('interns').doc(String(r.id)).set(
              sanitizeRecordForFirestore('internships', r, { stripAuthSecrets: false }),
              { merge: true }
            ));
          if (existingSnap && typeof existingSnap.forEach === 'function') {
            existingSnap.forEach((docSnap) => {
              if (!keepIds.has(docSnap.id)) {
                writes.push(db.collection('interns').doc(docSnap.id).delete());
              }
            });
          }
          await Promise.all(writes);
          markOk();
          return true;
        }

        await db.collection('portal_collections').doc(collectionName).set(
          { items: records, updatedAt: new Date().toISOString() },
          { merge: true }
        );
        markOk();
        return true;
      } catch (err) {
        markErr(err);
        return false;
      }
    },
    async upsertRecord(collectionName, record, fullCollection) {
      try {
        if (collectionName === 'internships' && record && record.id) {
          await getDb().collection('interns').doc(String(record.id)).set(
            sanitizeRecordForFirestore('internships', record, { stripAuthSecrets: false }),
            { merge: true }
          );
          markOk();
          return true;
        }
        if (Array.isArray(fullCollection)) {
          return this.writeCollection(collectionName, fullCollection);
        }
        return false;
      } catch (err) {
        markErr(err);
        return false;
      }
    },
    async deleteRecord(collectionName, recordId, fullCollection) {
      try {
        if (collectionName === 'internships' && recordId) {
          await getDb().collection('interns').doc(String(recordId)).delete();
          markOk();
          return true;
        }
        if (Array.isArray(fullCollection)) {
          return this.writeCollection(collectionName, fullCollection);
        }
        return false;
      } catch (err) {
        markErr(err);
        return false;
      }
    }
  };
}

/**
 * Automatic Firestore REST API adapter (uses FIREBASE_PROJECT_ID + FIREBASE_API_KEY).
 * Works on Vercel serverless deployments even WITHOUT a serviceAccountKey.json,
 * as soon as Cloud Firestore is created in Firebase Console for the project.
 * Uses the exact same unified schema ("interns/{id}" and "portal_config/settings")
 * as the browser Firebase SDK.
 */
function createFirestoreRestAdapter(config = {}, options = {}) {
  const projectId = (config.projectId || '').trim();
  const apiKey = (config.apiKey || '').trim();
  const databaseId = (options.databaseId || '(default)').trim() || '(default)';
  const fetchImpl = options.fetchImpl || globalThis.fetch;

  if (!projectId || !apiKey || typeof fetchImpl !== 'function') {
    return null;
  }

  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents`;

  const health = {
    adapter: 'firestore-rest',
    projectId,
    databaseId,
    healthy: null,
    lastErrorCode: null,
    lastErrorMessage: null,
    lastSuccessAt: null
  };

  function markOk() {
    health.healthy = true;
    health.lastErrorCode = null;
    health.lastErrorMessage = null;
    health.lastSuccessAt = new Date().toISOString();
  }

  function markErr(code, message) {
    health.healthy = false;
    health.lastErrorCode = code;
    health.lastErrorMessage = message;
  }

  async function restRequest(docPath, { method = 'GET', body = null, query = '' } = {}) {
    const sep = query ? `&${query}` : '';
    const url = `${baseUrl}/${docPath}?key=${encodeURIComponent(apiKey)}${sep}`;
    const opts = {
      method,
      headers: {}
    };
    if (body !== null) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    const res = await fetchImpl(url, opts);
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch (e) {}
    return { ok: res.ok, status: res.status, text, json };
  }

  return {
    name: 'firestore-rest',
    getHealth: () => ({ ...health }),
    async probe() {
      try {
        const r = await restRequest('interns', { query: 'pageSize=1' });
        if (r.ok) {
          markOk();
        } else {
          const err = classifyFirestoreRestError(r.status, r.text);
          if (err.code === 'NOT_FOUND') {
            markOk();
          } else {
            markErr(err.code, err.message);
          }
        }
      } catch (err) {
        markErr('NETWORK_ERROR', err.message);
      }
      return { ...health };
    },
    async read() {
      try {
        const r = await restRequest('portal_config/settings');
        if (r.ok && r.json) {
          markOk();
          const parsed = fromFirestoreDocument(r.json);
          return parsed ? normalizeSettings(parsed) : null;
        }
        const err = classifyFirestoreRestError(r.status, r.text);
        if (err.code === 'NOT_FOUND') {
          // Database exists, settings doc just hasn't been written yet
          markOk();
          return null;
        }
        markErr(err.code, err.message);
        return null;
      } catch (err) {
        markErr('NETWORK_ERROR', err.message);
        return null;
      }
    },
    async write(settings) {
      try {
        const normalized = normalizeSettings(settings);
        const r = await restRequest('portal_config/settings', {
          method: 'PATCH',
          body: { fields: toFirestoreDocumentFields(normalized) }
        });
        if (r.ok) {
          markOk();
          return true;
        }
        const err = classifyFirestoreRestError(r.status, r.text);
        markErr(err.code, err.message);
        return false;
      } catch (err) {
        markErr('NETWORK_ERROR', err.message);
        return false;
      }
    },
    async readCollection(collectionName) {
      try {
        if (collectionName === 'internships') {
          const allRecords = [];
          let pageToken = '';
          let pageCount = 0;
          do {
            const q = pageToken
              ? `pageSize=300&pageToken=${encodeURIComponent(pageToken)}`
              : 'pageSize=300';
            const r = await restRequest('interns', { query: q });
            if (r.ok && r.json) {
              markOk();
              const docs = Array.isArray(r.json.documents) ? r.json.documents : [];
              for (const docObj of docs) {
                const parsed = fromFirestoreDocument(docObj);
                if (parsed) allRecords.push(parsed);
              }
              pageToken = typeof r.json.nextPageToken === 'string' ? r.json.nextPageToken : '';
              pageCount += 1;
            } else {
              const err = classifyFirestoreRestError(r.status, r.text);
              if (err.code === 'NOT_FOUND') {
                markOk();
                return allRecords;
              }
              markErr(err.code, err.message);
              return allRecords.length > 0 ? allRecords : null;
            }
          } while (pageToken && pageCount < 20);
          return allRecords;
        }

        const r = await restRequest(`portal_collections/${encodeURIComponent(collectionName)}`);
        if (r.ok && r.json) {
          markOk();
          const parsed = fromFirestoreDocument(r.json);
          return parsed && Array.isArray(parsed.items) ? parsed.items : null;
        }
        const err = classifyFirestoreRestError(r.status, r.text);
        if (err.code === 'NOT_FOUND') {
          markOk();
          return null;
        }
        markErr(err.code, err.message);
        return null;
      } catch (err) {
        markErr('NETWORK_ERROR', err.message);
        return null;
      }
    },
    async writeCollection(collectionName, records) {
      if (!Array.isArray(records)) return false;
      try {
        if (collectionName === 'internships') {
          const existing = await this.readCollection('internships');
          if (existing === null && health.lastErrorCode === 'FIRESTORE_NOT_PROVISIONED') {
            return false;
          }
          const keepIds = new Set(records.filter((r) => r && r.id).map((r) => String(r.id)));
          const tasks = records
            .filter((r) => r && r.id)
            .map((r) => {
              const safeRec = sanitizeRecordForFirestore('internships', r, { stripAuthSecrets: true });
              return restRequest(`interns/${encodeURIComponent(String(r.id))}`, {
                method: 'PATCH',
                body: { fields: toFirestoreDocumentFields(safeRec) }
              });
            });
          if (Array.isArray(existing)) {
            for (const oldRec of existing) {
              if (oldRec && oldRec.id && !keepIds.has(String(oldRec.id))) {
                tasks.push(restRequest(`interns/${encodeURIComponent(String(oldRec.id))}`, {
                  method: 'DELETE'
                }));
              }
            }
          }
          const results = await Promise.all(tasks);
          const anyFailed = results.find((r) => !r.ok);
          if (anyFailed) {
            const err = classifyFirestoreRestError(anyFailed.status, anyFailed.text);
            markErr(err.code, err.message);
            return false;
          }
          markOk();
          return true;
        }

        const r = await restRequest(`portal_collections/${encodeURIComponent(collectionName)}`, {
          method: 'PATCH',
          body: {
            fields: toFirestoreDocumentFields({
              items: records,
              updatedAt: new Date().toISOString()
            })
          }
        });
        if (r.ok) {
          markOk();
          return true;
        }
        const err = classifyFirestoreRestError(r.status, r.text);
        markErr(err.code, err.message);
        return false;
      } catch (err) {
        markErr('NETWORK_ERROR', err.message);
        return false;
      }
    },
    async upsertRecord(collectionName, record, fullCollection) {
      try {
        if (collectionName === 'internships' && record && record.id) {
          const safeRec = sanitizeRecordForFirestore('internships', record, { stripAuthSecrets: true });
          const r = await restRequest(`interns/${encodeURIComponent(String(record.id))}`, {
            method: 'PATCH',
            body: { fields: toFirestoreDocumentFields(safeRec) }
          });
          if (r.ok) {
            markOk();
            return true;
          }
          const err = classifyFirestoreRestError(r.status, r.text);
          markErr(err.code, err.message);
          return false;
        }
        if (Array.isArray(fullCollection)) {
          return this.writeCollection(collectionName, fullCollection);
        }
        return false;
      } catch (err) {
        markErr('NETWORK_ERROR', err.message);
        return false;
      }
    },
    async deleteRecord(collectionName, recordId, fullCollection) {
      try {
        if (collectionName === 'internships' && recordId) {
          const r = await restRequest(`interns/${encodeURIComponent(String(recordId))}`, {
            method: 'DELETE'
          });
          if (r.ok || r.status === 404) {
            markOk();
            return true;
          }
          const err = classifyFirestoreRestError(r.status, r.text);
          markErr(err.code, err.message);
          return false;
        }
        if (Array.isArray(fullCollection)) {
          return this.writeCollection(collectionName, fullCollection);
        }
        return false;
      } catch (err) {
        markErr('NETWORK_ERROR', err.message);
        return false;
      }
    }
  };
}

function createSettingsStore(options = {}) {
  const primaryFile = options.primaryFile;
  const fallbackDir = options.fallbackDir || path.join(os.tmpdir(), 'uzair-ai-studio-data');
  const fallbackFile = options.fallbackFile || path.join(fallbackDir, 'settings.json');
  const remoteAdapter = options.remoteAdapter || null;

  let memorySettings = null;
  let memoryUpdatedAtMs = 0;

  function readLocalOnly() {
    const candidates = [];

    if (memorySettings) {
      candidates.push({
        settings: normalizeSettings(memorySettings),
        mtimeMs: memoryUpdatedAtMs,
        priority: 3
      });
    }

    const fallbackEntry = safeReadJsonObject(fallbackFile);
    if (fallbackEntry) {
      candidates.push({
        settings: normalizeSettings(fallbackEntry.data),
        mtimeMs: fallbackEntry.mtimeMs,
        priority: 2
      });
    }

    if (primaryFile) {
      const primaryEntry = safeReadJsonObject(primaryFile);
      if (primaryEntry) {
        candidates.push({
          settings: normalizeSettings(primaryEntry.data),
          mtimeMs: primaryEntry.mtimeMs,
          priority: 1
        });
      }
    }

    return pickNewestSettingsCandidate(candidates);
  }

  function readSync() {
    const chosen = readLocalOnly();
    if (chosen) {
      memorySettings = chosen;
      memoryUpdatedAtMs = parseTimestampMs(chosen.updatedAt);
      return { ...chosen };
    }

    const seeded = normalizeSettings({ ...DEFAULT_SETTINGS });
    memorySettings = seeded;
    memoryUpdatedAtMs = 0;
    return { ...seeded };
  }

  async function readAsync() {
    const localBest = readLocalOnly();
    let remoteSettings = null;

    if (remoteAdapter) {
      try {
        remoteSettings = await remoteAdapter.read();
      } catch (err) {
        remoteSettings = null;
      }
    }

    const candidates = [];
    if (localBest) {
      candidates.push({
        settings: localBest,
        mtimeMs: parseTimestampMs(localBest.updatedAt),
        priority: 1
      });
    }
    if (remoteSettings) {
      candidates.push({
        settings: remoteSettings,
        mtimeMs: parseTimestampMs(remoteSettings.updatedAt),
        priority: 2
      });
    }

    const chosen = pickNewestSettingsCandidate(candidates);
    if (chosen) {
      memorySettings = chosen;
      memoryUpdatedAtMs = parseTimestampMs(chosen.updatedAt);
      return { ...chosen };
    }

    return readSync();
  }

  function writeSync(data) {
    const normalized = normalizeSettings(data);
    if (!normalized.updatedAt) {
      normalized.updatedAt = new Date().toISOString();
    }
    const serialized = JSON.stringify(normalized, null, 2);

    let savedPrimary = false;
    let savedFallback = false;

    if (primaryFile) {
      savedPrimary = safeWriteAtomic(primaryFile, serialized);
    }

    if (!savedPrimary || fs.existsSync(fallbackFile)) {
      savedFallback = safeWriteAtomic(fallbackFile, serialized);
    }

    memorySettings = normalized;
    memoryUpdatedAtMs = parseTimestampMs(normalized.updatedAt) || Date.now();

    const storageMode = savedPrimary
      ? 'primary-disk'
      : savedFallback
        ? 'runtime-tmp'
        : 'memory';

    return {
      saved: true,
      savedPrimary,
      savedFallback,
      storageMode,
      settings: { ...normalized }
    };
  }

  async function writeAsync(data) {
    const localResult = writeSync(data);
    let savedRemote = false;

    if (remoteAdapter) {
      try {
        savedRemote = await remoteAdapter.write(localResult.settings);
      } catch (err) {
        savedRemote = false;
      }
    }

    const storageMode = savedRemote
      ? `${remoteAdapter.name}+${localResult.storageMode}`
      : localResult.storageMode;

    return {
      ...localResult,
      savedRemote,
      storageMode
    };
  }

  return {
    readSync,
    readAsync,
    writeSync,
    writeAsync,
    getPaths: () => ({ primaryFile, fallbackFile })
  };
}

function createJsonFileStore(options = {}) {
  const fallbackDir = options.fallbackDir || path.join(os.tmpdir(), 'uzair-ai-studio-data');
  const remoteAdapter = options.remoteAdapter || null;
  const memoryCache = new Map();

  function getFallbackPath(primaryFilePath) {
    return path.join(fallbackDir, path.basename(primaryFilePath));
  }

  function getCollectionName(primaryFilePath) {
    return path.basename(primaryFilePath, '.json').replace(/[^a-zA-Z0-9_-]/g, '_');
  }

  function readArray(primaryFilePath) {
    const fallbackPath = getFallbackPath(primaryFilePath);

    let primaryData = null;
    let primaryMtime = 0;
    try {
      if (fs.existsSync(primaryFilePath)) {
        const raw = fs.readFileSync(primaryFilePath, 'utf8');
        primaryData = JSON.parse(raw || '[]');
        primaryMtime = fs.statSync(primaryFilePath).mtimeMs;
      }
    } catch (err) {}

    let fallbackData = null;
    let fallbackMtime = 0;
    try {
      if (fs.existsSync(fallbackPath)) {
        const raw = fs.readFileSync(fallbackPath, 'utf8');
        fallbackData = JSON.parse(raw || '[]');
        fallbackMtime = fs.statSync(fallbackPath).mtimeMs;
      }
    } catch (err) {}

    const cached = memoryCache.get(primaryFilePath);
    if (cached && cached.mtimeMs >= Math.max(primaryMtime, fallbackMtime)) {
      return JSON.parse(JSON.stringify(cached.data));
    }

    if (fallbackData !== null && fallbackMtime >= primaryMtime) {
      memoryCache.set(primaryFilePath, { data: fallbackData, mtimeMs: fallbackMtime });
      return JSON.parse(JSON.stringify(fallbackData));
    }

    if (primaryData !== null) {
      memoryCache.set(primaryFilePath, { data: primaryData, mtimeMs: primaryMtime });
      return JSON.parse(JSON.stringify(primaryData));
    }

    return [];
  }

  async function readArrayAsync(primaryFilePath) {
    const localData = readArray(primaryFilePath);
    if (!remoteAdapter || typeof remoteAdapter.readCollection !== 'function') {
      return localData;
    }

    const colName = getCollectionName(primaryFilePath);
    try {
      const remoteData = await remoteAdapter.readCollection(colName);
      if (Array.isArray(remoteData)) {
        const chosen = remoteData.length > 0
          ? remoteData
          : (localData.length > 0 ? localData : []);
        const merged = remoteData.length > 0 && localData.length > 0
          ? mergeRecordArraysById(localData, remoteData)
          : chosen;
        memoryCache.set(primaryFilePath, {
          data: JSON.parse(JSON.stringify(merged)),
          mtimeMs: Date.now()
        });
        return merged;
      }
    } catch (err) {}

    return localData;
  }

  function writeArray(primaryFilePath, data) {
    const serialized = JSON.stringify(data, null, 2);
    const fallbackPath = getFallbackPath(primaryFilePath);

    const savedPrimary = safeWriteAtomic(primaryFilePath, serialized);
    let savedFallback = false;
    if (!savedPrimary || fs.existsSync(fallbackPath)) {
      savedFallback = safeWriteAtomic(fallbackPath, serialized);
    }

    memoryCache.set(primaryFilePath, {
      data: JSON.parse(serialized),
      mtimeMs: Date.now()
    });

    return savedPrimary || savedFallback || true;
  }

  async function writeArrayAsync(primaryFilePath, data) {
    const localSaved = writeArray(primaryFilePath, data);
    let remoteSaved = false;
    if (remoteAdapter && typeof remoteAdapter.writeCollection === 'function') {
      const colName = getCollectionName(primaryFilePath);
      try {
        remoteSaved = Boolean(await remoteAdapter.writeCollection(colName, data));
      } catch (err) {
        remoteSaved = false;
      }
    }
    return localSaved || remoteSaved;
  }

  async function upsertRecordAsync(primaryFilePath, record, fullCollection) {
    const localSaved = Array.isArray(fullCollection) ? writeArray(primaryFilePath, fullCollection) : true;
    let remoteSaved = false;
    if (remoteAdapter) {
      const colName = getCollectionName(primaryFilePath);
      try {
        if (typeof remoteAdapter.upsertRecord === 'function') {
          remoteSaved = Boolean(await remoteAdapter.upsertRecord(colName, record, fullCollection));
        } else if (typeof remoteAdapter.writeCollection === 'function' && Array.isArray(fullCollection)) {
          remoteSaved = Boolean(await remoteAdapter.writeCollection(colName, fullCollection));
        }
      } catch (err) {
        remoteSaved = false;
      }
    }
    return { localSaved, remoteSaved };
  }

  async function deleteRecordAsync(primaryFilePath, recordId, fullCollection) {
    const localSaved = Array.isArray(fullCollection) ? writeArray(primaryFilePath, fullCollection) : true;
    let remoteSaved = false;
    if (remoteAdapter) {
      const colName = getCollectionName(primaryFilePath);
      try {
        if (typeof remoteAdapter.deleteRecord === 'function') {
          remoteSaved = Boolean(await remoteAdapter.deleteRecord(colName, recordId, fullCollection));
        } else if (typeof remoteAdapter.writeCollection === 'function' && Array.isArray(fullCollection)) {
          remoteSaved = Boolean(await remoteAdapter.writeCollection(colName, fullCollection));
        }
      } catch (err) {
        remoteSaved = false;
      }
    }
    return { localSaved, remoteSaved };
  }

  async function probeRemote() {
    if (!remoteAdapter) return null;
    if (typeof remoteAdapter.probe === 'function') {
      return remoteAdapter.probe();
    }
    if (typeof remoteAdapter.readCollection === 'function') {
      await remoteAdapter.readCollection('internships');
    }
    return typeof remoteAdapter.getHealth === 'function' ? remoteAdapter.getHealth() : null;
  }

  return {
    readArray,
    readArrayAsync,
    writeArray,
    writeArrayAsync,
    upsertRecordAsync,
    deleteRecordAsync,
    probeRemote,
    getRemoteHealth: () => (remoteAdapter && typeof remoteAdapter.getHealth === 'function' ? remoteAdapter.getHealth() : null)
  };
}

module.exports = {
  createSettingsStore,
  createJsonFileStore,
  createRemoteKvAdapter,
  createFirestoreAdapter,
  createFirestoreRestAdapter,
  toFirestoreValue,
  fromFirestoreValue,
  toFirestoreDocumentFields,
  fromFirestoreDocument,
  pickNewestSettingsCandidate,
  parseTimestampMs
};
