/**
 * Uzair AI Studio - Executive Admin Controller
 * Manages Internships, Real-Time Settings, QR Codes, and Strategy Consultations
 */

// -------------------------------------------------------------
// PWA & SERVICE WORKER INSTALLATION (ADMIN PORTAL MOBILE APP)
// -------------------------------------------------------------
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').then(() => {
    console.log('⚡ [Admin PWA] Service Worker active & pre-caching enabled.');
  }).catch(err => {
    console.warn('[Admin PWA] Service Worker registration skipped:', err);
  });
}

let adminDeferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  adminDeferredPrompt = e;
  const btnInstall = document.getElementById('btnInstallAdminApp');
  if (btnInstall) btnInstall.style.display = 'inline-flex';
});

// Update offline & cloud storage status badge
function updateOfflineStatusBadge(isOnline, recordCount = 0, storageInfo = null) {
  const badge = document.getElementById('adminOfflineBadge');
  const badgeText = document.getElementById('adminOfflineBadgeText');
  if (!badge || !badgeText) return;

  if (!isOnline) {
    badge.style.background = '#FEF3C7';
    badge.style.color = '#92400E';
    badge.style.borderColor = '#FCD34D';
    const offlineText = recordCount > 0
      ? `Offline (${recordCount} Local)`
      : 'Offline Mode';
    badge.title = offlineText;
    badgeText.textContent = offlineText;
    return;
  }

  const cloudPersistent = Boolean(
    (storageInfo && storageInfo.cloudPersistent) ||
    (window.UzairFirebase && window.UzairFirebase.firestoreStatus === 'connected')
  );
  const isServerless = Boolean(storageInfo && storageInfo.isServerless);
  const errorCode = storageInfo && storageInfo.remoteHealth && storageInfo.remoteHealth.lastErrorCode;

  if (cloudPersistent) {
    badge.style.background = '#ECFDF5';
    badge.style.color = '#065F46';
    badge.style.borderColor = 'rgba(16, 185, 129, 0.3)';
    badge.title = `Cloud Database Active (${(storageInfo && storageInfo.adapterName) || 'Firestore'})`;
    badgeText.textContent = 'Cloud Synced';
  } else if (isServerless || errorCode === 'FIRESTORE_NOT_PROVISIONED' || errorCode === 'FIRESTORE_PERMISSION_DENIED') {
    badge.style.background = '#FEF3C7';
    badge.style.color = '#92400E';
    badge.style.borderColor = '#F59E0B';
    badge.title = errorCode === 'FIRESTORE_PERMISSION_DENIED'
      ? 'Firestore rules blocked server access. Add Firebase Admin Service Account variables in Vercel.'
      : 'Cloud Firestore database is not created yet in Firebase Console. Create Firestore for project "muhammaduzair-portfolio" for permanent cross-device sync.';
    badgeText.textContent = 'Setup Cloud DB';
  } else {
    badge.style.background = '#EFF6FF';
    badge.style.color = '#1D4ED8';
    badge.style.borderColor = 'rgba(37, 99, 235, 0.28)';
    badge.title = 'Connected to Server Storage';
    badgeText.textContent = 'Server Connected';
  }

  renderCloudStorageNotice(storageInfo, cloudPersistent);
}

function renderCloudStorageNotice(storageInfo, cloudPersistent) {
  const banner = document.getElementById('cloudStorageNoticeBanner');
  const titleEl = document.getElementById('cloudStorageNoticeTitle');
  const textEl = document.getElementById('cloudStorageNoticeText');
  if (!banner) return;

  if (cloudPersistent || sessionStorage.getItem('uzair_cloud_notice_dismissed') === '1') {
    banner.style.display = 'none';
    return;
  }

  const errCode = storageInfo && storageInfo.remoteHealth && storageInfo.remoteHealth.lastErrorCode;
  const isServerless = Boolean(storageInfo && storageInfo.isServerless);

  if (errCode === 'FIRESTORE_NOT_PROVISIONED') {
    if (titleEl) titleEl.textContent = 'Cloud Firestore Database Not Created Yet';
    if (textEl) textEl.textContent = `Firebase project "${(storageInfo && storageInfo.projectId) || 'muhammaduzair-portfolio'}" has no "(default)" Firestore database yet. Create Firestore in Firebase Console and add your Firebase Admin Service Account to Vercel so applications from other devices appear here immediately.`;
    banner.style.display = 'flex';
  } else if (errCode === 'FIRESTORE_PERMISSION_DENIED') {
    if (titleEl) titleEl.textContent = 'Firestore Rules Blocked Server Sync';
    if (textEl) textEl.textContent = 'Add FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY (or FIREBASE_SERVICE_ACCOUNT_JSON) to Vercel Environment Variables and redeploy so the server can read and save applications.';
    banner.style.display = 'flex';
  } else if (isServerless && !cloudPersistent) {
    if (titleEl) titleEl.textContent = 'Temporary Serverless Storage Active';
    if (textEl) textEl.textContent = 'Connect Cloud Firestore and Firebase Admin credentials in Vercel so intern applications persist across serverless instances.';
    banner.style.display = 'flex';
  } else {
    banner.style.display = 'none';
  }
}

async function loadCloudStorageDiagnostics(forceProbe = false) {
  const diagEl = document.getElementById('cloudStorageDiagBody');
  const btn = document.getElementById('btnTestCloudStorage');
  if (diagEl && forceProbe) {
    diagEl.textContent = 'Testing live connection to Firebase Firestore...';
  }
  if (btn) btn.disabled = true;

  try {
    const res = await adminFetch(`/api/admin/storage-status?t=${Date.now()}${forceProbe ? '&probe=1' : ''}`, { cache: 'no-store' });
    const json = await res.json();
    if (res.ok && json && json.success && json.storage) {
      latestStorageStatus = json.storage;
      updateOfflineStatusBadge(true, allInternsData.length, latestStorageStatus);
      if (diagEl) {
        const s = json.storage;
        const ok = Boolean(s.cloudPersistent);
        const errCode = (s.remoteHealth && s.remoteHealth.lastErrorCode) || 'NONE';
        const statusColor = ok ? '#065F46' : '#92400E';
        const statusBg = ok ? '#ECFDF5' : '#FFFBEB';
        const statusBorder = ok ? '#A7F3D0' : '#FCD34D';
        diagEl.style.background = statusBg;
        diagEl.style.borderColor = statusBorder;
        diagEl.style.color = statusColor;
        diagEl.innerHTML = `
          <div style="display:flex; flex-wrap:wrap; gap:10px 18px; margin-bottom:8px; font-weight:700;">
            <span>Project: <code>${escapeAdminHtml(s.projectId || 'muhammaduzair-portfolio')}</code></span>
            <span>Database: <code>${escapeAdminHtml(s.databaseId || '(default)')}</code></span>
            <span>Admin SDK: <strong>${s.firebaseAdminConnected ? 'Connected' : 'Not Configured'}</strong></span>
            <span>Firestore Sync: <strong>${ok ? 'Connected' : escapeAdminHtml(errCode)}</strong></span>
          </div>
          <div style="font-weight:500;">${escapeAdminHtml(s.diagnosis || '')}</div>
        `;
      }
      if (forceProbe && window.showAdminToast) {
        window.showAdminToast(
          json.storage.cloudPersistent ? 'Cloud Firestore connection verified.' : (json.storage.diagnosis || 'Cloud database requires setup.'),
          json.storage.cloudPersistent ? 'success' : 'warning'
        );
      }
    }
  } catch (err) {
    if (diagEl) {
      diagEl.textContent = 'Unable to reach storage diagnostics endpoint right now.';
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

window.addEventListener('online', () => {
  updateOfflineStatusBadge(true);
  if (window.showAdminToast) {
    window.showAdminToast('🟢 Reconnected to cloud. Synchronizing latest candidate registry...', 'success');
  }
  loadInterns();
  loadSettings();
  loadConsultations();
});

window.addEventListener('offline', () => {
  updateOfflineStatusBadge(false, (allInternsData || []).length);
  if (window.showAdminToast) {
    window.showAdminToast('⚡ Connection offline. Running seamlessly from IndexedDB local database.', 'info');
  }
});

document.addEventListener('DOMContentLoaded', () => {
  // Wire install button
  const btnInstall = document.getElementById('btnInstallAdminApp');
  if (btnInstall) {
    btnInstall.addEventListener('click', async () => {
      const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
      if (isIos) {
        alert('To install Admin App on iOS:\n\n1. Tap the Share button (📤) at the bottom of Safari\n2. Scroll down and tap "Add to Home Screen"\n3. Tap "Add"');
        return;
      }
      if (adminDeferredPrompt) {
        adminDeferredPrompt.prompt();
        const { outcome } = await adminDeferredPrompt.userChoice;
        if (outcome === 'accepted') {
          btnInstall.style.display = 'none';
        }
        adminDeferredPrompt = null;
      } else {
        alert('To install Admin Command App:\n\n• On Chrome / Android: Tap the menu (⋮) -> "Add to Home screen" or "Install App"\n• On Windows / Mac / Edge: Click the app icon (⊞) in the browser address bar');
      }
    });
  }

  initAdminAuth();
  initAdminNavigation();
  initInternsManager();
  initAnalyticsTab();
  initConsultationsManager();
  initSettingsManager();
  initQrTester();

  // Initialize Real-Time System Notifications for Admin Hub
  if (window.UzairNotifications) {
    window.UzairNotifications.initBell({
      bellBtnId: 'notifBellBtnAdmin',
      badgeId: 'notifBadgeCountAdmin',
      dropdownId: 'notifCenterAdmin',
      role: 'admin'
    });
    window.UzairNotifications.startPolling('admin');
  }

  const defaultInternView = localStorage.getItem('admin_intern_view') || 'cards';
  if (window.switchCandidateView) window.switchCandidateView(defaultInternView);
  if (window.innerWidth <= 768) {
    if (window.switchConsultationView) window.switchConsultationView('cards');
  }
});

let allInternsData = [];
let allConsultationsData = [];
let adminCloudUnsubscribe = null;
let latestStorageStatus = null;

const DELETED_INTERN_IDS_KEY = 'uzair_deleted_intern_ids';

function getDeletedInternIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(DELETED_INTERN_IDS_KEY) || '[]');
    return new Set(Array.isArray(raw) ? raw.map(id => String(id).toUpperCase()) : []);
  } catch (e) {
    return new Set();
  }
}

function recordDeletedInternId(id) {
  if (!id) return;
  const set = getDeletedInternIds();
  set.add(String(id).trim().toUpperCase());
  try {
    localStorage.setItem(DELETED_INTERN_IDS_KEY, JSON.stringify(Array.from(set).slice(-200)));
  } catch (e) {}
}

function mergeAdminInternSources(...lists) {
  const deletedIds = getDeletedInternIds();
  const byId = new Map();

  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!item || typeof item !== 'object' || !item.id) continue;
      const key = String(item.id).trim().toUpperCase();
      if (!key || deletedIds.has(key)) continue;

      const existing = byId.get(key);
      if (!existing) {
        byId.set(key, { ...item });
        continue;
      }

      const existingTs = Date.parse(existing.updatedAt || existing.createdAt || '') || 0;
      const incomingTs = Date.parse(item.updatedAt || item.createdAt || '') || 0;
      if (incomingTs >= existingTs) {
        byId.set(key, { ...existing, ...item });
      } else {
        byId.set(key, { ...item, ...existing });
      }
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    const aTime = Date.parse(a.createdAt || a.updatedAt || '') || 0;
    const bTime = Date.parse(b.createdAt || b.updatedAt || '') || 0;
    return bTime - aTime;
  });
}

function initAdminRealtimeCloudSync() {
  if (adminCloudUnsubscribe || typeof window.subscribeInternsFromCloud !== 'function') return;
  window.subscribeInternsFromCloud((cloudRecords) => {
    if (!Array.isArray(cloudRecords)) return;
    const merged = mergeAdminInternSources(allInternsData, cloudRecords);
    if (merged.length !== allInternsData.length || JSON.stringify(merged.map(r => r.updatedAt)) !== JSON.stringify(allInternsData.map(r => r.updatedAt))) {
      allInternsData = merged;
      if (window.UzairLocalDB) {
        window.UzairLocalDB.saveInterns(allInternsData).catch(() => {});
      }
      updateKPIs(allInternsData);
      filterAndRenderInterns();
    }
    updateOfflineStatusBadge(true, allInternsData.length, latestStorageStatus);
  }).then((unsub) => {
    if (typeof unsub === 'function') adminCloudUnsubscribe = unsub;
  }).catch(() => {});
}

function escapeAdminHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeAdminHttpUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return null;
  try {
    const parsed = new URL(s);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
  } catch (e) {}
  return null;
}

function setSelectValueWithFallback(selectEl, value, fallbackValue = '') {
  if (!selectEl) return;
  const target = (value !== undefined && value !== null && String(value).trim() !== '')
    ? String(value).trim()
    : fallbackValue;
  if (!target) return;
  const hasOption = Array.from(selectEl.options).some(opt => opt.value === target);
  if (!hasOption) {
    const opt = document.createElement('option');
    opt.value = target;
    opt.textContent = target;
    selectEl.appendChild(opt);
  }
  selectEl.value = target;
}

function showEditModalAlert(message, type = 'error') {
  const box = document.getElementById('editInternModalAlert');
  if (!box) return;
  if (!message) {
    box.style.display = 'none';
    box.textContent = '';
    return;
  }
  box.className = `edit-modal-alert ${type}`;
  box.textContent = message;
  box.style.display = 'block';
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

window.copyAdminId = async function(id) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(id);
    }
    if (window.showAdminToast) {
      window.showAdminToast(`Copied Registration ID: ${id}`, 'success');
    }
  } catch (e) {
    if (window.showAdminToast) {
      window.showAdminToast(`Registration ID: ${id}`, 'info');
    }
  }
};

/* ============================================================
   SECURE ADMIN API FETCH HELPER (INJECTS BEARER AUTH TOKEN)
   ============================================================ */
