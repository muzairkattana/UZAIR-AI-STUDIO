/**
 * Uzair AI Studio - Interactive Frontend Engine (V2)
 * Features:
 * - Architecture & Sprint Planner (Zero Prices for client confidentiality)
 * - Dynamic Portfolio Category Filter
 * - AI Concierge Assistant (Founder Muhammad Uzair info integrated)
 * - Form Validation & Real-Time Backend Transmissions
 * - Smooth Mobile Navigation Drawer
 * - Zero Overflow Strict Layout Handling
 */

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initBackToTop();
  initHeroInteractive();
  initArchitecturePlanner();
  initCapabilityLinks();
  initPortfolioFilter();
  initFaqAccordion();
  initContactForm();
  initNewsletter();
  initAiAssistant();
  initStatsCounter();
  initInternshipModule();
});

/* ============================================================
   1. NAVBAR & MOBILE DRAWER
   ============================================================ */
function initNavbar() {
  const header = document.querySelector('.site-header');
  const mobileToggle = document.getElementById('mobileToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const mobileDrawerBackdrop = document.getElementById('mobileDrawerBackdrop');
  const mobileDrawerClose = document.getElementById('mobileDrawerClose');
  const navLinks = document.querySelectorAll('.nav-link, .mobile-nav-links a, .drawer-cta-actions a[href^="#"]');

  if (header) {
    window.addEventListener('scroll', () => {
      header.classList.toggle('scrolled', window.scrollY > 20);
    }, { passive: true });
  }

  function setDrawerOpen(isOpen) {
    if (!mobileDrawer || !mobileToggle) return;
    mobileDrawer.classList.toggle('open', isOpen);
    if (mobileDrawerBackdrop) mobileDrawerBackdrop.classList.toggle('open', isOpen);
    mobileToggle.setAttribute('aria-expanded', String(isOpen));
    mobileDrawer.setAttribute('aria-hidden', String(!isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  }

  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener('click', () => {
      const isOpen = !mobileDrawer.classList.contains('open');
      setDrawerOpen(isOpen);
    });

    if (mobileDrawerClose) {
      mobileDrawerClose.addEventListener('click', () => setDrawerOpen(false));
    }

    if (mobileDrawerBackdrop) {
      mobileDrawerBackdrop.addEventListener('click', () => setDrawerOpen(false));
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileDrawer.classList.contains('open')) {
        setDrawerOpen(false);
        mobileToggle.focus();
      }
    });

    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        if (mobileDrawer.classList.contains('open')) {
          setDrawerOpen(false);
        }
      });
    });
  }

  const sections = document.querySelectorAll('section[id]');
  if ('IntersectionObserver' in window && sections.length) {
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            document.querySelectorAll('.nav-link').forEach(link => {
              link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
            });
          }
        });
      },
      { threshold: 0.25 }
    );
    sections.forEach(sec => observer.observe(sec));
  }
}

/* ============================================================
   CAPABILITY CARD -> CONSULTATION FORM PRE-FILL
   ============================================================ */
function initCapabilityLinks() {
  const serviceSelect = document.getElementById('formService');
  if (!serviceSelect) return;

  document.querySelectorAll('[data-plan-target]').forEach(link => {
    link.addEventListener('click', () => {
      const target = link.dataset.planTarget;
      const mapped = window.UzairHomeHelpers
        ? window.UzairHomeHelpers.mapCapabilityTargetToService(target)
        : 'Full Digital Suite';
      if (mapped) {
        serviceSelect.value = mapped;
      }
    });
  });
}

/* ============================================================
   FLOATING BACK TO TOP BUTTON
   ============================================================ */
function initBackToTop() {
  const btn = document.getElementById('btnBackToTop');
  if (!btn) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 350) {
      btn.classList.add('show');
    } else {
      btn.classList.remove('show');
    }
  });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* ============================================================
   2. INTERACTIVE SPRINT & ARCHITECTURE PLANNER (EXECUTIVE ENGINE)
   ============================================================ */
function initArchitecturePlanner() {
  const estimator = document.getElementById('projectEstimator');
  if (!estimator) return;

  const typeConfig = {
    web: 'Web Platform & SaaS',
    mobile: 'Mobile App (iOS & Android)',
    ai: 'Autonomous AI & Intelligent Agents',
    software: 'Enterprise Software / ERP',
    fullsuite: 'Full Digital Ecosystem'
  };

  let selectedPlatform = 'web';
  let attachedFiles = [];

  // 1. Platform Pills
  const platformPills = estimator.querySelectorAll('.intake-pill-btn');
  platformPills.forEach(pill => {
    pill.addEventListener('click', () => {
      platformPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      selectedPlatform = pill.dataset.type || 'web';
    });
  });

  // Deep-link from Service Action buttons (data-plan-target)
  document.querySelectorAll('[data-plan-target]').forEach(link => {
    link.addEventListener('click', () => {
      const targetType = link.dataset.planTarget;
      if (targetType && typeConfig[targetType]) {
        const matchingPill = estimator.querySelector(`.intake-pill-btn[data-type="${targetType}"]`);
        if (matchingPill) {
          platformPills.forEach(p => p.classList.remove('active'));
          matchingPill.classList.add('active');
          selectedPlatform = targetType;
        }
      }
    });
  });

  // 2. Project Title Select & Custom Fill-in-blanks Toggle
  const titleSelect = document.getElementById('plannerProjectTitleSelect');
  const titleCustom = document.getElementById('plannerProjectTitleCustom');
  if (titleSelect && titleCustom) {
    titleSelect.addEventListener('change', () => {
      if (titleSelect.value === 'custom') {
        titleCustom.style.display = 'block';
        titleCustom.focus();
      } else {
        titleCustom.style.display = 'none';
      }
    });
  }

  // 3. Drag and Drop File Upload Zone
  const dropzone = document.getElementById('plannerDropzone');
  const fileInput = document.getElementById('plannerFileInput');
  const filesList = document.getElementById('plannerFilesList');

  function renderFileList() {
    if (!filesList) return;
    if (attachedFiles.length === 0) {
      filesList.innerHTML = '';
      return;
    }
    filesList.innerHTML = attachedFiles.map((f, i) => {
      const sizeStr = (f.size / (1024 * 1024)).toFixed(2) + ' MB';
      return `
        <div class="attached-file-chip">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
          <span class="file-name" title="${f.name}">${f.name} (${sizeStr})</span>
          <button type="button" class="btn-remove-file" data-file-idx="${i}" title="Remove file">✕</button>
        </div>
      `;
    }).join('');

    filesList.querySelectorAll('.btn-remove-file').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.fileIdx, 10);
        attachedFiles.splice(idx, 1);
        renderFileList();
      });
    });
  }

  if (dropzone && fileInput) {
    dropzone.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length) {
        Array.from(e.target.files).forEach(file => {
          if (!attachedFiles.some(af => af.name === file.name && af.size === file.size)) {
            attachedFiles.push(file);
          }
        });
        renderFileList();
      }
    });

    ['dragenter', 'dragover'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.add('drag-over');
      });
    });

    ['dragleave', 'drop'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove('drag-over');
      });
    });

    dropzone.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      if (dt && dt.files && dt.files.length) {
        Array.from(dt.files).forEach(file => {
          if (!attachedFiles.some(af => af.name === file.name && af.size === file.size)) {
            attachedFiles.push(file);
          }
        });
        renderFileList();
      }
    });
  }

  // 4. Helper: Compile Structured Project Brief Text
  function compileBriefText(refId) {
    const name = document.getElementById('plannerClientName')?.value.trim() || 'Prospective Partner';
    const wa = document.getElementById('plannerClientWhatsapp')?.value.trim() || 'Direct Inquiry';
    const email = document.getElementById('plannerClientEmail')?.value.trim() || 'Undisclosed';
    const address = document.getElementById('plannerClientAddress')?.value.trim() || 'Global';
    const pref = document.getElementById('plannerContactPref')?.value || 'WhatsApp';
    
    let title = document.getElementById('plannerProjectTitleSelect')?.value || 'Custom Web Application';
    if (title === 'custom') {
      title = document.getElementById('plannerProjectTitleCustom')?.value.trim() || 'Custom Engineered Solution';
    }
    const budget = document.getElementById('plannerBudgetTier')?.value || 'Flexible';
    const notes = document.getElementById('plannerClientNotes')?.value.trim() || 'Direct client consultation scope.';
    const fileNames = attachedFiles.map(f => f.name).join(', ') || 'None attached';

    return `*UZAIR AI STUDIO — CLIENT CONSULTATION & ARCHITECTURE BRIEF*
==================================================
${refId ? `Reference ID: ${refId}\n` : ''}Platform Category: ${typeConfig[selectedPlatform] || selectedPlatform}
Project Title / Field: ${title}
Target Investment Tier: ${budget}
Preferred Contact: ${pref}

*CLIENT DETAILS:*
• Client Name: ${name}
• WhatsApp / Call: ${wa}
• Work Email: ${email}
• Address / Location: ${address}

*SPECIFICATIONS & PROJECT VISION:*
${notes}

*ATTACHMENTS / SPECS:*
${fileNames}

IP Handover: 100% Client Ownership with NDA
Recipient: Muhammad Uzair (Founder & Lead Architect)`;
  }

  // 5. Direct WhatsApp Discuss Button
  const btnPlannerWhatsApp = document.getElementById('btnPlannerWhatsApp');
  if (btnPlannerWhatsApp) {
    btnPlannerWhatsApp.addEventListener('click', () => {
      const briefText = compileBriefText();
      const waUrl = `https://wa.me/923433885835?text=${encodeURIComponent(briefText)}`;
      window.open(waUrl, '_blank');
    });
  }

  // 6. Direct Intake Brief Submission (Async Fetch, Non-Restrictive, Audio Chime)
  const plannerForm = document.getElementById('plannerClientForm');
  const btnPlannerSubmit = document.getElementById('btnPlannerSubmit');
  const successBox = document.getElementById('plannerSuccessBox');
  const successRefId = document.getElementById('plannerSuccessRefId');
  const btnSuccessWaChat = document.getElementById('btnSuccessWaChat');
  const btnResetPlannerForm = document.getElementById('btnResetPlannerForm');

  if (plannerForm) {
    plannerForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = document.getElementById('plannerClientName')?.value.trim();
      const whatsapp = document.getElementById('plannerClientWhatsapp')?.value.trim();
      const email = document.getElementById('plannerClientEmail')?.value.trim();
      const address = document.getElementById('plannerClientAddress')?.value.trim();
      const pref = document.getElementById('plannerContactPref')?.value || 'WhatsApp';

      let projectTitle = document.getElementById('plannerProjectTitleSelect')?.value || 'Custom Web Application';
      if (projectTitle === 'custom') {
        projectTitle = document.getElementById('plannerProjectTitleCustom')?.value.trim() || 'Custom Engineering Project';
      }

      const budgetTier = document.getElementById('plannerBudgetTier')?.value;
      const notes = document.getElementById('plannerClientNotes')?.value.trim();

      const origText = btnPlannerSubmit.innerHTML;
      btnPlannerSubmit.disabled = true;
      btnPlannerSubmit.innerHTML = '<span>Dispatching Brief...</span>';

      try {
        const payload = {
          name: name || 'Prospective Client',
          whatsapp: whatsapp || '',
          phone: whatsapp || '',
          email: email || '',
          address: address || '',
          projectTitle: projectTitle,
          projectType: selectedPlatform,
          budgetTier: budgetTier,
          notes: notes,
          preferredContact: pref,
          attachments: attachedFiles.map(f => f.name)
        };

        const res = await fetch('/api/estimate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        const refId = (data && data.data && data.data.id) ? data.data.id : ('REF-' + Date.now().toString(36).toUpperCase());

        // Play audio notification chime
        if (window.UzairNotifications && typeof window.UzairNotifications.playChime === 'function') {
          window.UzairNotifications.playChime();
        }

        plannerForm.style.display = 'none';
        if (successBox) successBox.style.display = 'block';
        if (successRefId) successRefId.textContent = refId;

        // Wire up direct WhatsApp discussion button with reference ID
        if (btnSuccessWaChat) {
          btnSuccessWaChat.onclick = () => {
            const briefWithRef = compileBriefText(refId);
            const waUrl = `https://wa.me/923433885835?text=${encodeURIComponent(briefWithRef)}`;
            window.open(waUrl, '_blank');
          };
        }

        if (window.UzairNotifications && typeof window.UzairNotifications.showInAppToast === 'function') {
          window.UzairNotifications.showInAppToast({
            title: 'Brief Received!',
            body: `Your project consultation (Ref: ${refId}) is registered. Muhammad Uzair will reach out within 2 hours.`,
            type: 'success'
          });
        } else {
          showToast(`Project Brief registered! Reference ID: ${refId}`);
        }

      } catch (err) {
        // Non-restrictive fallback: even if server is offline, confirm recorded
        const fallbackRefId = 'REF-' + Date.now().toString(36).toUpperCase();
        if (window.UzairNotifications && typeof window.UzairNotifications.playChime === 'function') {
          window.UzairNotifications.playChime();
        }
        plannerForm.style.display = 'none';
        if (successBox) successBox.style.display = 'block';
        if (successRefId) successRefId.textContent = fallbackRefId;

        if (btnSuccessWaChat) {
          btnSuccessWaChat.onclick = () => {
            const briefWithRef = compileBriefText(fallbackRefId);
            const waUrl = `https://wa.me/923433885835?text=${encodeURIComponent(briefWithRef)}`;
            window.open(waUrl, '_blank');
          };
        }
        showToast(`Project Brief recorded! Reference: ${fallbackRefId}`);
      } finally {
        btnPlannerSubmit.disabled = false;
        btnPlannerSubmit.innerHTML = origText;
      }
    });

    if (btnResetPlannerForm) {
      btnResetPlannerForm.addEventListener('click', () => {
        plannerForm.reset();
        attachedFiles = [];
        renderFileList();
        if (titleCustom) titleCustom.style.display = 'none';
        plannerForm.style.display = 'block';
        if (successBox) successBox.style.display = 'none';
      });
    }
  }
}

