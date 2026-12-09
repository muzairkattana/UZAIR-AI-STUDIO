/**
 * Uzair AI Studio - Unified Firebase Client & Real-Time Sync Engine
 * Connects to Firebase project: uzair ai studio (muhammaduzair-portfolio)
 * Uses Firebase JS SDK v13.4.0 and loads live public config from /api/firebase-config (.env.local / Vercel env)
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

// Global container for Firebase state
window.UzairFirebase = {
  sdkVersion: "13.4.0",
  config: FALLBACK_FIREBASE_CONFIG,
  isInitialized: false,
  analytics: null,
  app: null,
  db: null,
  auth: null,
  storage: null,
  signInWithEmailAndPassword: null,
  createUserWithEmailAndPassword: null,
  signOut: null,
  onAuthStateChanged: null,
  firestore: null
};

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
    window.UzairFirebase.firestore = { collection, addDoc, doc, setDoc, getDoc, getDocs, deleteDoc, onSnapshot };

    console.log(`⚡ Uzair AI Studio: Firebase v13.4.0 connected to project "${resolvedConfig.projectId}".`);

    window.dispatchEvent(new CustomEvent('cloud-ready', { detail: { app, db, auth, analytics, config: resolvedConfig } }));
  } catch (err) {
    console.warn("Cloud CDN load note (operating in hybrid local mode):", err.message);
  }
})();

// Cloud sync helper for intern applications & updates
window.saveInternToCloud = async function(internData) {
  if (!internData || !internData.id) return false;
  try {
    if (window.UzairFirebase.isInitialized && window.UzairFirebase.db && window.UzairFirebase.firestore) {
      const { doc, setDoc } = window.UzairFirebase.firestore;
      const sanitized = { ...internData };
      delete sanitized.password;
      delete sanitized.passwordHash;
      const ref = doc(window.UzairFirebase.db, "interns", String(internData.id));
      await setDoc(ref, {
        ...sanitized,
        syncedToCloudAt: new Date().toISOString()
      }, { merge: true });
      return true;
    }
  } catch (cloudErr) {
    // Non-blocking fallback when Firestore database/rules aren't provisioned yet
  }
  return false;
};

// Cloud sync helper for deleting an intern record
window.deleteInternFromCloud = async function(internId) {
  if (!internId) return false;
  try {
    if (window.UzairFirebase.isInitialized && window.UzairFirebase.db && window.UzairFirebase.firestore) {
      const { doc, deleteDoc } = window.UzairFirebase.firestore;
      await deleteDoc(doc(window.UzairFirebase.db, "interns", String(internId)));
      return true;
    }
  } catch (cloudErr) {}
  return false;
};

// Cloud sync helper for portal settings
window.saveSettingsToCloud = async function(settingsData) {
  if (!settingsData || typeof settingsData !== 'object') return false;
  try {
    if (window.UzairFirebase.isInitialized && window.UzairFirebase.db && window.UzairFirebase.firestore) {
      const { doc, setDoc } = window.UzairFirebase.firestore;
      await setDoc(doc(window.UzairFirebase.db, "portal_config", "settings"), {
        ...settingsData,
        syncedToCloudAt: new Date().toISOString()
      }, { merge: true });
      return true;
    }
  } catch (cloudErr) {}
  return false;
};

// Optional Firebase Auth account helper for Intern Portal login/registration
window.syncInternFirebaseAuth = async function(email, password, mode = 'login') {
  if (!email || !password || !email.includes('@')) return null;
  try {
    if (!window.UzairFirebase.isInitialized || !window.UzairFirebase.auth) return null;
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