async function adminFetch(url, options = {}) {
  const token = localStorage.getItem('uzair_admin_token');
  const headers = options.headers ? { ...options.headers } : {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(url, { cache: 'no-store', ...options, headers });
  if (res.status === 401) {
    console.warn('[Admin Security] Unauthorized request detected. Redirecting to administrator login.');
    localStorage.removeItem('uzair_admin_token');
    localStorage.removeItem('uzair_admin_user');
    const loginWrapper = document.getElementById('loginWrapper');
    const adminLayout = document.getElementById('adminLayout');
    const loginAlert = document.getElementById('loginAlertBox');
    if (loginWrapper) loginWrapper.style.display = 'flex';
    if (adminLayout) adminLayout.style.display = 'none';
    if (loginAlert) {
      loginAlert.textContent = 'Administrator session expired or unauthorized. Please sign in again.';
      loginAlert.style.display = 'block';
    }
  }
  return res;
}

/* ============================================================
   1. AUTHENTICATION & SESSION MANAGEMENT
   ============================================================ */
function initAdminAuth() {
  const loginWrapper = document.getElementById('loginWrapper');
  const adminLayout = document.getElementById('adminLayout');
  const loginForm = document.getElementById('adminLoginForm');
  const loginAlert = document.getElementById('loginAlertBox');
  const btnTogglePass = document.getElementById('btnTogglePass');
  const adminPassInput = document.getElementById('adminPass');
  const btnLogout = document.getElementById('btnLogout');

  // Check saved session (strict: must verify token against backend, with IndexedDB offline fallback)
  const savedToken = localStorage.getItem('uzair_admin_token');
  if (savedToken) {
    fetch('/api/admin/verify-session', {
      headers: { 'Authorization': `Bearer ${savedToken}` }
    }).then(res => res.json()).then(data => {
      if (data && data.success) {
        if (window.UzairLocalDB) {
          window.UzairLocalDB.saveAdminSession({ token: savedToken, user: data.user || { name: 'Muhammad Uzair', email: 'kmuzairkhan123@gmail.com' } });
        }
        showDashboard();
      } else {
        localStorage.removeItem('uzair_admin_token');
        localStorage.removeItem('uzair_admin_user');
        if (window.UzairLocalDB) window.UzairLocalDB.clearAdminSession();
        if (loginWrapper) loginWrapper.style.display = 'flex';
        if (adminLayout) adminLayout.style.display = 'none';
      }
    }).catch(async () => {
      // Offline fallback: check cached admin session in IndexedDB
      if (window.UzairLocalDB) {
        const cached = await window.UzairLocalDB.getAdminSession();
        if (cached && cached.token) {
          showDashboard();
          updateOfflineStatusBadge(false);
          return;
        }
      }
      showDashboard();
    });
  } else {
    if (loginWrapper) loginWrapper.style.display = 'flex';
    if (adminLayout) adminLayout.style.display = 'none';
  }

  // Toggle password visibility
  if (btnTogglePass && adminPassInput) {
    btnTogglePass.addEventListener('click', () => {
      adminPassInput.type = adminPassInput.type === 'password' ? 'text' : 'password';
      btnTogglePass.textContent = adminPassInput.type === 'password' ? '👁️' : '🔒';
    });
  }

  // Handle Login
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      loginAlert.style.display = 'none';

      const username = document.getElementById('adminUser').value.trim();
      const password = document.getElementById('adminPass').value;
      const btnSubmit = document.getElementById('btnLoginSubmit');

      if (!username || !password) {
        loginAlert.textContent = 'Please enter both administrator email and password.';
        loginAlert.style.display = 'block';
        return;
      }

      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerHTML = '<span>⚡ Verifying Credentials...</span>';
      }

      try {
        let authPayload = { username, password };

        // Attempt direct client-side Firebase Auth if SDK is loaded and username is an email
        if (username.includes('@') && window.UzairFirebase) {
          if (typeof window.UzairFirebase.waitUntilReady === 'function') {
            await window.UzairFirebase.waitUntilReady(1500).catch(() => false);
          }
          if (window.UzairFirebase.auth && window.UzairFirebase.signInWithEmailAndPassword) {
            try {
              const userCred = await window.UzairFirebase.signInWithEmailAndPassword(window.UzairFirebase.auth, username, password);
              if (userCred && userCred.user) {
                const idToken = await userCred.user.getIdToken();
                authPayload = {
                  idToken: idToken,
                  email: userCred.user.email,
                  username: username,
                  password: password
                };
              }
            } catch (clientAuthErr) {
              console.log('[Firebase Client Auth Notice] Falling back to server verification:', clientAuthErr.message);
            }
          }
        }

        const res = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(authPayload)
        });
        const data = await res.json();

        if (res.ok && data.success) {
          localStorage.setItem('uzair_admin_token', data.token);
          localStorage.setItem('uzair_admin_user', JSON.stringify(data.user));
          if (window.UzairLocalDB) {
            window.UzairLocalDB.saveAdminSession({ token: data.token, user: data.user || { name: 'Muhammad Uzair', email: 'kmuzairkhan123@gmail.com' } });
          }
          if (btnSubmit) {
            btnSubmit.innerHTML = '<span>✅ Verified • Launching Command Hub...</span>';
          }
          setTimeout(() => {
            showDashboard();
            if (btnSubmit) {
              btnSubmit.disabled = false;
              btnSubmit.innerHTML = '<span>🔒 Authenticate Administrator</span><span style="font-size:1.05rem;">&rarr;</span>';
            }
          }, 350);
        } else {
          loginAlert.textContent = data.message || 'Invalid administrator credentials. Access denied.';
          loginAlert.style.display = 'block';
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = '<span>🔒 Authenticate Administrator</span><span style="font-size:1.05rem;">&rarr;</span>';
          }
        }
      } catch (err) {
        loginAlert.textContent = 'Network error connecting to authentication server.';
        loginAlert.style.display = 'block';
        if (btnSubmit) {
          btnSubmit.disabled = false;
          btnSubmit.innerHTML = '<span>🔒 Authenticate Administrator</span><span style="font-size:1.05rem;">&rarr;</span>';
        }
      }
    });
  }

  // Handle Logout
  if (btnLogout) {
    btnLogout.addEventListener('click', async () => {
      if (window.UzairFirebase && window.UzairFirebase.auth && window.UzairFirebase.signOut) {
        try {
          await window.UzairFirebase.signOut(window.UzairFirebase.auth);
        } catch (e) {}
      }
      localStorage.removeItem('uzair_admin_token');
      localStorage.removeItem('uzair_admin_user');
      if (window.UzairLocalDB) {
        await window.UzairLocalDB.clearAdminSession();
      }
      window.location.reload();
    });
  }

  function showDashboard() {
    if (loginWrapper) loginWrapper.style.display = 'none';
    if (adminLayout) adminLayout.style.display = 'flex';

    // Show authenticated user email/name in sidebar
    try {
      const savedUser = JSON.parse(localStorage.getItem('uzair_admin_user') || '{}');
      const nameEl = document.getElementById('adminUserName');
      const emailEl = document.getElementById('adminUserEmail');
      const initialsEl = document.getElementById('adminUserInitials');

      const displayName = savedUser.name || 'Muhammad Uzair';
      const displayEmail = savedUser.email || 'kmuzairkhan123@gmail.com';

      if (nameEl) nameEl.textContent = displayName;
      if (emailEl) {
        emailEl.textContent = displayEmail;
        emailEl.title = `Authorized Administrator: ${displayEmail}`;
      }
      if (initialsEl) {
        const parts = displayName.trim().split(/\s+/);
        const initials = parts.length > 1
          ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
          : displayName.slice(0, 2).toUpperCase();
        initialsEl.textContent = initials || 'MU';
      }
    } catch (e) {}

    loadAllAdminData();
    const defaultInternView = localStorage.getItem('admin_intern_view') || 'cards';
    if (window.switchCandidateView) window.switchCandidateView(defaultInternView);
    if (window.innerWidth <= 768) {
      if (window.switchConsultationView) window.switchConsultationView('cards');
    }
  }
}

/* ============================================================
   2. DASHBOARD NAVIGATION & ADAPTIVE TOPBAR HEADER
   ============================================================ */
function initAdminNavigation() {
  const navLinks = document.querySelectorAll('.sidebar-nav-link[data-section]');
  const bottomNavBtns = document.querySelectorAll('#mobileBottomNav .mob-nav-btn[data-section]');
  const tabPanes = document.querySelectorAll('.admin-tab-pane');
  const heading = document.getElementById('pageTitleHeading');
  const subHeading = document.getElementById('pageSubtitleHeading');
  const pillBadge = document.getElementById('pageSectionPill');
  const mobileToggle = document.getElementById('mobileAdminToggle');
  const mobMenuDrawerBtn = document.getElementById('mobMenuDrawerBtn');
  const sidebar = document.getElementById('adminSidebar');
  const backdrop = document.getElementById('sidebarBackdrop');

  const metaMap = {
    internshipsSection: {
      title: 'Internship & Candidate Registry',
      subtitle: '2-Month Training Program applicants, offer letters, recommendations & official verification',
      pill: 'REGISTRY'
    },
    analyticsSection: {
      title: 'Live Analytics & Telemetry Hub',
      subtitle: 'Real-time domain metrics, funnel conversion rates, university distribution & activity feed',
      pill: 'TELEMETRY'
    },
    consultationsSection: {
      title: 'Architecture & Strategy Consultations',
      subtitle: 'Client project briefs, strategy session bookings & scope estimates',
      pill: 'CONSULTATIONS'
    },
    settingsSection: {
      title: 'Portal Controls & Registration Management',
      subtitle: 'Form status toggles, lead instructor config, digital stamp & default cohort dates',
      pill: 'CONTROLS'
    },
    qrVerificationSection: {
      title: 'QR Authenticity & Credential Verifier',
      subtitle: 'Live lookup and integrity validation for all issued candidate credentials',
      pill: 'VERIFIER'
    }
  };

  function switchSection(targetSection) {
    if (!targetSection) return;

    // Update Sidebar links active state
    navLinks.forEach(l => {
      l.classList.toggle('active', l.dataset.section === targetSection);
    });

    // Update Mobile Bottom Nav active state
    bottomNavBtns.forEach(b => {
      b.classList.toggle('active', b.dataset.section === targetSection);
    });

    // Toggle tab panes
    tabPanes.forEach(pane => {
      pane.style.display = pane.id === targetSection ? 'block' : 'none';
    });

    // Update Topbar header titles
    if (metaMap[targetSection]) {
      if (heading) heading.textContent = metaMap[targetSection].title;
      if (subHeading) subHeading.textContent = metaMap[targetSection].subtitle;
      if (pillBadge) pillBadge.textContent = metaMap[targetSection].pill;
    }

    // Close mobile drawer and backdrop if open
    closeSidebarDrawer();

    // Trigger section-specific initializers
    if (targetSection === 'analyticsSection') renderAnalyticsCharts();
    if (targetSection === 'consultationsSection') loadConsultations();
    if (targetSection === 'settingsSection') {
      loadSettings();
      loadCloudStorageDiagnostics(false);
    }

    // Scroll workspace back to top smoothly
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Sidebar links
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      switchSection(link.dataset.section);
    });
  });

  // Mobile bottom navigation bar links
  bottomNavBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      switchSection(btn.dataset.section);
    });
  });

  // Drawer Toggle Helpers
  const sidebarCloseBtn = document.getElementById('sidebarCloseBtn');

  function toggleSidebarDrawer() {
    if (!sidebar) return;
    const isOpen = sidebar.classList.toggle('open');
    if (backdrop) backdrop.classList.toggle('active', isOpen);
    if (mobileToggle) mobileToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    document.body.style.overflow = isOpen ? 'hidden' : '';
  }

  function closeSidebarDrawer() {
    if (sidebar) sidebar.classList.remove('open');
    if (backdrop) backdrop.classList.remove('active');
    if (mobileToggle) mobileToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  if (mobileToggle) mobileToggle.addEventListener('click', toggleSidebarDrawer);
  if (mobMenuDrawerBtn) mobMenuDrawerBtn.addEventListener('click', toggleSidebarDrawer);
  if (sidebarCloseBtn) sidebarCloseBtn.addEventListener('click', closeSidebarDrawer);
  if (backdrop) backdrop.addEventListener('click', closeSidebarDrawer);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSidebarDrawer();
  });

  const btnOpenCloudDiag = document.getElementById('btnOpenCloudDiagnostics');
  if (btnOpenCloudDiag) {
    btnOpenCloudDiag.addEventListener('click', () => {
      switchSection('settingsSection');
      loadCloudStorageDiagnostics(true);
    });
  }
  const btnDismissCloudNotice = document.getElementById('btnDismissCloudNotice');
  if (btnDismissCloudNotice) {
    btnDismissCloudNotice.addEventListener('click', () => {
      sessionStorage.setItem('uzair_cloud_notice_dismissed', '1');
      const banner = document.getElementById('cloudStorageNoticeBanner');
      if (banner) banner.style.display = 'none';
    });
  }
  const btnTestCloud = document.getElementById('btnTestCloudStorage');
  if (btnTestCloud) {
    btnTestCloud.addEventListener('click', () => loadCloudStorageDiagnostics(true));
  }

  // Check for direct tab deep link (e.g. ?tab=analytics or #analytics)
  const urlParams = new URLSearchParams(window.location.search);
  const hash = window.location.hash ? window.location.hash.replace('#', '') : '';
  const tabParam = urlParams.get('tab') || hash;
  if (tabParam) {
    const sectionId = tabParam.endsWith('Section') ? tabParam : `${tabParam}Section`;
    setTimeout(() => {
      switchSection(sectionId);
    }, 150);
  }
}

/* ============================================================
   3. INTERNSHIP REGISTRY (SHOWN FIRST)
   ============================================================ */
