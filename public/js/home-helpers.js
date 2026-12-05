/**
 * Uzair AI Studio - Pure Frontend Helper Utilities
 * Shared between browser runtime (window.UzairHomeHelpers) and Node unit tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.UzairHomeHelpers = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const SERVICE_TARGET_MAP = {
    software: 'Custom Software Engineering',
    mobile: 'Mobile App Development',
    ai: 'AI & Autonomous Agents',
    web: 'Website & E-Commerce',
    fullsuite: 'Full Digital Suite'
  };

  function toTitleCaseName(raw) {
    if (!raw || typeof raw !== 'string') return '';
    return raw
      .trim()
      .replace(/\s+/g, ' ')
      .split(' ')
      .filter(Boolean)
      .map(function (w) {
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
      })
      .join(' ');
  }

  function validateNameCapitalization(name) {
    if (!name || typeof name !== 'string' || !name.trim()) {
      return { status: 'idle', msg: 'Use Title Case (e.g. Ali Ahmed Khan)' };
    }
    const clean = name.trim().replace(/\s+/g, ' ');
    const words = clean.split(' ');

    const isAllUpper = clean === clean.toUpperCase() && clean.length > 3 && /[A-Z]/.test(clean);
    const isAllLower = clean === clean.toLowerCase() && /[a-z]/.test(clean);
    const allWordsStartWithCap = words.every(function (w) {
      if (!w) return true;
      const first = w.charAt(0);
      return first === first.toUpperCase() && /[A-Z]/.test(first);
    });

    if (isAllUpper) {
      return { status: 'error', msg: 'Avoid all-caps; use Title Case (e.g. Ali Ahmed Khan)' };
    }
    if (isAllLower) {
      return { status: 'error', msg: 'Capitalize the first letter of each word (e.g. Ali Ahmed Khan)' };
    }
    if (!allWordsStartWithCap) {
      return { status: 'error', msg: 'Each word must start with a capital letter' };
    }
    if (words.length < 2 && clean.length < 3) {
      return { status: 'error', msg: 'Please enter your complete full name' };
    }
    return { status: 'valid', msg: 'Certificate format ready: "' + clean + '"' };
  }

  function isValidEmail(email) {
    if (!email || typeof email !== 'string') return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  }

  function mapCapabilityTargetToService(targetKey) {
    if (!targetKey || typeof targetKey !== 'string') return 'Full Digital Suite';
    return SERVICE_TARGET_MAP[targetKey.toLowerCase()] || 'Full Digital Suite';
  }

  function parseCandidateIdFromQr(qrText) {
    if (!qrText || typeof qrText !== 'string') return '';
    const text = qrText.trim();

    try {
      const parsed = JSON.parse(text);
      if (parsed && parsed.id) return String(parsed.id).trim().toUpperCase();
      if (parsed && parsed.candidateId) return String(parsed.candidateId).trim().toUpperCase();
    } catch (e) {}

    try {
      if (text.startsWith('http://') || text.startsWith('https://')) {
        const u = new URL(text);
        const idParam = u.searchParams.get('id');
        if (idParam) return idParam.trim().toUpperCase();
        const parts = u.pathname.split('/').filter(Boolean);
        const last = parts[parts.length - 1];
        if (last && /^(UAIS|UZ)-[A-Z0-9_-]+$/i.test(last)) {
          return last.toUpperCase();
        }
      }
    } catch (e) {}

    const match = text.match(/(UAIS|UZ)-[A-Z0-9_-]+/i);
    if (match) return match[0].toUpperCase();

    return text;
  }

  function validateInternshipStep(stepIndex, values) {
    const v = values || {};
    const errors = {};

    if (stepIndex === 1) {
      const fullName = String(v.fullName || '').trim();
      if (!fullName) {
        errors.internFullName = 'Please enter your full name for your certificate.';
      } else {
        const cap = validateNameCapitalization(fullName);
        if (cap.status === 'error') {
          errors.internFullName = cap.msg + ' (use Auto-Capitalize).';
        }
      }

      const email = String(v.email || '').trim();
      if (!email) {
        errors.internEmail = 'Email address is required.';
      } else if (!isValidEmail(email)) {
        errors.internEmail = 'Please enter a valid email address.';
      }

      const whatsapp = String(v.whatsapp || '').trim();
      if (!whatsapp || whatsapp.replace(/\D/g, '').length < 7) {
        errors.internWhatsapp = 'Please enter a valid WhatsApp number with country code.';
      }

      const dob = String(v.dob || '').trim();
      if (!dob) {
        errors.internDob = 'Date of birth is required.';
      }

      const city = String(v.city || '').trim();
      if (!city) {
        errors.internCity = 'Please enter your city and country.';
      }

      const gender = String(v.gender || '').trim();
      if (!gender) {
        errors.internGender = 'Please select your gender.';
      }
    } else if (stepIndex === 2) {
      const qualification = String(v.qualification || '').trim();
      if (!qualification) {
        errors.internQualification = 'Please select your qualification tier.';
      }

      const institute = String(v.institute || '').trim();
      if (!institute) {
        errors.internInstitute = 'Please enter your university, college, or institute name.';
      }

      const degree = String(v.degree || '').trim();
      if (!degree) {
        errors.internDegree = 'Please select your degree program.';
      }
    } else if (stepIndex === 3) {
      const duration = String(v.trackDuration || '').trim();
      if (!duration) {
        errors.internDuration = 'Please select an internship duration.';
      }

      const domain = String(v.domain || '').trim();
      if (!domain) {
        errors.internDomain = 'Please choose a specialization domain.';
      }

      const joinedWa = String(v.joinedWa || '').trim();
      if (!joinedWa) {
        errors.internJoinedWa = 'Please indicate whether you have joined the WhatsApp group.';
      }

      if (!v.confirmed) {
        errors.internConfirmPolicy = 'Please confirm the declaration checkbox before submitting.';
      }
    }

    const keys = Object.keys(errors);
    return {
      valid: keys.length === 0,
      errors: errors,
      message: keys.length ? errors[keys[0]] : ''
    };
  }

  function calculateFormCompletionPercent(values) {
    const v = values || {};
    const checks = [
      Boolean(String(v.fullName || '').trim() && validateNameCapitalization(v.fullName).status === 'valid'),
      Boolean(isValidEmail(v.email)),
      Boolean(String(v.whatsapp || '').replace(/\D/g, '').length >= 7),
      Boolean(String(v.dob || '').trim()),
      Boolean(String(v.city || '').trim()),
      Boolean(String(v.gender || '').trim()),
      Boolean(String(v.qualification || '').trim()),
      Boolean(String(v.institute || '').trim()),
      Boolean(String(v.degree || '').trim()),
      Boolean(String(v.trackDuration || '').trim()),
      Boolean(String(v.domain || '').trim()),
      Boolean(v.confirmed)
    ];

    let done = 0;
    for (let i = 0; i < checks.length; i++) {
      if (checks[i]) done++;
    }
    return Math.round((done / checks.length) * 100);
  }

  return {
    toTitleCaseName: toTitleCaseName,
    validateNameCapitalization: validateNameCapitalization,
    isValidEmail: isValidEmail,
    mapCapabilityTargetToService: mapCapabilityTargetToService,
    parseCandidateIdFromQr: parseCandidateIdFromQr,
    validateInternshipStep: validateInternshipStep,
    calculateFormCompletionPercent: calculateFormCompletionPercent
  };
});
