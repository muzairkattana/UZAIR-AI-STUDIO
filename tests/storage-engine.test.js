const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  createSettingsStore,
  createJsonFileStore,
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