function initInternsManager() {
  const searchInput = document.getElementById('internSearchInput');
  const domainFilter = document.getElementById('domainFilterSelect');
  const statusFilter = document.getElementById('statusFilterSelect');
  const btnRefresh = document.getElementById('btnRefreshInterns');
  const btnExport = document.getElementById('btnExportCSV');

  if (searchInput) searchInput.addEventListener('input', filterAndRenderInterns);
  if (domainFilter) domainFilter.addEventListener('change', filterAndRenderInterns);
  if (statusFilter) statusFilter.addEventListener('change', filterAndRenderInterns);
  if (btnRefresh) btnRefresh.addEventListener('click', loadInterns);

  // Interactive KPI card click-filters
  document.querySelectorAll('.kpi-card[data-kpi-filter]').forEach(card => {
    card.addEventListener('click', () => {
      const filterVal = card.dataset.kpiFilter;
      if (statusFilter) {
        statusFilter.value = filterVal;
        filterAndRenderInterns();
      }
    });
  });

  if (btnExport) {
    btnExport.addEventListener('click', () => {
      if (!allInternsData.length) {
        window.showAdminToast('No intern records available to export.', 'warning');
        return;
      }
      let csv = 'ID,Full Name,Domain,Track,Qualification,Institute,Degree,City,WhatsApp,WhatsApp Group,Email,Gender,DOB,Status,Start Date,Completion Date,Batch,Mentor,Created At\n';
      allInternsData.forEach(i => {
        const q = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
        csv += [
          q(i.id), q(i.fullName), q(i.domain), q(i.trackDuration || '2 Months'),
          q(i.qualification), q(i.institute), q(i.degree), q(i.city),
          q(i.whatsapp), q(i.whatsappGroupJoined || 'No'), q(i.email), q(i.gender),
          q(i.dob), q(i.status), q(i.startDate), q(i.completionDate),
          q(i.batch), q(i.mentor), q(i.createdAt)
        ].join(',') + '\n';
      });
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `uzair_ai_studio_interns_${Date.now()}.csv`;
      a.click();
      window.showAdminToast(`Exported ${allInternsData.length} intern records to CSV.`, 'success');
    });
  }

  // Modal setup
  const modal = document.getElementById('editInternModal');
  const btnClose = document.getElementById('btnModalClose');
  const btnCancel = document.getElementById('btnCancelEdit');
  const editForm = document.getElementById('editInternForm');
  const trackSelect = document.getElementById('editTrackDuration');

  if (btnClose) btnClose.addEventListener('click', () => { modal.style.display = 'none'; });
  if (btnCancel) btnCancel.addEventListener('click', () => { modal.style.display = 'none'; });

  if (trackSelect) {
    trackSelect.addEventListener('change', () => {
      const val = trackSelect.value;
      const programEl = document.getElementById('editProgram');
      const durationEl = document.getElementById('editDuration');
      if (val === '6 Months') {
        if (programEl && (!programEl.value.trim() || programEl.value.includes('2 Months'))) {
          programEl.value = 'Advanced Engineering Fellowship - 6 Months';
        }
        if (durationEl && (!durationEl.value.trim() || durationEl.value.includes('2 Months') || durationEl.value.includes('8 week'))) {
          durationEl.value = '6 Months (180 Days / 24 Weeks)';
        }
      } else {
        if (programEl && (!programEl.value.trim() || programEl.value.includes('6 Months'))) {
          programEl.value = 'Internship & Training Program - 2 Months';
        }
        if (durationEl && (!durationEl.value.trim() || durationEl.value.includes('6 Months') || durationEl.value.includes('24'))) {
          durationEl.value = '2 Months (60 Days / 8 Weeks)';
        }
      }
    });
  }

  const btnResetPw = document.getElementById('btnAdminResetPw');
  if (btnResetPw) {
    btnResetPw.addEventListener('click', () => {
      const modalId = document.getElementById('editModalId').value;
      if (modalId) {
        document.getElementById('editPortalPassword').value = modalId;
        window.showAdminToast(`Password reset to ${modalId}. Click "Save All Changes" to apply.`, 'info');
      }
    });
  }

  if (editForm) {
    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      showEditModalAlert('');

      const id = (document.getElementById('editModalId').value || '').trim();
      const existingRecord = allInternsData.find(i => i.id && i.id.toUpperCase() === id.toUpperCase()) || null;
      const saveBtn = document.getElementById('btnSaveInternEdit');
      const origBtnText = saveBtn ? saveBtn.textContent : 'Save All Changes';

      const updates = {
        fullName: (document.getElementById('editFullName')?.value || '').trim(),
        email: (document.getElementById('editPortalEmail')?.value || '').trim(),
        password: (document.getElementById('editPortalPassword')?.value || '').trim(),
        gender: document.getElementById('editGender')?.value || 'Not Specified',
        whatsapp: (document.getElementById('editWhatsapp')?.value || '').trim(),
        city: (document.getElementById('editCity')?.value || '').trim(),
        dob: (document.getElementById('editDob')?.value || '').trim(),
        whatsappGroupJoined: document.getElementById('editWhatsappJoined')?.value || 'No',
        qualification: document.getElementById('editQualification')?.value || 'Bachelors',
        institute: (document.getElementById('editInstitute')?.value || '').trim(),
        degree: (document.getElementById('editDegree')?.value || '').trim(),
        domain: document.getElementById('editDomain')?.value || 'Generative AI',
        status: document.getElementById('editStatus')?.value || 'Application Received • Offer Letter Pending',
        trackDuration: document.getElementById('editTrackDuration')?.value || '2 Months',
        program: (document.getElementById('editProgram')?.value || '').trim(),
        duration: (document.getElementById('editDuration')?.value || '').trim(),
        batch: (document.getElementById('editBatch')?.value || '').trim(),
        mentor: (document.getElementById('editMentor')?.value || '').trim(),
        stipend: (document.getElementById('editStipend')?.value || '').trim(),
        startDate: document.getElementById('editStartDate')?.value || '',
        completionDate: document.getElementById('editCompletionDate')?.value || '',
        issueDate: (document.getElementById('editIssueDate')?.value || '').trim(),
        recommendationDate: (document.getElementById('editRecommendationDate')?.value || '').trim(),
        notes: (document.getElementById('editNotes')?.value || '').trim(),
        _fallbackRecord: existingRecord
      };

      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving Changes...';
      }

      try {
        const res = await adminFetch(`/api/admin/interns/${encodeURIComponent(id)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updates)
        });
        const data = await res.json();
        if (res.ok && data && data.success) {
          if (data.data) {
            const idx = allInternsData.findIndex(i => i.id && i.id.toUpperCase() === id.toUpperCase());
            if (idx !== -1) {
              allInternsData[idx] = data.data;
            } else {
              allInternsData.unshift(data.data);
            }
            if (window.UzairLocalDB) {
              window.UzairLocalDB.saveInterns(allInternsData);
            }
            if (typeof window.saveInternToCloud === 'function') {
              window.saveInternToCloud(data.data);
            }
            updateKPIs(allInternsData);
            filterAndRenderInterns();
          }
          modal.style.display = 'none';
          window.showAdminToast(`Saved all changes for ${updates.fullName || id}.`, 'success');
          loadInterns();
        } else {
          showEditModalAlert((data && data.message) || 'Error updating intern record. Please verify the fields and retry.', 'error');
        }
      } catch (err) {
        showEditModalAlert('Connection error while saving intern record. Please check your network and retry.', 'error');
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = origBtnText;
        }
      }
    });
  }
}

async function loadInterns() {
  const tbody = document.getElementById('internsTableBody');
  let serverRecords = null;
  let localRecords = [];

  try {
    const [apiResult, localResult] = await Promise.all([
      adminFetch(`/api/admin/interns?t=${Date.now()}`, { cache: 'no-store' })
        .then(async (res) => ({ ok: res.ok, json: await res.json().catch(() => null) }))
        .catch(() => ({ ok: false, json: null })),
      window.UzairLocalDB && typeof window.UzairLocalDB.getInterns === 'function'
        ? window.UzairLocalDB.getInterns().catch(() => [])
        : Promise.resolve([])
    ]);

    localRecords = Array.isArray(localResult) ? localResult : [];

    if (apiResult.ok && apiResult.json && apiResult.json.success) {
      serverRecords = Array.isArray(apiResult.json.data) ? apiResult.json.data : [];
      if (apiResult.json.storage) {
        latestStorageStatus = apiResult.json.storage;
      }

      const firestoreUnprovisioned =
        latestStorageStatus &&
        latestStorageStatus.remoteHealth &&
        latestStorageStatus.remoteHealth.lastErrorCode === 'FIRESTORE_NOT_PROVISIONED';

      // Render immediately from Server + Local IndexedDB (zero blocking delay)
      allInternsData = mergeAdminInternSources(localRecords, serverRecords);
      updateKPIs(allInternsData);
      filterAndRenderInterns();
      updateOfflineStatusBadge(true, allInternsData.length, latestStorageStatus);

      // Reconcile any locally submitted records missing from this serverless container
      const serverIds = new Set(serverRecords.map(r => String(r.id || '').toUpperCase()));
      const missingOnServer = allInternsData.filter(r => r && r.id && !serverIds.has(String(r.id).toUpperCase()));
      if (missingOnServer.length > 0) {
        adminFetch('/api/admin/interns/reconcile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ records: missingOnServer })
        }).catch(() => {});
      }

      if (window.UzairLocalDB) {
        window.UzairLocalDB.saveInterns(allInternsData).catch(() => {});
      }

      // Only query & subscribe to Firestore Web SDK when Firestore database is provisioned
      if (!firestoreUnprovisioned && typeof window.loadInternsFromCloud === 'function') {
        initAdminRealtimeCloudSync();
        window.loadInternsFromCloud(3000).then((cloudRecords) => {
          if (!Array.isArray(cloudRecords) || cloudRecords.length === 0) return;
          const mergedWithCloud = mergeAdminInternSources(allInternsData, cloudRecords);
          const curServerIds = new Set(serverRecords.map(r => String(r.id || '').toUpperCase()));
          const cloudMissingOnServer = mergedWithCloud.filter(r => r && r.id && !curServerIds.has(String(r.id).toUpperCase()));
          if (cloudMissingOnServer.length > 0) {
            adminFetch('/api/admin/interns/reconcile', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ records: cloudMissingOnServer })
            }).catch(() => {});
          }
          allInternsData = mergedWithCloud;
          if (window.UzairLocalDB) {
            window.UzairLocalDB.saveInterns(allInternsData).catch(() => {});
          }
          updateKPIs(allInternsData);
          filterAndRenderInterns();
          updateOfflineStatusBadge(true, allInternsData.length, latestStorageStatus);
        }).catch(() => {});
      }
      return;
    }

    throw new Error((apiResult.json && apiResult.json.message) || 'Server error loading candidates');
  } catch (err) {
    console.warn('[Admin Portal] Online fetch failed, loading merged Cloud/IndexedDB records:', err);
    const cloudRecords = (typeof window.loadInternsFromCloud === 'function')
      ? await window.loadInternsFromCloud(2500).catch(() => [])
      : [];
    const fallbackMerged = mergeAdminInternSources(localRecords, cloudRecords || []);
    if (fallbackMerged.length > 0) {
      allInternsData = fallbackMerged;
      updateKPIs(allInternsData);
      filterAndRenderInterns();
      updateOfflineStatusBadge(false, fallbackMerged.length, latestStorageStatus);
      if (window.showAdminToast) {
        window.showAdminToast(`⚡ Offline Mode: Displaying ${fallbackMerged.length} candidates from local database`, 'info');
      }
      return;
    }
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; color:#EF4444; padding:24px;">Failed to load candidate records from server or local database.</td></tr>`;
    }
  }
}

function updateKPIs(interns) {
  document.getElementById('kpiTotalInterns').textContent = interns.length;
  document.getElementById('kpiPendingLetters').textContent = interns.filter(i => (i.status || '').includes('Pending')).length;
  document.getElementById('kpiActiveInterns').textContent = interns.filter(i => (i.status || '').includes('Active') || (i.status || '').includes('Released')).length;
  document.getElementById('kpiCompletedInterns').textContent = interns.filter(i => (i.status || '').includes('Completed')).length;
}

