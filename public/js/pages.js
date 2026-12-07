/**
 * Uzair AI Studio — Multi-Page Interactive Controller (pages.js)
 * Powers shared subpage shell (header drawer, newsletter, FAQ, back-to-top)
 * plus dedicated controllers for /services, /case-studies, /planner, /internship, /about, and /contact.
 */

(function () {
  const TECH_STACK_DATA = [
    { name: 'Next.js 15 & React 19', category: 'frontend', label: 'Frontend', use: 'Server-rendered web platforms, portals & high-speed SaaS UIs' },
    { name: 'TypeScript', category: 'frontend', label: 'Frontend', use: 'Strict end-to-end type safety across web, mobile & APIs' },
    { name: 'Tailwind & Design Tokens', category: 'frontend', label: 'Frontend', use: 'Responsive component systems across small, medium & XL screens' },
    { name: 'Node.js & Express', category: 'backend', label: 'Backend', use: 'High-throughput REST/GraphQL microservices & WebSocket engines' },
    { name: 'Python FastAPI', category: 'backend', label: 'Backend', use: 'Async AI gateways, data pipelines & high-concurrency APIs' },
    { name: 'PostgreSQL & Redis', category: 'backend', label: 'Backend', use: 'Multi-tenant relational storage, caching & sub-70ms queries' },
    { name: 'Flutter', category: 'mobile', label: 'Mobile', use: '60fps cross-platform iOS & Android apps from a unified codebase' },
    { name: 'React Native', category: 'mobile', label: 'Mobile', use: 'Native-bridge mobile experiences with shared JS ecosystems' },
    { name: 'Swift & Kotlin', category: 'mobile', label: 'Mobile', use: 'Hardware-level biometrics, wearables & native store modules' },
    { name: 'Gemini & OpenAI APIs', category: 'ai', label: 'AI & Data', use: 'Production LLM agents, structured extraction & copilots' },
    { name: 'RAG & Vector Stores', category: 'ai', label: 'AI & Data', use: 'Grounded retrieval over proprietary enterprise knowledge bases' },
    { name: 'LangGraph & Evals', category: 'ai', label: 'AI & Data', use: 'Deterministic multi-step agent orchestration & accuracy testing' },
    { name: 'AWS & Google Cloud', category: 'cloud', label: 'Cloud', use: 'Multi-AZ hosting, managed databases & auto-scaling compute' },
    { name: 'Docker & Kubernetes', category: 'cloud', label: 'Cloud', use: 'Reproducible containerized deployments with zero-downtime rollouts' },
    { name: 'GitHub Actions CI/CD', category: 'cloud', label: 'Cloud', use: 'Automated linting, unit tests & staging preview pipelines' },
    { name: 'Playwright & Observability', category: 'cloud', label: 'Cloud', use: 'End-to-end regression verification & 99.98% uptime telemetry' }
  ];

  const CASE_STUDIES_DATA = [
    {
      id: 'fintech-wallet',
      num: '01',
      category: 'mobile',
      categoryLabel: 'Mobile Engineering',
      title: 'Next-Gen FinTech Mobile App',
      client: 'PayGrid Financial (London)',
      industry: 'FinTech & Digital Banking',
      duration: '6 Weeks · 3 Agile Sprints',
      image: '/assets/mobile_app_showcase_1793620252805.jpg',
      summary: 'Cross-platform iOS and Android financial wallet engineered with Flutter, biometric authentication, instant peer transfers, and resilient offline ledger sync.',
      challenge: 'The client needed simultaneous iOS and Android store launches with strict biometric security, zero double-spend risk during weak connectivity, and rapid onboarding.',
      solution: 'We engineered an offline-first Flutter client paired with an idempotent Node.js + PostgreSQL ledger, Stripe payment webhooks, and automated release pipelines.',
      kpis: [
        { val: '100K+', lbl: 'Active Installs' },
        { val: '4.9 / 5.0', lbl: 'App Store Rating' }
      ],
      stack: ['Flutter', 'Node.js', 'Stripe', 'PostgreSQL']
    },
    {
      id: 'ai-concierge',
      num: '02',
      category: 'ai',
      categoryLabel: 'AI & Autonomous Agents',
      title: 'Autonomous Enterprise AI Concierge',
      client: 'CloudPulse SaaS (Toronto)',
      industry: 'B2B SaaS Support Automation',
      duration: '5 Weeks · 3 Agile Sprints',
      image: '/assets/ai_neural_core_1793620332731.jpg',
      summary: 'Grounded customer support and lead-qualification agent automating 85% of tier-1 requests with accurate document citations and live HubSpot CRM sync.',
      challenge: 'Post-Series A customer growth tripled incoming technical support volume, pushing average first-response latency over 6 hours.',
      solution: 'We built a Python FastAPI RAG orchestrator indexed over 4,000 help articles with automated confidence handoff to human agents and live ticket tagging.',
      kpis: [
        { val: '-70%', lbl: 'Response Latency' },
        { val: '85%', lbl: 'Auto-Resolution Rate' }
      ],
      stack: ['OpenAI API', 'Python', 'FastAPI', 'Vector DB']
    },
    {
      id: 'cloud-telemetry',
      num: '03',
      category: 'web',
      categoryLabel: 'Cloud SaaS Platform',
      title: 'Enterprise Analytics & Telemetry Suite',
      client: 'Vertex Capital Systems (Dubai)',
      industry: 'Financial Intelligence SaaS',
      duration: '8 Weeks · 4 Agile Sprints',
      image: '/assets/cloud_analytics_dashboard_1793620361024.jpg',
      summary: 'Real-time portfolio telemetry platform streaming live metrics over WebSockets with multi-tenant workspace isolation and automated executive PDF reports.',
      challenge: 'Analysts waited up to 18 seconds for legacy SQL dashboards to aggregate regional portfolio positions across 120+ accounts.',
      solution: 'We redesigned the data layer with indexed PostgreSQL materialized views, Redis pub/sub streaming, and a Next.js 15 interface delivering sub-70ms interaction.',
      kpis: [
        { val: '< 70ms', lbl: 'Live Query Speed' },
        { val: '99.98%', lbl: 'Multi-Tenant Uptime' }
      ],
      stack: ['Next.js 15', 'TypeScript', 'AWS', 'PostgreSQL']
    },
    {
      id: 'healthsync-mobile',
      num: '04',
      category: 'mobile',
      categoryLabel: 'Mobile Health',
      title: 'HealthSync Wellness Ecosystem',
      client: 'VitalPath Health (Berlin)',
      industry: 'Digital Health & Wearables',
      duration: '6 Weeks · 3 Agile Sprints',
      image: '/assets/uiux_design_system_1793621034637.jpg',
      summary: 'AI-assisted personal wellness app integrating wearable biometric sync, daily habit analytics, streak coaching, and native subscription billing.',
      challenge: 'Fragmented health tracker APIs caused dropped sync sessions and high 14-day user churn during onboarding.',
      solution: 'We delivered a streamlined 3-screen onboarding flow in React Native, background HealthKit/Google Fit sync workers, and RevenueCat subscription telemetry.',
      kpis: [
        { val: '50K+', lbl: 'Monthly Active Users' },
        { val: '4.9 / 5.0', lbl: 'Store Rating' }
      ],
      stack: ['React Native', 'GraphQL', 'RevenueCat', 'Node.js']
    },
    {
      id: 'logistics-erp',
      num: '05',
      category: 'software',
      categoryLabel: 'Enterprise ERP',
      title: 'Multi-Warehouse Logistics & Fleet ERP',
      client: 'NorthBridge Logistics (Dubai)',
      industry: 'Supply Chain & Operations',
      duration: '6 Weeks · 3 Agile Sprints',
      image: '/assets/custom_software_saas_1793621103014.jpg',
      summary: 'Unified dispatch, inventory reconciliation, and barcode audit software replacing three manual spreadsheet workflows across 11 regional depots.',
      challenge: 'Regional managers spent two full days every week reconciling stock discrepancies between warehouse teams and finance.',
      solution: 'We shipped a role-based web ERP with real-time QR/barcode intake, automated dispatch alerts, and one-click finance exports.',
      kpis: [
        { val: '-94%', lbl: 'Reporting Time' },
        { val: '11', lbl: 'Live Regional Depots' }
      ],
      stack: ['TypeScript', 'Express', 'PostgreSQL', 'Docker']
    },
    {
      id: 'doc-intelligence',
      num: '06',
      category: 'ai',
      categoryLabel: 'AI Document Pipeline',
      title: 'Automated Invoice & Compliance Extractor',
      client: 'Meridian Trade Group (Singapore)',
      industry: 'Trade Finance & Compliance',
      duration: '4 Weeks · 2 Agile Sprints',
      image: '/assets/cloud_devops_security_1793621065580.jpg',
      summary: 'Structured multimodal document parser extracting line items, HS codes, and compliance flags from multi-page PDF bills of lading with human-in-the-loop review.',
      challenge: 'Operations teams manually keyed over 1,500 trade invoices weekly with a 6% human entry error rate.',
      solution: 'We engineered a Gemini + Python verification pipeline with schema validation, confidence scoring, and direct ERP webhook export.',
      kpis: [
        { val: '99.1%', lbl: 'Field Accuracy' },
        { val: '12x', lbl: 'Faster Clearance' }
      ],
      stack: ['Gemini API', 'Python', 'FastAPI', 'GCP Cloud Run']
    }
  ];

  const OPEN_ROLES_DATA = [
    {
      id: 'role-fullstack',
      title: 'Senior Full-Stack Engineer (Next.js / Node.js)',
      department: 'engineering',
      deptLabel: 'Engineering',
      location: 'Remote / Mardan HQ',
      type: 'Full-Time',
      summary: 'Architect and ship multi-tenant SaaS products, PostgreSQL schemas, and sub-second React/Next.js interfaces for international clients.'
    },
    {
      id: 'role-mobile',
      title: 'Cross-Platform Mobile Engineer (Flutter / React Native)',
      department: 'engineering',
      deptLabel: 'Engineering',
      location: 'Remote / Hybrid',
      type: 'Full-Time',
      summary: 'Lead 60fps iOS & Android product builds with offline synchronization, biometric authentication, and automated store releases.'
    },
    {
      id: 'role-ai',
      title: 'Applied AI & LLM Systems Engineer',
      department: 'ai',
      deptLabel: 'AI & Data',
      location: 'Remote / Mardan HQ',
      type: 'Full-Time',
      summary: 'Design grounded RAG pipelines, autonomous tool-calling agents, and deterministic evaluation harnesses in Python and TypeScript.'
    },
    {
      id: 'role-devops',
      title: 'Cloud DevOps & Site Reliability Engineer',
      department: 'engineering',
      deptLabel: 'Engineering',
      location: 'Remote',
      type: 'Full-Time / Retainer',
      summary: 'Manage Dockerized AWS & GCP environments, Terraform modules, automated CI/CD pipelines, and 99.98% uptime observability.'
    },
    {
      id: 'role-design',
      title: 'Senior Product UI/UX Designer (Design Systems)',
      department: 'design',
      deptLabel: 'Design & QA',
      location: 'Remote / Hybrid',
      type: 'Full-Time',
      summary: 'Craft responsive Figma component systems, interactive client prototypes, and accessible workflows across desktop, tablet, and mobile.'
    }
  ];

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  document.addEventListener('DOMContentLoaded', function () {
    const page = document.body.dataset.page || 'home';

    initVisualPolish();

    // Standalone pages (without main.js) need shared shell handlers
    if (page !== 'home' && page !== 'internship') {
      initSharedShell();
      initSharedFaq();
      initSharedNewsletter();
    }

    if (page === 'services') initServicesPage();
    if (page === 'case-studies') initCaseStudiesPage();
    if (page === 'planner') initPlannerPage();
    if (page === 'about') initAboutPage();
    if (page === 'contact') initContactPage();
    if (page === 'internship') initInternshipCurriculumExplorer();
    if (page === 'industries') initIndustriesPage();
    if (page === 'insights') initInsightsPage();
    if (page === 'security') initSecurityPage();
    if (page === 'client-portal') initClientPortalPage();
  });

  function initVisualPolish() {
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Precision Scroll Progress Hairline inside sticky header
    const header = document.querySelector('.site-header');
    if (header && !header.querySelector('.scroll-progress-bar')) {
      const bar = document.createElement('div');
      bar.className = 'scroll-progress-bar';
      bar.setAttribute('aria-hidden', 'true');
      header.appendChild(bar);

      let ticking = false;
      function updateScrollProgress() {
        ticking = false;
        const doc = document.documentElement;
        const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
        const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        bar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      }

      window.addEventListener('scroll', function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(updateScrollProgress);
        }
      }, { passive: true });
      updateScrollProgress();
    }

    // 2. Interactive Cursor Spotlight Glow on Obsidian Surfaces (Desktop fine pointer only)
    if (!prefersReducedMotion && window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
      const spotlightTargets = document.querySelectorAll(
        '.stat-box, .spotlight-panel-accent, .academy-spotlight-card, .contact-direct-card'
      );
      spotlightTargets.forEach(function (el) {
        el.addEventListener('pointermove', function (e) {
          const rect = el.getBoundingClientRect();
          el.style.setProperty('--mx', (e.clientX - rect.left).toFixed(1) + 'px');
          el.style.setProperty('--my', (e.clientY - rect.top).toFixed(1) + 'px');
        }, { passive: true });
      });
    }

    // 3. Subtle GPU-only Below-the-Fold Reveal Polish (Never blocks above-the-fold content)
    if (!prefersReducedMotion && 'IntersectionObserver' in window) {
      const candidates = document.querySelectorAll(
        '.service-card, .portfolio-card, .testimonial-card, .process-step-card, .ecosystem-card, .service-detail-card, .engagement-card, .security-card, .standard-card'
      );
      const viewportHeight = window.innerHeight || 900;
      const toObserve = [];

      candidates.forEach(function (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top > viewportHeight * 0.96) {
          el.setAttribute('data-reveal', '');
          toObserve.push(el);
        }
      });

      if (toObserve.length) {
        document.documentElement.classList.add('js-reveal-ready');
        const io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
              io.unobserve(entry.target);
            }
          });
        }, { rootMargin: '0px 0px -40px 0px', threshold: 0.05 });

        toObserve.forEach(function (el) { io.observe(el); });
      }
    }
  }

  function initSharedShell() {
    const header = document.querySelector('.site-header');
    const mobileToggle = document.getElementById('mobileToggle');
    const mobileDrawer = document.getElementById('mobileDrawer');
    const mobileDrawerBackdrop = document.getElementById('mobileDrawerBackdrop');
    const mobileDrawerClose = document.getElementById('mobileDrawerClose');
    const backToTop = document.getElementById('btnBackToTop');

    if (header) {
      window.addEventListener('scroll', function () {
        header.classList.toggle('scrolled', window.scrollY > 20);
      }, { passive: true });
    }

    if (backToTop) {
      window.addEventListener('scroll', function () {
        backToTop.classList.toggle('show', window.scrollY > 350);
      }, { passive: true });
      backToTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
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
      mobileToggle.addEventListener('click', function () {
        setDrawerOpen(!mobileDrawer.classList.contains('open'));
      });
      if (mobileDrawerClose) mobileDrawerClose.addEventListener('click', function () { setDrawerOpen(false); });
      if (mobileDrawerBackdrop) mobileDrawerBackdrop.addEventListener('click', function () { setDrawerOpen(false); });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && mobileDrawer.classList.contains('open')) {
          setDrawerOpen(false);
          mobileToggle.focus();
        }
      });
    }
  }

  function initSharedFaq() {
    document.querySelectorAll('.faq-item').forEach(function (item) {
      const btn = item.querySelector('.faq-question-btn');
      if (!btn) return;
      btn.addEventListener('click', function () {
        const isOpen = item.classList.toggle('active');
        btn.setAttribute('aria-expanded', String(isOpen));
      });
    });
  }

  function initSharedNewsletter() {
    const form = document.getElementById('newsletterForm');
    const input = document.getElementById('newsletterEmail');
    const feedback = document.getElementById('newsletterFeedback');
    if (!form || !input) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const email = input.value.trim();
      const valid = window.UzairSiteHelpers
        ? window.UzairSiteHelpers.isValidEmailAddress(email)
        : email.includes('@');

      if (!valid) {
        if (feedback) {
          feedback.textContent = 'Please enter a valid email address.';
          feedback.className = 'newsletter-feedback error';
        }
        return;
      }

      try {
        const res = await fetch('/api/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email })
        });
        const data = await res.json();
        if (feedback) {
          feedback.textContent = data.message || 'Subscribed successfully.';
          feedback.className = 'newsletter-feedback ' + (data.success ? 'success' : 'error');
        }
        if (data.success) input.value = '';
      } catch (err) {
        if (feedback) {
          feedback.textContent = 'Unable to connect right now. Please try again.';
          feedback.className = 'newsletter-feedback error';
        }
      }
    });
  }

  /* ============================================================
     1. SERVICES PAGE: TECH STACK EXPLORER
     ============================================================ */
  function initServicesPage() {
    const grid = document.getElementById('techStackGrid');
    const tabsWrap = document.getElementById('stackFilterTabs');
    if (!grid || !tabsWrap) return;

    function renderStack(category) {
      const list = window.UzairSiteHelpers
        ? window.UzairSiteHelpers.filterTechStack(TECH_STACK_DATA, category)
        : TECH_STACK_DATA;

      grid.innerHTML = list.map(function (item) {
        return (
          '<article class="stack-item-card">' +
            '<span class="stack-item-cat">' + escapeHtml(item.label) + '</span>' +
            '<h3 class="stack-item-name">' + escapeHtml(item.name) + '</h3>' +
            '<p class="stack-item-use">' + escapeHtml(item.use) + '</p>' +
          '</article>'
        );
      }).join('');
    }

    tabsWrap.querySelectorAll('[data-stack-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        tabsWrap.querySelectorAll('[data-stack-filter]').forEach(function (b) {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        renderStack(btn.dataset.stackFilter);
      });
    });

    renderStack('all');
  }

  /* ============================================================
     2. CASE STUDIES PAGE: SEARCH, FILTER & INTERACTIVE MODAL
     ============================================================ */
  function initCaseStudiesPage() {
    const grid = document.getElementById('caseStudiesGrid');
    const tabsWrap = document.getElementById('caseFilterTabs');
    const searchInput = document.getElementById('caseSearchInput');
    const countMeta = document.getElementById('caseCountMeta');
    const modal = document.getElementById('caseDetailModal');
    const modalCategory = document.getElementById('caseModalCategory');
    const modalTitle = document.getElementById('caseModalTitle');
    const modalBody = document.getElementById('caseModalBody');
    const closeBtn = document.getElementById('btnCloseCaseModal');

    if (!grid) return;

    let activeCategory = 'all';
    let searchQuery = '';
    let lastTriggerEl = null;

    function openCaseModal(item, triggerEl) {
      if (!modal || !modalBody) return;
      lastTriggerEl = triggerEl || null;
      if (modalCategory) modalCategory.textContent = item.categoryLabel + ' · ' + item.client;
      if (modalTitle) modalTitle.textContent = item.title;

      const kpiHtml = item.kpis.map(function (k) {
        return (
          '<div class="portfolio-kpi-item">' +
            '<span class="portfolio-kpi-val">' + escapeHtml(k.val) + '</span>' +
            '<span class="portfolio-kpi-lbl">' + escapeHtml(k.lbl) + '</span>' +
          '</div>'
        );
      }).join('');

      const stackHtml = item.stack.map(function (s) {
        return '<span class="tech-pill">' + escapeHtml(s) + '</span>';
      }).join('');

      modalBody.innerHTML =
        '<div class="modal-hero-img"><img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.title) + '" referrerpolicy="no-referrer"></div>' +
        '<div style="font-size:0.86rem; color:var(--ink-muted);">' + escapeHtml(item.industry) + ' &middot; ' + escapeHtml(item.duration) + '</div>' +
        '<div class="portfolio-kpi-grid" style="margin-bottom:0;">' + kpiHtml + '</div>' +
        '<div class="modal-two-col">' +
          '<div class="modal-section-box"><h4>The Challenge</h4><p>' + escapeHtml(item.challenge) + '</p></div>' +
          '<div class="modal-section-box"><h4>Engineered Solution</h4><p>' + escapeHtml(item.solution) + '</p></div>' +
        '</div>' +
        '<div>' +
          '<div style="font-family:var(--font-display); font-size:0.82rem; font-weight:700; color:var(--accent); margin-bottom:6px;">Production Stack</div>' +
          '<div class="tech-pill-list" style="border-top:none; padding-top:0; margin-bottom:0;">' + stackHtml + '</div>' +
        '</div>' +
        '<div class="spotlight-actions" style="padding-top:12px; border-top:1px solid var(--border);">' +
          '<a href="/planner?type=' + encodeURIComponent(item.category) + '" class="btn btn-primary">Scope a Similar Architecture &rarr;</a>' +
          '<a href="/contact?service=' + encodeURIComponent(item.categoryLabel) + '" class="btn btn-outline">Discuss With Founder</a>' +
        '</div>';

      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function closeCaseModal() {
      if (!modal) return;
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
        lastTriggerEl.focus();
      }
    }

    if (closeBtn) closeBtn.addEventListener('click', closeCaseModal);
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeCaseModal();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && modal.classList.contains('open')) closeCaseModal();
      });
    }

    function renderCases() {
      const filtered = window.UzairSiteHelpers
        ? window.UzairSiteHelpers.filterCaseStudies(CASE_STUDIES_DATA, { category: activeCategory, query: searchQuery })
        : CASE_STUDIES_DATA;

      if (countMeta) {
        countMeta.textContent =
          'Showing ' + filtered.length + ' of ' + CASE_STUDIES_DATA.length + ' production case studies';
      }

      if (!filtered.length) {
        grid.innerHTML =
          '<div class="empty-state-box" style="grid-column: 1 / -1;">' +
            '<h3>No matching case studies</h3>' +
            '<p style="color:var(--ink-muted); max-width:420px;">Try clearing your search keyword or switching to All Projects to view our complete engineering portfolio.</p>' +
            '<button type="button" class="btn btn-outline btn-sm" id="btnResetCaseFilters">Reset Filters</button>' +
          '</div>';
        const resetBtn = document.getElementById('btnResetCaseFilters');
        if (resetBtn) {
          resetBtn.addEventListener('click', function () {
            activeCategory = 'all';
            searchQuery = '';
            if (searchInput) searchInput.value = '';
            if (tabsWrap) {
              tabsWrap.querySelectorAll('[data-case-filter]').forEach(function (b) {
                const isAll = b.dataset.caseFilter === 'all';
                b.classList.toggle('active', isAll);
                b.setAttribute('aria-pressed', String(isAll));
              });
            }
            renderCases();
          });
        }
        return;
      }

      grid.innerHTML = filtered.map(function (item) {
        const kpis = item.kpis.map(function (k) {
          return (
            '<div class="portfolio-kpi-item">' +
              '<span class="portfolio-kpi-val">' + escapeHtml(k.val) + '</span>' +
              '<span class="portfolio-kpi-lbl">' + escapeHtml(k.lbl) + '</span>' +
            '</div>'
          );
        }).join('');

        const stack = item.stack.map(function (s) {
          return '<span class="tech-pill">' + escapeHtml(s) + '</span>';
        }).join('');

        return (
          '<article class="portfolio-card">' +
            '<div class="portfolio-thumb">' +
              '<img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.title) + '" loading="lazy" referrerpolicy="no-referrer">' +
            '</div>' +
            '<div class="portfolio-body">' +
              '<div class="card-kicker-row">' +
                '<span class="card-kicker-num">' + escapeHtml(item.num) + '</span>' +
                '<span>&middot;</span>' +
                '<span>' + escapeHtml(item.categoryLabel) + '</span>' +
                '<span>&middot;</span>' +
                '<span>' + escapeHtml(item.client) + '</span>' +
              '</div>' +
              '<h3 class="portfolio-title">' + escapeHtml(item.title) + '</h3>' +
              '<p class="portfolio-summary">' + escapeHtml(item.summary) + '</p>' +
              '<div class="portfolio-kpi-grid">' + kpis + '</div>' +
              '<div class="portfolio-footer-row">' +
                '<div class="tech-pill-list" aria-label="Project Stack">' + stack + '</div>' +
                '<div class="case-card-actions">' +
                  '<button type="button" class="btn-link-action" data-inspect-case="' + escapeHtml(item.id) + '">' +
                    '<span>Inspect Architecture</span><span class="link-arrow" aria-hidden="true">&rarr;</span>' +
                  '</button>' +
                  '<a href="/planner?type=' + encodeURIComponent(item.category) + '" style="font-size:0.84rem; color:var(--ink-muted); font-weight:600;">Scope Similar</a>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join('');

      grid.querySelectorAll('[data-inspect-case]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const found = CASE_STUDIES_DATA.find(function (c) { return c.id === btn.dataset.inspectCase; });
          if (found) openCaseModal(found, btn);
        });
      });
    }

    if (tabsWrap) {
      tabsWrap.querySelectorAll('[data-case-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          tabsWrap.querySelectorAll('[data-case-filter]').forEach(function (b) {
            b.classList.remove('active');
            b.setAttribute('aria-pressed', 'false');
          });
          btn.classList.add('active');
          btn.setAttribute('aria-pressed', 'true');
          activeCategory = btn.dataset.caseFilter;
          renderCases();
        });
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        searchQuery = searchInput.value;
        renderCases();
      });
    }

    renderCases();
  }

  /* ============================================================
     3. ARCHITECTURE & SPRINT PLANNER PAGE (/planner)
     ============================================================ */
  function initPlannerPage() {
    const form = document.getElementById('blueprintPlannerForm');
    if (!form) return;

    const platformGrid = document.getElementById('plannerPlatformGrid');
    const cadenceGroup = document.getElementById('plannerCadenceGroup');
    const modulesGrid = document.getElementById('plannerModulesGrid');
    const alertBox = document.getElementById('plannerAlert');
    const livePanel = document.getElementById('blueprintLivePanel');
    const receiptCard = document.getElementById('blueprintReceiptCard');
    const resetBtn = document.getElementById('btnResetBlueprint');

    let selectedType = 'web';
    let selectedSpeed = 'standard';

    // Support deep link ?type=mobile|ai|software|web|fullsuite
    const urlParams = new URLSearchParams(window.location.search);
    const initialType = (urlParams.get('type') || '').toLowerCase();
    if (['web', 'mobile', 'ai', 'software', 'fullsuite'].includes(initialType)) {
      selectedType = initialType;
      if (platformGrid) {
        platformGrid.querySelectorAll('[data-type]').forEach(function (btn) {
          const match = btn.dataset.type === selectedType;
          btn.classList.toggle('active', match);
          btn.setAttribute('aria-pressed', String(match));
        });
      }
    }

    function getSelectedFeatures() {
      if (!modulesGrid) return [];
      return Array.from(modulesGrid.querySelectorAll('input[name="plannerFeature"]:checked')).map(function (cb) {
        return cb.value;
      });
    }

    function updatePreview() {
      const features = getSelectedFeatures();
      const preview = window.UzairSiteHelpers
        ? window.UzairSiteHelpers.calculateBlueprintPreview({
            projectType: selectedType,
            features: features,
            timelineSpeed: selectedSpeed
          })
        : null;
      if (!preview) return;

      const typeEl = document.getElementById('previewTypeLabel');
      const timeEl = document.getElementById('previewTimeline');
      const compEl = document.getElementById('previewComplexity');
      const squadEl = document.getElementById('previewSquad');
      const stackEl = document.getElementById('previewStackList');
      const milestonesEl = document.getElementById('previewMilestones');

      if (typeEl) typeEl.textContent = preview.projectTypeLabel;
      if (timeEl) timeEl.textContent = preview.estimatedTimeline;
      if (compEl) compEl.textContent = preview.complexity;
      if (squadEl) squadEl.textContent = preview.recommendedSquad;

      if (stackEl) {
        stackEl.innerHTML = preview.recommendedStack.map(function (tech) {
          return '<span class="tech-pill">' + escapeHtml(tech) + '</span>';
        }).join('');
      }

      if (milestonesEl) {
        milestonesEl.innerHTML = preview.milestones.map(function (m, idx) {
          return (
            '<li>' +
              '<span class="blueprint-milestone-num">0' + (idx + 1) + '</span>' +
              '<span>' + escapeHtml(m) + '</span>' +
            '</li>'
          );
        }).join('');
      }
    }

    if (platformGrid) {
      platformGrid.querySelectorAll('[data-type]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          platformGrid.querySelectorAll('[data-type]').forEach(function (b) {
            b.classList.remove('active');
            b.setAttribute('aria-pressed', 'false');
          });
          btn.classList.add('active');
          btn.setAttribute('aria-pressed', 'true');
          selectedType = btn.dataset.type || 'web';
          updatePreview();
        });
      });
    }

    if (cadenceGroup) {
      cadenceGroup.querySelectorAll('[data-speed]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          cadenceGroup.querySelectorAll('[data-speed]').forEach(function (b) {
            b.classList.remove('active');
            b.setAttribute('aria-pressed', 'false');
          });
          btn.classList.add('active');
          btn.setAttribute('aria-pressed', 'true');
          selectedSpeed = btn.dataset.speed || 'standard';
          updatePreview();
        });
      });
    }

    if (modulesGrid) {
      modulesGrid.addEventListener('change', updatePreview);
    }

    function showPlannerAlert(msg, isError) {
      if (!alertBox) return;
      alertBox.style.display = 'block';
      alertBox.className = 'form-alert ' + (isError ? 'error' : 'success');
      alertBox.textContent = msg;
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (alertBox) alertBox.style.display = 'none';

      const projectTitle = (document.getElementById('bpProjectTitle')?.value || '').trim();
      const company = (document.getElementById('bpCompany')?.value || '').trim();
      const name = (document.getElementById('bpName')?.value || '').trim();
      const email = (document.getElementById('bpEmail')?.value || '').trim();
      const phone = (document.getElementById('bpPhone')?.value || '').trim();
      const budgetTier = (document.getElementById('bpBudgetTier')?.value || '').trim();
      const notes = (document.getElementById('bpNotes')?.value || '').trim();

      if (!projectTitle) {
        showPlannerAlert('Please enter a working project title.', true);
        return;
      }
      if (!name) {
        showPlannerAlert('Please enter your full name.', true);
        return;
      }
      if (!window.UzairSiteHelpers || !window.UzairSiteHelpers.isValidEmailAddress(email)) {
        showPlannerAlert('Please provide a valid work email address.', true);
        return;
      }
      if (!phone || phone.replace(/\D/g, '').length < 7) {
        showPlannerAlert('Please provide a valid WhatsApp or phone number.', true);
        return;
      }

      const submitBtn = document.getElementById('btnSubmitBlueprint');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Generating Blueprint...';
      }

      try {
        const res = await fetch('/api/estimate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectType: selectedType,
            projectTitle: projectTitle,
            features: getSelectedFeatures(),
            timelineSpeed: selectedSpeed,
            name: name,
            email: email,
            phone: phone,
            whatsapp: phone,
            company: company,
            budgetTier: budgetTier,
            notes: notes
          })
        });
        const result = await res.json();

        if (!res.ok || !result.success) {
          showPlannerAlert(result.message || 'Could not dispatch blueprint. Please check your details.', true);
        } else {
          const plan = result.data || {};
          if (livePanel) livePanel.style.display = 'none';
          if (receiptCard) receiptCard.classList.add('visible');

          const idEl = document.getElementById('bpReceiptId');
          const titleEl = document.getElementById('bpReceiptTitle');
          const timeEl = document.getElementById('bpReceiptTimeline');
          const squadEl = document.getElementById('bpReceiptSquad');
          const waEl = document.getElementById('bpReceiptWhatsapp');
          const trackEl = document.getElementById('bpReceiptTrackLink');

          if (idEl) idEl.textContent = plan.id || 'PLAN-READY';
          if (titleEl) titleEl.textContent = plan.projectTitle || projectTitle;
          if (timeEl) timeEl.textContent = plan.estimatedTimeline || '-';
          if (squadEl) squadEl.textContent = plan.recommendedSquad || '-';
          if (trackEl && plan.id) {
            trackEl.href = '/client-portal?ref=' + encodeURIComponent(plan.id);
          }
          if (waEl) {
            const msg = 'Hello Muhammad Uzair, I just submitted Architecture Blueprint ' + (plan.id || '') + ' (' + (plan.projectTitle || projectTitle) + ').';
            waEl.href = 'https://wa.me/923433885835?text=' + encodeURIComponent(msg);
          }

          showPlannerAlert(result.message || 'Architecture blueprint registered successfully!', false);
          if (receiptCard && window.innerWidth <= 1120) {
            receiptCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      } catch (err) {
        showPlannerAlert('Network error while submitting blueprint. Please try again.', true);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<span>Generate &amp; Dispatch Architecture Blueprint &rarr;</span>';
        }
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        if (receiptCard) receiptCard.classList.remove('visible');
        if (livePanel) livePanel.style.display = 'flex';
        if (alertBox) alertBox.style.display = 'none';
        updatePreview();
      });
    }

    updatePreview();
  }

  /* ============================================================
     4. ABOUT & CAREERS PAGE (/about)
     ============================================================ */
  function initAboutPage() {
    const listEl = document.getElementById('openRolesList');
    const filterTabs = document.getElementById('careersFilterTabs');
    const modal = document.getElementById('careerApplyModal');
    const closeBtn = document.getElementById('btnCloseCareerModal');
    const modalTitle = document.getElementById('careerModalTitle');
    const roleInput = document.getElementById('careerRole');
    const form = document.getElementById('careerApplicationForm');
    const alertBox = document.getElementById('careerFormAlert');

    if (!listEl) return;

    let lastTriggerEl = null;

    function openCareerModal(role, triggerEl) {
      if (!modal) return;
      lastTriggerEl = triggerEl || null;
      if (modalTitle) modalTitle.textContent = 'Apply: ' + role.title;
      if (roleInput) roleInput.value = role.title;
      if (alertBox) alertBox.style.display = 'none';
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      const nameField = document.getElementById('careerName');
      if (nameField) nameField.focus();
    }

    function closeCareerModal() {
      if (!modal) return;
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') lastTriggerEl.focus();
    }

    if (closeBtn) closeBtn.addEventListener('click', closeCareerModal);
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeCareerModal();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && modal.classList.contains('open')) closeCareerModal();
      });
    }

    function renderRoles(dept) {
      const roles = window.UzairSiteHelpers
        ? window.UzairSiteHelpers.filterOpenRoles(OPEN_ROLES_DATA, dept)
        : OPEN_ROLES_DATA;

      listEl.innerHTML = roles.map(function (r) {
        return (
          '<article class="role-row-card">' +
            '<div class="role-info">' +
              '<h3>' + escapeHtml(r.title) + '</h3>' +
              '<div class="role-meta-line">' + escapeHtml(r.deptLabel) + ' &middot; ' + escapeHtml(r.location) + ' &middot; ' + escapeHtml(r.type) + '</div>' +
              '<p class="role-summary-line">' + escapeHtml(r.summary) + '</p>' +
            '</div>' +
            '<button type="button" class="btn btn-primary btn-sm" data-apply-role="' + escapeHtml(r.id) + '">Apply Now</button>' +
          '</article>'
        );
      }).join('');

      listEl.querySelectorAll('[data-apply-role]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const found = OPEN_ROLES_DATA.find(function (r) { return r.id === btn.dataset.applyRole; });
          if (found) openCareerModal(found, btn);
        });
      });
    }

    if (filterTabs) {
      filterTabs.querySelectorAll('[data-dept-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          filterTabs.querySelectorAll('[data-dept-filter]').forEach(function (b) {
            b.classList.remove('active');
            b.setAttribute('aria-pressed', 'false');
          });
          btn.classList.add('active');
          btn.setAttribute('aria-pressed', 'true');
          renderRoles(btn.dataset.deptFilter);
        });
      });
    }

    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (alertBox) alertBox.style.display = 'none';

        const payload = {
          fullName: (document.getElementById('careerName')?.value || '').trim(),
          email: (document.getElementById('careerEmail')?.value || '').trim(),
          phone: (document.getElementById('careerPhone')?.value || '').trim(),
          role: (document.getElementById('careerRole')?.value || '').trim(),
          experience: (document.getElementById('careerExperience')?.value || '').trim(),
          portfolioUrl: (document.getElementById('careerPortfolio')?.value || '').trim(),
          summary: (document.getElementById('careerSummary')?.value || '').trim()
        };

        const check = window.UzairSiteHelpers
          ? window.UzairSiteHelpers.validateCareerApplication(payload)
          : { valid: true };

        if (!check.valid) {
          if (alertBox) {
            alertBox.style.display = 'block';
            alertBox.className = 'form-alert error';
            alertBox.textContent = check.message;
          }
          return;
        }

        const submitBtn = document.getElementById('btnSubmitCareer');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Submitting Application...';
        }

        try {
          const res = await fetch('/api/careers/apply', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (alertBox) {
            alertBox.style.display = 'block';
            alertBox.className = 'form-alert ' + (data.success ? 'success' : 'error');
            alertBox.textContent = data.message || 'Application submitted.';
          }
          if (data.success) {
            form.reset();
            if (roleInput) roleInput.value = payload.role;
          }
        } catch (err) {
          if (alertBox) {
            alertBox.style.display = 'block';
            alertBox.className = 'form-alert error';
            alertBox.textContent = 'Could not reach server. Please try again.';
          }
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>Submit Engineering Application &rarr;</span>';
          }
        }
      });
    }

    renderRoles('all');
  }

  /* ============================================================
     5. CONTACT PAGE (/contact): TIMEZONE OVERLAP & CONSULTATION FORM
     ============================================================ */
  function initContactPage() {
    const clockEl = document.getElementById('studioPktClock');
    const statusEl = document.getElementById('studioOverlapStatus');
    const hubsGrid = document.getElementById('timezoneHubsGrid');

    function renderOverlap() {
      if (!window.UzairSiteHelpers) return;
      const info = window.UzairSiteHelpers.getStudioOverlapWindows(new Date());
      if (clockEl) clockEl.textContent = 'Local Studio Time: ' + info.pktTime;
      if (statusEl) statusEl.textContent = info.statusLabel;
      if (hubsGrid) {
        hubsGrid.innerHTML = info.hubs.map(function (hub) {
          return (
            '<div class="timezone-hub-tile">' +
              '<strong>' + escapeHtml(hub.region) + '</strong>' +
              '<span>' + escapeHtml(hub.tz) + '</span>' +
              '<span class="tz-window">Overlap: ' + escapeHtml(hub.window) + '</span>' +
            '</div>'
          );
        }).join('');
      }
    }
    renderOverlap();

    // Pre-select capability from ?service= query param
    const serviceSelect = document.getElementById('cpService');
    const params = new URLSearchParams(window.location.search);
    const serviceParam = params.get('service');
    if (serviceSelect && serviceParam) {
      const normalized = serviceParam.trim().toLowerCase();
      if (window.UzairHomeHelpers && ['software', 'mobile', 'ai', 'web', 'fullsuite'].includes(normalized)) {
        serviceSelect.value = window.UzairHomeHelpers.mapCapabilityTargetToService(normalized);
      } else {
        Array.from(serviceSelect.options).forEach(function (opt) {
          if (opt.value.toLowerCase().includes(normalized) || normalized.includes(opt.value.toLowerCase())) {
            serviceSelect.value = opt.value;
          }
        });
      }
    }

    const form = document.getElementById('contactPageForm');
    const alertBox = document.getElementById('contactPageAlert');
    if (!form) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (alertBox) alertBox.style.display = 'none';

      const payload = {
        name: (document.getElementById('cpName')?.value || '').trim(),
        email: (document.getElementById('cpEmail')?.value || '').trim(),
        phone: (document.getElementById('cpPhone')?.value || '').trim(),
        service: document.getElementById('cpService')?.value || 'Full Digital Suite',
        projectScale: document.getElementById('cpScale')?.value || 'Scaling Product / Growth',
        timeline: document.getElementById('cpTimeline')?.value || '2 to 4 Weeks',
        message: (document.getElementById('cpMessage')?.value || '').trim()
      };

      const check = window.UzairSiteHelpers
        ? window.UzairSiteHelpers.validateContactBrief(payload)
        : { valid: true };

      if (!check.valid) {
        if (alertBox) {
          alertBox.style.display = 'block';
          alertBox.className = 'form-alert error';
          alertBox.textContent = check.message;
        }
        return;
      }

      const submitBtn = document.getElementById('btnSubmitContactPage');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending Brief...';
      }

      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (alertBox) {
          alertBox.style.display = 'block';
          alertBox.className = 'form-alert ' + (data.success ? 'success' : 'error');
          alertBox.textContent = data.message || 'Consultation inquiry received.';
        }
        if (data.success) form.reset();
      } catch (err) {
        if (alertBox) {
          alertBox.style.display = 'block';
          alertBox.className = 'form-alert error';
          alertBox.textContent = 'Unable to send right now. Please message us directly on WhatsApp (+92 343 3885835).';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<span>Send Consultation Brief &rarr;</span>';
        }
      }
    });
  }

  /* ============================================================
     6. INTERNSHIP PAGE: LIVE CURRICULUM SYLLABUS PREVIEW
     ============================================================ */
  function initInternshipCurriculumExplorer() {
    const tabsWrap = document.getElementById('curriculumDomainTabs');
    const grid = document.getElementById('curriculumWeeksGrid');
    if (!tabsWrap || !grid) return;

    async function loadDomain(domainName) {
      grid.innerHTML =
        '<div class="curriculum-week-tile">' +
          '<span class="curriculum-week-num">Loading</span>' +
          '<span class="curriculum-week-title">Loading ' + escapeHtml(domainName) + ' syllabus...</span>' +
        '</div>';

      try {
        const res = await fetch('/api/intern-portal/curriculum?domain=' + encodeURIComponent(domainName));
        const data = await res.json();
        const weeks = (data && data.curriculum && Array.isArray(data.curriculum.weeks))
          ? data.curriculum.weeks.slice(0, 8)
          : [];

        if (!weeks.length) {
          grid.innerHTML =
            '<div class="curriculum-week-tile" style="grid-column: 1 / -1;">' +
              '<span class="curriculum-week-num">Syllabus</span>' +
              '<span class="curriculum-week-title">8 Structured Weekly Sprints</span>' +
              '<span class="curriculum-week-focus">Complete production deliverables and code reviews inside the Intern Portal.</span>' +
            '</div>';
          return;
        }

        grid.innerHTML = weeks.map(function (w) {
          const focus = w.objective || w.focus || w.description || (Array.isArray(w.tasks) && w.tasks[0] ? w.tasks[0].title : 'Hands-on sprint deliverable');
          return (
            '<article class="curriculum-week-tile">' +
              '<span class="curriculum-week-num">Week ' + escapeHtml(w.weekNumber) + '</span>' +
              '<h3 class="curriculum-week-title">' + escapeHtml(w.title || ('Sprint ' + w.weekNumber)) + '</h3>' +
              '<p class="curriculum-week-focus">' + escapeHtml(focus) + '</p>' +
            '</article>'
          );
        }).join('');
      } catch (err) {
        grid.innerHTML =
          '<div class="curriculum-week-tile" style="grid-column: 1 / -1;">' +
            '<span class="curriculum-week-num">Notice</span>' +
            '<span class="curriculum-week-title">Unable to load syllabus preview</span>' +
          '</div>';
      }
    }

    tabsWrap.querySelectorAll('[data-domain]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        tabsWrap.querySelectorAll('[data-domain]').forEach(function (b) {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        loadDomain(btn.dataset.domain);
      });
    });

    loadDomain('Generative AI');
  }

  /* ============================================================
     7. INDUSTRIES & DOMAIN ARCHITECTURE EXPLORER (/industries)
     ============================================================ */
  const INDUSTRIES_DATA = [
    {
      key: 'fintech',
      code: '01 · FinTech',
      name: 'FinTech & Digital Banking',
      shortSub: 'Wallets, payment rails, ledgers & KYC',
      plannerType: 'mobile',
      image: '/assets/mobile_app_showcase_1793620252805.jpg',
      summary: 'High-trust financial platforms, cross-platform wallets, automated KYC/AML onboarding, and idempotent double-entry ledgers built for auditability and sub-second settlement.',
      specs: [
        { label: 'Target SLA', value: '99.98% Multi-AZ' },
        { label: 'Typical Timeline', value: '6–10 Weeks' },
        { label: 'Compliance Posture', value: 'PCI-DSS & Audit Logs' }
      ],
      deliverables: [
        'Double-entry PostgreSQL ledger with idempotency keys',
        'Biometric Flutter / React Native mobile apps (iOS & Android)',
        'Stripe, Adyen, PayFast, or regional banking webhook bridges',
        'Automated KYC document extraction & fraud scoring alerts'
      ],
      stack: [
        'Flutter / React Native for 60fps cross-platform banking UI',
        'Node.js / TypeScript & PostgreSQL serializable transactions',
        'Redis rate-limiting, KMS encryption & immutable audit trails',
        'Automated reconciliation dashboards & CSV/PDF statement exports'
      ]
    },
    {
      key: 'healthtech',
      code: '02 · HealthTech',
      name: 'HealthTech & Telemedicine',
      shortSub: 'Patient portals, wearables & clinical AI',
      plannerType: 'ai',
      image: '/assets/uiux_design_system_1793621034637.jpg',
      summary: 'Encrypted telemedicine suites, wearable telemetry pipelines, clinic scheduling portals, and grounded clinical documentation assistants engineered with strict PHI access isolation.',
      specs: [
        { label: 'Data Isolation', value: 'HIPAA-Aligned Vault' },
        { label: 'Typical Timeline', value: '8–12 Weeks' },
        { label: 'Core Channels', value: 'Web + iOS + Android' }
      ],
      deliverables: [
        'Encrypted video consultation & appointment booking engine',
        'Apple HealthKit & Google Health Connect wearable sync',
        'Role-based clinician portals with HL7/FHIR-ready APIs',
        'Zero-retention clinical note summarization & intake triage AI'
      ],
      stack: [
        'React Native / Flutter mobile apps with offline habit & vitals caching',
        'Next.js 15 clinician dashboard & encrypted PostgreSQL storage',
        'Python FastAPI AI gateway with strict PII redaction layers',
        'AWS / GCP private VPC deployment with audit trail monitoring'
      ]
    },
    {
      key: 'logistics',
      code: '03 · Logistics ERP',
      name: 'Logistics, Fleet & Supply Chain ERP',
      shortSub: 'Live dispatch, warehouse & fleet telemetry',
      plannerType: 'software',
      image: '/assets/cloud_analytics_dashboard_1793620361024.jpg',
      summary: 'End-to-end fleet command centers, warehouse barcode scanning apps, automated route optimization, and ERP dashboards replacing legacy spreadsheets across multi-branch operations.',
      specs: [
        { label: 'Telemetry Speed', value: '< 70ms WebSockets' },
        { label: 'Typical Timeline', value: '6–10 Weeks' },
        { label: 'Operational Gain', value: '-90% Manual Reporting' }
      ],
      deliverables: [
        'Live GPS vehicle tracking & geofence alert console',
        'Offline-resilient driver proof-of-delivery mobile app',
        'Inventory barcode/QR workflows & automated invoicing',
        'Executive KPI dashboards with scheduled PDF/Excel reports'
      ],
      stack: [
        'Next.js 15 + TypeScript command center & WebSockets telemetry',
        'PostgreSQL + Timescale / Redis for live geospatial & event streams',
        'Flutter driver companion app with local SQLite offline sync',
        'Dockerized AWS ECS microservices with automated CI/CD'
      ]
    },
    {
      key: 'saas',
      code: '04 · B2B SaaS',
      name: 'Multi-Tenant B2B SaaS Platforms',
      shortSub: 'Tenant isolation, RBAC, billing & analytics',
      plannerType: 'web',
      image: '/assets/custom_software_saas_1793621103014.jpg',
      summary: 'Scalable subscription software built from day one with organization workspaces, SSO/SAML authentication, usage-based Stripe billing, webhooks, and enterprise admin controls.',
      specs: [
        { label: 'Architecture', value: 'Row-Level Isolation' },
        { label: 'Typical Timeline', value: '4–8 Weeks (MVP)' },
        { label: 'Release Rhythm', value: 'Bi-Weekly Live Demos' }
      ],
      deliverables: [
        'Multi-tenant workspace & granular RBAC permission matrix',
        'Stripe subscriptions, metered billing & customer portal',
        'Public REST/GraphQL APIs with scoped API keys & webhooks',
        'High-conversion onboarding flows & real-time usage analytics'
      ],
      stack: [
        'Next.js 15 & React 19 with shared TypeScript monorepo',
        'PostgreSQL Row-Level Security (RLS) + Redis job queues',
        'Automated Playwright E2E regression suite & staging previews',
        'Full Git ownership & cloud infrastructure handed over cleanly'
      ]
    },
    {
      key: 'ecommerce',
      code: '05 · E-Commerce',
      name: 'Headless E-Commerce & Marketplaces',
      shortSub: 'Multi-vendor stores, checkout & AI search',
      plannerType: 'fullsuite',
      image: '/assets/developer_workspace_1793620393269.jpg',
      summary: 'Sub-second storefronts, multi-vendor marketplaces, native shopping apps, and semantic AI product discovery built to maximize conversion across mobile and desktop screens.',
      specs: [
        { label: 'Page Velocity', value: '< 1.2s LCP Target' },
        { label: 'Typical Timeline', value: '6–9 Weeks' },
        { label: 'Conversion Focus', value: 'Mobile-First Checkout' }
      ],
      deliverables: [
        'Custom storefront + native iOS/Android companion shopping app',
        'Vendor onboarding, split payouts & inventory sync engine',
        'Semantic AI catalog search & personalized recommendations',
        'Multi-currency checkout, COD workflows & courier API tracking'
      ],
      stack: [
        'Next.js 15 edge-cached storefront + Flutter mobile app',
        'Node.js order engine, PostgreSQL & Elasticsearch / pgvector',
        'Stripe, Apple Pay, Google Pay & regional gateway integrations',
        'CDN image optimization & automated conversion telemetry'
      ]
    },
    {
      key: 'ai-ops',
      code: '06 · Enterprise AI Ops',
      name: 'Enterprise AI Agents & Document Ops',
      shortSub: 'Private RAG, workflow agents & evals',
      plannerType: 'ai',
      image: '/assets/ai_neural_core_1793620332731.jpg',
      summary: 'Production-grade autonomous support agents, contract/invoice intelligence pipelines, and internal knowledge copilots engineered with verifiable citations and automated evaluation harnesses.',
      specs: [
        { label: 'Auto-Resolution', value: 'Up to 85% Tier-1' },
        { label: 'Typical Timeline', value: '4–7 Weeks' },
        { label: 'Privacy Guarantee', value: 'Zero Model Training' }
      ],
      deliverables: [
        'Hybrid vector + keyword RAG over private PDFs, Docs & SQL',
        'Multi-step LangGraph tool-calling agents synced to CRM/ERP',
        'Automated hallucination guardrails & human-in-the-loop handoff',
        'Continuous evaluation dashboard tracking latency & accuracy'
      ],
      stack: [
        'Python FastAPI + Gemini / OpenAI / Anthropic enterprise APIs',
        'pgvector / Qdrant tenant-scoped retrieval indexes',
        'Structured JSON extraction & webhook automation pipelines',
        'Full observability over token spend, latency & fallback paths'
      ]
    }
  ];

  function initIndustriesPage() {
    const rail = document.getElementById('industrySelectorRail');
    const stage = document.getElementById('industryStageCard');
    if (!rail || !stage) return;

    const params = new URLSearchParams(window.location.search);
    let activeKey = (params.get('vertical') || 'fintech').toLowerCase();

    function renderRail() {
      rail.innerHTML = INDUSTRIES_DATA.map(function (ind) {
        const isActive = ind.key === activeKey;
        return (
          '<button type="button" role="tab" class="industry-tab-btn' + (isActive ? ' active' : '') + '" ' +
            'data-industry-key="' + escapeHtml(ind.key) + '" aria-selected="' + String(isActive) + '">' +
            '<span class="industry-tab-code">' + escapeHtml(ind.code) + '</span>' +
            '<span class="industry-tab-name">' + escapeHtml(ind.name) + '</span>' +
            '<span class="industry-tab-sub">' + escapeHtml(ind.shortSub) + '</span>' +
          '</button>'
        );
      }).join('');

      rail.querySelectorAll('[data-industry-key]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeKey = btn.dataset.industryKey || 'fintech';
          renderRail();
          renderStage();
        });
      });
    }

    function renderStage() {
      const selected = window.UzairSiteHelpers
        ? window.UzairSiteHelpers.getIndustryBlueprint(INDUSTRIES_DATA, activeKey)
        : INDUSTRIES_DATA[0];
      if (!selected) return;

      activeKey = selected.key;

      const specsHtml = selected.specs.map(function (s) {
        return (
          '<div class="industry-spec-tile">' +
            '<span>' + escapeHtml(s.label) + '</span>' +
            '<strong>' + escapeHtml(s.value) + '</strong>' +
          '</div>'
        );
      }).join('');

      const delivHtml = selected.deliverables.map(function (d) {
        return '<li>' + escapeHtml(d) + '</li>';
      }).join('');

      const stackHtml = selected.stack.map(function (s) {
        return '<li>' + escapeHtml(s) + '</li>';
      }).join('');

      stage.innerHTML =
        '<div class="industry-stage-media">' +
          '<img src="' + escapeHtml(selected.image) + '" alt="' + escapeHtml(selected.name) + ' Reference Architecture" referrerpolicy="no-referrer">' +
        '</div>' +
        '<div class="industry-stage-body">' +
          '<div class="industry-stage-header">' +
            '<span class="eyebrow">' + escapeHtml(selected.code) + ' &middot; Production Reference Blueprint</span>' +
            '<h2>' + escapeHtml(selected.name) + '</h2>' +
            '<p>' + escapeHtml(selected.summary) + '</p>' +
          '</div>' +
          '<div class="industry-specs-grid">' + specsHtml + '</div>' +
          '<div class="industry-two-col">' +
            '<div class="industry-block">' +
              '<h3>Core Engineering Deliverables</h3>' +
              '<ul class="industry-deliverables-list">' + delivHtml + '</ul>' +
            '</div>' +
            '<div class="industry-block">' +
              '<h3>Recommended Production Stack</h3>' +
              '<ul class="industry-deliverables-list">' + stackHtml + '</ul>' +
            '</div>' +
          '</div>' +
          '<div class="industry-stage-footer">' +
            '<a href="/planner?type=' + encodeURIComponent(selected.plannerType) + '" class="btn btn-primary">Scope a ' + escapeHtml(selected.name.split('&')[0].trim()) + ' Blueprint &rarr;</a>' +
            '<a href="/case-studies" class="btn btn-outline">Inspect Related Case Studies</a>' +
          '</div>' +
        '</div>';
    }

    renderRail();
    renderStage();
  }

  /* ============================================================
     8. ENGINEERING INSIGHTS & PLAYBOOKS (/insights)
     ============================================================ */
  const INSIGHTS_DATA = [
    {
      id: 'production-rag-evals',
      category: 'ai',
      categoryLabel: 'AI Architecture',
      readTime: '6 min read',
      date: 'Nov 2026',
      author: 'Muhammad Uzair',
      image: '/assets/ai_neural_core_1793620332731.jpg',
      title: 'Building Zero-Hallucination Enterprise RAG Pipelines with Automated Evals',
      excerpt: 'Why naive vector search breaks in production, and how hybrid BM25 + dense retrieval, reranking, and deterministic eval suites lift tier-1 support resolution above 85%.',
      tags: ['RAG', 'Gemini', 'Python FastAPI', 'Vector DB', 'Evals'],
      sections: [
        {
          heading: 'Why Demo RAG Fails Under Enterprise Load',
          body: 'Most prototype chatbots chunk PDFs naively and stuff the top-5 cosine matches into a prompt. Once a knowledge base crosses 2,000 documents containing SKUs, policy dates, and tables, pure dense embeddings miss exact identifiers and return outdated clauses.'
        },
        {
          heading: 'Our 4-Layer Production Retrieval Architecture',
          bullets: [
            'Hybrid Retrieval: Combine PostgreSQL full-text search (BM25) with pgvector embeddings using Reciprocal Rank Fusion so exact part numbers and semantic intent both surface.',
            'Tenant-Scoped Metadata Filtering: Enforce strict tenant_id and document ACL filters at query time before any chunk reaches the LLM context window.',
            'Grounded Citation Schema: Require structured JSON outputs mapping every factual claim to a retrieved chunk ID, with automatic fallback to human handoff below confidence thresholds.',
            'Golden Eval Harness: Run 100+ regression queries in CI before changing chunk sizes, prompts, or model versions.'
          ]
        }
      ],
      takeaway: 'Treat prompts and retrieval configs like production code: version them in Git, enforce tenant ACLs inside SQL, and gate deployments on an automated evaluation suite.'
    },
    {
      id: 'offline-first-flutter-ledger',
      category: 'mobile',
      categoryLabel: 'Mobile Systems',
      readTime: '7 min read',
      date: 'Oct 2026',
      author: 'Muhammad Uzair',
      image: '/assets/mobile_app_showcase_1793620252805.jpg',
      title: 'Offline-First FinTech Apps in Flutter: Preventing Double-Spends on Unstable Networks',
      excerpt: 'How our mobile squad architected idempotent transfer queues, biometric token refresh, and resilient SQLite caching for a 100K+ install financial wallet.',
      tags: ['Flutter', 'FinTech', 'Offline Sync', 'PostgreSQL', 'Idempotency'],
      sections: [
        {
          heading: 'The Real-World Mobile Connectivity Problem',
          body: 'In emerging and commuter markets, users routinely submit payment transfers while switching between LTE and Wi-Fi. Without deterministic request idempotency, retry loops can trigger duplicate ledger debits or freeze the UI in an ambiguous pending state.'
        },
        {
          heading: 'Engineering Safeguards We Ship by Default',
          bullets: [
            'Client-Generated UUIDv7 Idempotency Keys stored locally in encrypted SQLite before the network call leaves the device.',
            'Serializable PostgreSQL Ledger Constraints rejecting duplicate idempotency keys atomically and returning the original receipt payload.',
            'Hardware Keystore / Secure Enclave Biometrics paired with short-lived rotating refresh tokens.',
            'Automated App Store & Play Store staged rollouts with Crashlytics regression alerts keeping crash-free sessions above 99.9%.'
          ]
        }
      ],
      takeaway: 'Never rely on disabled submit buttons to prevent duplicate transactions. Enforce idempotency keys end-to-end from local device storage to your relational database.'
    },
    {
      id: 'multi-tenant-postgres-saas',
      category: 'cloud',
      categoryLabel: 'Cloud & SaaS',
      readTime: '5 min read',
      date: 'Oct 2026',
      author: 'Uzair AI Studio Cloud Team',
      image: '/assets/custom_software_saas_1793621103014.jpg',
      title: 'Multi-Tenant SaaS Isolation with PostgreSQL Row-Level Security & Sub-70ms Queries',
      excerpt: 'A pragmatic blueprint for isolating enterprise workspaces inside shared infrastructure without sacrificing query velocity or operational simplicity.',
      tags: ['PostgreSQL', 'SaaS', 'Next.js', 'AWS', 'Security'],
      sections: [
        {
          heading: 'Eliminating Cross-Tenant Leaks at the Database Layer',
          body: 'Relying solely on application engineers to remember WHERE organization_id = ? on every query is an audit risk waiting to happen. PostgreSQL Row-Level Security (RLS) enforces isolation inside the database engine itself.'
        },
        {
          heading: 'Indexing & Connection Pooling Best Practices',
          bullets: [
            'Lead composite indexes with (organization_id, created_at DESC) so tenant dashboards stay under 70ms even at tens of millions of rows.',
            'Set transaction-scoped session variables (SET LOCAL app.current_tenant) via middleware so PgBouncer transaction pooling stays completely safe.',
            'Pair read-heavy analytics views with Redis TTL caches invalidated on write events.'
          ]
        }
      ],
      takeaway: 'Defense-in-depth multi-tenancy combines strict middleware authorization with PostgreSQL RLS policies and tenant-prefixed composite indexes.'
    },
    {
      id: 'biweekly-agile-delivery',
      category: 'delivery',
      categoryLabel: 'Agile Delivery',
      readTime: '5 min read',
      date: 'Sep 2026',
      author: 'Muhammad Uzair',
      image: '/assets/developer_workspace_1793620393269.jpg',
      title: 'Why Bi-Weekly Staging Demos Outperform Waterfall Contracts by 3x',
      excerpt: 'How we structure 14-day engineering sprints, clickable Figma sign-offs, and direct Git ownership so founders never face launch-week surprises.',
      tags: ['Agile', 'Sprints', 'Figma', 'CI/CD', 'Product Delivery'],
      sections: [
        {
          heading: 'Replacing Status Slides with Live URLs',
          body: 'Traditional outsourcing agencies hide code for three months and unveil a monolithic build right before launch. At Uzair AI Studio, every sprint ends with a live staging URL pushed directly into the client repository.'
        },
        {
          heading: 'Inside Every 14-Day Sprint Cycle',
          bullets: [
            'Days 1–2: Architecture spec, API contract freeze, and Figma screen confirmation.',
            'Days 3–11: Modular engineering commits with automated CI lint, unit tests, and preview builds.',
            'Days 12–13: Cross-device QA across desktop, tablet, and mobile viewports plus security review.',
            'Day 14: Live founder demo, feedback capture, and production-ready merge.'
          ]
        }
      ],
      takeaway: 'Shipping testable increments to live staging every two weeks keeps business stakeholders aligned and compresses time-to-market without accruing technical debt.'
    },
    {
      id: 'realtime-telemetry-websockets',
      category: 'cloud',
      categoryLabel: 'Cloud & SaaS',
      readTime: '6 min read',
      date: 'Sep 2026',
      author: 'Uzair AI Studio Cloud Team',
      image: '/assets/cloud_analytics_dashboard_1793620361024.jpg',
      title: 'Streaming Real-Time Fleet & Financial Telemetry Without Overloading Browser State',
      excerpt: 'Batching WebSocket frames, backpressure controls, and tabular-numeral UI patterns for executive dashboards handling thousands of live events per minute.',
      tags: ['WebSockets', 'Telemetry', 'React', 'Redis', 'Performance'],
      sections: [
        {
          heading: 'Preventing UI Jank Under High-Frequency Streams',
          body: 'Pushing every individual WebSocket message straight into React state causes layout thrashing and dropped frames on mid-range laptops and tablets.'
        },
        {
          heading: 'High-Throughput Dashboard Engineering Patterns',
          bullets: [
            'Buffer incoming socket payloads in a mutable ref and flush batched state updates at a steady 250ms–500ms cadence.',
            'Use Redis Pub/Sub fan-out across stateless Node.js API containers for horizontal WebSocket scaling.',
            'Apply CSS font-variant-numeric: tabular-nums on all KPI counters and tables so live numbers never shift columns horizontally.'
          ]
        }
      ],
      takeaway: 'Great telemetry interfaces feel calm and instantaneous: throttle render flushes, lock numeric column widths with tabular-nums, and scale fan-out via Redis.'
    },
    {
      id: 'responsive-design-systems',
      category: 'mobile',
      categoryLabel: 'Mobile Systems',
      readTime: '5 min read',
      date: 'Aug 2026',
      author: 'Uzair AI Studio Design Systems',
      image: '/assets/uiux_design_system_1793621034637.jpg',
      title: 'Designing One Cohesive Product Across Small Mobile, Tablet, Laptop & XL Screens',
      excerpt: 'Fluid typographic scales, zero-overflow CSS grids, and 44px touch ergonomics that keep enterprise web apps crisp from 375px phones up to 4K monitors.',
      tags: ['Design Systems', 'Responsive UI', 'Accessibility', 'CSS Grid'],
      sections: [
        {
          heading: 'Designing Beyond Single Desktop Breakpoints',
          body: 'Enterprise executives review analytics on 27-inch monitors while field operators approve workflows on 390px smartphones and iPads. Treating responsive design as an afterthought leads to clipped tables and cramped forms.'
        },
        {
          heading: 'Our Responsive Engineering Checklist',
          bullets: [
            'Constrain long-form reading lines to 60–68ch while gracefully expanding container grids on >=1536px XL screens.',
            'Use minmax(0, 1fr) on CSS grids and horizontal scroll wrappers around data matrices so scrollWidth never exceeds viewport width.',
            'Enforce >=44px touch targets on interactive mobile tabs, drawer links, and form buttons.'
          ]
        }
      ],
      takeaway: 'Verify every layout at 390px, 820px, and 1440px in a real headless browser before shipping — visual regressions rarely survive multi-viewport audits.'
    }
  ];

  function initInsightsPage() {
    const grid = document.getElementById('insightsGrid');
    const filterTabs = document.getElementById('insightsFilterTabs');
    const searchInput = document.getElementById('insightsSearchInput');
    const countLabel = document.getElementById('insightsCountLabel');
    const emptyState = document.getElementById('insightsEmptyState');
    const resetBtn = document.getElementById('btnResetInsights');
    const modal = document.getElementById('insightReaderModal');
    const closeBtn = document.getElementById('btnCloseReaderModal');

    if (!grid) return;

    let currentCategory = 'all';
    let currentQuery = '';
    let lastTriggerEl = null;

    function openArticleModal(article, triggerEl) {
      if (!modal || !article) return;
      lastTriggerEl = triggerEl || null;

      const catEl = document.getElementById('readerModalCategory');
      const titleEl = document.getElementById('readerModalTitle');
      const metaEl = document.getElementById('readerModalMeta');
      const contentEl = document.getElementById('readerModalContent');

      if (catEl) catEl.textContent = article.categoryLabel;
      if (titleEl) titleEl.textContent = article.title;
      if (metaEl) {
        metaEl.textContent =
          'By ' + article.author + ' · ' + article.date + ' · ' + article.readTime + ' · ' + article.tags.join(' · ');
      }
      if (contentEl) {
        const blocks = (article.sections || []).map(function (sec) {
          let html = '<h4>' + escapeHtml(sec.heading) + '</h4>';
          if (sec.body) html += '<p>' + escapeHtml(sec.body) + '</p>';
          if (Array.isArray(sec.bullets)) {
            html += '<ul>' + sec.bullets.map(function (b) { return '<li>' + escapeHtml(b) + '</li>'; }).join('') + '</ul>';
          }
          return html;
        }).join('');

        contentEl.innerHTML =
          '<p>' + escapeHtml(article.excerpt) + '</p>' +
          blocks +
          '<div class="article-takeaway-box"><strong>Key Engineering Takeaway:</strong> ' + escapeHtml(article.takeaway) + '</div>';
      }

      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function closeArticleModal() {
      if (!modal) return;
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') lastTriggerEl.focus();
    }

    if (closeBtn) closeBtn.addEventListener('click', closeArticleModal);
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeArticleModal();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && modal.classList.contains('open')) closeArticleModal();
      });
    }

    function renderArticles() {
      const filtered = window.UzairSiteHelpers
        ? window.UzairSiteHelpers.filterInsights(INSIGHTS_DATA, { category: currentCategory, query: currentQuery })
        : INSIGHTS_DATA;

      if (countLabel) {
        countLabel.textContent = 'Showing ' + filtered.length + ' of ' + INSIGHTS_DATA.length + ' engineering playbooks';
      }

      if (!filtered.length) {
        grid.innerHTML = '';
        if (emptyState) emptyState.style.display = 'block';
        return;
      }

      if (emptyState) emptyState.style.display = 'none';

      grid.innerHTML = filtered.map(function (art) {
        return (
          '<article class="insight-card">' +
            '<div class="insight-thumb">' +
              '<img src="' + escapeHtml(art.image) + '" alt="' + escapeHtml(art.title) + '" loading="lazy" referrerpolicy="no-referrer">' +
            '</div>' +
            '<div class="insight-body">' +
              '<div class="insight-meta-line"><strong>' + escapeHtml(art.categoryLabel) + '</strong> &middot; ' + escapeHtml(art.date) + ' &middot; ' + escapeHtml(art.readTime) + '</div>' +
              '<h2 class="insight-title">' + escapeHtml(art.title) + '</h2>' +
              '<p class="insight-excerpt">' + escapeHtml(art.excerpt) + '</p>' +
              '<div class="insight-footer">' +
                '<span>' + escapeHtml(art.author) + '</span>' +
                '<button type="button" class="btn-link-action" data-read-article="' + escapeHtml(art.id) + '">' +
                  '<span>Read Playbook</span><span class="link-arrow" aria-hidden="true">&rarr;</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join('');

      grid.querySelectorAll('[data-read-article]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const found = INSIGHTS_DATA.find(function (a) { return a.id === btn.dataset.readArticle; });
          if (found) openArticleModal(found, btn);
        });
      });
    }

    if (filterTabs) {
      filterTabs.querySelectorAll('[data-insight-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          filterTabs.querySelectorAll('[data-insight-filter]').forEach(function (b) {
            b.classList.remove('active');
            b.setAttribute('aria-pressed', 'false');
          });
          btn.classList.add('active');
          btn.setAttribute('aria-pressed', 'true');
          currentCategory = btn.dataset.insightFilter || 'all';
          renderArticles();
        });
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        currentQuery = searchInput.value.trim();
        renderArticles();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        currentCategory = 'all';
        currentQuery = '';
        if (searchInput) searchInput.value = '';
        if (filterTabs) {
          filterTabs.querySelectorAll('[data-insight-filter]').forEach(function (b) {
            const isAll = b.dataset.insightFilter === 'all';
            b.classList.toggle('active', isAll);
            b.setAttribute('aria-pressed', String(isAll));
          });
        }
        renderArticles();
      });
    }

    renderArticles();
  }

  /* ============================================================
     9. SECURITY, COMPLIANCE & NDA TRUST CENTER (/security)
     ============================================================ */
  function initSecurityPage() {
    const form = document.getElementById('securityRequestForm');
    const alertBox = document.getElementById('securityFormAlert');
    const submitBtn = document.getElementById('btnSubmitSecurityRequest');
    if (!form) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (alertBox) alertBox.style.display = 'none';

      const payload = {
        fullName: (document.getElementById('secName')?.value || '').trim(),
        email: (document.getElementById('secEmail')?.value || '').trim(),
        company: (document.getElementById('secCompany')?.value || '').trim(),
        requestType: (document.getElementById('secRequestType')?.value || '').trim(),
        complianceScope: (document.getElementById('secComplianceScope')?.value || '').trim(),
        notes: (document.getElementById('secNotes')?.value || '').trim()
      };

      const check = window.UzairSiteHelpers
        ? window.UzairSiteHelpers.validateSecurityRequest(payload)
        : { valid: true };

      if (!check.valid) {
        if (alertBox) {
          alertBox.style.display = 'block';
          alertBox.className = 'form-alert error';
          alertBox.textContent = check.message;
        }
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Logging Security Request...';
      }

      try {
        const res = await fetch('/api/security-request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (alertBox) {
          alertBox.style.display = 'block';
          alertBox.className = 'form-alert ' + (data.success ? 'success' : 'error');
          if (data.success && data.referenceId) {
            alertBox.innerHTML =
              escapeHtml(data.message) +
              ' <a href="/client-portal?ref=' + encodeURIComponent(data.referenceId) + '" style="text-decoration: underline; font-weight: 700; margin-left: 6px;">Track ' + escapeHtml(data.referenceId) + ' &rarr;</a>';
          } else {
            alertBox.textContent = data.message || 'Unable to log request.';
          }
        }
        if (data.success) form.reset();
      } catch (err) {
        if (alertBox) {
          alertBox.style.display = 'block';
          alertBox.className = 'form-alert error';
          alertBox.textContent = 'Network error while dispatching request. Please contact Muhammad Uzair on WhatsApp (+92 343 3885835).';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<span>Request Mutual NDA &amp; Security Packet &rarr;</span>';
        }
      }
    });
  }

  /* ============================================================
     10. CLIENT PROJECT & BLUEPRINT TRACKER (/client-portal)
     ============================================================ */
  function initClientPortalPage() {
    const form = document.getElementById('clientTrackerForm');
    const input = document.getElementById('trackerRefInput');
    const alertBox = document.getElementById('trackerAlertBox');
    const resultCard = document.getElementById('trackerResultCard');
    const submitBtn = document.getElementById('btnTrackReference');

    if (!form || !input) return;

    function showTrackerAlert(message, isError) {
      if (!alertBox) return;
      alertBox.style.display = 'block';
      alertBox.className = 'form-alert ' + (isError ? 'error' : 'success');
      alertBox.textContent = message;
    }

    function renderTrackerResult(rec) {
      if (!resultCard || !rec) return;
      const model = window.UzairSiteHelpers
        ? window.UzairSiteHelpers.formatTrackerStatus(rec)
        : { progressPercent: 25, badgeLabel: rec.status || 'Logged', stages: [] };

      const refEl = document.getElementById('trRefCode');
      const titleEl = document.getElementById('trTitle');
      const subEl = document.getElementById('trSubtitle');
      const statusEl = document.getElementById('trStatusBadge');
      const fillEl = document.getElementById('trProgressFill');
      const stepperEl = document.getElementById('trStepperGrid');
      const metaEl = document.getElementById('trMetaGrid');
      const waEl = document.getElementById('trWhatsappLink');

      const formattedDate = rec.submittedAt
        ? new Date(rec.submittedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
        : 'Recent';

      if (refEl) refEl.textContent = rec.id + ' · ' + (rec.recordType || 'Studio Record');
      if (titleEl) titleEl.textContent = rec.title || 'Custom Engineering Project';
      if (subEl) subEl.textContent = (rec.category || 'Software Engineering') + ' · Logged ' + formattedDate;
      if (statusEl) statusEl.textContent = model.badgeLabel;
      if (fillEl) fillEl.style.width = model.progressPercent + '%';

      if (stepperEl) {
        stepperEl.innerHTML = model.stages.map(function (st) {
          const cls = st.state === 'done' ? ' is-done' : (st.state === 'current' ? ' is-current' : '');
          const label = st.state === 'done' ? 'Completed' : (st.state === 'current' ? 'Active Stage' : 'Upcoming');
          return (
            '<div class="tracker-step-card' + cls + '">' +
              '<span class="tracker-step-num">0' + st.index + ' &middot; ' + label + '</span>' +
              '<strong class="tracker-step-title">' + escapeHtml(st.title) + '</strong>' +
              '<span class="tracker-step-sub">' + escapeHtml(st.subtitle) + '</span>' +
            '</div>'
          );
        }).join('');
      }

      if (metaEl) {
        const tiles = [
          { label: 'Target Timeline', value: rec.timeline || 'Scoped in Sprints' },
          { label: 'Recommended Squad', value: rec.recommendedSquad || 'Lead Architect + Engineers' },
          { label: 'Architecture Tier', value: rec.complexity || 'Growth Ready' },
          { label: 'Delivery Cadence', value: rec.sprintCadence || 'Bi-Weekly Live Staging Demos' },
          { label: 'IP & Confidentiality', value: rec.ipOwnership || '100% Client IP + Mutual NDA' },
          { label: 'Post-Launch Support', value: rec.warranty || '180-Day Active SLA' }
        ];

        metaEl.innerHTML = tiles.map(function (t) {
          return (
            '<div class="tracker-meta-tile">' +
              '<span>' + escapeHtml(t.label) + '</span>' +
              '<strong>' + escapeHtml(t.value) + '</strong>' +
            '</div>'
          );
        }).join('');
      }

      if (waEl) {
        const waText = 'Hello Muhammad Uzair, I am following up on Reference ID ' + rec.id + ' (' + (rec.title || 'Project') + ').';
        waEl.href = 'https://wa.me/923433885835?text=' + encodeURIComponent(waText);
      }

      resultCard.classList.add('visible');
    }

    async function lookupReference(rawRef) {
      const cleaned = String(rawRef || '').trim().toUpperCase();
      if (!cleaned || cleaned.length < 5) {
        if (resultCard) resultCard.classList.remove('visible');
        showTrackerAlert('Please enter a valid Reference ID (for example: PLAN-MW7TS3WJ or INQ-MVZ9145S).', true);
        return;
      }

      input.value = cleaned;
      if (alertBox) alertBox.style.display = 'none';

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Checking Registry...';
      }

      try {
        const res = await fetch('/api/client-tracker?ref=' + encodeURIComponent(cleaned));
        const data = await res.json();
        if (!res.ok || !data.success || !data.data) {
          if (resultCard) resultCard.classList.remove('visible');
          showTrackerAlert((data && data.message) || 'Reference ID not found.', true);
        } else {
          renderTrackerResult(data.data);
        }
      } catch (err) {
        if (resultCard) resultCard.classList.remove('visible');
        showTrackerAlert('Unable to reach the tracker right now. Please try again shortly.', true);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = 'Track Status &rarr;';
        }
      }
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      lookupReference(input.value);
    });

    document.querySelectorAll('[data-sample-ref]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        lookupReference(btn.dataset.sampleRef);
      });
    });

    const params = new URLSearchParams(window.location.search);
    const refParam = params.get('ref');
    if (refParam) {
      lookupReference(refParam);
    }
  }
})();