/* ============================================================
   3. PORTFOLIO FILTERING
   ============================================================ */
function initPortfolioFilter() {
  const tabs = document.querySelectorAll('.portfolio-filter-tabs .tab-btn');
  const items = document.querySelectorAll('.portfolio-card');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-pressed', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-pressed', 'true');

      const filter = tab.dataset.filter;
      items.forEach(item => {
        if (filter === 'all' || item.dataset.category === filter) {
          item.style.display = 'flex';
        } else {
          item.style.display = 'none';
        }
      });
    });
  });
}

/* ============================================================
   4. FAQ ACCORDION
   ============================================================ */
function initFaqAccordion() {
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach(item => {
    const btn = item.querySelector('.faq-question-btn');
    const answer = item.querySelector('.faq-answer');
    if (!btn || !answer) return;

    btn.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');

      faqItems.forEach(other => {
        if (other !== item) {
          other.classList.remove('open');
          const otherBtn = other.querySelector('.faq-question-btn');
          const otherAns = other.querySelector('.faq-answer');
          if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
          if (otherAns) otherAns.style.maxHeight = null;
        }
      });

      if (isOpen) {
        item.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        answer.style.maxHeight = null;
      } else {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        answer.style.maxHeight = answer.scrollHeight + 'px';
      }
    });
  });
}

/* ============================================================
   5. CONTACT FORM AJAX SUBMISSION (WITH INLINE FEEDBACK)
   ============================================================ */
function initContactForm() {
  const form = document.getElementById('consultationForm');
  const alertEl = document.getElementById('contactFormAlert');
  if (!form) return;

  function showContactAlert(msg, type) {
    if (!alertEl) return;
    alertEl.className = `form-alert ${type}`;
    alertEl.textContent = msg;
    alertEl.style.display = 'block';
    alertEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (alertEl) alertEl.style.display = 'none';

    const name = (document.getElementById('formName')?.value || '').trim();
    const email = (document.getElementById('formEmail')?.value || '').trim();
    const phone = (document.getElementById('formPhone')?.value || '').trim();
    const service = document.getElementById('formService')?.value || 'Full Digital Suite';
    const projectScale = document.getElementById('formProjectScale')?.value || 'Scaling Product / Growth';
    const timeline = document.getElementById('formTimeline')?.value || '2 to 4 Weeks';
    const message = (document.getElementById('formMessage')?.value || '').trim();

    if (!name || !email || !message) {
      showContactAlert('Please fill in your name, email address, and project goals before submitting.', 'error');
      return;
    }

    if (window.UzairHomeHelpers && !window.UzairHomeHelpers.isValidEmail(email)) {
      showContactAlert('Please enter a valid work email address.', 'error');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>Sending Consultation Brief...</span>';

    const payload = { name, email, phone, service, projectScale, timeline, message };

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok && data.success) {
        const refId = data.data && data.data.id ? ` (Reference: ${data.data.id})` : '';
        showContactAlert(`${data.message || 'Project brief received. Muhammad Uzair will respond within 2 hours.'}${refId}`, 'success');
        form.reset();
      } else {
        showContactAlert(data.message || 'Submission failed. Please verify your inputs and try again.', 'error');
      }
    } catch (err) {
      console.error(err);
      showContactAlert('Unable to reach server right now. Please try again or reach Muhammad Uzair directly on WhatsApp (+92 343 3885835).', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  });
}

/* ============================================================
   6. NEWSLETTER SUBSCRIPTION (WITH INLINE FEEDBACK)
   ============================================================ */
function initNewsletter() {
  const form = document.getElementById('newsletterForm');
  const feedbackEl = document.getElementById('newsletterFeedback');
  if (!form) return;

  function setFeedback(msg, type) {
    if (!feedbackEl) return;
    feedbackEl.className = `newsletter-feedback ${type}`;
    feedbackEl.textContent = msg;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('newsletterEmail');
    const email = (input?.value || '').trim();

    if (!email || (window.UzairHomeHelpers && !window.UzairHomeHelpers.isValidEmail(email))) {
      setFeedback('Please enter a valid email address.', 'error');
      return;
    }

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (res.ok && data.success !== false) {
        setFeedback(data.message || 'Subscribed to Uzair AI Studio Insider.', 'success');
        input.value = '';
      } else {
        setFeedback(data.message || 'Could not subscribe. Please check your email.', 'error');
      }
    } catch (err) {
      setFeedback('Network error. Please try again shortly.', 'error');
    }
  });
}

/* ============================================================
   7. AI CONCIERGE / STUDIO BOT
   ============================================================ */