function filterAndRenderInterns() {
  const tbody = document.getElementById('internsTableBody');
  const mobileGrid = document.getElementById('internsMobileGrid');
  const countEl = document.getElementById('candidateCountVisible');
  if (!tbody) return;

  const q = (document.getElementById('internSearchInput')?.value || '').toLowerCase();
  const domain = document.getElementById('domainFilterSelect')?.value || 'ALL';
  const status = document.getElementById('statusFilterSelect')?.value || 'ALL';

  const filtered = allInternsData.filter(i => {
    const matchQ = !q || 
      (i.fullName && i.fullName.toLowerCase().includes(q)) ||
      (i.id && i.id.toLowerCase().includes(q)) ||
      (i.email && i.email.toLowerCase().includes(q)) ||
      (i.whatsapp && i.whatsapp.includes(q)) ||
      (i.institute && i.institute.toLowerCase().includes(q)) ||
      (i.city && i.city.toLowerCase().includes(q));

    const matchDomain = domain === 'ALL' || i.domain === domain;
    const matchStatus = status === 'ALL' || (i.status || '').includes(status);

    return matchQ && matchDomain && matchStatus;
  });

  if (countEl) countEl.textContent = filtered.length;

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:32px; color:#64748B;">No candidate records found matching current filters.</td></tr>`;
    if (mobileGrid) {
      mobileGrid.innerHTML = `<div style="text-align:center; padding:32px; color:#64748B; background:#FFFFFF; border:1px solid #E2E8F0; border-radius:12px;">No candidate records found matching current filters.</div>`;
    }
    return;
  }

  // 1. Render Desktop / Tablet Table Rows
  tbody.innerHTML = filtered.map(i => {
    const dateFormatted = i.createdAt ? new Date(i.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A';
    const isWaJoined = i.whatsappGroupJoined === 'Yes';
    const safeId = escapeAdminHtml(i.id);
    const safeName = escapeAdminHtml(i.fullName);
    const safeJsName = String(i.fullName || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const safeJsId = String(i.id || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const safeCity = escapeAdminHtml(i.city || 'Pakistan');
    const safeGender = escapeAdminHtml(i.gender || 'Student');
    const safeDomain = escapeAdminHtml(i.domain || '');
    const safeQual = escapeAdminHtml(i.qualification || 'N/A');
    const safeInst = escapeAdminHtml(i.institute || 'N/A');
    const safeWa = escapeAdminHtml(i.whatsapp || '');
    const safeEmail = escapeAdminHtml(i.email || '');
    const safePw = escapeAdminHtml(i.password || i.id || '');
    const statusStr = String(i.status || '');

    return `
      <tr>
        <td>
          <span class="id-tag" onclick="copyAdminId('${safeJsId}')" title="Click to copy ID" style="cursor:pointer;">${safeId} 📋</span>
          <span style="font-size:0.72rem; color:#64748B; display:block; margin-top:3px;">📅 ${dateFormatted}</span>
        </td>
        <td>
          <strong style="display:block; color:#0F172A; font-size:0.85rem;">${safeName}</strong>
          <span style="font-size:0.72rem; color:#64748B;">📍 ${safeCity} &bull; ${safeGender}</span>
        </td>
        <td><span class="domain-tag">${safeDomain}</span></td>
        <td>
          <div style="font-size:0.78rem; font-weight:700; color:#1E293B;">${safeQual}</div>
          <div style="font-size:0.72rem; color:#64748B; max-width:180px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${safeInst}">${safeInst}</div>
        </td>
        <td>
          <div style="font-weight:700;">
            <a href="https://wa.me/${(i.whatsapp||'').replace(/[^\d]/g, '')}" target="_blank" style="color:#059669; text-decoration:none;">${safeWa}</a>
            <span style="font-size:0.68rem; padding:1px 5px; border-radius:4px; margin-left:4px; font-weight:700; background:${isWaJoined ? '#DCFCE7' : '#FEF3C7'}; color:${isWaJoined ? '#15803D' : '#B45309'};">
              ${isWaJoined ? 'WA Group ✅' : 'WA Group ⏳'}
            </span>
          </div>
          <div style="font-size:0.72rem; color:#64748B;">${safeEmail}</div>
        </td>
        <td>
          <div style="font-family:'JetBrains Mono',monospace; font-size:0.72rem; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:6px; padding:4px 6px;">
            <div style="color:#0284C7; font-weight:700; word-break:break-all;">✉ ${safeEmail}</div>
            <div style="color:#D97706; font-weight:700; margin-top:2px;">🔑 <span title="Portal Password">${safePw}</span></div>
          </div>
        </td>
        <td>
          <select class="status-select-inline" onchange="quickUpdateStatus('${safeJsId}', this.value)">
            <option value="Application Received • Offer Letter Pending" ${statusStr.includes('Pending') ? 'selected' : ''}>⏳ Pending</option>
            <option value="Offer Letter Released • Active Intern" ${statusStr.includes('Released') ? 'selected' : ''}>📄 Offer Released</option>
            <option value="Active Intern • Milestone Review" ${statusStr.includes('Active') && !statusStr.includes('Released') ? 'selected' : ''}>🚀 Active Intern</option>
            <option value="Internship Completed • Certificate Awarded" ${statusStr.includes('Completed') ? 'selected' : ''}>🎓 Completed &amp; LOR</option>
            <option value="Application Rejected" ${statusStr.includes('Rejected') ? 'selected' : ''}>❌ Rejected</option>
          </select>
        </td>
        <td>
          <div class="action-btns-group">
            <a href="/certificate?id=${encodeURIComponent(i.id)}" onclick="event.preventDefault(); directPrintDocument(this.href, 'Completion Certificate', '${safeJsName}')" class="btn-act cert" style="background:#F59E0B; color:#FFFFFF;" title="Directly Print Official Completion Certificate">🖨️ Cert</a>
            <a href="/offer-letter?id=${encodeURIComponent(i.id)}" onclick="event.preventDefault(); directPrintDocument(this.href, 'Offer Letter', '${safeJsName}')" class="btn-act primary" title="Directly Print Official Offer Letter">🖨️ Offer</a>
            <a href="/recommendation-letter?id=${encodeURIComponent(i.id)}" onclick="event.preventDefault(); directPrintDocument(this.href, 'Recommendation Letter (LOR)', '${safeJsName}')" class="btn-act lor" title="Directly Print Official Recommendation Letter">🖨️ LOR</a>
            <a href="/experience-letter?id=${encodeURIComponent(i.id)}" onclick="event.preventDefault(); directPrintDocument(this.href, 'Experience Letter', '${safeJsName}')" class="btn-act" style="background:#8B5CF6; color:#FFFFFF;" title="Directly Print Official Experience Letter">🖨️ Exp</a>
            <a href="/verify?id=${encodeURIComponent(i.id)}" target="_blank" class="btn-act" title="Live QR Credential Verification">🛡️ QR</a>
            <button type="button" class="btn-act wa" onclick="openCandidateWhatsApp('${safeJsId}')" title="Send Official Links to Candidate via WhatsApp">💬 WA</button>
            <button type="button" class="btn-act" onclick="openEditModal('${safeJsId}')" title="Edit complete candidate profile">✏️</button>
            <button type="button" class="btn-act danger" onclick="deleteIntern('${safeJsId}', '${safeJsName}')" title="Delete record">🗑️</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  // 2. Render Mobile & Tablet Candidate Cards Grid
  if (mobileGrid) {
    mobileGrid.innerHTML = filtered.map(i => {
      const dateFormatted = i.createdAt ? new Date(i.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A';
      const isWaJoined = i.whatsappGroupJoined === 'Yes';
      const cleanWa = (i.whatsapp || '').replace(/[^\d]/g, '');
      const safeId = escapeAdminHtml(i.id);
      const safeName = escapeAdminHtml(i.fullName);
      const safeJsName = String(i.fullName || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      const safeJsId = String(i.id || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      const safeCity = escapeAdminHtml(i.city || 'Pakistan');
      const safeDomain = escapeAdminHtml(i.domain || '');
      const safeQual = escapeAdminHtml(i.qualification || 'Undergrad');
      const safeInst = escapeAdminHtml(i.institute || 'University');
      const safeDegree = escapeAdminHtml(i.degree || '');
      const safeWa = escapeAdminHtml(i.whatsapp || '');
      const safeEmail = escapeAdminHtml(i.email || '');
      const safePw = escapeAdminHtml(i.password || i.id || '');
      const statusStr = String(i.status || '');
      const taskCount = (i.tasksProgress && Array.isArray(i.tasksProgress.completedTasks)) ? i.tasksProgress.completedTasks.length : 0;

      return `
        <div class="cand-card">
          <div class="cand-card-top">
            <div>
              <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px; flex-wrap:wrap;">
                <span class="id-tag" onclick="copyAdminId('${safeJsId}')" style="cursor:pointer;" title="Click to copy ID">${safeId} 📋</span>
                <span class="domain-tag">${safeDomain}</span>
              </div>
              <h3 class="cand-card-name">${safeName}</h3>
              <div class="cand-card-meta">📅 Registered: ${dateFormatted} &bull; 📍 ${safeCity}${taskCount > 0 ? ` &bull; ✅ ${taskCount} Task${taskCount > 1 ? 's' : ''}` : ''}</div>
            </div>
            <div style="text-align:right;">
              <select class="status-select-inline" onchange="quickUpdateStatus('${safeJsId}', this.value)" style="margin-bottom:4px; max-width:180px;">
                <option value="Application Received • Offer Letter Pending" ${statusStr.includes('Pending') ? 'selected' : ''}>⏳ Pending</option>
                <option value="Offer Letter Released • Active Intern" ${statusStr.includes('Released') ? 'selected' : ''}>📄 Offer Released</option>
                <option value="Active Intern • Milestone Review" ${statusStr.includes('Active') && !statusStr.includes('Released') ? 'selected' : ''}>🚀 Active Intern</option>
                <option value="Internship Completed • Certificate Awarded" ${statusStr.includes('Completed') ? 'selected' : ''}>🎓 Completed &amp; LOR</option>
                <option value="Application Rejected" ${statusStr.includes('Rejected') ? 'selected' : ''}>❌ Rejected</option>
              </select>
            </div>
          </div>

          <div class="cand-card-details-grid">
            <div class="cand-card-cell">
              <span>Academic Profile</span>
              <strong title="${safeQual} • ${safeInst}">${safeQual}${safeDegree && safeDegree !== 'N/A' ? ` (${safeDegree})` : ''}</strong>
              <small style="color:#64748B; font-size:0.7rem; display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${safeInst}</small>
            </div>
            <div class="cand-card-cell">
              <span>Contact &amp; WhatsApp</span>
              <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
                <strong style="color:#059669;">
                  <a href="https://wa.me/${cleanWa}" target="_blank" style="color:#059669; text-decoration:none;">${safeWa}</a>
                </strong>
                <span style="font-size:0.65rem; padding:1px 4px; border-radius:4px; font-weight:700; background:${isWaJoined ? '#DCFCE7' : '#FEF3C7'}; color:${isWaJoined ? '#15803D' : '#B45309'};">
                  ${isWaJoined ? 'WA Group ✅' : 'WA Group ⏳'}
                </span>
              </div>
              <small style="color:#64748B; font-size:0.7rem; display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${safeEmail}</small>
            </div>
          </div>

          <!-- Portal Account Credentials on Mobile Card -->
          <div style="margin:8px 0 10px; background:#F0FDF4; border:1px solid #BBF7D0; border-radius:8px; padding:6px 10px; font-size:0.75rem; font-family:'JetBrains Mono',monospace;">
            <div style="color:#166534; font-weight:700;">🔑 Portal Account:</div>
            <div style="color:#0369A1;">✉ ${safeEmail}</div>
            <div style="color:#D97706; font-weight:700;">Password: ${safePw}</div>
          </div>

          <div class="cand-card-actions">
            <a href="/certificate?id=${encodeURIComponent(i.id)}" onclick="event.preventDefault(); directPrintDocument(this.href, 'Completion Certificate', '${safeJsName}')" class="btn-act cert" style="background:#F59E0B; color:#FFFFFF;" title="Directly Print Official Completion Certificate">🖨️ Cert</a>
            <a href="/offer-letter?id=${encodeURIComponent(i.id)}" onclick="event.preventDefault(); directPrintDocument(this.href, 'Offer Letter', '${safeJsName}')" class="btn-act primary" title="Directly Print Official Offer Letter">🖨️ Offer</a>
            <a href="/recommendation-letter?id=${encodeURIComponent(i.id)}" onclick="event.preventDefault(); directPrintDocument(this.href, 'Recommendation Letter (LOR)', '${safeJsName}')" class="btn-act lor" title="Directly Print Official Recommendation Letter">🖨️ LOR</a>
            <a href="/experience-letter?id=${encodeURIComponent(i.id)}" onclick="event.preventDefault(); directPrintDocument(this.href, 'Experience Letter', '${safeJsName}')" class="btn-act" style="background:#8B5CF6; color:#FFFFFF;" title="Directly Print Official Experience Letter">🖨️ Exp</a>
            <a href="/verify?id=${encodeURIComponent(i.id)}" target="_blank" class="btn-act" title="Live QR Credential Verification">🛡️ QR</a>
            <button type="button" class="btn-act wa" onclick="openCandidateWhatsApp('${safeJsId}')" title="Send Official Links to Candidate via WhatsApp">💬 WA</button>
            <button type="button" class="btn-act" onclick="openEditModal('${safeJsId}')" title="Edit complete candidate profile">✏️ Edit</button>
            <button type="button" class="btn-act danger" onclick="deleteIntern('${safeJsId}', '${safeJsName}')" title="Delete record">🗑️</button>
          </div>
        </div>
      `;
    }).join('');
  }
}

// Candidate View Switcher (Cards is Default, Table when converted)
window.switchCandidateView = function(mode) {
  const tableBox = document.getElementById('internsTableBox');
  const cardGrid = document.getElementById('internsMobileGrid');
  const btnTable = document.getElementById('btnViewTable');
  const btnCards = document.getElementById('btnViewCards');

  const targetMode = mode === 'table' ? 'table' : 'cards';
  try { localStorage.setItem('admin_intern_view', targetMode); } catch(e) {}

  if (targetMode === 'cards') {
    if (tableBox) {
      tableBox.style.display = 'none';
      tableBox.classList.add('hide-on-mobile-cards');
    }
    if (cardGrid) {
      cardGrid.style.display = 'grid';
    }
    if (btnCards) btnCards.classList.add('active');
    if (btnTable) btnTable.classList.remove('active');
  } else {
    if (tableBox) {
      tableBox.style.display = 'block';
      tableBox.classList.remove('hide-on-mobile-cards');
    }
    if (cardGrid) {
      cardGrid.style.display = 'none';
    }
    if (btnTable) btnTable.classList.add('active');
    if (btnCards) btnCards.classList.remove('active');
  }
};

// Inline status update
window.quickUpdateStatus = async function(id, newStatus) {
  const existingRecord = allInternsData.find(i => i.id && i.id.toUpperCase() === String(id || '').toUpperCase()) || null;
  try {
    const res = await adminFetch(`/api/admin/interns/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus, _fallbackRecord: existingRecord })
    });
    const json = await res.json();
    if (res.ok && json.success) {
      if (json.data && typeof window.saveInternToCloud === 'function') {
        window.saveInternToCloud(json.data);
      }
      window.showAdminToast(`Updated status for ${existingRecord ? existingRecord.fullName : id}.`, 'success');
      loadInterns();
    } else {
      window.showAdminToast((json && json.message) || 'Failed to update status.', 'error');
      loadInterns();
    }
  } catch (err) {
    window.showAdminToast('Connection error updating status.', 'error');
  }
};

// Open candidate WhatsApp with direct official letter links
window.openCandidateWhatsApp = function(id) {
  const intern = allInternsData.find(i => i.id === id);
  if (!intern) return;

  const rawNum = (intern.whatsapp || '').replace(/[^0-9]/g, '');
  if (!rawNum) {
    window.showAdminToast('No WhatsApp number on file for this candidate.', 'warning');
    return;
  }

  const origin = window.location.origin;
  const isCompleted = (intern.status || '').toLowerCase().includes('completed');
  const certLine = isCompleted ? `🎓 Certificate of Completion: ${origin}/certificate?id=${intern.id}\n💼 Experience Letter: ${origin}/experience-letter?id=${intern.id}\n` : '';

  const msg = 
    `Dear ${intern.fullName},\n\n` +
    `Congratulations! Here are your official credentials from Uzair AI Studio:\n\n` +
    certLine +
    `📄 Internship Offer Letter: ${origin}/offer-letter?id=${intern.id}\n` +
    `📜 Letter of Recommendation: ${origin}/recommendation-letter?id=${intern.id}\n` +
    `🔍 Live QR Verification Badge: ${origin}/verify?id=${intern.id}\n` +
    `Candidate Ref ID: ${intern.id}\n\n` +
    `Best Regards,\nMuhammad Uzair (Founder & Lead Architect)\nUzair AI Studio`;

  window.open(`https://wa.me/${rawNum}?text=${encodeURIComponent(msg)}`, '_blank');
};

function renderEditModalTaskSubmissions(intern) {
  const box = document.getElementById('editTaskSubmissionsBox');
  if (!box) return;
  const tp = intern && intern.tasksProgress ? intern.tasksProgress : {};
  const completedWeeks = Array.isArray(tp.completedWeeks) ? tp.completedWeeks : [];
  const completedTasks = Array.isArray(tp.completedTasks) ? tp.completedTasks : [];
  const submissions = tp.submissions && typeof tp.submissions === 'object' ? tp.submissions : {};
  const subEntries = Object.entries(submissions);

  let listHtml = '';
  if (subEntries.length > 0) {
    listHtml = `<div class="task-sub-list">${subEntries.map(([taskId, sub]) => {
      const linkStr = sub && sub.link ? String(sub.link).trim() : '';
      const safeHref = safeAdminHttpUrl(linkStr);
      const notesStr = sub && sub.notes ? String(sub.notes).trim() : '';
      const updatedStr = sub && sub.updatedAt ? new Date(sub.updatedAt).toLocaleString() : '';
      return `
        <div class="task-sub-item">
          <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <strong style="color:#0F172A;">Task ${escapeAdminHtml(taskId)}</strong>
            ${updatedStr ? `<span style="font-size:0.72rem; color:#64748B;">${escapeAdminHtml(updatedStr)}</span>` : ''}
          </div>
          ${safeHref
            ? `<a href="${escapeAdminHtml(safeHref)}" target="_blank" rel="noopener noreferrer">${escapeAdminHtml(safeHref)}</a>`
            : (linkStr ? `<span style="color:#475569; word-break:break-all;">${escapeAdminHtml(linkStr)}</span>` : '')}
          ${notesStr ? `<span style="color:#475569; font-size:0.76rem;">${escapeAdminHtml(notesStr)}</span>` : ''}
        </div>
      `;
    }).join('')}</div>`;
  } else {
    listHtml = `<div style="color:#64748B; font-size:0.78rem;">No task links submitted via Intern Portal yet.</div>`;
  }

  box.innerHTML = `
    <div class="task-sub-meta">
      <span class="task-sub-chip">📅 Current Week: ${Number(tp.currentWeek || 1)}</span>
      <span class="task-sub-chip">🏁 Completed Weeks: ${completedWeeks.length}</span>
      <span class="task-sub-chip">✅ Completed Tasks: ${completedTasks.length}</span>
      <span class="task-sub-chip">🔗 Submissions: ${subEntries.length}</span>
    </div>
    ${listHtml}
  `;
}

