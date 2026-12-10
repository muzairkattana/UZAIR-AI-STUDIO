/**
 * Uzair AI Studio - Unified Firebase Client & Real-Time Sync Engine
 * Connects to Firebase project: uzair ai studio (muhammaduzair-portfolio)
 * Uses Firebase JS SDK v13.4.0 and loads live public config from /api/firebase-config (.env.local / Vercel env)
 *
 * Shared Firestore schema (identical to server.js & lib/storage-engine.js):
 *   - interns/{id}           -> Individual intern application & fellowship records
 *   - portal_config/settings -> Global registration & cohort settings
 */

const FALLBACK_FIREBASE_CONFIG = {
  apiKey: "AIzaSyBPCRI9xumOWGe2smioiOCsowLZM0-XQ5M",
  authDomain: "muhammaduzair-portfolio.firebaseapp.com",
  projectId: "muhammaduzair-portfolio",
  storageBucket: "muhammaduzair-portfolio.firebasestorage.app",
  messagingSenderId: "1043771446882",
  appId: "1:1043771446882:web:ae8113ff264581879e633b",
  measurementId: "G-F94Y7NWJJ5"
};

let resolveReadyPromise = null;
const firebaseReadyPromise = new Promise((resolve) => {
  resolveReadyPromise = resolve;
});

// Global container for Firebase state
window.UzairFirebase = {
  sdkVersion: "13.4.0",
  config: FALLBACK_FIREBASE_CONFIG,
  isInitialized: false,
  firestoreStatus: "initializing", // initializing | connected | not-provisioned | permission-denied | offline
  lastError: null,
  analytics: null,
  app: null,
  db: null,
  auth: null,
  storage: null,
  signInWithEmailAndPassword: null,
  createUserWithEmailAndPassword: null,
  signOut: null,
  onAuthStateChanged: null,
  firestore: null,
  waitUntilReady: function(timeoutMs = 3500) {
    if (window.UzairFirebase.isInitialized) return Promise.resolve(true);
    return Promise.race([
      firebaseReadyPromise.then(() => window.UzairFirebase.isInitialized),
      new Promise((resolve) => setTimeout(() => resolve(window.UzairFirebase.isInitialized), timeoutMs))
    ]);
  }
};

function classifyClientFirestoreError(err) {
  const code = String((err && err.code) || '').toLowerCase();
  const msg = String((err && err.message) || '');
  if (code.includes('not-found') || /database .* does not exist/i.test(msg)) {
    window.UzairFirebase.firestoreStatus = 'not-provisioned';
    window.UzairFirebase.lastError = 'Firestore database (default) has not been created yet in Firebase Console.';
  } else if (code.includes('permission-denied')) {
    window.UzairFirebase.firestoreStatus = 'permission-denied';
    window.UzairFirebase.lastError = 'Firestore security rules denied access.';
  } else if (code.includes('unavailable') || /offline|network/i.test(msg)) {
    window.UzairFirebase.firestoreStatus = 'offline';
    window.UzairFirebase.lastError = msg || 'Firestore temporarily unreachable.';
  } else {
    window.UzairFirebase.lastError = msg || code || 'Firestore error';
  }
}