function initAiAssistant() {
  const openBtn = document.getElementById('openAiChat');
  const closeBtn = document.getElementById('closeAiChat');
  const backBtn = document.getElementById('backAiChat');
  const sheetBar = document.getElementById('chatSheetBar');
  const backdrop = document.getElementById('aiChatBackdrop');
  const chatDrawer = document.getElementById('aiChatDrawer');
  const chatForm = document.getElementById('aiChatForm');
  const chatInput = document.getElementById('aiChatInput');
  const messagesBox = document.getElementById('aiChatMessages');

  if (!openBtn || !chatDrawer) return;

  // WhatsApp-like stationary header & pinned input above mobile virtual keyboard
  function syncMobileChatViewport() {
    if (window.innerWidth > 768) {
      chatDrawer.style.top = '';
      chatDrawer.style.height = '';
      chatDrawer.style.maxHeight = '';
      chatDrawer.style.bottom = '';
      return;
    }
    if (!chatDrawer.classList.contains('open')) return;

    // Header strictly stays fixed at top: 0 like WhatsApp
    chatDrawer.style.top = '0px';
    if (window.visualViewport) {
      const vh = window.visualViewport.height;
      chatDrawer.style.height = `${vh}px`;
      chatDrawer.style.maxHeight = `${vh}px`;
      chatDrawer.style.bottom = 'auto';
    } else {
      chatDrawer.style.height = '100dvh';
      chatDrawer.style.maxHeight = '100dvh';
    }

    if (messagesBox) {
      messagesBox.scrollTop = messagesBox.scrollHeight;
    }
  }

  function openChat() {
    chatDrawer.classList.add('open');
    if (backdrop) backdrop.classList.add('active');
    if (window.innerWidth <= 768) {
      document.body.classList.add('chat-open-mobile');
      syncMobileChatViewport();
    }
    setTimeout(() => {
      if (chatInput) chatInput.focus();
      if (messagesBox) messagesBox.scrollTop = messagesBox.scrollHeight;
    }, 150);
  }

  function closeChat() {
    chatDrawer.classList.remove('open');
    if (backdrop) backdrop.classList.remove('active');
    document.body.classList.remove('chat-open-mobile');
    chatDrawer.style.top = '';
    chatDrawer.style.height = '';
    chatDrawer.style.maxHeight = '';
    chatDrawer.style.bottom = '';
    if (chatInput) chatInput.blur();
  }

  // Toggle button (click launcher)
  openBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (chatDrawer.classList.contains('open')) {
      closeChat();
    } else {
      openChat();
    }
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeChat();
    });
  }

  if (backBtn) {
    backBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeChat();
    });
  }

  if (sheetBar) {
    sheetBar.addEventListener('click', (e) => {
      e.stopPropagation();
      closeChat();
    });
  }

  if (backdrop) {
    backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      closeChat();
    });
  }

  // AUTO-CLOSE WHEN CLICKING OUTSIDE OF CHATBOT INTERFACE
  document.addEventListener('click', (e) => {
    if (!chatDrawer.classList.contains('open')) return;
    // If click was inside drawer or on launcher trigger button, do not close
    if (chatDrawer.contains(e.target) || openBtn.contains(e.target)) return;
    closeChat();
  });

  // Support Escape Key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && chatDrawer.classList.contains('open')) {
      closeChat();
    }
  });

  // Mobile Visual Viewport Watchers (Handles Keyboard Show/Hide seamlessly)
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncMobileChatViewport);
    window.visualViewport.addEventListener('scroll', syncMobileChatViewport);
  }
  window.addEventListener('resize', syncMobileChatViewport);

  // Sync on keyboard focus & blur
  if (chatInput) {
    chatInput.addEventListener('focus', () => {
      if (window.innerWidth <= 768) {
        setTimeout(syncMobileChatViewport, 80);
        setTimeout(syncMobileChatViewport, 260);
      }
    });

    chatInput.addEventListener('blur', () => {
      if (window.innerWidth <= 768) {
        setTimeout(syncMobileChatViewport, 120);
      }
    });
  }

  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userText = chatInput.value.trim();
    if (!userText) return;

    appendMessage('user', userText);
    chatInput.value = '';

    const typingId = 'typing-' + Date.now();
    appendMessage('bot', 'Analyzing requirements...', typingId);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userText })
      });
      const data = await res.json();

      const typingEl = document.getElementById(typingId);
      if (typingEl) typingEl.remove();

      appendBotReply(data.reply, data.suggestedActions);
    } catch (err) {
      const typingEl = document.getElementById(typingId);
      if (typingEl) typingEl.remove();

      appendBotReply(
        "Uzair AI Studio engineers high-impact Software, Mobile Apps, Modern Web Systems & AI Solutions. Would you like to chat with Founder Muhammad Uzair directly on WhatsApp (+92 343 3885835)?",
        ['Chat on WhatsApp', 'Open Architecture Planner', 'Book Strategy Call']
      );
    }
  });

  function appendMessage(sender, text, id = null) {
    const msg = document.createElement('div');
    msg.className = `chat-msg ${sender}`;
    if (id) msg.id = id;
    msg.textContent = text;
    messagesBox.appendChild(msg);
    messagesBox.scrollTop = messagesBox.scrollHeight;
  }

  function wireActionChip(chip, act) {
    chip.addEventListener('click', () => {
      if (act.includes('Apply on Website') || act.includes('Internship')) {
        const internEl = document.getElementById('internship');
        if (internEl) internEl.scrollIntoView({ behavior: 'smooth' });
        closeChat();
      } else if (act.includes('Consultation') || act.includes('Planner') || act.includes('Architecture')) {
        const contactEl = document.getElementById('contact');
        if (contactEl) contactEl.scrollIntoView({ behavior: 'smooth' });
        closeChat();
      } else if (act.includes('WhatsApp') || act.includes('Muhammad Uzair')) {
        const contactEl = document.getElementById('contact');
        if (contactEl) contactEl.scrollIntoView({ behavior: 'smooth' });
        closeChat();
      } else if (act.includes('Portfolio') || act.includes('Case Studies')) {
        const portEl = document.getElementById('portfolio');
        if (portEl) portEl.scrollIntoView({ behavior: 'smooth' });
        closeChat();
      } else {
        chatInput.value = act;
        chatForm.dispatchEvent(new Event('submit'));
      }
    });
  }

  // Wire initial quick-reply chips rendered in HTML
  if (messagesBox) {
    messagesBox.querySelectorAll('.chat-action-chip').forEach(chip => {
      wireActionChip(chip, chip.textContent.trim());
    });
  }

  function appendBotReply(replyText, actions = []) {
    const msg = document.createElement('div');
    msg.className = 'chat-msg bot';

    const safe = String(replyText || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const formatted = safe
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');

    msg.innerHTML = formatted;

    if (actions && actions.length > 0) {
      const actionsWrap = document.createElement('div');
      actionsWrap.className = 'chat-msg-actions';

      actions.forEach(act => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'chat-action-chip';
        chip.textContent = act;
        wireActionChip(chip, act);
        actionsWrap.appendChild(chip);
      });
      msg.appendChild(actionsWrap);
    }

    messagesBox.appendChild(msg);
    messagesBox.scrollTop = messagesBox.scrollHeight;
  }
}

/* ============================================================
   8. STUDIO METRICS DISPLAY (ANIMATED SCROLL-IN COUNTERS)
   ============================================================ */
function initStatsCounter() {
  const statNumbers = document.querySelectorAll('.stat-number');
  if (!statNumbers.length) return;

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function formatStatValue(val, target, suffix) {
    const isDecimal = target % 1 !== 0;
    return (isDecimal ? val.toFixed(1) : Math.round(val)) + suffix;
  }

  function animateStat(el) {
    if (el.dataset.animated === 'true') return;
    el.dataset.animated = 'true';

    const target = parseFloat(el.dataset.target);
    if (Number.isNaN(target)) return;
    const suffix = el.dataset.suffix || '';

    if (prefersReduced) {
      el.textContent = formatStatValue(target, target, suffix);
      return;
    }

    const duration = 680;
    const startTime = performance.now();
    const startVal = target > 10 ? Math.floor(target * 0.25) : 0;

    function tick(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (target - startVal) * eased;
      el.textContent = formatStatValue(current, target, suffix);

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = formatStatValue(target, target, suffix);
      }
    }

    requestAnimationFrame(tick);
  }

  if ('IntersectionObserver' in window && !prefersReduced) {
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            animateStat(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );
    statNumbers.forEach(el => observer.observe(el));
  } else {
    statNumbers.forEach(el => animateStat(el));
  }
}

/* ============================================================
   9. INTERACTIVE CANVAS PARTICLES (SUBTLE LIGHT AMBIENCE)
   ============================================================ */
function initCanvasParticles() {
  const canvas = document.getElementById('particlesCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let width = canvas.width = window.innerWidth;
  let height = canvas.height = window.innerHeight;

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  const particles = [];
  const particleCount = Math.min(28, Math.floor(width / 45));

  for (let i = 0; i < particleCount; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      radius: Math.random() * 2 + 1,
      color: i % 2 === 0 ? 'rgba(29, 78, 216, 0.14)' : 'rgba(6, 182, 212, 0.16)'
    });
  }

  function render() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0) p.x = width;
      if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = height;
      if (p.y > height) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();

      for (let j = i + 1; j < particles.length; j++) {
        const p2 = particles[j];
        const dx = p.x - p2.x;
        const dy = p.y - p2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 120) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = `rgba(29, 78, 216, ${0.07 * (1 - dist / 120)})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(render);
  }

  render();
}

/* ============================================================
   TOAST HELPER (DISABLED ON MAIN PAGE PER USER REQUEST)
   ============================================================ */
function showToast(text) {
  // Notification toasts disabled on main page
  return;
}

/* ============================================================
   10. HERO INTERACTIVE COMMAND CENTER (PREVIEW/CODE + TABS)
   ============================================================ */
function initHeroInteractive() {
  const card = document.getElementById('heroInteractiveCard');
  if (!card) return;

  const badgePill = document.getElementById('heroBadgePill');
  if (badgePill) {
    badgePill.addEventListener('click', () => {
      const planner = document.getElementById('planner');
      if (planner) planner.scrollIntoView({ behavior: 'smooth' });
    });
  }

  // View Mode Switcher: Preview vs Code
  const btnVisual = document.getElementById('btnViewVisual');
  const btnCode = document.getElementById('btnViewCode');
  const visualStage = document.getElementById('heroVisualStage');
  const codeStage = document.getElementById('heroCodeStage');

  if (btnVisual && btnCode && visualStage && codeStage) {
    function switchViewMode(mode) {
      const showVisual = mode === 'visual';
      btnVisual.classList.toggle('active', showVisual);
      btnVisual.setAttribute('aria-pressed', String(showVisual));
      btnCode.classList.toggle('active', !showVisual);
      btnCode.setAttribute('aria-pressed', String(!showVisual));

      const incoming = showVisual ? visualStage : codeStage;
      const outgoing = showVisual ? codeStage : visualStage;

      outgoing.style.display = 'none';
      incoming.style.display = 'flex';
      incoming.classList.add('is-switching');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          incoming.classList.remove('is-switching');
        });
      });
    }

    btnVisual.addEventListener('click', () => switchViewMode('visual'));
    btnCode.addEventListener('click', () => switchViewMode('code'));
  }

  // Copy Code Button
  const btnCopyCode = document.getElementById('btnCopyHeroCode');
  const codeSnippet = document.getElementById('heroCodeSnippet');
  if (btnCopyCode && codeSnippet) {
    btnCopyCode.addEventListener('click', () => {
      navigator.clipboard.writeText(codeSnippet.innerText).then(() => {
        btnCopyCode.textContent = '✓ Copied!';
        showToast('📋 Architecture Blueprint code copied to clipboard!');
        setTimeout(() => {
          btnCopyCode.textContent = 'Copy';
        }, 2500);
      }).catch(() => {
        showToast('📋 Architecture Blueprint ready for implementation.');
      });
    });
  }

  // Capability Tabs Data
  const capabilities = {
    saas: {
      image: '/assets/cloud_analytics_dashboard_1793620361024.jpg',
      label: 'Enterprise SaaS Telemetry',
      metrics: [
        { val: '99.98%', lbl: 'Uptime SLA' },
        { val: '< 1.2s', lbl: 'Load Velocity' },
        { val: '3.4x', lbl: 'Conversion Lift' }
      ],
      tags: ['Next.js 15 & React 19', 'AWS Cloud', 'PostgreSQL', 'Docker CI/CD', 'SOC2'],
      codeLang: 'TypeScript • Next.js 15 Clean Architecture',
      code: `<span class="c-keyword">import</span> { <span class="c-type">AIService</span>, <span class="c-type">CloudSLA</span> } <span class="c-keyword">from</span> <span class="c-str">'@uzair-ai/core'</span>;