// Open Edit Modal (Full Apply-Form + Admin Field Population)
window.openEditModal = function(id) {
  const intern = allInternsData.find(i => i.id && i.id.toUpperCase() === String(id || '').toUpperCase());
  if (!intern) {
    window.showAdminToast('Unable to locate intern record in list. Refreshing...', 'warning');
    loadInterns();
    return;
  }

  showEditModalAlert('');

  const inferredTrack = String(intern.trackDuration || intern.duration || '').includes('6') ? '6 Months' : '2 Months';

  document.getElementById('modalInternId').textContent = intern.id;
  document.getElementById('editModalId').value = intern.id;
  document.getElementById('editPortalEmail').value = intern.email || '';
  document.getElementById('editPortalPassword').value = intern.password || intern.id;
  document.getElementById('editFullName').value = intern.fullName || '';
  setSelectValueWithFallback(document.getElementById('editGender'), intern.gender, 'Not Specified');

  if (document.getElementById('editWhatsapp')) document.getElementById('editWhatsapp').value = intern.whatsapp || '';
  if (document.getElementById('editCity')) document.getElementById('editCity').value = intern.city || '';
  if (document.getElementById('editDob')) document.getElementById('editDob').value = intern.dob || '';
  setSelectValueWithFallback(
    document.getElementById('editWhatsappJoined'),
    /^yes$/i.test(String(intern.whatsappGroupJoined || '')) ? 'Yes' : 'No',
    'No'
  );

  setSelectValueWithFallback(document.getElementById('editQualification'), intern.qualification, 'Bachelors');
  if (document.getElementById('editInstitute')) document.getElementById('editInstitute').value = intern.institute || '';
  if (document.getElementById('editDegree')) document.getElementById('editDegree').value = intern.degree || '';

  setSelectValueWithFallback(document.getElementById('editDomain'), intern.domain, 'Generative AI');
  setSelectValueWithFallback(document.getElementById('editStatus'), intern.status, 'Application Received • Offer Letter Pending');
  setSelectValueWithFallback(document.getElementById('editTrackDuration'), inferredTrack, '2 Months');

  if (document.getElementById('editProgram')) {
    document.getElementById('editProgram').value = intern.program || (inferredTrack === '6 Months'
      ? 'Advanced Engineering Fellowship - 6 Months'
      : 'Internship & Training Program - 2 Months');
  }
  document.getElementById('editDuration').value = intern.duration || (inferredTrack === '6 Months'
    ? '6 Months (180 Days / 24 Weeks)'
    : '2 Months (60 Days / 8 Weeks)');
  document.getElementById('editBatch').value = intern.batch || '2026 AI Department Batch';
  if (document.getElementById('editMentor')) {
    document.getElementById('editMentor').value = intern.mentor || 'Muhammad Uzair (Founder & Lead Architect)';
  }
  if (document.getElementById('editStipend')) {
    document.getElementById('editStipend').value = intern.stipend || '';
  }

  document.getElementById('editStartDate').value = intern.startDate || (intern.createdAt ? intern.createdAt.split('T')[0] : '');
  document.getElementById('editCompletionDate').value = intern.completionDate || '';
  document.getElementById('editIssueDate').value = intern.issueDate || '';
  document.getElementById('editRecommendationDate').value = intern.recommendationDate || '';
  document.getElementById('editNotes').value = intern.notes || '';

  renderEditModalTaskSubmissions(intern);

  // Direct letter links with 1-click direct print
  const modalCert = document.getElementById('modalCertLink');
  if (modalCert) {
    modalCert.href = `/certificate?id=${encodeURIComponent(intern.id)}`;
    modalCert.onclick = (e) => { e.preventDefault(); directPrintDocument(modalCert.href, 'Completion Certificate', intern.fullName); };
  }
  const modalOffer = document.getElementById('modalOfferLink');
  if (modalOffer) {
    modalOffer.href = `/offer-letter?id=${encodeURIComponent(intern.id)}`;
    modalOffer.onclick = (e) => { e.preventDefault(); directPrintDocument(modalOffer.href, 'Offer Letter', intern.fullName); };
  }
  const modalLor = document.getElementById('modalLorLink');
  if (modalLor) {
    modalLor.href = `/recommendation-letter?id=${encodeURIComponent(intern.id)}`;
    modalLor.onclick = (e) => { e.preventDefault(); directPrintDocument(modalLor.href, 'Recommendation Letter (LOR)', intern.fullName); };
  }
  const modalExp = document.getElementById('modalExpLink');
  if (modalExp) {
    modalExp.href = `/experience-letter?id=${encodeURIComponent(intern.id)}`;
    modalExp.onclick = (e) => { e.preventDefault(); directPrintDocument(modalExp.href, 'Experience Letter', intern.fullName); };
  }
  const modalVerify = document.getElementById('modalVerifyLink');
  if (modalVerify) modalVerify.href = `/verify?id=${encodeURIComponent(intern.id)}`;

  document.getElementById('editInternModal').style.display = 'flex';
};

// Delete intern
window.deleteIntern = async function(id, name) {
  if (!confirm(`Are you sure you want to permanently delete the application of "${name}" (${id})?`)) return;

  try {
    const res = await adminFetch(`/api/admin/interns/${encodeURIComponent(id)}`, { method: 'DELETE' });
    const json = await res.json();
    if (res.ok && json.success) {
      recordDeletedInternId(id);
      allInternsData = allInternsData.filter(item => String(item.id || '').toUpperCase() !== String(id).toUpperCase());
      if (window.UzairLocalDB && typeof window.UzairLocalDB.deleteIntern === 'function') {
        window.UzairLocalDB.deleteIntern(id).catch(() => {});
      }
      if (typeof window.deleteInternFromCloud === 'function') {
        window.deleteInternFromCloud(id);
      }
      updateKPIs(allInternsData);
      filterAndRenderInterns();
      window.showAdminToast(`Deleted record for ${name || id}.`, 'success');
      loadInterns();
    } else {
      window.showAdminToast((json && json.message) || 'Unable to delete intern record.', 'error');
    }
  } catch (err) {
    window.showAdminToast('Error deleting intern record.', 'error');
  }
};

/* ============================================================
   ADMIN DIRECT PRINT ENGINE & TOAST NOTIFIER
   Triggers instant print dialog for official candidate documents
   without navigating away to another page.
   ============================================================ */
window.showAdminToast = function(message, type = 'info') {
  let toast = document.getElementById('adminGlobalToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'adminGlobalToast';
    toast.className = 'admin-toast';
    document.body.appendChild(toast);
  }

  const iconMap = {
    info: 'ℹ️',
    success: '✅',
    warning: '⚠️',
    error: '❌'
  };

  toast.className = `admin-toast ${type} show`;
  toast.innerHTML = `<span class="toast-icon">${iconMap[type] || 'ℹ️'}</span><span class="toast-msg">${message}</span>`;

  clearTimeout(window.__adminToastTimer);
  window.__adminToastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 4200);
};

window.directPrintDocument = function(rawUrl, docTitle, candidateName) {
  if (!rawUrl || rawUrl === '#' || rawUrl.endsWith('#')) {
    window.showAdminToast('⚠️ Document link is not ready yet.', 'warning');
    return;
  }

  const cleanName = candidateName || 'Candidate';
  const cleanTitle = docTitle || 'Official Document';

  window.showAdminToast(`🖨️ Opening print dialog for ${cleanTitle} (${cleanName})...`, 'info');

  // Remove existing frame if any to ensure clean print cycle
  const oldFrame = document.getElementById('adminDocumentPrintFrame');
  if (oldFrame) {
    try { oldFrame.remove(); } catch(e) {}
  }

  const printFrame = document.createElement('iframe');
  printFrame.id = 'adminDocumentPrintFrame';
  printFrame.name = 'adminDocumentPrintFrame';
  // Use exact standard A4 proportions for accurate print layout engine, positioned off-screen
  printFrame.style.position = 'fixed';
  printFrame.style.left = '-9999px';
  printFrame.style.top = '-9999px';
  printFrame.style.width = '794px';
  printFrame.style.height = '1123px';
  printFrame.style.border = 'none';
  printFrame.style.opacity = '0';
  printFrame.style.pointerEvents = 'none';
  printFrame.style.zIndex = '-9999';
  document.body.appendChild(printFrame);

  const sep = rawUrl.includes('?') ? '&' : '?';
  const targetUrl = `${rawUrl}${sep}autoprint=1&ts=${Date.now()}`;

  let printExecuted = false;
  const executePrint = () => {
    if (printExecuted) return;
    printExecuted = true;
    try {
      if (printFrame.contentWindow) {
        printFrame.contentWindow.focus();
        printFrame.contentWindow.print();
        window.showAdminToast(`✅ Ready to print: ${cleanName}'s ${cleanTitle}`, 'success');
      }
    } catch (err) {
      console.warn('Direct print execution fallback:', err);
      // Graceful fallback to opening in new tab if iframe printing is restricted
      window.open(rawUrl, '_blank');
    }
  };

  // 1. PostMessage notification from inside the document once async data & QR are painted
  const handleMsg = (ev) => {
    if (ev.data && ev.data.type === 'UZAIR_DOC_PRINTED') {
      window.removeEventListener('message', handleMsg);
      executePrint();
    }
  };
  window.addEventListener('message', handleMsg);

  // 2. Fallback timeout after frame load in case postMessage didn't fire
  printFrame.onload = () => {
    setTimeout(() => {
      window.removeEventListener('message', handleMsg);
      executePrint();
    }, 750);
  };

  printFrame.src = targetUrl;
};

/* ============================================================
   4. ANALYTICS CHARTS & TELEMETRY
   ============================================================ */
let currentAnalyticsStats = null;
let currentActivityFeed = [];
let currentActFilter = 'ALL';
let currentAnalyticsPeriod = 'all';

function initAnalyticsTab() {
  // Timeframe selector buttons
  const tfBtns = document.querySelectorAll('#analyticsTimeframeGroup .timeframe-btn');
  tfBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tfBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const period = btn.dataset.period || 'all';
      currentAnalyticsPeriod = period;
      renderAnalyticsCharts(period);
    });
  });

  // Refresh Telemetry
  const btnRefresh = document.getElementById('btnRefreshAnalytics');
  if (btnRefresh) {
    btnRefresh.addEventListener('click', () => {
      btnRefresh.style.opacity = '0.6';
      renderAnalyticsCharts(currentAnalyticsPeriod).finally(() => {
        setTimeout(() => { btnRefresh.style.opacity = '1'; }, 500);
      });
    });
  }

  // Export Analytics CSV
  const btnExport = document.getElementById('btnExportAnalyticsCsv');
  if (btnExport) {
    btnExport.addEventListener('click', exportAnalyticsCsv);
  }

  // Live Activity category filter tabs
  const actTabs = document.querySelectorAll('#activityFilterTabs .view-btn');
  actTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      actTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentActFilter = tab.dataset.actFilter || 'ALL';
      renderFilteredActivityFeed();
    });
  });
}