// Asynchronously load Firebase SDK v13.4.0 from official Google CDN
(async function initFirebaseSDK() {
  try {
    let resolvedConfig = FALLBACK_FIREBASE_CONFIG;
    try {
      const cfgRes = await fetch('/api/firebase-config', { cache: 'no-store' });
      if (cfgRes.ok) {
        const cfgJson = await cfgRes.json();
        if (cfgJson && cfgJson.success && cfgJson.config && cfgJson.config.projectId) {
          resolvedConfig = { ...FALLBACK_FIREBASE_CONFIG, ...cfgJson.config };
        }
      }
    } catch (e) {}

    window.UzairFirebase.config = resolvedConfig;

    const [appMod, analyticsMod, firestoreMod, authMod] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js"),
      import("https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js"),
      import("https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js")
    ]);

    const { initializeApp, getApps, getApp } = appMod;
    const { getAnalytics, isSupported: isAnalyticsSupported } = analyticsMod;
    const { getFirestore, collection, addDoc, doc, setDoc, getDoc, getDocs, deleteDoc, onSnapshot } = firestoreMod;
    const { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged } = authMod;

    const app = getApps().length ? getApp() : initializeApp(resolvedConfig);

    let analytics = null;
    try {
      if (typeof isAnalyticsSupported === 'function' ? await isAnalyticsSupported() : true) {
        analytics = getAnalytics(app);
      }
    } catch (analyticsErr) {}

    const db = getFirestore(app);
    const auth = getAuth(app);

    window.UzairFirebase.app = app;
    window.UzairFirebase.analytics = analytics;
    window.UzairFirebase.db = db;
    window.UzairFirebase.auth = auth;
    window.UzairFirebase.signInWithEmailAndPassword = signInWithEmailAndPassword;
    window.UzairFirebase.createUserWithEmailAndPassword = createUserWithEmailAndPassword;
    window.UzairFirebase.signOut = signOut;
    window.UzairFirebase.onAuthStateChanged = onAuthStateChanged;
    window.UzairFirebase.isInitialized = true;
    window.UzairFirebase.firestoreStatus = "ready";
    window.UzairFirebase.firestore = { collection, addDoc, doc, setDoc, getDoc, getDocs, deleteDoc, onSnapshot };

    console.log(`⚡ Uzair AI Studio: Firebase v13.4.0 connected to project "${resolvedConfig.projectId}".`);

    if (resolveReadyPromise) resolveReadyPromise(true);
    window.dispatchEvent(new CustomEvent('cloud-ready', { detail: { app, db, auth, analytics, config: resolvedConfig } }));
  } catch (err) {
    window.UzairFirebase.firestoreStatus = 'offline';
    window.UzairFirebase.lastError = err.message;
    console.warn("Cloud CDN load note (operating in hybrid local mode):", err.message);
    if (resolveReadyPromise) resolveReadyPromise(false);
  }
})();

