const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  createSettingsStore,
  createJsonFileStore,
  createFirestoreRestAdapter,
  toFirestoreValue,
  fromFirestoreValue,
  pickNewestSettingsCandidate
} = require('../lib/storage-engine.js');
const { mergeSettingsUpdate } = require('../lib/settings-utils.js');

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('createSettingsStore writes and persists registrationActive=false to primary disk', async () => {
  const dir = makeTempDir('uzair-settings-primary-');
  const primaryFile = path.join(dir, 'settings.json');
  const fallbackDir = path.join(dir, 'fallback');

  const store = createSettingsStore({ primaryFile, fallbackDir });
  const initial = store.readSync();
  assert.equal(initial.registrationActive, true);

  const closed = mergeSettingsUpdate(
    initial,
    { registrationActive: false, closedMessage: 'Batch 2026 is full. Existing interns can log in.' },
    '2026-12-07T12:15:00.000Z'
  );

  const result = await store.writeAsync(closed);
  assert.equal(result.saved, true);
  assert.equal(result.savedPrimary, true);
  assert.equal(result.storageMode, 'primary-disk');
  assert.equal(result.settings.registrationActive, false);

  // Fresh store instance reading from disk confirms persistence
  const store2 = createSettingsStore({ primaryFile, fallbackDir });
  const reloaded = store2.readSync();
  assert.equal(reloaded.registrationActive, false);
  assert.equal(reloaded.closedMessage, 'Batch 2026 is full. Existing interns can log in.');

  fs.rmSync(dir, { recursive: true, force: true });
});

test('createSettingsStore falls back to writable tmp storage when primary path is unwritable (read-only simulation)', async () => {
  const dir = makeTempDir('uzair-settings-ro-');
  // Point primaryFile inside an existing regular file so mkdir/write fails (simulating EROFS/EACCES)
  const blockerFile = path.join(dir, 'readonly-blocker');
  fs.writeFileSync(blockerFile, 'not-a-directory', 'utf8');
  const unwritablePrimaryFile = path.join(blockerFile, 'settings.json');
  const fallbackDir = path.join(dir, 'tmp-fallback');

  const store = createSettingsStore({
    primaryFile: unwritablePrimaryFile,
    fallbackDir
  });

  const closed = mergeSettingsUpdate(
    store.readSync(),
    { registrationActive: false, closedMessage: 'Closed on serverless deployment.' },
    '2026-12-07T12:20:00.000Z'
  );

  const result = await store.writeAsync(closed);
  assert.equal(result.saved, true);
  assert.equal(result.savedPrimary, false);
  assert.equal(result.savedFallback, true);
  assert.equal(result.storageMode, 'runtime-tmp');
  assert.equal(result.settings.registrationActive, false);

  // New store instance with the same unwritable primary still reads closed state from fallback
  const store2 = createSettingsStore({
    primaryFile: unwritablePrimaryFile,
    fallbackDir
  });
  const reloaded = store2.readSync();
  assert.equal(reloaded.registrationActive, false);
  assert.equal(reloaded.closedMessage, 'Closed on serverless deployment.');

  fs.rmSync(dir, { recursive: true, force: true });
});

test('createSettingsStore prefers newer fallback settings over older bundled primary file', async () => {
  const dir = makeTempDir('uzair-settings-newest-');
  const primaryFile = path.join(dir, 'settings.json');
  const fallbackDir = path.join(dir, 'tmp-fallback');
  fs.mkdirSync(fallbackDir, { recursive: true });

  // Older bundled settings (registrationActive: true)
  fs.writeFileSync(primaryFile, JSON.stringify({
    registrationActive: true,
    updatedAt: '2026-12-01T10:00:00.000Z'
  }), 'utf8');

  // Newer runtime fallback settings (registrationActive: false)
  fs.writeFileSync(path.join(fallbackDir, 'settings.json'), JSON.stringify({
    registrationActive: false,
    closedMessage: 'Paused by admin',
    updatedAt: '2026-12-07T12:25:00.000Z'
  }), 'utf8');

  const store = createSettingsStore({ primaryFile, fallbackDir });
  const current = store.readSync();
  assert.equal(current.registrationActive, false);
  assert.equal(current.closedMessage, 'Paused by admin');

  fs.rmSync(dir, { recursive: true, force: true });
});