async function renderAnalyticsCharts(period = currentAnalyticsPeriod || 'all') {
  currentAnalyticsPeriod = period;
  const domainBox = document.getElementById('domainBarsContainer');
  const statusBox = document.getElementById('statusBarsContainer');
  const academicBox = document.getElementById('academicBarsContainer');

  try {
    const res = await adminFetch(`/api/admin/stats?period=${encodeURIComponent(period)}`);
    const json = await res.json();
    if (!json.success) return;

    const stats = json.stats;
    currentAnalyticsStats = stats;
    currentActivityFeed = stats.activityFeed || [];

    const domainCounts = stats.domainBreakdown || {};
    const statusCounts = stats.statusBreakdown || {};
    const universityCounts = stats.universityBreakdown || {};
    const qualificationCounts = stats.qualificationBreakdown || {};

    // Top KPI counters - adjust dynamically by timeframe if filtered
    const elTotal = document.getElementById('analyticsTotalCandidates');
    const elAccept = document.getElementById('analyticsAcceptanceRate');
    const elActive = document.getElementById('analyticsActiveInterns');
    const elCertified = document.getElementById('analyticsCertifiedGrads');
    const elInquiries = document.getElementById('analyticsTotalInquiries');
    const elCandSub = document.getElementById('analyticsCandidateSub');

    let totalCandidateMetric = stats.totalInterns || 0;
    let totalInquiriesMetric = (stats.totalClientConsultations || 0) + (stats.totalArchitecturePlans || 0);

    if (period !== 'all' && stats.timeframeStats && stats.timeframeStats[period]) {
      const tf = stats.timeframeStats[period];
      totalCandidateMetric = tf.interns;
      totalInquiriesMetric = tf.inquiries;
      const periodLabels = {
        '30d': 'Past 30 Days',
        '7d': 'Past 7 Days',
        'today': 'Today Only'
      };
      if (elCandSub) elCandSub.textContent = `● Timeframe: ${periodLabels[period] || period}`;
    } else {
      if (elCandSub) elCandSub.textContent = '● Across All Domains';
    }

    if (elTotal) elTotal.textContent = totalCandidateMetric;
    if (elAccept) elAccept.textContent = `${stats.acceptanceRate || 0}%`;
    if (elActive) elActive.textContent = stats.activeInterns || 0;
    if (elCertified) elCertified.textContent = stats.completedInterns || 0;
    if (elInquiries) elInquiries.textContent = totalInquiriesMetric;

    // Render 14-Day Velocity Area & Line Chart
    renderVelocitySvgChart(stats.dailyTrend || []);

    const total = Math.max(stats.totalInterns || 1, 1);

    // 1. Domain Popularity Progress Bars
    const domainColorMap = {
      'Generative AI': 'linear-gradient(90deg, #1D4ED8 0%, #3B82F6 100%)',
      'Data Science': 'linear-gradient(90deg, #0284C7 0%, #06B6D4 100%)',
      'Web Development': 'linear-gradient(90deg, #4F46E5 0%, #6366F1 100%)',
      'Python Development': 'linear-gradient(90deg, #059669 0%, #10B981 100%)',
      'Front-End Development': 'linear-gradient(90deg, #D97706 0%, #F59E0B 100%)'
    };

    if (domainBox) {
      const keys = Object.keys(domainCounts);
      if (!keys.length) {
        domainBox.innerHTML = '<p style="color:#64748B; font-size:0.85rem;">No candidate domain registrations recorded yet.</p>';
      } else {
        domainBox.innerHTML = keys.map(dom => {
          const cnt = domainCounts[dom];
          const pct = Math.round((cnt / total) * 100);
          const color = domainColorMap[dom] || 'linear-gradient(90deg, #2563EB 0%, #38BDF8 100%)';
          return `
            <div style="margin-bottom:14px;">
              <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.825rem; font-weight:700; margin-bottom:5px;">
                <span style="color:#0F172A;">${dom}</span>
                <span style="color:#475569; font-weight:800;">${cnt} candidate${cnt > 1 ? 's' : ''} <span style="color:#2563EB;">(${pct}%)</span></span>
              </div>
              <div style="background:#F1F5F9; height:10px; border-radius:999px; overflow:hidden; border:1px solid #E2E8F0;">
                <div style="background:${color}; width:${pct}%; height:100%; border-radius:999px; transition:width 0.8s cubic-bezier(0.4, 0, 0.2, 1);"></div>
              </div>
            </div>
          `;
        }).join('');
      }
    }

    // 2. Candidate Funnel Progression
    if (statusBox) {
      const activeCnt = stats.activeInterns || 0;
      const completedCnt = stats.completedInterns || 0;

      const funnelStages = [
        { label: 'Step 1: Application Received & Verified', count: total, color: '#2563EB', icon: '📝' },
        { label: 'Step 2: Offer Letter Issued & Dispatched', count: activeCnt + completedCnt, color: '#0284C7', icon: '📄' },
        { label: 'Step 3: Active Sprint In Progress', count: activeCnt, color: '#059669', icon: '🚀' },
        { label: 'Step 4: Certified Graduate with LOR', count: completedCnt, color: '#10B981', icon: '🎓' }
      ];

      statusBox.innerHTML = funnelStages.map(st => {
        const pct = Math.round((st.count / total) * 100);
        return `
          <div style="margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.825rem; font-weight:700; margin-bottom:5px;">
              <span>${st.icon} ${st.label}</span>
              <span style="color:#0F172A; font-weight:800;">${st.count} <span style="color:#64748B; font-weight:600;">(${pct}%)</span></span>
            </div>
            <div style="background:#F1F5F9; height:10px; border-radius:999px; overflow:hidden; border:1px solid #E2E8F0;">
              <div style="background:${st.color}; width:${pct}%; height:100%; border-radius:999px; transition:width 0.8s ease;"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    // 3. Academic Backgrounds & Institutes
    if (academicBox) {
      const uKeys = Object.keys(universityCounts);
      const qKeys = Object.keys(qualificationCounts);

      let html = '<div style="margin-bottom:14px;"><strong style="display:block; font-size:0.75rem; text-transform:uppercase; color:#64748B; margin-bottom:8px; letter-spacing:0.04em;">Top Universities</strong>';
      if (!uKeys.length) {
        html += '<p style="color:#64748B; font-size:0.8rem;">No academic institutions logged.</p>';
      } else {
        html += uKeys.slice(0, 4).map(u => `
          <div style="display:flex; justify-content:space-between; font-size:0.8rem; padding:5px 0; border-bottom:1px dashed #F1F5F9;">
            <span style="font-weight:600; color:#1E293B;">🏛️ ${u}</span>
            <span style="font-weight:700; color:#1D4ED8;">${universityCounts[u]}</span>
          </div>
        `).join('');
      }
      html += '</div>';

      html += '<div><strong style="display:block; font-size:0.75rem; text-transform:uppercase; color:#64748B; margin-bottom:8px; letter-spacing:0.04em;">Degree Qualifications</strong><div style="display:flex; gap:6px; flex-wrap:wrap;">';
      if (!qKeys.length) {
        html += '<p style="color:#64748B; font-size:0.8rem;">No qualifications recorded.</p>';
      } else {
        html += qKeys.map(q => `
          <span style="background:#EFF6FF; border:1px solid #BFDBFE; color:#1D4ED8; font-size:0.75rem; font-weight:700; padding:3px 8px; border-radius:6px;">
            ${q} (${qualificationCounts[q]})
          </span>
        `).join('');
      }
      html += '</div></div>';

      academicBox.innerHTML = html;
    }

    // 4. Render Live Activity Stream
    renderFilteredActivityFeed();

  } catch (err) {
    console.error('Analytics load error:', err);
  }
}

// Draw Responsive High-Definition SVG Velocity Area & Line Chart
function renderVelocitySvgChart(dailyTrend) {
  const container = document.getElementById('analyticsSvgChartWrap');
  if (!container) return;

  if (!dailyTrend || !dailyTrend.length) {
    container.innerHTML = `<div style="text-align:center; padding:40px; color:#64748B; font-size:0.85rem;">No historical registration trend data available yet.</div>`;
    return;
  }

  const W = 760;
  const H = 210;
  const padLeft = 45;
  const padRight = 25;
  const padTop = 25;
  const padBottom = 35;
  const plotW = W - padLeft - padRight;
  const plotH = H - padTop - padBottom;
  const baseY = padTop + plotH;

  const maxVal = Math.max(
    ...dailyTrend.map(d => Math.max(d.interns || 0, d.inquiries || 0)),
    3
  );

  const n = dailyTrend.length;
  const xStep = n > 1 ? plotW / (n - 1) : plotW;

  const getX = (i) => padLeft + i * xStep;
  const getY = (val) => padTop + plotH - ((val / maxVal) * plotH);

  // Points for Interns (Blue)
  const ptsInterns = dailyTrend.map((d, i) => ({ x: getX(i), y: getY(d.interns || 0), val: d.interns || 0, label: d.label, date: d.date }));
  // Points for Inquiries (Purple)
  const ptsInquiries = dailyTrend.map((d, i) => ({ x: getX(i), y: getY(d.inquiries || 0), val: d.inquiries || 0, label: d.label, date: d.date }));

  function buildPathD(pts) {
    if (!pts.length) return '';
    return pts.map((p, i) => (i === 0 ? `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}` : `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)).join(' ');
  }

  const lineInterns = buildPathD(ptsInterns);
  const areaInterns = `${lineInterns} L ${ptsInterns[ptsInterns.length - 1].x.toFixed(1)} ${baseY} L ${ptsInterns[0].x.toFixed(1)} ${baseY} Z`;

  const lineInquiries = buildPathD(ptsInquiries);
  const areaInquiries = `${lineInquiries} L ${ptsInquiries[ptsInquiries.length - 1].x.toFixed(1)} ${baseY} L ${ptsInquiries[0].x.toFixed(1)} ${baseY} Z`;

  // Gridlines & Y-axis labels
  const gridSteps = [0, Math.ceil(maxVal / 2), maxVal];
  const gridLines = gridSteps.map(v => {
    const yPos = getY(v);
    return `
      <line x1="${padLeft}" y1="${yPos}" x2="${W - padRight}" y2="${yPos}" stroke="#F1F5F9" stroke-width="1.2" stroke-dasharray="3,3" />
      <text x="${padLeft - 8}" y="${yPos + 4}" fill="#94A3B8" font-size="10" font-weight="700" text-anchor="end" font-family="'JetBrains Mono', monospace">${v}</text>
    `;
  }).join('');

  // X-axis date labels
  const stepMod = n > 10 ? 2 : 1;
  const xLabels = dailyTrend.map((d, i) => {
    if (i % stepMod !== 0 && i !== n - 1) return '';
    const xPos = getX(i);
    return `<text x="${xPos}" y="${baseY + 18}" fill="#64748B" font-size="10" font-weight="600" text-anchor="middle">${d.label}</text>`;
  }).join('');

  // Interactive dots
  const dotsInterns = ptsInterns.map(p => `
    <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#2563EB" stroke="#FFFFFF" stroke-width="2" style="cursor:pointer;">
      <title>${p.label} (${p.date}): ${p.val} Verified Candidate${p.val === 1 ? '' : 's'}</title>
    </circle>
  `).join('');

  const dotsInquiries = ptsInquiries.map(p => `
    <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#8B5CF6" stroke="#FFFFFF" stroke-width="2" style="cursor:pointer;">
      <title>${p.label} (${p.date}): ${p.val} Client Brief${p.val === 1 ? '' : 's'}</title>
    </circle>
  `).join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" style="width:100%; height:100%;">
      <defs>
        <linearGradient id="chartGradCandidates" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2563EB" stop-opacity="0.28" />
          <stop offset="100%" stop-color="#2563EB" stop-opacity="0.01" />
        </linearGradient>
        <linearGradient id="chartGradInquiries" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#8B5CF6" stop-opacity="0.24" />
          <stop offset="100%" stop-color="#8B5CF6" stop-opacity="0.01" />
        </linearGradient>
      </defs>

      <!-- Dotted Gridlines -->
      ${gridLines}

      <!-- Baseline -->
      <line x1="${padLeft}" y1="${baseY}" x2="${W - padRight}" y2="${baseY}" stroke="#E2E8F0" stroke-width="1.5" />

      <!-- Gradient Area Fills -->
      <path d="${areaInterns}" fill="url(#chartGradCandidates)" />
      <path d="${areaInquiries}" fill="url(#chartGradInquiries)" />

      <!-- Trend Lines -->
      <path d="${lineInterns}" fill="none" stroke="#2563EB" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
      <path d="${lineInquiries}" fill="none" stroke="#8B5CF6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />

      <!-- X-axis Date Markers -->
      ${xLabels}

      <!-- Interactive Data Dots with Native Tooltips -->
      ${dotsInquiries}
      ${dotsInterns}
    </svg>
  `;
}

// Filtered Activity Feed Renderer
function renderFilteredActivityFeed() {
  const activityBox = document.getElementById('activityFeedContainer');
  if (!activityBox) return;

  const filtered = (currentActivityFeed || []).filter(act => {
    if (currentActFilter === 'ALL') return true;
    if (currentActFilter === 'intern') {
      return act.type === 'intern' || (act.title && (act.title.includes('Candidate') || act.title.includes('Intern') || act.title.includes('Offer')));
    }
    if (currentActFilter === 'client') {
      return act.type === 'client' || (act.title && (act.title.includes('Consultation') || act.title.includes('Scope') || act.title.includes('Strategy') || act.title.includes('Architecture')));
    }
    return true;
  });

  if (!filtered.length) {
    activityBox.innerHTML = '<p style="color:#64748B; font-size:0.85rem; padding:12px; text-align:center;">No matching activity logged for this category.</p>';
    return;
  }

  activityBox.innerHTML = filtered.map(act => {
    let timeStr = 'Recent';
    if (act.timestamp && act.timestamp !== 'Recent') {
      const p = new Date(act.timestamp);
      if (!isNaN(p.getTime())) {
        timeStr = p.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      } else {
        timeStr = act.timestamp;
      }
    }
    return `
      <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:10px; padding:10px 12px; display:flex; align-items:center; gap:10px;">
        <span style="font-size:1.25rem;">${act.icon || '📌'}</span>
        <div style="flex:1; min-width:0;">
          <strong style="display:block; font-size:0.825rem; color:#0F172A; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${act.title}</strong>
          <span style="font-size:0.725rem; color:#64748B;">${act.subtitle}</span>
        </div>
        <span style="font-size:0.68rem; color:#94A3B8; font-weight:600; white-space:nowrap;">${timeStr}</span>
      </div>
    `;
  }).join('');
}

// Export Comprehensive Analytics Report CSV
function exportAnalyticsCsv() {
  if (!currentAnalyticsStats) {
    alert('Analytics data is still loading. Please try again in a moment.');
    return;
  }
  const s = currentAnalyticsStats;
  let csv = '=== UZAIR AI STUDIO - EXECUTIVE ANALYTICS & TELEMETRY REPORT ===\n';
  csv += `Generated At,"${new Date().toISOString()}"\n\n`;

  csv += '--- KEY METRICS SUMMARY ---\n';
  csv += 'Metric,Value\n';
  csv += `Total Registered Candidates,${s.totalInterns || 0}\n`;
  csv += `Acceptance Rate,${s.acceptanceRate || 0}%\n`;
  csv += `Active Sprint Interns,${s.activeInterns || 0}\n`;
  csv += `Certified Graduates (LOR Ready),${s.completedInterns || 0}\n`;
  csv += `Client Consultations Booked,${(s.totalClientConsultations || 0) + (s.totalArchitecturePlans || 0)}\n\n`;

  csv += '--- DOMAIN BREAKDOWN ---\n';
  csv += 'Domain,Candidate Count,Share Percentage\n';
  const total = Math.max(s.totalInterns || 1, 1);
  const doms = s.domainBreakdown || {};
  Object.keys(doms).forEach(d => {
    const cnt = doms[d];
    const pct = Math.round((cnt / total) * 100);
    csv += `"${d}",${cnt},${pct}%\n`;
  });
  csv += '\n';

  csv += '--- 14-DAY VELOCITY DAILY TREND ---\n';
  csv += 'Date,Label,Candidates,Client Inquiries\n';
  const daily = s.dailyTrend || [];
  daily.forEach(d => {
    csv += `"${d.date}","${d.label}",${d.interns || 0},${d.inquiries || 0}\n`;
  });
  csv += '\n';

  csv += '--- RECENT TELEMETRY EVENT LOG ---\n';
  csv += 'Timestamp,Category,Event Title,Details\n';
  const acts = s.activityFeed || [];
  acts.forEach(a => {
    csv += `"${a.timestamp || ''}","${a.type || 'system'}","${(a.title || '').replace(/"/g, '""')}","${(a.subtitle || '').replace(/"/g, '""')}"\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Uzair_AI_Studio_Analytics_Report_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/* ============================================================
   5. ARCHITECTURE & STRATEGY CONSULTATIONS (ENTERPRISE MANAGEMENT)
   ============================================================ */
let filteredConsultations = [];

function initConsultationsManager() {
  const btnRefresh = document.getElementById('btnRefreshConsultations');
  const searchInput = document.getElementById('consultationSearchInput');
  const typeSelect = document.getElementById('consultationTypeSelect');
  const statusSelect = document.getElementById('consultationStatusSelect');
  const btnExport = document.getElementById('btnExportConsultationsCsv');

  if (btnRefresh) btnRefresh.addEventListener('click', loadConsultations);
  if (searchInput) searchInput.addEventListener('input', filterAndRenderConsultations);
  if (typeSelect) typeSelect.addEventListener('change', filterAndRenderConsultations);
  if (statusSelect) statusSelect.addEventListener('change', filterAndRenderConsultations);
  if (btnExport) btnExport.addEventListener('click', exportConsultationsCsv);

  // Modal Handlers
  const modal = document.getElementById('consultationDetailModal');
  const btnClose = document.getElementById('btnConsultationModalClose');
  const btnCancel = document.getElementById('btnCancelConsultationModal');
  const form = document.getElementById('consultationUpdateForm');
  const btnDel = document.getElementById('btnDeleteConsultation');

  if (btnClose) btnClose.addEventListener('click', () => modal.classList.remove('open'));
  if (btnCancel) btnCancel.addEventListener('click', () => modal.classList.remove('open'));

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('cModalHiddenId').value;
      const status = document.getElementById('cModalStatusSelect').value;
      const notes = document.getElementById('cModalNotes').value;

      try {
        const res = await adminFetch(`/api/admin/consultations/${encodeURIComponent(id)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status, adminNotes: notes })
        });
        const json = await res.json();
        if (json.success) {
          modal.classList.remove('open');
          window.showAdminToast('Consultation status updated.', 'success');
          loadConsultations();
        } else {
          window.showAdminToast(json.message || 'Unable to update consultation.', 'error');
        }
      } catch (err) {
        window.showAdminToast('Error updating consultation inquiry.', 'error');
      }
    });
  }

  if (btnDel) {
    btnDel.addEventListener('click', async () => {
      const id = document.getElementById('cModalHiddenId').value;
      if (!confirm(`Are you sure you want to permanently remove consultation inquiry ${id}?`)) return;

      try {
        const res = await adminFetch(`/api/admin/consultations/${encodeURIComponent(id)}`, { method: 'DELETE' });
        const json = await res.json();
        if (json.success) {
          modal.classList.remove('open');
          window.showAdminToast(`Removed consultation ${id}.`, 'success');
          loadConsultations();
        } else {
          window.showAdminToast(json.message || 'Unable to remove inquiry.', 'error');
        }
      } catch (err) {
        window.showAdminToast('Error removing inquiry.', 'error');
      }
    });
  }
}

async function loadConsultations() {
  const tbody = document.getElementById('consultationsTableBody');
  if (!tbody) return;

  try {
    const res = await adminFetch(`/api/admin/consultations?t=${Date.now()}`, { cache: 'no-store' });
    const json = await res.json();
    if (!json.success) return;

    const rawSubs = Array.isArray(json.submissions) ? json.submissions : [];
    const rawEsts = Array.isArray(json.estimates) ? json.estimates : [];
    const estimateById = new Map();
    rawEsts.forEach(e => {
      if (e && e.id) estimateById.set(String(e.id), e);
    });

    const mergedById = new Map();
    rawSubs.forEach(s => {
      if (!s || !s.id) return;
      const isPlanner = String(s.id).startsWith('PLAN-') || estimateById.has(String(s.id));
      const matchedEst = estimateById.get(String(s.id));
      mergedById.set(String(s.id), {
        ...s,
        projectScale: s.projectScale || (matchedEst && matchedEst.architectureComplexity) || 'Flexible / Custom Scope',
        timeline: s.timeline || (matchedEst && matchedEst.estimatedTimeline) || 'Standard Agile Sprint',
        inquiryType: isPlanner ? 'ESTIMATOR' : 'STRATEGY',
        typeLabel: isPlanner ? 'Scope Planner' : 'Strategy Session'
      });
    });

    rawEsts.forEach(e => {
      if (!e || !e.id || mergedById.has(String(e.id))) return;
      const features = Array.isArray(e.selectedFeatures) && e.selectedFeatures.length
        ? e.selectedFeatures
        : (Array.isArray(e.features) ? e.features : []);
      mergedById.set(String(e.id), {
        id: e.id,
        name: e.contactInfo ? e.contactInfo.name : 'Architecture Client',
        email: e.contactInfo ? e.contactInfo.email : 'N/A',
        phone: e.contactInfo ? (e.contactInfo.whatsapp || e.contactInfo.phone || 'Not provided') : (e.whatsapp || 'Not provided'),
        service: e.projectTitle || e.projectType || 'Custom Solution',
        projectScale: e.architectureComplexity || `${e.sprints || 2} Sprints (${e.timelineSpeed || 'Standard'})`,
        timeline: e.estimatedTimeline || e.recommendedSquad || e.squad || 'Agile Squad',
        message: features.length
          ? `Capabilities: ${features.join(', ')}. ${e.notes ? 'Notes: ' + e.notes : ''}`
          : (e.notes || 'Scope planner submission'),
        createdAt: e.generatedAt || e.createdAt,
        status: e.status || 'New',
        adminNotes: e.adminNotes || '',
        inquiryType: 'ESTIMATOR',
        typeLabel: 'Scope Planner'
      });
    });

    allConsultationsData = Array.from(mergedById.values());
    allConsultationsData.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    if (window.UzairLocalDB) {
      window.UzairLocalDB.saveConsultations(allConsultationsData);
    }

    // Update KPI counters (deduplicated)
    const totalCount = allConsultationsData.length;
    const stratCount = allConsultationsData.filter(c => c.inquiryType === 'STRATEGY').length;
    const estCount = allConsultationsData.filter(c => c.inquiryType === 'ESTIMATOR').length;
    const newCount = allConsultationsData.filter(c => (c.status || 'New').toLowerCase() === 'new').length;
    const scheduledCount = allConsultationsData.filter(c => (c.status || '').toLowerCase().includes('schedule') || (c.status || '').toLowerCase().includes('contact')).length;

    const kpiTot = document.getElementById('kpiTotalConsultations');
    const kpiStrat = document.getElementById('kpiStrategyConsultations');
    const kpiEst = document.getElementById('kpiEstimatesCount');
    const kpiNew = document.getElementById('kpiNewConsultations');
    const kpiSched = document.getElementById('kpiScheduledConsultations');

    if (kpiTot) kpiTot.textContent = totalCount;
    if (kpiStrat) kpiStrat.textContent = stratCount;
    if (kpiEst) kpiEst.textContent = estCount;
    if (kpiNew) kpiNew.textContent = newCount;
    if (kpiSched) kpiSched.textContent = scheduledCount;

    filterAndRenderConsultations();
  } catch (err) {
    if (window.UzairLocalDB) {
      const cached = await window.UzairLocalDB.getConsultations();
      if (cached && cached.length > 0) {
        allConsultationsData = cached;
        filterAndRenderConsultations();
        return;
      }
    }
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:#EF4444; padding:24px;">Error connecting to consultations database.</td></tr>`;
  }
}

function filterAndRenderConsultations() {
  const tbody = document.getElementById('consultationsTableBody');
  if (!tbody) return;

  const searchTerm = (document.getElementById('consultationSearchInput')?.value || '').toLowerCase().trim();
  const typeFilter = document.getElementById('consultationTypeSelect')?.value || 'ALL';
  const statusFilter = document.getElementById('consultationStatusSelect')?.value || 'ALL';

  filteredConsultations = allConsultationsData.filter(item => {
    // Type Filter
    if (typeFilter !== 'ALL' && item.inquiryType !== typeFilter) return false;

    // Status Filter
    if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;

    // Search Filter
    if (searchTerm) {
      const matchName = (item.name || '').toLowerCase().includes(searchTerm);
      const matchEmail = (item.email || '').toLowerCase().includes(searchTerm);
      const matchPhone = (item.phone || '').toLowerCase().includes(searchTerm);
      const matchService = (item.service || '').toLowerCase().includes(searchTerm);
      const matchMsg = (item.message || '').toLowerCase().includes(searchTerm);
      const matchId = (item.id || '').toLowerCase().includes(searchTerm);
      return matchName || matchEmail || matchPhone || matchService || matchMsg || matchId;
    }

    return true;
  });

  const mobileGrid = document.getElementById('consultationsMobileGrid');
  const countEl = document.getElementById('consultationCountVisible');
  if (countEl) countEl.textContent = filteredConsultations.length;

  if (!filteredConsultations.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:32px; color:#64748B;">No consultations matching your filters.</td></tr>`;
    if (mobileGrid) {
      mobileGrid.innerHTML = `<div style="text-align:center; padding:32px; color:#64748B; background:#FFFFFF; border:1px solid #E2E8F0; border-radius:12px;">No consultations matching your filters.</div>`;
    }
    return;
  }

  // 1. Render Desktop / Tablet Table Rows
  tbody.innerHTML = filteredConsultations.map(sub => {
    const dateStr = sub.createdAt ? new Date(sub.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A';
    const cleanPhone = (sub.phone || '').replace(/[^\d]/g, '');
    const isNew = (sub.status || 'New') === 'New';

    const statusBadgeMap = {
      'New': 'background:#FEF3C7; color:#92400E; border:1px solid #FDE68A;',
      'Contacted': 'background:#E0F2FE; color:#0369A1; border:1px solid #BAE6FD;',
      'Call Scheduled': 'background:#ECFDF5; color:#065F46; border:1px solid #A7F3D0;',
      'Proposal Sent': 'background:#EDE9FE; color:#5B21B6; border:1px solid #DDD6FE;',
      'Closed Won': 'background:#DCFCE7; color:#15803D; border:1px solid #86EFAC;',
      'Closed Lost': 'background:#FEE2E2; color:#991B1B; border:1px solid #FECACA;'
    };

    const statusStyle = statusBadgeMap[sub.status] || 'background:#F1F5F9; color:#475569;';

    // WhatsApp Message
    const waText = encodeURIComponent(
      `Hello ${sub.name},\n\n` +
      `This is Muhammad Uzair, Founder & Lead Solutions Architect at Uzair AI Studio.\n` +
      `I am following up on your consultation request for ${sub.service} (Ref: ${sub.id}).\n\n` +
      `When would be a convenient time for a quick 15-minute architecture discovery call?\n\n` +
      `Best Regards,\nMuhammad Uzair`
    );

    return `
      <tr>
        <td>
          <span class="id-tag">${sub.id}</span>
          <div style="font-size:0.7rem; color:#64748B; margin-top:3px;">📅 ${dateStr}</div>
        </td>
        <td>
          <strong style="display:block; color:#0F172A; font-size:0.875rem;">${sub.name}</strong>
          <div style="font-size:0.75rem; color:#1D4ED8; font-weight:600;"><a href="mailto:${sub.email}">${sub.email}</a></div>
          <div style="font-size:0.72rem; color:#64748B;">📞 ${sub.phone || 'N/A'}</div>
        </td>
        <td>
          <span class="domain-tag domain-genai" style="display:inline-block; margin-bottom:4px;">${sub.service}</span>
          <div style="font-size:0.75rem; color:#475569; font-weight:600;">${sub.projectScale || '-'}</div>
        </td>
        <td style="max-width:240px; font-size:0.78rem; line-height:1.4; color:#334155;">
          <div style="max-height:48px; overflow:hidden; text-overflow:ellipsis; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical;">
            ${sub.message || 'No client brief specified.'}
          </div>
        </td>
        <td>
          <select onchange="updateConsultationStatusInline('${sub.id}', this.value)" style="padding:4px 8px; border-radius:6px; font-size:0.75rem; font-weight:700; cursor:pointer; ${statusStyle}">
            <option value="New" ${sub.status === 'New' ? 'selected' : ''}>⏳ New</option>
            <option value="Contacted" ${sub.status === 'Contacted' ? 'selected' : ''}>💬 Contacted</option>
            <option value="Call Scheduled" ${sub.status === 'Call Scheduled' ? 'selected' : ''}>📅 Call Scheduled</option>
            <option value="Proposal Sent" ${sub.status === 'Proposal Sent' ? 'selected' : ''}>📑 Proposal Sent</option>
            <option value="Closed Won" ${sub.status === 'Closed Won' ? 'selected' : ''}>🏆 Closed Won</option>
            <option value="Closed Lost" ${sub.status === 'Closed Lost' ? 'selected' : ''}>❌ Closed Lost</option>
          </select>
        </td>
        <td>
          <div style="display:flex; gap:4px; flex-wrap:wrap;">
            ${cleanPhone ? `
              <a href="https://wa.me/${cleanPhone}?text=${waText}" target="_blank" class="btn btn-whatsapp btn-sm" style="padding:4px 8px; font-size:0.72rem;" title="Chat directly with client on WhatsApp">
                <span>💬 WA</span>
              </a>
            ` : ''}
            <a href="mailto:${sub.email}?subject=${encodeURIComponent(`Uzair AI Studio - Strategy Consultation [${sub.id}]`)}" class="btn btn-outline btn-sm" style="padding:4px 8px; font-size:0.72rem;" title="Email Client">
              <span>✉️</span>
            </a>
          </div>
        </td>
        <td>
          <div style="display:flex; gap:4px;">
            <button type="button" onclick="openConsultationModal('${sub.id}')" class="btn btn-outline btn-sm" style="padding:4px 8px; font-size:0.72rem;" title="View Full Brief & Notes">
              <span>👁️ Brief</span>
            </button>
            <button type="button" onclick="deleteConsultationRow('${sub.id}')" class="btn btn-outline btn-sm" style="padding:4px 7px; color:#EF4444; border-color:#FECACA; font-size:0.72rem;" title="Remove Inquiry">
              <span>🗑️</span>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  // 2. Render Mobile & Tablet Consultations Cards Grid
  if (mobileGrid) {
    mobileGrid.innerHTML = filteredConsultations.map(sub => {
      const dateStr = sub.createdAt ? new Date(sub.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A';
      const cleanPhone = (sub.phone || '').replace(/[^\d]/g, '');

      const statusBadgeMap = {
        'New': 'background:#FEF3C7; color:#92400E; border:1px solid #FDE68A;',
        'Contacted': 'background:#E0F2FE; color:#0369A1; border:1px solid #BAE6FD;',
        'Call Scheduled': 'background:#ECFDF5; color:#065F46; border:1px solid #A7F3D0;',
        'Proposal Sent': 'background:#EDE9FE; color:#5B21B6; border:1px solid #DDD6FE;',
        'Closed Won': 'background:#DCFCE7; color:#15803D; border:1px solid #86EFAC;',
        'Closed Lost': 'background:#FEE2E2; color:#991B1B; border:1px solid #FECACA;'
      };
      const statusStyle = statusBadgeMap[sub.status] || 'background:#F1F5F9; color:#475569;';

      const waText = encodeURIComponent(
        `Hello ${sub.name},\n\n` +
        `This is Muhammad Uzair, Founder & Lead Solutions Architect at Uzair AI Studio.\n` +
        `I am following up on your consultation request for ${sub.service} (Ref: ${sub.id}).\n\n` +
        `When would be a convenient time for a quick 15-minute architecture discovery call?\n\n` +
        `Best Regards,\nMuhammad Uzair`
      );

      return `
        <div class="cand-card">
          <div class="cand-card-top">
            <div>
              <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px; flex-wrap:wrap;">
                <span class="id-tag">${sub.id}</span>
                <span class="domain-tag domain-genai">${sub.service}</span>
                <span style="font-size:0.7rem; color:#64748B; font-weight:700;">${sub.typeLabel}</span>
              </div>
              <h3 class="cand-card-name">${sub.name}</h3>
              <div class="cand-card-meta">📅 ${dateStr} &bull; ${sub.projectScale || 'Custom Scope'}</div>
            </div>
            <div style="text-align:right;">
              <select onchange="updateConsultationStatusInline('${sub.id}', this.value)" style="padding:4px 8px; border-radius:6px; font-size:0.75rem; font-weight:700; cursor:pointer; ${statusStyle}">
                <option value="New" ${sub.status === 'New' ? 'selected' : ''}>⏳ New</option>
                <option value="Contacted" ${sub.status === 'Contacted' ? 'selected' : ''}>💬 Contacted</option>
                <option value="Call Scheduled" ${sub.status === 'Call Scheduled' ? 'selected' : ''}>📅 Call Scheduled</option>
                <option value="Proposal Sent" ${sub.status === 'Proposal Sent' ? 'selected' : ''}>📑 Proposal Sent</option>
                <option value="Closed Won" ${sub.status === 'Closed Won' ? 'selected' : ''}>🏆 Closed Won</option>
                <option value="Closed Lost" ${sub.status === 'Closed Lost' ? 'selected' : ''}>❌ Closed Lost</option>
              </select>
            </div>
          </div>

          <div class="cand-card-details-grid">
            <div class="cand-card-cell">
              <span>Contact Information</span>
              <strong title="${sub.email}"><a href="mailto:${sub.email}" style="color:#1D4ED8; text-decoration:none;">${sub.email}</a></strong>
              <small style="color:#64748B; font-size:0.72rem;">📞 ${sub.phone || 'N/A'}</small>
            </div>
            <div class="cand-card-cell">
              <span>Project Scope Brief</span>
              <div style="font-size:0.75rem; color:#334155; line-height:1.3; max-height:42px; overflow:hidden; text-overflow:ellipsis; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical;">
                ${sub.message || 'No client brief specified.'}
              </div>
            </div>
          </div>

          <div class="cand-card-actions">
            ${cleanPhone ? `
              <a href="https://wa.me/${cleanPhone}?text=${waText}" target="_blank" class="btn-act wa" title="Chat on WhatsApp">💬 WA Client</a>
            ` : ''}
            <a href="mailto:${sub.email}?subject=${encodeURIComponent(`Uzair AI Studio - Strategy Consultation [${sub.id}]`)}" class="btn-act" title="Email Client">✉️ Email</a>
            <button type="button" onclick="openConsultationModal('${sub.id}')" class="btn-act primary" title="View Full Brief">👁️ View Brief</button>
            <button type="button" onclick="deleteConsultationRow('${sub.id}')" class="btn-act danger" title="Delete Inquiry">🗑️</button>
          </div>
        </div>
      `;
    }).join('');
  }
}

// Consultations View Switcher (Table vs Cards)
window.switchConsultationView = function(mode) {
  const tableBox = document.getElementById('consultationsTableBox');
  const cardGrid = document.getElementById('consultationsMobileGrid');
  const btnTable = document.getElementById('btnViewConsultationsTable');
  const btnCards = document.getElementById('btnViewConsultationsCards');

  if (mode === 'cards') {
    if (tableBox) {
      tableBox.style.display = 'none';
      tableBox.classList.add('hide-on-mobile-cards');
    }
    if (cardGrid) {
      cardGrid.style.display = 'flex';
    }
    if (btnCards) btnCards.classList.add('active');
    if (btnTable) btnTable.classList.remove('active');
  } else {
    if (tableBox) {
      tableBox.style.display = 'block';
      tableBox.classList.remove('hide-on-mobile-cards');
    }
    if (cardGrid) {
      cardGrid.style.display = 'none';
    }
    if (btnTable) btnTable.classList.add('active');
    if (btnCards) btnCards.classList.remove('active');
  }
};

// Inline Status Update
window.updateConsultationStatusInline = async function(id, newStatus) {
  try {
    const res = await adminFetch(`/api/admin/consultations/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });
    const json = await res.json();
    if (json.success) {
      const found = allConsultationsData.find(c => c.id === id);
      if (found) found.status = newStatus;
      filterAndRenderConsultations();
      window.showAdminToast(`Updated status for ${id}.`, 'success');
    } else {
      window.showAdminToast(json.message || 'Failed to update consultation status.', 'error');
    }
  } catch (e) {
    window.showAdminToast('Failed to update status on server.', 'error');
  }
};

// Open Consultation Detail Modal
window.openConsultationModal = function(id) {
  const item = allConsultationsData.find(c => c.id === id);
  if (!item) return;

  const modal = document.getElementById('consultationDetailModal');
  document.getElementById('cModalHiddenId').value = item.id;
  document.getElementById('cModalId').textContent = item.id;
  document.getElementById('cModalTypeTag').textContent = item.typeLabel || 'Strategy Consultation';
  document.getElementById('cModalClientName').textContent = item.name || 'Client';
  document.getElementById('cModalSubmittedDate').textContent = item.createdAt ? `Submitted on ${new Date(item.createdAt).toLocaleString()}` : '';
  document.getElementById('cModalEmail').textContent = item.email || 'N/A';
  document.getElementById('cModalPhone').textContent = item.phone || 'Not provided';
  document.getElementById('cModalService').textContent = item.service || '-';
  document.getElementById('cModalScale').textContent = `${item.projectScale || '-'} • ${item.timeline || '-'}`;
  document.getElementById('cModalMessage').textContent = item.message || 'No project notes provided.';
  document.getElementById('cModalStatusSelect').value = item.status || 'New';
  document.getElementById('cModalNotes').value = item.adminNotes || '';

  const cleanPhone = (item.phone || '').replace(/[^\d]/g, '');
  const waBtn = document.getElementById('cModalWaLink');
  if (waBtn) {
    if (cleanPhone) {
      waBtn.style.display = 'inline-flex';
      const waText = encodeURIComponent(`Hello ${item.name}, this is Muhammad Uzair from Uzair AI Studio regarding your project consultation [${item.id}]...`);
      waBtn.href = `https://wa.me/${cleanPhone}?text=${waText}`;
    } else {
      waBtn.style.display = 'none';
    }
  }

  const mailBtn = document.getElementById('cModalMailLink');
  if (mailBtn) {
    mailBtn.href = `mailto:${item.email}?subject=${encodeURIComponent(`Uzair AI Studio - Consultation Inquiry [${item.id}]`)}`;
  }

  modal.classList.add('open');
};

// Delete Consultation Row
window.deleteConsultationRow = async function(id) {
  if (!confirm(`Are you sure you want to permanently remove inquiry "${id}"?`)) return;

  try {
    const res = await adminFetch(`/api/admin/consultations/${encodeURIComponent(id)}`, { method: 'DELETE' });
    const json = await res.json();
    if (json.success) {
      window.showAdminToast(`Removed inquiry ${id}.`, 'success');
      loadConsultations();
    } else {
      window.showAdminToast(json.message || 'Unable to delete inquiry.', 'error');
    }
  } catch (err) {
    window.showAdminToast('Error deleting consultation inquiry.', 'error');
  }
};

// Export Consultations CSV
function exportConsultationsCsv() {
  if (!filteredConsultations.length) {
    window.showAdminToast('No consultations to export.', 'warning');
    return;
  }

  const headers = ['Ref ID', 'Client Name', 'Email', 'Phone', 'Service', 'Project Scale', 'Timeline', 'Status', 'Submitted At', 'Brief Message'];
  const rows = filteredConsultations.map(c => [
    `"${c.id}"`,
    `"${(c.name || '').replace(/"/g, '""')}"`,
    `"${(c.email || '').replace(/"/g, '""')}"`,
    `"${(c.phone || '').replace(/"/g, '""')}"`,
    `"${(c.service || '').replace(/"/g, '""')}"`,
    `"${(c.projectScale || '').replace(/"/g, '""')}"`,
    `"${(c.timeline || '').replace(/"/g, '""')}"`,
    `"${c.status || 'New'}"`,
    `"${c.createdAt || ''}"`,
    `"${(c.message || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `Uzair_AI_Studio_Consultations_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/* ============================================================
   6. PORTAL & FORM SETTINGS (TURN FORM ON / OFF)
   ============================================================ */
function updateAdminRegistrationIndicators(isActive, state = 'saved') {
  const pill = document.getElementById('settingRegStatusPill');
  if (pill) {
    if (state === 'saving') {
      pill.textContent = isActive ? 'Opening Registration...' : 'Closing Registration...';
      pill.style.background = '#EFF6FF';
      pill.style.color = '#1D4ED8';
      pill.style.borderColor = '#BFDBFE';
    } else if (isActive) {
      const isUnsaved = state === true || state === 'unsaved';
      pill.textContent = isUnsaved ? 'OPEN (Unsaved — click Save)' : 'OPEN — Accepting Responses';
      pill.style.background = isUnsaved ? '#FEF3C7' : '#ECFDF5';
      pill.style.color = isUnsaved ? '#92400E' : '#065F46';
      pill.style.borderColor = isUnsaved ? '#FCD34D' : '#A7F3D0';
    } else {
      const isUnsaved = state === true || state === 'unsaved';
      pill.textContent = isUnsaved ? 'CLOSED (Unsaved — click Save)' : 'CLOSED — Responses Blocked';
      pill.style.background = isUnsaved ? '#FEF3C7' : '#FEF2F2';
      pill.style.color = isUnsaved ? '#92400E' : '#B91C1C';
      pill.style.borderColor = isUnsaved ? '#FCD34D' : '#FECACA';
    }
  }

  if (state === 'saved' || state === false) {
    const kpiStatus = document.getElementById('kpiFormStatus');
    const kpiSub = document.getElementById('kpiFormStatusSub');
    if (kpiStatus && kpiSub) {
      kpiStatus.textContent = isActive ? 'ONLINE' : 'PAUSED';
      kpiStatus.style.color = isActive ? '#0F172A' : '#EF4444';
      kpiSub.textContent = isActive ? 'Active Accepting' : 'Entry Closed';
    }
  }
}

function populateAdminSettingsForm(s) {
  if (!s) return;
  const isActive = s.registrationActive === true;
  const regActive = document.getElementById('settingRegistrationActive');
  if (regActive) regActive.checked = isActive;
  if (document.getElementById('settingClosedMessage')) document.getElementById('settingClosedMessage').value = s.closedMessage || '';
  if (document.getElementById('settingBatchName')) document.getElementById('settingBatchName').value = s.batchName || '';
  if (document.getElementById('settingProgramDuration')) document.getElementById('settingProgramDuration').value = s.programDuration || '';
  if (document.getElementById('settingCoordinatorWhatsApp')) document.getElementById('settingCoordinatorWhatsApp').value = s.coordinatorWhatsApp || '';

  if (document.getElementById('settingInstructorName')) {
    document.getElementById('settingInstructorName').value = s.instructorName || 'Engr. Saad';
  }
  if (document.getElementById('settingInstructorTitle')) {
    document.getElementById('settingInstructorTitle').value = s.instructorTitle || 'Lead AI & Technical Instructor';
  }
  if (document.getElementById('settingStudioLocation')) {
    document.getElementById('settingStudioLocation').value = s.studioLocation || '23200 MARDAN KPK';
  }
  if (document.getElementById('settingStudioEmail')) {
    document.getElementById('settingStudioEmail').value = s.studioEmail || 'kmuzairkhan123@gmail.com';
  }
  if (document.getElementById('settingDefaultStartDate')) {
    document.getElementById('settingDefaultStartDate').value = s.defaultStartDate || '';
  }
  if (document.getElementById('settingDefaultEndDate')) {
    document.getElementById('settingDefaultEndDate').value = s.defaultEndDate || '';
  }

  updateAdminRegistrationIndicators(isActive, 'saved');
}

function collectPortalSettingsPayload() {
  return {
    registrationActive: Boolean(document.getElementById('settingRegistrationActive')?.checked),
    closedMessage: document.getElementById('settingClosedMessage')?.value.trim() || '',
    batchName: document.getElementById('settingBatchName')?.value.trim() || '',
    programDuration: document.getElementById('settingProgramDuration')?.value.trim() || '',
    coordinatorWhatsApp: document.getElementById('settingCoordinatorWhatsApp')?.value.trim() || '',
    instructorName: document.getElementById('settingInstructorName')?.value.trim() || 'Engr. Saad',
    instructorTitle: document.getElementById('settingInstructorTitle')?.value.trim() || 'Lead AI & Technical Instructor',
    studioLocation: document.getElementById('settingStudioLocation')?.value.trim() || '23200 MARDAN KPK',
    studioEmail: document.getElementById('settingStudioEmail')?.value.trim() || 'kmuzairkhan123@gmail.com',
    defaultStartDate: document.getElementById('settingDefaultStartDate')?.value || '',
    defaultEndDate: document.getElementById('settingDefaultEndDate')?.value || ''
  };
}

function initSettingsManager() {
  const form = document.getElementById('portalSettingsForm');
  const alertBox = document.getElementById('settingsAlert');
  const regToggle = document.getElementById('settingRegistrationActive');
  const saveBtn = document.getElementById('btnSaveSettings');
  let isSavingSettings = false;

  async function persistPortalSettings({ source = 'form', revertOnFail = false, previousActive = false } = {}) {
    if (isSavingSettings) return;
    isSavingSettings = true;
    if (alertBox) alertBox.style.display = 'none';

    const payload = collectPortalSettingsPayload();
    const originalBtnHtml = saveBtn ? saveBtn.innerHTML : '';

    if (source === 'toggle') {
      updateAdminRegistrationIndicators(payload.registrationActive, 'saving');
      if (regToggle) regToggle.disabled = true;
    }
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.innerHTML = '<span>Saving Portal Configuration...</span>';
    }

    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok || !json || !json.success || !json.settings) {
        throw new Error((json && json.message) || 'Failed to save portal configuration.');
      }

      const savedSettings = json.settings;
      if (window.UzairLocalDB) {
        await window.UzairLocalDB.saveSettings(savedSettings);
      }
      if (typeof window.saveSettingsToCloud === 'function') {
        window.saveSettingsToCloud(savedSettings);
      }
      populateAdminSettingsForm(savedSettings);

      const statusMsg = savedSettings.registrationActive
        ? 'Public internship applications and Intern Portal account registration are now OPEN.'
        : 'Public applications and new account registrations are now CLOSED — existing interns can still log in.';

      if (alertBox) {
        alertBox.className = 'intern-alert-container success';
        alertBox.textContent = (source === 'toggle' ? 'Registration status updated! ' : 'Settings saved! ') + statusMsg;
        alertBox.style.display = 'block';
      }
      if (window.showAdminToast) {
        window.showAdminToast(
          savedSettings.registrationActive
            ? 'Registration OPEN — Accepting responses.'
            : 'Registration CLOSED — Existing interns can still sign in.',
          'success'
        );
      }
    } catch (err) {
      if (revertOnFail && regToggle) {
        regToggle.checked = previousActive;
        updateAdminRegistrationIndicators(previousActive, 'saved');
      }
      const errMsg = err && err.message ? err.message : 'Error saving portal configuration.';
      if (alertBox) {
        alertBox.className = 'intern-alert-container error';
        alertBox.textContent = errMsg;
        alertBox.style.display = 'block';
      }
      if (window.showAdminToast) {
        window.showAdminToast(errMsg, 'error');
      }
    } finally {
      isSavingSettings = false;
      if (regToggle) regToggle.disabled = false;
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.innerHTML = originalBtnHtml || '<span>💾 Save Portal Configuration</span>';
      }
    }
  }

  // Auto-save immediately whenever the Registration Form toggle is flipped ON or OFF
  if (regToggle) {
    regToggle.addEventListener('change', () => {
      const nextState = Boolean(regToggle.checked);
      persistPortalSettings({ source: 'toggle', revertOnFail: true, previousActive: !nextState });
    });
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      await persistPortalSettings({ source: 'form' });
    });
  }
}