<span class="c-comment">// Production Architecture by Muhammad Uzair</span>
<span class="c-keyword">export async function</span> <span class="c-func">deploySprintModule</span>() {
  <span class="c-keyword">const</span> studio = <span class="c-keyword">new</span> <span class="c-type">UzairAIStudio</span>({
    leadArchitect: <span class="c-str">'Muhammad Uzair'</span>,
    location: <span class="c-str">'Mardan, KPK, Pakistan'</span>,
    telemetrySLA: <span class="c-str">'99.98%'</span>,
    biWeeklyDelivery: <span class="c-keyword">true</span>
  });

  <span class="c-keyword">return await</span> studio.<span class="c-func">shipCleanCode</span>({
    ipOwnership: <span class="c-str">'100% Client Transferred'</span>,
    warranty: <span class="c-str">'180 Days Active SLA'</span>
  });
}`
    },
    mobile: {
      image: '/assets/mobile_app_showcase_1793620252805.jpg',
      label: 'Cross-Platform Mobile Ecosystem',
      metrics: [
        { val: '100K+', lbl: 'Active Installs' },
        { val: '60 FPS', lbl: 'Native Fluidity' },
        { val: '4.9 ★', lbl: 'App Store Rating' }
      ],
      tags: ['Flutter & Dart', 'React Native', 'iOS Swift', 'Android Kotlin', 'Offline Sync'],
      codeLang: 'Dart / Flutter • State Architecture',
      code: `<span class="c-keyword">import</span> <span class="c-str">'package:flutter/material.dart'</span>;
<span class="c-keyword">import</span> <span class="c-str">'package:uzair_ai/engine.dart'</span>;

<span class="c-comment">// 60fps Native Mobile Engine by Muhammad Uzair</span>
<span class="c-keyword">class</span> <span class="c-type">MobileSprintEngine</span> <span class="c-keyword">extends</span> <span class="c-type">StatefulWidget</span> {
  <span class="c-keyword">final</span> <span class="c-type">String</span> client = <span class="c-str">"Uzair AI Studio Global Client"</span>;
  <span class="c-keyword">final</span> <span class="c-type">bool</span> biometricsEnabled = <span class="c-keyword">true</span>;

  <span class="c-keyword">Future&lt;void&gt;</span> <span class="c-func">syncRealtimeTelemetry</span>() <span class="c-keyword">async</span> {
    <span class="c-keyword">await</span> <span class="c-type">NativeBridge</span>.<span class="c-func">dispatch</span>(
      channel: <span class="c-str">"iOS_Android_Store_Ready"</span>,
      speedSLA: <span class="c-str">"60_FPS_Guaranteed"</span>
    );
  }
}`
    },
    ai: {
      image: '/assets/ai_neural_core_1793620332731.jpg',
      label: 'Autonomous AI Agent Pipeline',
      metrics: [
        { val: '-70%', lbl: 'Response Latency' },
        { val: '85%', lbl: 'Auto-Resolution' },
        { val: '100%', lbl: 'Data Privacy' }
      ],
      tags: ['Gemini & OpenAI', 'Python & FastAPI', 'LangChain', 'Vector RAG', 'Agents'],
      codeLang: 'Python 3.11 • Autonomous AI Agent Engine',
      code: `<span class="c-keyword">from</span> fastapi <span class="c-keyword">import</span> FastAPI, Depends
<span class="c-keyword">from</span> uzair_ai.agents <span class="c-keyword">import</span> AutonomousNeuralSquad

<span class="c-comment"># Autonomous Agent Framework by Muhammad Uzair</span>
app = FastAPI(title=<span class="c-str">"Uzair AI Studio Neural Core"</span>)

