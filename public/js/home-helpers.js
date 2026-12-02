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

  return {
    toTitleCaseName: toTitleCaseName,
    validateNameCapitalization: validateNameCapitalization,
    isValidEmail: isValidEmail,
    mapCapabilityTargetToService: mapCapabilityTargetToService,
    parseCandidateIdFromQr: parseCandidateIdFromQr
  };
});