async function loadSettings() {
  try {
    const res = await adminFetch(`/api/admin/settings?t=${Date.now()}`, {
      cache: 'no-store'
    });
    const json = await res.json();
    if (!res.ok || !json || !json.success || !json.settings) {
      throw new Error((json && json.message) || 'Unable to load settings');
    }

    const s = json.settings;
    if (window.UzairLocalDB) {
      await window.UzairLocalDB.saveSettings(s);
    }
    populateAdminSettingsForm(s);
  } catch (err) {
    if (window.UzairLocalDB) {
      const cached = await window.UzairLocalDB.getSettings();
      if (cached) populateAdminSettingsForm(cached);
    }
  }
}

/* ============================================================
   7. QR TESTER HUB
   ============================================================ */
function initQrTester() {
  const btn = document.getElementById('btnGenerateQrTest');
  const input = document.getElementById('qrLookupInput');
  const previewBox = document.getElementById('qrPreviewBox');
  const canvasContainer = document.getElementById('qrCanvasContainer');
  const nameEl = document.getElementById('qrCandidateName');
  const detailsEl = document.getElementById('qrCandidateDetails');
  const linkEl = document.getElementById('qrOpenVerifyLink');

  if (btn && input) {
    btn.addEventListener('click', async () => {
      const q = input.value.trim();
      if (!q) return;

      try {
        let data = null;
        try {
          const res = await fetch(`/api/internship/verify/${encodeURIComponent(q)}?t=${Date.now()}`, { cache: 'no-store' });
          const json = await res.json().catch(() => null);
          if (res.ok && json && json.success && json.data) {
            data = json.data;
          }
        } catch (fetchErr) {}

        if (!data && Array.isArray(allInternsData)) {
          const qLower = q.toLowerCase();
          data = allInternsData.find(i =>
            (i.id && i.id.toLowerCase() === qLower) ||
            (i.email && i.email.toLowerCase() === qLower)
          ) || null;
        }

        if (!data) {
          window.showAdminToast('No intern found with ID: ' + q, 'warning');
          return;
        }

        nameEl.textContent = data.fullName;
        detailsEl.textContent = `ID: ${data.id} • ${data.domain} • ${data.institute}`;

        const fullVerifyUrl = `${window.location.origin}/verify?id=${data.id}`;
        linkEl.href = fullVerifyUrl;

        // Render QR Code
        canvasContainer.innerHTML = '';
        new QRCode(canvasContainer, {
          text: fullVerifyUrl,
          width: 180,
          height: 180,
          colorDark: '#0F172A',
          colorLight: '#FFFFFF',
          correctLevel: QRCode.CorrectLevel.H
        });

        // Wire up badge download
        const btnDlBadge = document.getElementById('btnAdminDownloadQrBadge');
        if (btnDlBadge) {
          btnDlBadge.onclick = () => {
            const qrCanvas = canvasContainer.querySelector('canvas');
            if (window.UzairQrBadge) {
              window.UzairQrBadge.downloadBadge(data, qrCanvas);
            }
          };
        }

        // Wire up copy link
        const btnCopyLink = document.getElementById('btnAdminCopyQrLink');
        if (btnCopyLink) {
          btnCopyLink.onclick = async () => {
            try {
              await navigator.clipboard.writeText(fullVerifyUrl);
              const origText = btnCopyLink.textContent;
              btnCopyLink.textContent = '✓ Copied!';
              setTimeout(() => { btnCopyLink.textContent = origText; }, 2000);
            } catch (e) {
              prompt('Copy verification URL:', fullVerifyUrl);
            }
          };
        }

        previewBox.style.display = 'block';
      } catch (err) {
        window.showAdminToast('Error generating QR Code.', 'error');
      }
    });
  }
}

function loadAllAdminData() {
  loadInterns();
  loadSettings();
  loadConsultations();
  renderAnalyticsCharts();
}