test('createSettingsStore syncs with remote adapter when configured', async () => {
  const dir = makeTempDir('uzair-settings-remote-');
  const primaryFile = path.join(dir, 'settings.json');
  const fallbackDir = path.join(dir, 'tmp-fallback');
  let remoteDoc = null;

  const mockRemote = {
    name: 'mock-kv',
    async read() { return remoteDoc; },
    async write(val) { remoteDoc = { ...val }; return true; }
  };

  const store = createSettingsStore({ primaryFile, fallbackDir, remoteAdapter: mockRemote });
  const updated = mergeSettingsUpdate(
    store.readSync(),
    { registrationActive: false },
    '2026-12-07T12:30:00.000Z'
  );
  const res = await store.writeAsync(updated);
  assert.equal(res.savedRemote, true);
  assert.equal(remoteDoc.registrationActive, false);

  // Fresh cold-start instance with empty local dirs hydrates from remote
  const coldDir = makeTempDir('uzair-settings-cold-');
  const coldStore = createSettingsStore({
    primaryFile: path.join(coldDir, 'settings.json'),
    fallbackDir: path.join(coldDir, 'fallback'),
    remoteAdapter: mockRemote
  });
  const hydrated = await coldStore.readAsync();
  assert.equal(hydrated.registrationActive, false);

  fs.rmSync(dir, { recursive: true, force: true });
  fs.rmSync(coldDir, { recursive: true, force: true });
});

test('createJsonFileStore falls back cleanly when primary file path is unwritable', () => {
  const dir = makeTempDir('uzair-json-ro-');
  const blocker = path.join(dir, 'blocker');
  fs.writeFileSync(blocker, 'block', 'utf8');
  const unwritableFile = path.join(blocker, 'internships.json');
  const fallbackDir = path.join(dir, 'tmp-fallback');

  const store = createJsonFileStore({ fallbackDir });
  const ok = store.writeArray(unwritableFile, [{ id: 'UAIS-INT-1', fullName: 'Test Intern' }]);
  assert.equal(ok, true);

  const store2 = createJsonFileStore({ fallbackDir });
  const list = store2.readArray(unwritableFile);
  assert.equal(list.length, 1);
  assert.equal(list[0].id, 'UAIS-INT-1');

  fs.rmSync(dir, { recursive: true, force: true });
});

test('pickNewestSettingsCandidate resolves latest updatedAt timestamp accurately', () => {
  const picked = pickNewestSettingsCandidate([
    { settings: { registrationActive: true, updatedAt: '2026-12-01T00:00:00.000Z' }, priority: 1 },
    { settings: { registrationActive: false, updatedAt: '2026-12-07T12:00:00.000Z' }, priority: 1 }
  ]);
  assert.equal(picked.registrationActive, false);
});

test('Firestore REST value conversion round-trips nested intern objects accurately', () => {
  const sample = {
    id: 'UAIS-INT-TEST01',
    fullName: 'Ayesha Khan',
    offerLetterIssued: false,
    progressCount: 3,
    rating: 4.9,
    perks: ['Certificate', 'LOR'],
    tasksProgress: {
      currentWeek: 2,
      completedWeeks: [1],
      submissions: { w1_t1: { link: 'https://github.com/test/repo', notes: 'Done' } }
    },
    optionalNote: null
  };
  const encoded = toFirestoreValue(sample);
  const decoded = fromFirestoreValue(encoded);
  assert.deepEqual(decoded, sample);
});

test('createFirestoreRestAdapter persists interns in unified interns/{id} collection and strips secrets', async () => {
  const docs = new Map();
  const mockFetch = async (url, opts = {}) => {
    const method = (opts.method || 'GET').toUpperCase();
    const matchDoc = url.match(/\/documents\/(interns\/[^?]+|portal_config\/[^?]+)/);
    const matchCol = url.match(/\/documents\/interns\?/);

    if (method === 'PATCH' && matchDoc) {
      const key = decodeURIComponent(matchDoc[1]);
      const parsedBody = JSON.parse(opts.body);
      docs.set(key, { name: `projects/p/databases/(default)/documents/${key}`, fields: parsedBody.fields });
      return { ok: true, status: 200, text: async () => JSON.stringify(docs.get(key)) };
    }
    if (method === 'DELETE' && matchDoc) {
      const key = decodeURIComponent(matchDoc[1]);
      docs.delete(key);
      return { ok: true, status: 200, text: async () => '{}' };
    }
    if (method === 'GET' && matchCol) {
      const documents = Array.from(docs.entries())
        .filter(([k]) => k.startsWith('interns/'))
        .map(([, v]) => v);
      return { ok: true, status: 200, text: async () => JSON.stringify({ documents }) };
    }
    return { ok: false, status: 404, text: async () => JSON.stringify({ error: { status: 'NOT_FOUND', message: 'Not found' } }) };
  };

  const adapter = createFirestoreRestAdapter(
    { projectId: 'demo-proj', apiKey: 'demo-key' },
    { fetchImpl: mockFetch }
  );

  const saved = await adapter.upsertRecord('internships', {
    id: 'UAIS-INT-CLOUD9',
    fullName: 'Bilal Ahmad',
    email: 'bilal@example.com',
    domain: 'AI Engineering',
    password: 'secret-password',
    passwordHash: 'hashed-secret'
  });
  assert.equal(saved, true);
  assert.equal(adapter.getHealth().healthy, true);

  const list = await adapter.readCollection('internships');
  assert.equal(list.length, 1);
  assert.equal(list[0].id, 'UAIS-INT-CLOUD9');
  assert.equal(list[0].fullName, 'Bilal Ahmad');
  assert.equal('password' in list[0], false, 'password must be stripped before writing to Firestore');
  assert.equal('passwordHash' in list[0], false, 'passwordHash must be stripped before writing to Firestore');

  const deleted = await adapter.deleteRecord('internships', 'UAIS-INT-CLOUD9');
  assert.equal(deleted, true);
  const afterDelete = await adapter.readCollection('internships');
  assert.equal(afterDelete.length, 0);
});

