/**
 * Resilient Multi-Tier Storage Engine for Uzair AI Studio
 *
 * Prevents settings & data save failures on read-only / serverless deployments
 * (such as Vercel @vercel/node or restricted container filesystems):
 *   1. Primary disk path (DATA_DIR)
 *   2. Writable OS temporary directory fallback (os.tmpdir()/uzair-ai-studio-data)
 *   3. In-memory authoritative cache (with newest updatedAt timestamp wins)
 *   4. Optional remote KV / Firestore sync when configured via environment or Admin SDK
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { DEFAULT_SETTINGS, normalizeSettings } = require('./settings-utils');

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

const { mergeRecordArraysById } = require('./intern-utils');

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

  async function kvGet(key) {
    try {
      const res = await fetchImpl(`${url}/get/${encodeURIComponent(key)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) return null;
      const body = await res.json();
      if (!body || body.result == null) return null;
      return typeof body.result === 'string' ? JSON.parse(body.result) : body.result;
    } catch (err) {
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
      return res.ok;
    } catch (err) {
      return false;
    }
  }

  return {
    name: 'kv-rest',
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
    }
  };
}

/**
 * Optional Firebase Admin Firestore adapter (used when Firebase Admin SDK is initialized)
 * Handles BOTH portal settings AND collection arrays.
 */
function createFirestoreAdapter(firebaseAdmin, options = {}) {
  if (!firebaseAdmin || typeof firebaseAdmin.firestore !== 'function') {
    return null;
  }

  const databaseId = (options.databaseId || '').trim();
  function getDb() {
    if (databaseId && databaseId !== '(default)') {
      try {
        const { getFirestore } = require('firebase-admin/firestore');
        return getFirestore(firebaseAdmin.app(), databaseId);
      } catch (err) {}
    }
    return firebaseAdmin.firestore();
  }

  return {
    name: 'firestore-admin',
    async read() {
      try {
        const snap = await getDb().collection('portal_config').doc('settings').get();
        if (!snap || !snap.exists) return null;
        const data = snap.data();
        return data && typeof data === 'object' ? normalizeSettings(data) : null;
      } catch (err) {
        return null;
      }
    },
    async write(settings) {
      try {
        await getDb().collection('portal_config').doc('settings').set(
          normalizeSettings(settings),
          { merge: true }
        );
        return true;
      } catch (err) {
        return false;
      }
    },
    async readCollection(collectionName) {
      try {
        const snap = await getDb().collection('portal_collections').doc(collectionName).get();
        if (!snap || !snap.exists) return null;
        const data = snap.data();
        return data && Array.isArray(data.items) ? data.items : null;
      } catch (err) {
        return null;
      }
    },
    async writeCollection(collectionName, records) {
      if (!Array.isArray(records)) return false;
      try {
        await getDb().collection('portal_collections').doc(collectionName).set(
          { items: records, updatedAt: new Date().toISOString() },
          { merge: true }
        );
        return true;
      } catch (err) {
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

    // Always mirror to runtime fallback if primary write failed (e.g. read-only Vercel/Cloud Run bundle),
    // or keep fallback synchronized if a fallback file already exists so reads never see stale fallback data.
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
        // Remote store is authoritative across serverless instances;
        // if remote has never been seeded yet (empty) and local bundled seed exists, keep local.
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
    if (remoteAdapter && typeof remoteAdapter.writeCollection === 'function') {
      const colName = getCollectionName(primaryFilePath);
      try {
        await remoteAdapter.writeCollection(colName, data);
      } catch (err) {}
    }
    return localSaved;
  }

  return {
    readArray,
    readArrayAsync,
    writeArray,
    writeArrayAsync
  };
}

module.exports = {
  createSettingsStore,
  createJsonFileStore,
  createRemoteKvAdapter,
  createFirestoreAdapter,
  pickNewestSettingsCandidate,
  parseTimestampMs
};
