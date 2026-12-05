/**
 * Uzair AI Studio - Multi-Page Pure Domain Logic & Helpers
 * Shared between browser runtime (window.UzairSiteHelpers) and Node unit tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.UzairSiteHelpers = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const BLUEPRINT_CONFIG = {
    web: {
      label: 'Modern Web Platform / SaaS',
      baseSprints: 2,
      squad: 'Lead Full-Stack + UI/UX + QA',
      stack: ['Next.js 15', 'TypeScript', 'PostgreSQL', 'AWS / Vercel', 'Docker CI/CD']
    },
    mobile: {
      label: 'Cross-Platform Mobile App (iOS & Android)',
      baseSprints: 3,
      squad: 'Mobile Engineer + Backend + QA',
      stack: ['Flutter / React Native', 'Node.js', 'PostgreSQL', 'Firebase Cloud Messaging', 'App Store & Play CI']
    },
    software: {
      label: 'Custom Enterprise Software / ERP',
      baseSprints: 4,
      squad: 'Senior Architect + 2 Full-Stack + QA',
      stack: ['TypeScript', 'Microservices API', 'PostgreSQL', 'Redis', 'AWS ECS & Terraform']
    },
    ai: {
      label: 'AI Solutions & Autonomous Agents',
      baseSprints: 3,
      squad: 'AI/ML Engineer + Backend Architect + QA',
      stack: ['Python FastAPI', 'Gemini / OpenAI APIs', 'RAG Vector Store', 'LangGraph', 'Eval Harness']
    },
    fullsuite: {
      label: 'Full Digital Ecosystem (Web + Mobile + AI)',
      baseSprints: 6,
      squad: 'Lead Architect + 3 Engineers + UI/UX + QA',
      stack: ['Next.js 15', 'Flutter', 'Python FastAPI', 'PostgreSQL', 'AWS Multi-AZ']
    }
  };

  function calculateBlueprintPreview(options) {
    const opts = options || {};
    const typeKey = BLUEPRINT_CONFIG[opts.projectType] ? opts.projectType : 'web';
    const selected = BLUEPRINT_CONFIG[typeKey];
    const featureList = Array.isArray(opts.features) ? opts.features.filter(Boolean) : [];
    const speed = opts.timelineSpeed || 'standard';

    let sprints = selected.baseSprints;
    if (featureList.length > 3) sprints += 1;
    if (featureList.length > 6) sprints += 1;

    let weeks = sprints * 2;
    let cadenceLabel = weeks + ' Weeks (' + sprints + ' Agile Sprints)';
    if (speed === 'express') {
      weeks = Math.max(2, Math.round(sprints * 1.4));
      cadenceLabel = weeks + ' Weeks (Fast-Track Dedicated Cadence)';
    } else if (speed === 'relaxed') {
      weeks = sprints * 2 + 2;
      cadenceLabel = weeks + ' Weeks (Phased Milestones)';
    }

    const complexity =
      featureList.length > 4
        ? 'Enterprise Scale'
        : featureList.length > 2
          ? 'Growth Ready'
          : 'MVP Standard';

    const milestones = [
      'Discovery, Architecture & SOW Sign-Off',
      'Interactive Figma Design System & Flows',
      'Core Engineering Sprints (' + sprints + ' bi-weekly demos)',
      'QA Hardening, Cloud Launch & 180-Day SLA'
    ];

    return {
      projectType: typeKey,
      projectTypeLabel: selected.label,
      sprints: sprints,
      weeks: weeks,
      estimatedTimeline: cadenceLabel,
      complexity: complexity,
      recommendedSquad: selected.squad,
      recommendedStack: selected.stack.slice(),
      selectedCount: featureList.length,
      milestones: milestones
    };
  }

  function filterCaseStudies(items, filters) {
    const list = Array.isArray(items) ? items : [];
    const f = filters || {};
    const category = String(f.category || 'all').trim().toLowerCase();
    const query = String(f.query || '').trim().toLowerCase();

    return list.filter(function (item) {
      if (!item) return false;
      const catMatch =
        category === 'all' ||
        String(item.category || '').toLowerCase() === category;
      if (!catMatch) return false;
      if (!query) return true;

      const haystack = [
        item.title,
        item.client,
        item.industry,
        item.summary,
        Array.isArray(item.stack) ? item.stack.join(' ') : ''
      ]
        .join(' ')
        .toLowerCase();

      return haystack.indexOf(query) !== -1;
    });
  }

  function filterTechStack(items, category) {
    const list = Array.isArray(items) ? items : [];
    const cat = String(category || 'all').trim().toLowerCase();
    if (cat === 'all') return list.slice();
    return list.filter(function (item) {
      return item && String(item.category || '').toLowerCase() === cat;
    });
  }

  function filterOpenRoles(roles, department) {
    const list = Array.isArray(roles) ? roles : [];
    const dept = String(department || 'all').trim().toLowerCase();
    if (dept === 'all') return list.slice();
    return list.filter(function (role) {
      return role && String(role.department || '').toLowerCase() === dept;
    });
  }

  function isValidEmailAddress(email) {
    if (!email || typeof email !== 'string') return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  }

  function validateCareerApplication(payload) {
    const p = payload || {};
    const errors = {};

    if (!String(p.fullName || '').trim() || String(p.fullName || '').trim().length < 2) {
      errors.careerName = 'Please enter your full name.';
    }
    if (!isValidEmailAddress(p.email)) {
      errors.careerEmail = 'Please enter a valid email address.';
    }
    if (!String(p.role || '').trim()) {
      errors.careerRole = 'Please select the position you are applying for.';
    }
    if (!String(p.portfolioUrl || '').trim()) {
      errors.careerPortfolio = 'Please include a GitHub, LinkedIn, or portfolio link.';
    }
    if (!String(p.summary || '').trim() || String(p.summary || '').trim().length < 15) {
      errors.careerSummary = 'Please share a brief summary of your engineering experience (at least 15 characters).';
    }

    const keys = Object.keys(errors);
    return {
      valid: keys.length === 0,
      errors: errors,
      message: keys.length ? errors[keys[0]] : ''
    };
  }

  function validateContactBrief(payload) {
    const p = payload || {};
    const errors = {};

    if (!String(p.name || '').trim()) {
      errors.name = 'Please provide your full name.';
    }
    if (!isValidEmailAddress(p.email)) {
      errors.email = 'Please provide a valid work email address.';
    }
    if (!String(p.message || '').trim() || String(p.message || '').trim().length < 10) {
      errors.message = 'Please describe your project goals (at least 10 characters).';
    }

    const keys = Object.keys(errors);
    return {
      valid: keys.length === 0,
      errors: errors,
      message: keys.length ? errors[keys[0]] : ''
    };
  }

  function getStudioOverlapWindows(dateObj) {
    const now = dateObj instanceof Date ? dateObj : new Date();
    const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
    const pktMinutes = (utcMinutes + 5 * 60) % (24 * 60);
    const pktHour = Math.floor(pktMinutes / 60);
    const pktMin = pktMinutes % 60;
    const isStudioOpen = pktHour >= 9 && pktHour < 21;

    const formatClock = function (hour24, min) {
      const suffix = hour24 >= 12 ? 'PM' : 'AM';
      const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
      const mStr = min < 10 ? '0' + min : String(min);
      return h12 + ':' + mStr + ' ' + suffix;
    };

    return {
      pktTime: formatClock(pktHour, pktMin) + ' PKT',
      isStudioOpen: isStudioOpen,
      statusLabel: isStudioOpen ? 'Studio Active (2-Hour Response SLA)' : 'After Hours (Next-Morning Priority Reply)',
      hubs: [
        { region: 'Pakistan HQ (Mardan)', tz: 'PKT (UTC+5)', window: '09:00 AM – 09:00 PM' },
        { region: 'UAE & Middle East', tz: 'GST (UTC+4)', window: '08:00 AM – 08:00 PM' },
        { region: 'UK & Europe', tz: 'GMT / CET', window: '08:00 AM – 04:00 PM' },
        { region: 'United States (East)', tz: 'EST (UTC-5)', window: '08:00 AM – 11:00 AM' }
      ]
    };
  }

  function filterInsights(articles, filters) {
    const list = Array.isArray(articles) ? articles : [];
    const f = filters || {};
    const category = String(f.category || 'all').trim().toLowerCase();
    const query = String(f.query || '').trim().toLowerCase();

    return list.filter(function (article) {
      if (!article) return false;
      const catMatch =
        category === 'all' ||
        String(article.category || '').toLowerCase() === category;
      if (!catMatch) return false;
      if (!query) return true;

      const haystack = [
        article.title,
        article.excerpt,
        article.author,
        article.categoryLabel,
        Array.isArray(article.tags) ? article.tags.join(' ') : ''
      ]
        .join(' ')
        .toLowerCase();

      return haystack.indexOf(query) !== -1;
    });
  }

  function getIndustryBlueprint(industries, key) {
    const list = Array.isArray(industries) ? industries : [];
    if (!list.length) return null;
    const normalized = String(key || '').trim().toLowerCase();
    if (!normalized) return list[0];
    const match = list.find(function (item) {
      return item && String(item.key || '').toLowerCase() === normalized;
    });
    return match || list[0];
  }

  function validateSecurityRequest(payload) {
    const p = payload || {};
    const errors = {};

    if (!String(p.fullName || '').trim() || String(p.fullName || '').trim().length < 2) {
      errors.secName = 'Please enter your full name.';
    }
    if (!isValidEmailAddress(p.email)) {
      errors.secEmail = 'Please enter a valid work email address.';
    }
    if (!String(p.company || '').trim() || String(p.company || '').trim().length < 2) {
      errors.secCompany = 'Please enter your organization or company name.';
    }
    if (!String(p.requestType || '').trim()) {
      errors.secRequestType = 'Please select the security document or review you need.';
    }

    const keys = Object.keys(errors);
    return {
      valid: keys.length === 0,
      errors: errors,
      message: keys.length ? errors[keys[0]] : ''
    };
  }

  function formatTrackerStatus(record) {
    const rec = record || {};
    const raw = String(rec.status || 'New').trim().toLowerCase();

    let currentStageIndex = 0;
    let badgeLabel = 'Brief Logged · Architect Review Queued';

    if (
      raw.includes('completed') ||
      raw.includes('kickoff') ||
      raw.includes('active') ||
      raw.includes('in progress') ||
      raw.includes('signed') ||
      raw.includes('approved')
    ) {
      currentStageIndex = 3;
      badgeLabel = 'Sprint Active · Delivery In Progress';
    } else if (
      raw.includes('proposal') ||
      raw.includes('nda') ||
      raw.includes('quoted') ||
      raw.includes('sent') ||
      raw.includes('packet')
    ) {
      currentStageIndex = 2;
      badgeLabel = 'Proposal & Mutual NDA Ready';
    } else if (
      raw.includes('call') ||
      raw.includes('scheduled') ||
      raw.includes('review') ||
      raw.includes('contacted') ||
      raw.includes('qualified')
    ) {
      currentStageIndex = 1;
      badgeLabel = 'Under Architect Review';
    }

    const definitions = [
      { title: 'Brief Logged', subtitle: 'Reference registered in studio queue' },
      { title: 'Architect Review', subtitle: 'Scope & stack reviewed by Muhammad Uzair' },
      { title: 'Proposal & Mutual NDA', subtitle: 'SOW milestones & IP clauses finalized' },
      { title: 'Sprint Kickoff', subtitle: 'Dedicated squad & bi-weekly demos active' }
    ];

    const stages = definitions.map(function (def, idx) {
      let state = 'upcoming';
      if (idx < currentStageIndex) state = 'done';
      else if (idx === currentStageIndex) state = 'current';
      return {
        index: idx + 1,
        title: def.title,
        subtitle: def.subtitle,
        state: state
      };
    });

    return {
      currentStageIndex: currentStageIndex,
      progressPercent: (currentStageIndex + 1) * 25,
      badgeLabel: badgeLabel,
      stages: stages
    };
  }

  return {
    BLUEPRINT_CONFIG: BLUEPRINT_CONFIG,
    calculateBlueprintPreview: calculateBlueprintPreview,
    filterCaseStudies: filterCaseStudies,
    filterTechStack: filterTechStack,
    filterOpenRoles: filterOpenRoles,
    isValidEmailAddress: isValidEmailAddress,
    validateCareerApplication: validateCareerApplication,
    validateContactBrief: validateContactBrief,
    getStudioOverlapWindows: getStudioOverlapWindows,
    filterInsights: filterInsights,
    getIndustryBlueprint: getIndustryBlueprint,
    validateSecurityRequest: validateSecurityRequest,
    formatTrackerStatus: formatTrackerStatus
  };
});