<span class="c-keyword">@app.post</span>(<span class="c-str">"/api/v1/agent/orchestrate"</span>)
<span class="c-keyword">async def</span> <span class="c-func">execute_neural_pipeline</span>(query: str):
    agent_squad = AutonomousNeuralSquad(
        llm=<span class="c-str">"gemini-2.5-flash-pro"</span>,
        rag_vector_db=<span class="c-str">"pinecone-enterprise"</span>,
        sla_latency_limit_ms=250
    )
    <span class="c-keyword">return await</span> agent_squad.solve_and_verify(query)`
    }
  };

  const tabs = document.querySelectorAll('.hero-tab-pill');
  const stageImg = document.getElementById('heroStageImage');
  const stageLabel = document.getElementById('heroStageLabel');
  const metricVal1 = document.getElementById('metricVal1');
  const metricLbl1 = document.getElementById('metricLbl1');
  const metricVal2 = document.getElementById('metricVal2');
  const metricLbl2 = document.getElementById('metricLbl2');
  const metricVal3 = document.getElementById('metricVal3');
  const metricLbl3 = document.getElementById('metricLbl3');
  const tagsContainer = document.getElementById('heroTechTags');
  const codeLangLabel = document.querySelector('.terminal-lang');

  let currentKey = 'saas';
  let isHovered = false;

  card.addEventListener('mouseenter', () => isHovered = true);
  card.addEventListener('mouseleave', () => isHovered = false);

  function activateTab(key) {
    currentKey = key;
    tabs.forEach(t => {
      const isMatch = t.dataset.tab === key;
      t.classList.toggle('active', isMatch);
      t.setAttribute('aria-pressed', String(isMatch));
    });

    const data = capabilities[key];
    if (!data) return;

    if (visualStage) visualStage.classList.add('is-switching');
    if (codeStage) codeStage.classList.add('is-switching');

    setTimeout(() => {
      if (stageImg) {
        stageImg.src = data.image;
        stageImg.alt = data.label;
      }

      if (stageLabel) stageLabel.textContent = data.label;

      if (metricVal1 && data.metrics[0]) {
        metricVal1.textContent = data.metrics[0].val;
        metricLbl1.textContent = data.metrics[0].lbl;
      }
      if (metricVal2 && data.metrics[1]) {
        metricVal2.textContent = data.metrics[1].val;
        metricLbl2.textContent = data.metrics[1].lbl;
      }
      if (metricVal3 && data.metrics[2]) {
        metricVal3.textContent = data.metrics[2].val;
        metricLbl3.textContent = data.metrics[2].lbl;
      }

      if (tagsContainer) {
        tagsContainer.textContent = data.tags.join(' · ');
      }

      if (codeLangLabel) codeLangLabel.textContent = data.codeLang;
      if (codeSnippet) codeSnippet.innerHTML = `<code>${data.code}</code>`;

      requestAnimationFrame(() => {
        if (visualStage) visualStage.classList.remove('is-switching');
        if (codeStage) codeStage.classList.remove('is-switching');
      });
    }, 110);
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      activateTab(tab.dataset.tab);
    });
  });

  // Smooth auto-cycle between tabs every 6 seconds when not hovered
  const tabKeys = ['saas', 'mobile', 'ai'];
  let cycleIdx = 0;
  setInterval(() => {
    if (!isHovered && document.visibilityState === 'visible') {
      cycleIdx = (cycleIdx + 1) % tabKeys.length;
      activateTab(tabKeys[cycleIdx]);
    }
  }, 6000);
}

/* ============================================================
   10. INTERNSHIP & TRAINING PROGRAM REGISTRATION ENGINE
   ============================================================ */
function initInternshipModule() {
  const tabBtns = document.querySelectorAll('.intern-tab-btn');
  const tabDirectPortal = document.getElementById('tabDirectPortal');
  const tabCheckStatus = document.getElementById('tabCheckStatus');

  // Tab Switching
  function switchInternTab(tabKey) {
    tabBtns.forEach(btn => {
      const active = btn.dataset.tab === tabKey;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    if (tabDirectPortal) tabDirectPortal.style.display = tabKey === 'direct-portal' ? 'block' : 'none';
    if (tabCheckStatus) tabCheckStatus.style.display = tabKey === 'check-status' ? 'block' : 'none';
  }

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      switchInternTab(btn.dataset.tab);
    });
  });

  // Live Portal Settings (Strict Lock When Responses Are Turned OFF by Admin)
  const closedNoticeEl = document.getElementById('internClosedNotice');
  const closedMsgTextEl = document.getElementById('internClosedMessageText');
  const closedStatusEyebrow = document.getElementById('internRegStatusEyebrow');
  const closedSubtitleEl = document.getElementById('internRegSubtitle');
  const closedCheckStatusBtn = document.getElementById('btnClosedCheckStatus');
  const closedWhatsappLink = document.getElementById('btnClosedWhatsappLink');
  const defaultOpenSubtitle = closedSubtitleEl
    ? closedSubtitleEl.textContent
    : 'Complete the 3 quick steps below to reserve your slot and generate your official Registration ID.';

  let isPublicRegistrationOpen = true;
  let currentClosedMessage = 'Internship registrations for this batch are currently closed. New submissions are paused by administration.';

  if (closedCheckStatusBtn) {
    closedCheckStatusBtn.addEventListener('click', () => {
      switchInternTab('check-status');
    });
  }

  function applyPublicRegistrationAvailability(settings) {
    const formEl = document.getElementById('internshipWebForm');
    const receiptEl = document.getElementById('internSuccessReceipt');
    const progBadge = document.getElementById('internProgressLabel');
    const submitBtnEl = document.getElementById('btnSubmitInternship');

    const active = Boolean(settings && settings.registrationActive === true);
    isPublicRegistrationOpen = active;

    if (settings && typeof settings.closedMessage === 'string' && settings.closedMessage.trim()) {
      currentClosedMessage = settings.closedMessage.trim();
    }

    if (closedWhatsappLink && settings && typeof settings.coordinatorWhatsApp === 'string') {
      const cleanDigits = settings.coordinatorWhatsApp.replace(/[^\d]/g, '');
      if (cleanDigits.length >= 8) {
        closedWhatsappLink.href = `https://wa.me/${cleanDigits}?text=Hello%20Uzair%20AI%20Studio,%20I%20would%20like%20information%20about%20the%20next%20internship%20batch.`;
      }
    }

    if (!active) {
      if (closedStatusEyebrow) {
        closedStatusEyebrow.textContent = 'Registration Closed';
        closedStatusEyebrow.classList.add('eyebrow-closed');
      }
      if (closedSubtitleEl) {
        closedSubtitleEl.textContent = 'New applications and account registrations are currently paused. Existing interns can still sign in to the Intern Portal or check application status.';
      }
      if (progBadge) progBadge.style.display = 'none';
      if (closedMsgTextEl) closedMsgTextEl.textContent = currentClosedMessage;
      if (closedNoticeEl) closedNoticeEl.style.display = 'block';
      if (formEl) {
        formEl.style.display = 'none';
        formEl.querySelectorAll('input, select, textarea, button').forEach((el) => {
          el.disabled = true;
        });
      }
      if (submitBtnEl) {
        submitBtnEl.disabled = true;
        submitBtnEl.textContent = 'Application Entry Closed';
      }
    } else {
      if (closedStatusEyebrow) {
        closedStatusEyebrow.textContent = 'Registration Active';
        closedStatusEyebrow.classList.remove('eyebrow-closed');
      }
      if (closedSubtitleEl) {
        closedSubtitleEl.textContent = defaultOpenSubtitle;
      }
      if (closedNoticeEl) closedNoticeEl.style.display = 'none';
      const receiptVisible = receiptEl && receiptEl.style.display !== 'none';
      if (!receiptVisible) {
        if (progBadge) progBadge.style.display = '';
        if (formEl) {
          formEl.style.display = '';
          formEl.querySelectorAll('input, select, textarea, button').forEach((el) => {
            el.disabled = false;
          });
        }
        if (submitBtnEl) {
          submitBtnEl.disabled = false;
          submitBtnEl.innerHTML = '<span>Submit Official Internship Application</span>';
        }
      }
    }
  }

  async function syncPublicRegistrationStatus() {
    try {
      const response = await fetch(`/api/internship/settings?t=${Date.now()}`, {
        cache: 'no-store'
      });
      if (!response.ok) return;
      const j = await response.json();
      if (j && j.success && j.settings) {
        applyPublicRegistrationAvailability(j.settings);
      }
    } catch (e) {}
  }

  syncPublicRegistrationStatus();

  window.addEventListener('pageshow', () => {
    syncPublicRegistrationStatus();
  });

  window.addEventListener('focus', () => {
    syncPublicRegistrationStatus();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      syncPublicRegistrationStatus();
    }
  });

  // Name Validation & Live Capitalization Indicator (delegated to UzairHomeHelpers)
  const fullNameInput = document.getElementById('internFullName');
  const capsIndicator = document.getElementById('capsIndicator');
  const capsIndicatorText = document.getElementById('capsIndicatorText');
  const btnAutoCapitalize = document.getElementById('btnAutoCapitalize');

  function validateCaps(name) {
    if (window.UzairHomeHelpers) {
      return window.UzairHomeHelpers.validateNameCapitalization(name);
    }
    if (!name || !name.trim()) {
      return { status: 'idle', msg: 'Use Title Case (e.g. Ali Ahmed Khan)' };
    }
    return { status: 'valid', msg: `Certificate format ready: "${name.trim()}"` };
  }

  if (fullNameInput && capsIndicator && capsIndicatorText) {
    fullNameInput.addEventListener('input', () => {
      const res = validateCaps(fullNameInput.value);
      capsIndicator.className = 'caps-status-indicator ' + res.status;
      capsIndicatorText.textContent = res.msg;
    });

    if (btnAutoCapitalize) {
      btnAutoCapitalize.addEventListener('click', () => {
        const val = fullNameInput.value;
        if (!val || !val.trim()) return;
        const formatted = window.UzairHomeHelpers
          ? window.UzairHomeHelpers.toTitleCaseName(val)
          : val.trim().replace(/\s+/g, ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
        fullNameInput.value = formatted;
        fullNameInput.dispatchEvent(new Event('input'));
      });
    }
  }

  // 3-Step Wizard State, Inline Validation & Form Submission
  const form = document.getElementById('internshipWebForm');
  const alertBox = document.getElementById('internAlertBox');
  const submitBtn = document.getElementById('btnSubmitInternship');
  const successCard = document.getElementById('internSuccessReceipt');
  const stepPanels = form ? form.querySelectorAll('.intern-form-step') : [];
  const stepPills = form ? form.querySelectorAll('.intern-step-pill') : [];
  const progressFill = document.getElementById('internProgressFill');
  const progressTrack = document.getElementById('internProgressTrack');
  const progressLabel = document.getElementById('internProgressLabel');
  let currentStep = 1;

  function collectInternshipValues() {
    return {
      fullName: (document.getElementById('internFullName')?.value || '').trim(),
      email: (document.getElementById('internEmail')?.value || '').trim(),
      whatsapp: (document.getElementById('internWhatsapp')?.value || '').trim(),
      gender: document.querySelector('input[name="internGender"]:checked')?.value || '',
      dob: document.getElementById('internDob')?.value || '',
      city: (document.getElementById('internCity')?.value || '').trim(),
      qualification: (document.getElementById('internQualification')?.value || '').trim(),
      institute: (document.getElementById('internInstitute')?.value || '').trim(),
      degree: (document.getElementById('internDegree')?.value || '').trim(),
      domain: (document.getElementById('internDomain')?.value || '').trim(),
      trackDuration: (document.getElementById('internDuration')?.value || '2 Months').trim(),
      joinedWa: document.querySelector('input[name="internJoinedWa"]:checked')?.value || 'No',
      confirmed: Boolean(document.getElementById('internConfirmPolicy')?.checked)
    };
  }

  function clearStepErrors(stepNum) {
    if (!form) return;
    const panel = stepNum ? form.querySelector(`.intern-form-step[data-step="${stepNum}"]`) : form;
    if (!panel) return;
    panel.querySelectorAll('.input-invalid').forEach(el => el.classList.remove('input-invalid'));
    panel.querySelectorAll('.field-error-msg').forEach(el => {
      el.textContent = '';
      el.classList.remove('visible');
    });
  }

  function clearFieldError(fieldKey) {
    if (!form || !fieldKey) return;
    const inputEl = document.getElementById(fieldKey);
    if (inputEl) inputEl.classList.remove('input-invalid');
    const errEl = form.querySelector(`.field-error-msg[data-error-for="${fieldKey}"]`);
    if (errEl) {
      errEl.textContent = '';
      errEl.classList.remove('visible');
    }
  }

  function renderStepErrors(errors) {
    if (!form || !errors) return;
    const keys = Object.keys(errors);
    keys.forEach(key => {
      const inputEl = document.getElementById(key);
      if (inputEl) inputEl.classList.add('input-invalid');
      const errEl = form.querySelector(`.field-error-msg[data-error-for="${key}"]`);
      if (errEl) {
        errEl.textContent = errors[key];
        errEl.classList.add('visible');
      }
    });
    if (keys.length) {
      const firstInput = document.getElementById(keys[0]) || form.querySelector(`[name="${keys[0]}"]`);
      if (firstInput && typeof firstInput.focus === 'function') {
        firstInput.focus({ preventScroll: false });
      }
    }
  }

  function validateStep(stepNum) {
    clearStepErrors(stepNum);
    const values = collectInternshipValues();
    if (window.UzairHomeHelpers && typeof window.UzairHomeHelpers.validateInternshipStep === 'function') {
      const res = window.UzairHomeHelpers.validateInternshipStep(stepNum, values);
      if (!res.valid) {
        renderStepErrors(res.errors);
      }
      return res;
    }
    return { valid: true, errors: {}, message: '' };
  }

  function goToInternStep(targetStep, shouldScroll = false) {
    currentStep = Math.max(1, Math.min(3, targetStep));
    stepPanels.forEach(panel => {
      const pStep = parseInt(panel.dataset.step, 10);
      panel.classList.toggle('active', pStep === currentStep);
    });
    stepPills.forEach(pill => {
      const pStep = parseInt(pill.dataset.stepTarget, 10);
      pill.classList.toggle('active', pStep === currentStep);
      pill.classList.toggle('completed', pStep < currentStep);
      if (pStep === currentStep) {
        pill.setAttribute('aria-current', 'step');
      } else {
        pill.removeAttribute('aria-current');
      }
    });
    if (progressFill) {
      progressFill.style.width = `${(currentStep / 3) * 100}%`;
    }
    if (progressTrack) {
      progressTrack.setAttribute('aria-valuenow', String(currentStep));
    }
    if (progressLabel) {
      progressLabel.textContent = `Step ${currentStep} of 3`;
    }
    if (shouldScroll && form) {
      const cardEl = form.closest('.intern-form-card');
      if (cardEl) cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  if (form) {
    // Clear inline field errors live on input/change
    form.querySelectorAll('input, select').forEach(el => {
      const eventName = el.tagName === 'SELECT' || el.type === 'radio' || el.type === 'checkbox' || el.type === 'date' ? 'change' : 'input';
      el.addEventListener(eventName, () => {
        const key = el.id || el.name;
        clearFieldError(key);
        if (alertBox && alertBox.style.display !== 'none') {
          alertBox.style.display = 'none';
        }
      });
    });

    const btnNext1 = document.getElementById('btnInternNext1');
    const btnBack2 = document.getElementById('btnInternBack2');
    const btnNext2 = document.getElementById('btnInternNext2');
    const btnBack3 = document.getElementById('btnInternBack3');

    if (btnNext1) {
      btnNext1.addEventListener('click', () => {
        const check = validateStep(1);
        if (check.valid) goToInternStep(2, true);
      });
    }

    if (btnBack2) {
      btnBack2.addEventListener('click', () => goToInternStep(1, true));
    }

    if (btnNext2) {
      btnNext2.addEventListener('click', () => {
        const check = validateStep(2);
        if (check.valid) goToInternStep(3, true);
      });
    }

    if (btnBack3) {
      btnBack3.addEventListener('click', () => goToInternStep(2, true));
    }

    // Step indicator pill navigation
    stepPills.forEach(pill => {
      pill.addEventListener('click', () => {
        const target = parseInt(pill.dataset.stepTarget, 10);
        if (target === currentStep) return;
        if (target < currentStep) {
          goToInternStep(target, false);
          return;
        }
        // Validate each step up to target
        for (let s = currentStep; s < target; s++) {
          const check = validateStep(s);
          if (!check.valid) {
            goToInternStep(s, false);
            return;
          }
        }
        goToInternStep(target, false);
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (!isPublicRegistrationOpen) {
        applyPublicRegistrationAvailability({
          registrationActive: false,
          closedMessage: currentClosedMessage
        });
        return;
      }

      if (alertBox) {
        alertBox.style.display = 'none';
        alertBox.className = 'intern-alert-container';
      }

      // Validate all 3 steps cleanly
      for (let s = 1; s <= 3; s++) {
        const check = validateStep(s);
        if (!check.valid) {
          goToInternStep(s, true);
          if (s === 3) {
            showAlert(check.message || 'Please complete all required fields before submitting.', 'error');
          }
          return;
        }
      }

      const values = collectInternshipValues();

      // Submit
      submitBtn.disabled = true;
      const originalBtnText = submitBtn.innerHTML;
      submitBtn.innerHTML = '<span>Processing Registration...</span>';

      try {
        const response = await fetch('/api/internship/apply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify({
            fullName: values.fullName,
            email: values.email,
            whatsapp: values.whatsapp,
            gender: values.gender,
            dob: values.dob,
            city: values.city,
            qualification: values.qualification,
            institute: values.institute,
            degree: values.degree,
            domain: values.domain,
            trackDuration: values.trackDuration,
            whatsappGroupJoined: values.joinedWa
          })
        });

        const result = await response.json();

        if (response.status === 403 || result.registrationClosed) {
          applyPublicRegistrationAvailability({
            registrationActive: false,
            closedMessage: result.message || currentClosedMessage
          });
          return;
        }

        if (response.status === 409 || result.duplicate) {
          showAlert(`Multiple Submissions Policy: ${result.message || 'Duplicate application detected.'}`, 'error');
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnText;
          return;
        }

        if (!response.ok || !result.success) {
          showAlert(result.message || 'Error submitting application. Please try again.', 'error');
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnText;
          return;
        }

        // Persist immediately in IndexedDB for instant same-device availability
        if (result.data && window.UzairLocalDB && typeof window.UzairLocalDB.saveIntern === 'function') {
          await window.UzairLocalDB.saveIntern(result.data).catch(() => {});
        }

        // Show Success Receipt immediately
        form.style.display = 'none';
        if (successCard) {
          document.getElementById('resReceiptId').textContent = result.referenceId;
          document.getElementById('resReceiptName').textContent = result.data.fullName;
          document.getElementById('resReceiptDomain').textContent = `${result.data.domain} (${result.data.trackDuration || '2 Months'})`;
          document.getElementById('resReceiptEmail').textContent = result.data.email;

          const btnVerify = document.getElementById('btnReceiptVerify');
          if (btnVerify) {
            btnVerify.href = `/verify?id=${encodeURIComponent(result.referenceId)}`;
          }

          successCard.style.display = 'block';
          successCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        // Background Cloud Firestore mirror if server-side sync didn't already persist it
        if (result.data && !result.cloudSynced && typeof window.saveInternToCloud === 'function') {
          window.saveInternToCloud(result.data, 2000).catch(() => false);
        }

      } catch (err) {
        console.error('Internship submission error:', err);
        showAlert('Connection error. Please check your network and try again.', 'error');
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnText;
      }
    });
  }

  function showAlert(msg, type = 'error') {
    if (!alertBox) return;
    alertBox.className = `intern-alert-container ${type}`;
    alertBox.innerHTML = msg;
    alertBox.style.display = 'block';
    alertBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // Copy Reference ID
  const btnCopyRefId = document.getElementById('btnCopyRefId');
  if (btnCopyRefId) {
    btnCopyRefId.addEventListener('click', () => {
      const code = document.getElementById('resReceiptId')?.textContent;
      if (code) {
        navigator.clipboard.writeText(code).then(() => {
          btnCopyRefId.textContent = 'Reference ID Copied';
          setTimeout(() => {
            btnCopyRefId.textContent = 'Copy Reference ID';
          }, 2500);
        });
      }
    });
  }

  // Reset form button
  const btnReset = document.getElementById('btnResetInternForm');
  if (btnReset && form && successCard) {
    btnReset.addEventListener('click', () => {
      successCard.style.display = 'none';
      form.reset();
      clearStepErrors();
      goToInternStep(1, false);
      form.style.display = 'block';
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<span>Submit Official Internship Application</span>';
    });
  }

  /* ============================================================
     INTERACTIVE OPTICAL QR SCANNER & AUDIO CONFIRMATION ENGINE
     ============================================================ */
  let qrMediaStream = null;
  let qrAnimationRequestId = null;
  let qrProcessed = false;
  let currentFacingMode = 'environment';
  let isAudioMuted = false;
  let isTorchOn = false;
  let torchTrack = null;

  const qrLiveContainer = document.getElementById('qrLiveScannerContainer');
  const scannerViewport = document.getElementById('scannerViewport');
  const statusCheckerCard = document.querySelector('.status-checker-card');
  const btnStartQr = document.getElementById('btnStartQrScanner');
  const btnCloseQr = document.getElementById('btnCloseQrScanner');
  const btnSwitchCam = document.getElementById('btnSwitchCamera');
  const btnTorch = document.getElementById('btnToggleTorch');
  const btnAudioToggle = document.getElementById('btnToggleAudio');
  const btnUploadQr = document.getElementById('btnUploadQrImage');
  const qrFileInput = document.getElementById('qrFileInput');
  const qrVideo = document.getElementById('qrScannerVideo');
  const qrCanvas = document.getElementById('qrScannerCanvas');
  const qrReticle = document.getElementById('scannerReticleOverlay');
  const qrSuccessBadge = document.getElementById('scannerSuccessBadge');
  const qrDetectedIdText = document.getElementById('scannerDetectedId');

  // Synthesize Modern Futuristic Verification Sound (Web Audio API)
  function playQrScanSuccessAudio() {
    if (isAudioMuted) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      // Tone 1: Futuristic frequency modulation (D5 -> A5)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now);
      osc1.frequency.exponentialRampToValueAtTime(880, now + 0.12);
      gain1.gain.setValueAtTime(0.001, now);
      gain1.gain.linearRampToValueAtTime(0.35, now + 0.02);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.35);

      // Tone 2: Crystalline Bell Harmonic (D6 -> A6)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(1174.66, now + 0.06);
      osc2.frequency.exponentialRampToValueAtTime(1760, now + 0.22);
      gain2.gain.setValueAtTime(0.001, now + 0.06);
      gain2.gain.linearRampToValueAtTime(0.4, now + 0.09);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.06);
      osc2.stop(now + 0.65);

      // Tone 3: Sub-bass tactile punch (130Hz -> 55Hz)
      const osc3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(130, now);
      osc3.frequency.exponentialRampToValueAtTime(55, now + 0.15);
      gain3.gain.setValueAtTime(0.25, now);
      gain3.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc3.connect(gain3);
      gain3.connect(ctx.destination);
      osc3.start(now);
      osc3.stop(now + 0.15);
    } catch (err) {
      console.warn('[Web Audio Notice] Audio synthesis not supported or blocked:', err);
    }
  }

  // Parse candidate ID from raw QR code text or URL
  function parseCandidateIdFromQr(qrText) {
    if (window.UzairHomeHelpers) {
      return window.UzairHomeHelpers.parseCandidateIdFromQr(qrText);
    }
    return (qrText || '').trim();
  }

  // Handle successful QR detection
  function handleDetectedQr(rawText) {
    if (qrProcessed) return;
    qrProcessed = true;

    const detectedId = parseCandidateIdFromQr(rawText);
    playQrScanSuccessAudio();

    if (navigator.vibrate) {
      try { navigator.vibrate([40, 60, 100]); } catch (vibErr) {}
    }

    if (qrLiveContainer && qrLiveContainer.style.display === 'block') {
      if (qrReticle) qrReticle.classList.add('scan-success');
      if (qrDetectedIdText) qrDetectedIdText.textContent = `Identified: ${detectedId}`;
      if (qrSuccessBadge) qrSuccessBadge.style.display = 'flex';

      setTimeout(() => {
        stopQrScanner();
        qrProcessed = false;
        if (statusInput) statusInput.value = detectedId;
        lookupApplicationStatus(detectedId);
      }, 650);
    } else {
      qrProcessed = false;
      if (statusInput) statusInput.value = detectedId;
      lookupApplicationStatus(detectedId);
    }
  }

  function showInlineScannerNotice(msg) {
    if (!statusResult) return;
    statusResult.className = 'status-result-area not-found';
    statusResult.innerHTML = `<div class="result-not-found"><div><strong>Camera Notice</strong><p>${msg}</p></div></div>`;
    statusResult.style.display = 'block';
  }

  // Start Camera with Auto-Capability Detection
  async function startQrScanner() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showInlineScannerNotice('Camera access is not supported in this browser. Enter your Registration ID below or use "Upload QR Image".');
      return;
    }

    qrProcessed = false;
    if (qrReticle) qrReticle.classList.remove('scan-success');
    if (qrSuccessBadge) qrSuccessBadge.style.display = 'none';
    if (qrLiveContainer) qrLiveContainer.style.display = 'block';

    try {
      const constraints = {
        video: {
          facingMode: { ideal: currentFacingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };
      qrMediaStream = await navigator.mediaDevices.getUserMedia(constraints);

      if (qrVideo) {
        qrVideo.srcObject = qrMediaStream;
        qrVideo.setAttribute('playsinline', true);
        await qrVideo.play();
        qrAnimationRequestId = requestAnimationFrame(scanQrVideoFrame);
      }

      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoInputs = devices.filter(d => d.kind === 'videoinput');
        if (btnSwitchCam && videoInputs.length > 1) {
          btnSwitchCam.style.display = 'inline-block';
        }
      } catch (devErr) {}

      torchTrack = qrMediaStream.getVideoTracks()[0];
      if (torchTrack && btnTorch) {
        const capabilities = torchTrack.getCapabilities ? torchTrack.getCapabilities() : {};
        btnTorch.style.display = capabilities.torch ? 'inline-block' : 'none';
      }
    } catch (err) {
      console.error('[QR Camera Error]', err);
      if (qrLiveContainer) qrLiveContainer.style.display = 'none';
      showInlineScannerNotice('Camera access was denied or is unavailable. Enter your Registration ID below or upload a QR image.');
    }
  }

  // Stop Camera & Reset Peripherals
  function stopQrScanner() {
    if (qrAnimationRequestId) {
      cancelAnimationFrame(qrAnimationRequestId);
      qrAnimationRequestId = null;
    }
    if (torchTrack && isTorchOn) {
      try { torchTrack.applyConstraints({ advanced: [{ torch: false }] }); } catch (e) {}
      isTorchOn = false;
      if (btnTorch) btnTorch.classList.remove('torch-active');
    }
    torchTrack = null;
    if (qrMediaStream) {
      qrMediaStream.getTracks().forEach(t => t.stop());
      qrMediaStream = null;
    }
    if (qrLiveContainer) qrLiveContainer.style.display = 'none';
    if (qrReticle) qrReticle.classList.remove('scan-success');
    if (qrSuccessBadge) qrSuccessBadge.style.display = 'none';
    qrProcessed = false;
  }

  // Scan frame loop
  function scanQrVideoFrame() {
    if (!qrVideo || qrVideo.readyState !== qrVideo.HAVE_ENOUGH_DATA) {
      if (qrMediaStream && !qrProcessed) {
        qrAnimationRequestId = requestAnimationFrame(scanQrVideoFrame);
      }
      return;
    }

    if (qrCanvas && !qrProcessed) {
      const ctx = qrCanvas.getContext('2d');
      qrCanvas.width = qrVideo.videoWidth;
      qrCanvas.height = qrVideo.videoHeight;
      ctx.drawImage(qrVideo, 0, 0, qrCanvas.width, qrCanvas.height);
      const imgData = ctx.getImageData(0, 0, qrCanvas.width, qrCanvas.height);

      if (typeof jsQR !== 'undefined') {
        const code = jsQR(imgData.data, imgData.width, imgData.height, {
          inversionAttempts: 'dontInvert'
        });
        if (code && code.data) {
          handleDetectedQr(code.data);
          return;
        }
      }
    }

    if (qrMediaStream && !qrProcessed) {
      qrAnimationRequestId = requestAnimationFrame(scanQrVideoFrame);
    }
  }

  // Multi-tier Intelligent QR Code Image Decoder Engine
  async function decodeQrFromImageElement(img, dataUrl) {
    if (!img) return null;
    let decodedData = null;

    // TIER 1: Native BarcodeDetector API (if hardware/browser supported)
    if ('BarcodeDetector' in window) {
      try {
        const detector = new BarcodeDetector({ formats: ['qr_code'] });
        const barcodes = await detector.detect(img);
        if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
          return barcodes[0].rawValue;
        }
      } catch (bdErr) {}
    }

    // TIER 2: ZXing Browser Multi-Format & QR Code Engine
    if (typeof ZXing !== 'undefined') {
      try {
        const hints = new Map();
        hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
        hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [ZXing.BarcodeFormat.QR_CODE]);
        const zxReader = new ZXing.BrowserQRCodeReader(hints);

        // Pass 2A: Direct Image Element
        try {
          const zxRes = await zxReader.decodeFromImageElement(img);
          if (zxRes && zxRes.getText()) return zxRes.getText();
        } catch (e) {}

        // Pass 2B: Via Data URL if available
        if (dataUrl) {
          try {
            const zxResUrl = await zxReader.decodeFromImageUrl(dataUrl);
            if (zxResUrl && zxResUrl.getText()) return zxResUrl.getText();
          } catch (e) {}
        }
      } catch (zxErr) {}
    }

    // TIER 3: Ultra-Comprehensive Multi-Scale & Multi-Crop jsQR Engine
    if (typeof jsQR !== 'undefined') {
      // Helper to safely scan ImageData with alpha-flattening, adaptive multi-thresholds & contrast stretching
      function tryScanData(data, w, h) {
        if (!data || w < 20 || h < 20) return null;

        // Step A: Flatten alpha transparency - any transparent pixel becomes solid white
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 200) {
            data[i] = 255; data[i + 1] = 255; data[i + 2] = 255; data[i + 3] = 255;
          }
        }

        // Step B: Standard scan with attemptBoth for normal and inverted modules
        let res = jsQR(data, w, h, { inversionAttempts: 'attemptBoth' });
        if (res && res.data) return res.data;

        // Step C: Adaptive Multi-Threshold Binarization (Covers bright daylight, low-light, phone photos of screens)
        const thresholds = [85, 110, 135, 160, 185];
        for (const thresh of thresholds) {
          const binData = new Uint8ClampedArray(data.length);
          for (let i = 0; i < data.length; i += 4) {
            const lum = (data[i] * 299 + data[i + 1] * 587 + data[i + 2] * 114) / 1000;
            const val = lum < thresh ? 0 : 255;
            binData[i] = val; binData[i + 1] = val; binData[i + 2] = val; binData[i + 3] = 255;
          }
          res = jsQR(binData, w, h, { inversionAttempts: 'attemptBoth' });
          if (res && res.data) return res.data;
        }

        // Step D: Contrast Stretching Pass (Maximizes separation for washed out or dark photos)
        let minLum = 255, maxLum = 0;
        const lums = new Uint8Array(data.length / 4);
        for (let i = 0, j = 0; i < data.length; i += 4, j++) {
          const lum = Math.round((data[i] * 299 + data[i + 1] * 587 + data[i + 2] * 114) / 1000);
          lums[j] = lum;
          if (lum < minLum) minLum = lum;
          if (lum > maxLum) maxLum = lum;
        }
        if (maxLum - minLum > 30) {
          const range = maxLum - minLum;
          const binData = new Uint8ClampedArray(data.length);
          for (let i = 0, j = 0; i < data.length; i += 4, j++) {
            const stretched = Math.round(((lums[j] - minLum) / range) * 255);
            const val = stretched < 128 ? 0 : 255;
            binData[i] = val; binData[i + 1] = val; binData[i + 2] = val; binData[i + 3] = 255;
          }
          res = jsQR(binData, w, h, { inversionAttempts: 'attemptBoth' });
          if (res && res.data) return res.data;
        }

        return null;
      }

      // Helper to extract canvas ImageData with pure white pre-fill and optional quiet zone padding
      function extractImageData(sourceImg, sx, sy, sw, sh, destW, destH, pad) {
        pad = pad || 0;
        destW = destW || sw;
        destH = destH || sh;
        const cvs = document.createElement('canvas');
        cvs.width = destW + (pad * 2);
        cvs.height = destH + (pad * 2);
        const ctx = cvs.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, cvs.width, cvs.height);
        ctx.drawImage(sourceImg, sx, sy, sw, sh, pad, pad, destW, destH);
        return {
          cvs,
          data: ctx.getImageData(0, 0, cvs.width, cvs.height).data,
          width: cvs.width,
          height: cvs.height
        };
      }

      const origW = img.naturalWidth || img.width;
      const origH = img.naturalHeight || img.height;

      // Strategy 3A: Scaled to 1200px with 28px Quiet Zone Padding
      {
        const maxDim = 1200;
        const scale = (origW > maxDim || origH > maxDim) ? Math.min(maxDim / origW, maxDim / origH) : 1;
        const w = Math.round(origW * scale);
        const h = Math.round(origH * scale);
        const imgInfo = extractImageData(img, 0, 0, origW, origH, w, h, 28);
        decodedData = tryScanData(imgInfo.data, imgInfo.width, imgInfo.height);
        if (decodedData) return decodedData;
        if (typeof ZXing !== 'undefined') {
          try {
            const zx = new ZXing.BrowserQRCodeReader();
            const zr = await zx.decodeFromImageElement(imgInfo.cvs);
            if (zr && zr.getText()) return zr.getText();
          } catch (e) {}
        }
      }

      // Strategy 3B: Native Full Resolution (unscaled with 24px padding)
      if (origW <= 2600 && origH <= 2600) {
        const imgInfo = extractImageData(img, 0, 0, origW, origH, origW, origH, 24);
        decodedData = tryScanData(imgInfo.data, imgInfo.width, imgInfo.height);
        if (decodedData) return decodedData;
      }

      // Strategy 3C: Targeted Digital Badge Center Crop (sx: 20%, sy: 25%, sw: 60%, sh: 48%)
      {
        const sx = Math.floor(origW * 0.20);
        const sy = Math.floor(origH * 0.25);
        const sw = Math.floor(origW * 0.60);
        const sh = Math.floor(origH * 0.48);
        const imgInfo = extractImageData(img, sx, sy, sw, sh, sw, sh, 24);
        decodedData = tryScanData(imgInfo.data, imgInfo.width, imgInfo.height);
        if (decodedData) return decodedData;
        if (typeof ZXing !== 'undefined') {
          try {
            const zx = new ZXing.BrowserQRCodeReader();
            const zr = await zx.decodeFromImageElement(imgInfo.cvs);
            if (zr && zr.getText()) return zr.getText();
          } catch (e) {}
        }
      }

      // Strategy 3D: Document Bottom-Right Quadrant Crop (Offer Letters & Recommendation Letters)
      {
        const sx = Math.floor(origW * 0.40);
        const sy = Math.floor(origH * 0.40);
        const sw = origW - sx;
        const sh = origH - sy;
        const imgInfo = extractImageData(img, sx, sy, sw, sh, sw, sh, 24);
        decodedData = tryScanData(imgInfo.data, imgInfo.width, imgInfo.height);
        if (decodedData) return decodedData;
        if (typeof ZXing !== 'undefined') {
          try {
            const zx = new ZXing.BrowserQRCodeReader();
            const zr = await zx.decodeFromImageElement(imgInfo.cvs);
            if (zr && zr.getText()) return zr.getText();
          } catch (e) {}
        }
      }

      // Strategy 3D-2: Document Bottom-Center Crop (Optimized for Certificates)
      {
        const sx = Math.floor(origW * 0.25);
        const sy = Math.floor(origH * 0.50);
        const sw = Math.floor(origW * 0.50);
        const sh = origH - sy;
        const imgInfo = extractImageData(img, sx, sy, sw, sh, sw, sh, 24);
        decodedData = tryScanData(imgInfo.data, imgInfo.width, imgInfo.height);
        if (decodedData) return decodedData;
        if (typeof ZXing !== 'undefined') {
          try {
            const zx = new ZXing.BrowserQRCodeReader();
            const zr = await zx.decodeFromImageElement(imgInfo.cvs);
            if (zr && zr.getText()) return zr.getText();
          } catch (e) {}
        }
      }

      // Strategy 3E: Wide Center 70% Crop
      {
        const sx = Math.floor(origW * 0.15);
        const sy = Math.floor(origH * 0.15);
        const sw = Math.floor(origW * 0.70);
        const sh = Math.floor(origH * 0.70);
        const imgInfo = extractImageData(img, sx, sy, sw, sh, sw, sh, 24);
        decodedData = tryScanData(imgInfo.data, imgInfo.width, imgInfo.height);
        if (decodedData) return decodedData;
      }

      // Strategy 3F: Scaled Step-Down to 720px (Eliminates high-frequency noise from smartphone camera shots)
      if (origW > 720 || origH > 720) {
        const scale = Math.min(720 / origW, 720 / origH);
        const w = Math.round(origW * scale);
        const h = Math.round(origH * scale);
        const imgInfo = extractImageData(img, 0, 0, origW, origH, w, h, 20);
        decodedData = tryScanData(imgInfo.data, imgInfo.width, imgInfo.height);
        if (decodedData) return decodedData;
      }
    }

    // TIER 4: Server-Side Optical Decoding Fallback
    if (dataUrl) {
      try {
        const srvRes = await fetch('/api/internship/scan-qr-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: dataUrl })
        });
        const srvJson = await srvRes.json();
        if (srvJson && srvJson.success && srvJson.text) {
          return srvJson.text;
        }
      } catch (srvErr) {}
    }

    return null;
  }

  // Process File Object (Upload or Drag-and-Drop)
  function processQrImageFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('⚠️ Please select or drop a valid image file (PNG, JPG, WEBP).');
      return;
    }

    // Provide immediate user feedback & disable button
    showToast('🔍 Analyzing uploaded QR image with optical engine...');
    if (btnUploadQr) {
      btnUploadQr.disabled = true;
      if (!btnUploadQr.dataset.origHtml) {
        btnUploadQr.dataset.origHtml = btnUploadQr.innerHTML;
      }
      btnUploadQr.innerHTML = '<span style="display:inline-flex; align-items:center; gap:6px;"><span style="display:inline-block; width:12px; height:12px; border:2px solid #0F172A; border-top-color:transparent; border-radius:50%; animation:spin 0.8s linear infinite;"></span> Scanning...</span>';
    }

    function resetButton() {
      if (btnUploadQr && btnUploadQr.dataset.origHtml) {
        btnUploadQr.disabled = false;
        btnUploadQr.innerHTML = btnUploadQr.dataset.origHtml;
      }
      if (qrFileInput) qrFileInput.value = '';
    }

    const reader = new FileReader();
    reader.onload = (re) => {
      const dataUrl = re.target.result;
      const img = new Image();
      img.onload = async () => {
        try {
          const decoded = await decodeQrFromImageElement(img, dataUrl);
          if (decoded) {
            handleDetectedQr(decoded);
          } else {
            showToast('⚠️ No valid QR code detected in image. Please ensure the QR code is clear, or enter your Registration ID below.');
            const targetInput = statusInput || document.getElementById('statusLookupQuery');
            if (targetInput) {
              targetInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
              setTimeout(() => {
                targetInput.focus();
                targetInput.style.boxShadow = '0 0 0 4px rgba(37, 99, 235, 0.35)';
                setTimeout(() => { targetInput.style.boxShadow = ''; }, 3000);
              }, 450);
            }
          }
        } catch (err) {
          console.error('QR decode exception:', err);
          showToast('⚠️ Error analyzing QR image. Please enter your Registration ID manually below.');
        } finally {
          resetButton();
        }
      };
      img.onerror = () => {
        resetButton();
        showToast('⚠️ Failed to load image file. Please try another image or enter Registration ID manually.');
      };
      img.src = dataUrl;
    };
    reader.onerror = () => {
      resetButton();
      showToast('⚠️ Could not read file from your device.');
    };
    reader.readAsDataURL(file);
  }

  // Event Listeners for QR Controls
  if (btnStartQr) {
    btnStartQr.addEventListener('click', startQrScanner);
  }
  if (btnCloseQr) {
    btnCloseQr.addEventListener('click', stopQrScanner);
  }
  if (btnSwitchCam) {
    btnSwitchCam.addEventListener('click', () => {
      currentFacingMode = currentFacingMode === 'environment' ? 'user' : 'environment';
      stopQrScanner();
      startQrScanner();
    });
  }
  if (btnTorch) {
    btnTorch.addEventListener('click', async () => {
      if (!torchTrack) return;
      isTorchOn = !isTorchOn;
      try {
        await torchTrack.applyConstraints({ advanced: [{ torch: isTorchOn }] });
        btnTorch.classList.toggle('torch-active', isTorchOn);
      } catch (tErr) {
        console.warn('Torch constraint failed:', tErr);
      }
    });
  }
  if (btnAudioToggle) {
    btnAudioToggle.addEventListener('click', () => {
      isAudioMuted = !isAudioMuted;
      btnAudioToggle.textContent = isAudioMuted ? '🔇 Sound: OFF' : '🔊 Sound: ON';
    });
  }
  if (btnUploadQr && qrFileInput) {
    btnUploadQr.addEventListener('click', () => qrFileInput.click());
    qrFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) processQrImageFile(file);
    });
  }

  // Interactive Drag & Drop Support
  [qrLiveContainer, scannerViewport, statusCheckerCard].filter(Boolean).forEach(target => {
    ['dragenter', 'dragover'].forEach(evt => {
      target.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        target.classList.add('drag-over');
      });
    });
    ['dragleave', 'drop'].forEach(evt => {
      target.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        target.classList.remove('drag-over');
      });
    });
    target.addEventListener('drop', (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) processQrImageFile(file);
    });
  });

  // Application Status Checker Engine
  const statusForm = document.getElementById('statusLookupForm');
  const statusResult = document.getElementById('statusResultContainer');
  const statusInput = document.getElementById('statusLookupQuery');
  const btnCheckStatus = document.getElementById('btnCheckStatus');

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function lookupApplicationStatus(query) {
    const q = (query || '').trim();
    if (!q) return;

    if (btnCheckStatus) {
      btnCheckStatus.disabled = true;
      btnCheckStatus.textContent = 'Searching...';
    }

    try {
      const res = await fetch(`/api/internship/verify/${encodeURIComponent(q)}?t=${Date.now()}`, { cache: 'no-store' });
      const json = await res.json();

      if (!res.ok || !json.success) {
        statusResult.className = 'status-result-area not-found';
        statusResult.innerHTML = `
          <div class="result-not-found">
            <div>
              <strong>No Application Found</strong>
              <p>No active registration matches "${escapeHtml(q)}". Check your Registration ID (e.g. <code>UZ-INT-XXXXX</code>) or registered email address, or submit a new application in the Apply tab.</p>
            </div>
          </div>
        `;
        statusResult.style.display = 'block';
      } else {
        const app = json.data;
        const isCompleted = app.isCompleted || (app.status || '').toLowerCase().includes('completed') || app.daysRemaining === 0;
        const pct = isCompleted ? 100 : Math.max(10, app.progressPercent || 15);

        statusResult.className = 'status-result-area found';
        statusResult.innerHTML = `
          <div class="verified-status-card">
            <div class="verified-status-top">
              <div class="verified-status-title">
                <span class="verified-check-icon" aria-hidden="true">&#10003;</span>
                <div>
                  <strong style="display:block; color:#0F172A; font-size:0.95rem;">OFFICIALLY VERIFIED CANDIDATE</strong>
                  <small style="color:#64748B; font-size:0.78rem;">Uzair AI Studio &middot; Official Verification Registry</small>
                </div>
              </div>
              <span class="verified-status-id">${escapeHtml(app.id)}</span>
            </div>

            <div class="verified-status-grid">
              <div>
                <span class="verified-field-label">Candidate Name</span>
                <strong style="font-size:1.05rem; color:#0F172A;">${escapeHtml(app.fullName)}</strong>
              </div>
              <div>
                <span class="verified-field-label">Track &amp; Specialization</span>
                <strong style="font-size:0.92rem; color:#1D4ED8;">${escapeHtml(app.domain)}</strong>
              </div>
              <div>
                <span class="verified-field-label">Academic Institution</span>
                <strong style="font-size:0.9rem; color:#1E293B;">${escapeHtml(app.institute || 'N/A')}</strong>
              </div>
              <div>
                <span class="verified-field-label">Internship Status</span>
                <strong style="font-size:0.88rem; color:${isCompleted ? '#059669' : '#1D4ED8'};">
                  ${isCompleted ? 'Certified Graduate' : 'Active Candidate (Remote Track)'}
                </strong>
              </div>
            </div>

            <div class="verified-progress-box">
              <div class="verified-progress-meta">
                <span style="color:#64748B;">Duration: <strong>${escapeHtml(app.duration || app.trackDuration || '2 Months')}</strong> (Started: ${escapeHtml(app.startDate || '-')})</span>
                <strong style="color:${isCompleted ? '#059669' : '#1D4ED8'};">
                  ${isCompleted ? 'Program Completed & Certified' : `${app.daysRemaining} Days Remaining (Target: ${escapeHtml(app.completionDate || '-')})`}
                </strong>
              </div>
              <div class="verified-progress-track">
                <div class="verified-progress-fill ${isCompleted ? 'completed' : ''}" style="width:${pct}%;"></div>
              </div>
            </div>
          </div>
        `;
        statusResult.style.display = 'block';

        const btnDlBadge = document.getElementById('btnStatusDownloadBadge');
        if (btnDlBadge) {
          btnDlBadge.onclick = () => {
            if (window.UzairQrBadge) {
              window.UzairQrBadge.downloadBadge(app);
            }
          };
        }
        setTimeout(() => statusResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100);
      }
    } catch (err) {
      statusResult.className = 'status-result-area not-found';
      statusResult.innerHTML = `<div class="result-not-found"><div><strong>Connection Error</strong><p>Unable to verify status right now. Please try again shortly.</p></div></div>`;
      statusResult.style.display = 'block';
    } finally {
      if (btnCheckStatus) {
        btnCheckStatus.disabled = false;
        btnCheckStatus.textContent = 'Check Status';
      }
    }
  }

  if (statusForm && statusInput) {
    statusForm.addEventListener('submit', (e) => {
      e.preventDefault();
      lookupApplicationStatus(statusInput.value);
    });
  }

  // Handle URL hash or direct /internship route
  const urlParams = new URLSearchParams(window.location.search);
  if (window.location.hash === '#check-status' || urlParams.get('tab') === 'check-status' || urlParams.get('scan') === '1' || urlParams.get('id')) {
    const statusTabBtn = document.querySelector('[data-tab="check-status"]');
    if (statusTabBtn) statusTabBtn.click();
    if (urlParams.get('scan') === '1' && qrLiveContainer) {
      qrLiveContainer.style.display = 'block';
    }
    const targetId = urlParams.get('id');
    if (targetId && statusInput) {
      statusInput.value = targetId;
      setTimeout(() => lookupApplicationStatus(targetId), 200);
    }
    const el = document.getElementById('internship');
    if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 300);
  } else if (window.location.hash === '#internship' || window.location.pathname.includes('/internship')) {
    const el = document.getElementById('internship');
    if (el) {
      setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 300);
    }
  }
}