test('createFirestoreRestAdapter classifies 404 missing database as FIRESTORE_NOT_PROVISIONED without throwing', async () => {
  const mockFetch = async () => ({
    ok: false,
    status: 404,
    text: async () => JSON.stringify({
      error: {
        code: 404,
        status: 'NOT_FOUND',
        message: 'The database (default) does not exist for project muhammaduzair-portfolio'
      }
    })
  });

  const adapter = createFirestoreRestAdapter(
    { projectId: 'muhammaduzair-portfolio', apiKey: 'demo-key' },
    { fetchImpl: mockFetch }
  );

  const list = await adapter.readCollection('internships');
  assert.equal(list, null);
  const health = adapter.getHealth();
  assert.equal(health.healthy, false);
  assert.equal(health.lastErrorCode, 'FIRESTORE_NOT_PROVISIONED');
});

test('createFirestoreRestAdapter paginates interns across multiple nextPageToken pages', async () => {
  const calls = [];
  const mockFetch = async (url) => {
    calls.push(url);
    if (url.includes('pageToken=page2')) {
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          documents: [
            {
              name: 'projects/p/databases/(default)/documents/interns/UAIS-INT-P2',
              fields: { id: { stringValue: 'UAIS-INT-P2' }, fullName: { stringValue: 'Page Two Candidate' } }
            }
          ]
        })
      };
    }
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        documents: [
          {
            name: 'projects/p/databases/(default)/documents/interns/UAIS-INT-P1',
            fields: { id: { stringValue: 'UAIS-INT-P1' }, fullName: { stringValue: 'Page One Candidate' } }
          }
        ],
        nextPageToken: 'page2'
      })
    };
  };

  const adapter = createFirestoreRestAdapter(
    { projectId: 'demo-proj', apiKey: 'demo-key' },
    { fetchImpl: mockFetch }
  );

  const list = await adapter.readCollection('internships');
  assert.equal(calls.length, 2);
  assert.equal(list.length, 2);
  assert.deepEqual(list.map((r) => r.id), ['UAIS-INT-P1', 'UAIS-INT-P2']);
});

test('createFirestoreRestAdapter probe classifies 403 PERMISSION_DENIED and healthy 200 states', async () => {
  let mode = 'denied';
  const mockFetch = async () => {
    if (mode === 'denied') {
      return {
        ok: false,
        status: 403,
        text: async () => JSON.stringify({ error: { status: 'PERMISSION_DENIED', message: 'Missing or insufficient permissions.' } })
      };
    }
    return { ok: true, status: 200, text: async () => JSON.stringify({ documents: [] }) };
  };

  const adapter = createFirestoreRestAdapter(
    { projectId: 'demo-proj', apiKey: 'demo-key' },
    { fetchImpl: mockFetch }
  );

  const h1 = await adapter.probe();
  assert.equal(h1.healthy, false);
  assert.equal(h1.lastErrorCode, 'FIRESTORE_PERMISSION_DENIED');

  mode = 'ok';
  const h2 = await adapter.probe();
  assert.equal(h2.healthy, true);
  assert.equal(h2.lastErrorCode, null);
});

test('createJsonFileStore upsertRecordAsync never triggers DELETE on unrelated remote records', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uais-upsert-test-'));
  const primaryFile = path.join(tmpDir, 'internships.json');
  fs.writeFileSync(primaryFile, JSON.stringify([{ id: 'UAIS-INT-LOCAL1', fullName: 'Local One' }]), 'utf8');

  const methodsCalled = [];
  const mockFetch = async (url, opts = {}) => {
    const method = (opts.method || 'GET').toUpperCase();
    methodsCalled.push(method);
    return { ok: true, status: 200, text: async () => '{}' };
  };

  const adapter = createFirestoreRestAdapter(
    { projectId: 'demo-proj', apiKey: 'demo-key' },
    { fetchImpl: mockFetch }
  );
  const store = createJsonFileStore({ fallbackDir: tmpDir, remoteAdapter: adapter });

  const res = await store.upsertRecordAsync(primaryFile, { id: 'UAIS-INT-NEW1', fullName: 'New Candidate' }, null);
  assert.equal(res.remoteSaved, true);
  assert.deepEqual(methodsCalled, ['PATCH']);
  fs.rmSync(tmpDir, { recursive: true, force: true });
});