// Cloud sync helper for intern applications & updates
window.saveInternToCloud = async function(internData, timeoutMs = 3500) {
  if (!internData || !internData.id) return false;
  try {
    const ready = await window.UzairFirebase.waitUntilReady(timeoutMs);
    if (ready && window.UzairFirebase.db && window.UzairFirebase.firestore) {
      const { doc, setDoc } = window.UzairFirebase.firestore;
      const sanitized = { ...internData };
      delete sanitized.password;
      delete sanitized.passwordHash;
      const ref = doc(window.UzairFirebase.db, "interns", String(internData.id));
      await Promise.race([
        setDoc(ref, {
          ...sanitized,
          syncedToCloudAt: new Date().toISOString()
        }, { merge: true }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Cloud sync timeout')), timeoutMs))
      ]);
      window.UzairFirebase.firestoreStatus = 'connected';
      window.UzairFirebase.lastError = null;
      return true;
    }
  } catch (cloudErr) {
    classifyClientFirestoreError(cloudErr);
  }
  return false;
};

// Cloud read helper: load all intern records from Firestore "interns" collection
window.loadInternsFromCloud = async function(timeoutMs = 3500) {
  try {
    const ready = await window.UzairFirebase.waitUntilReady(timeoutMs);
    if (ready && window.UzairFirebase.db && window.UzairFirebase.firestore) {
      const { collection, getDocs } = window.UzairFirebase.firestore;
      const snap = await Promise.race([
        getDocs(collection(window.UzairFirebase.db, "interns")),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Cloud read timeout')), timeoutMs))
      ]);
      const records = [];
      if (snap && typeof snap.forEach === 'function') {
        snap.forEach((docSnap) => {
          const data = docSnap.data();
          if (data && typeof data === 'object') {
            records.push({ id: docSnap.id, ...data });
          }
        });
      }
      window.UzairFirebase.firestoreStatus = 'connected';
      window.UzairFirebase.lastError = null;
      return records;
    }
  } catch (cloudErr) {
    classifyClientFirestoreError(cloudErr);
  }
  return null;
};

// Real-time cloud listener for Admin Portal live candidate updates
window.subscribeInternsFromCloud = async function(onUpdate) {
  if (typeof onUpdate !== 'function') return null;
  try {
    const ready = await window.UzairFirebase.waitUntilReady(4000);
    if (ready && window.UzairFirebase.db && window.UzairFirebase.firestore) {
      const { collection, onSnapshot } = window.UzairFirebase.firestore;
      return onSnapshot(
        collection(window.UzairFirebase.db, "interns"),
        (snap) => {
          const records = [];
          snap.forEach((docSnap) => {
            const data = docSnap.data();
            if (data && typeof data === 'object') {
              records.push({ id: docSnap.id, ...data });
            }
          });
          window.UzairFirebase.firestoreStatus = 'connected';
          window.UzairFirebase.lastError = null;
          onUpdate(records);
        },
        (err) => {
          classifyClientFirestoreError(err);
        }
      );
    }
  } catch (err) {
    classifyClientFirestoreError(err);
  }
  return null;
};

// Cloud sync helper for deleting an intern record
window.deleteInternFromCloud = async function(internId) {
  if (!internId) return false;
  try {
    const ready = await window.UzairFirebase.waitUntilReady(3000);
    if (ready && window.UzairFirebase.db && window.UzairFirebase.firestore) {
      const { doc, deleteDoc } = window.UzairFirebase.firestore;
      await deleteDoc(doc(window.UzairFirebase.db, "interns", String(internId)));
      window.UzairFirebase.firestoreStatus = 'connected';
      return true;
    }
  } catch (cloudErr) {
    classifyClientFirestoreError(cloudErr);
  }
  return false;
};

// Cloud sync helper for portal settings
window.saveSettingsToCloud = async function(settingsData) {
  if (!settingsData || typeof settingsData !== 'object') return false;
  try {
    const ready = await window.UzairFirebase.waitUntilReady(3000);
    if (ready && window.UzairFirebase.db && window.UzairFirebase.firestore) {
      const { doc, setDoc } = window.UzairFirebase.firestore;
      await setDoc(doc(window.UzairFirebase.db, "portal_config", "settings"), {
        ...settingsData,
        syncedToCloudAt: new Date().toISOString()
      }, { merge: true });
      window.UzairFirebase.firestoreStatus = 'connected';
      return true;
    }
  } catch (cloudErr) {
    classifyClientFirestoreError(cloudErr);
  }
  return false;
};

window.loadSettingsFromCloud = async function(timeoutMs = 3000) {
  try {
    const ready = await window.UzairFirebase.waitUntilReady(timeoutMs);
    if (ready && window.UzairFirebase.db && window.UzairFirebase.firestore) {
      const { doc, getDoc } = window.UzairFirebase.firestore;
      const snap = await Promise.race([
        getDoc(doc(window.UzairFirebase.db, "portal_config", "settings")),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Settings cloud read timeout')), timeoutMs))
      ]);
      window.UzairFirebase.firestoreStatus = 'connected';
      return snap && snap.exists() ? snap.data() : null;
    }
  } catch (cloudErr) {
    classifyClientFirestoreError(cloudErr);
  }
  return null;
};

// Optional Firebase Auth account helper for Intern Portal login/registration
window.syncInternFirebaseAuth = async function(email, password, mode = 'login') {
  if (!email || !password || !email.includes('@')) return null;
  try {
    const ready = await window.UzairFirebase.waitUntilReady(3000);
    if (!ready || !window.UzairFirebase.auth) return null;
    if (mode === 'register' && typeof window.UzairFirebase.createUserWithEmailAndPassword === 'function') {
      try {
        const cred = await window.UzairFirebase.createUserWithEmailAndPassword(window.UzairFirebase.auth, email, password);
        return cred && cred.user ? await cred.user.getIdToken() : null;
      } catch (createErr) {
        if (createErr && createErr.code === 'auth/email-already-in-use' && typeof window.UzairFirebase.signInWithEmailAndPassword === 'function') {
          const cred = await window.UzairFirebase.signInWithEmailAndPassword(window.UzairFirebase.auth, email, password);
          return cred && cred.user ? await cred.user.getIdToken() : null;
        }
        return null;
      }
    }
    if (typeof window.UzairFirebase.signInWithEmailAndPassword === 'function') {
      const cred = await window.UzairFirebase.signInWithEmailAndPassword(window.UzairFirebase.auth, email, password);
      return cred && cred.user ? await cred.user.getIdToken() : null;
    }
  } catch (err) {}
  return null;
};
