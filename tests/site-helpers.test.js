const test = require('node:test');
const assert = require('node:assert/strict');
const {
  calculateBlueprintPreview,
  filterCaseStudies,
  filterTechStack,
  filterOpenRoles,
  validateCareerApplication,
  validateContactBrief,
  getStudioOverlapWindows,
  filterInsights,
  getIndustryBlueprint,
  validateSecurityRequest,
  formatTrackerStatus
} = require('../public/js/site-helpers.js');

test('calculateBlueprintPreview scales sprints and complexity with selected modules and cadence', () => {
  const mvp = calculateBlueprintPreview({
    projectType: 'web',
    features: ['Authentication & RBAC', 'Admin Dashboard'],
    timelineSpeed: 'standard'
  });
  assert.equal(mvp.sprints, 2);
  assert.equal(mvp.weeks, 4);
  assert.equal(mvp.complexity, 'MVP Standard');
  assert.match(mvp.estimatedTimeline, /4 Weeks/);

  const enterprise = calculateBlueprintPreview({
    projectType: 'mobile',
    features: ['Auth', 'Payments', 'Offline Sync', 'Push Alerts', 'Analytics', 'AI Copilot', 'Multi-Tenant'],
    timelineSpeed: 'express'
  });
  assert.equal(enterprise.sprints, 5);
  assert.equal(enterprise.complexity, 'Enterprise Scale');
  assert.equal(enterprise.weeks, 7);
  assert.match(enterprise.estimatedTimeline, /Fast-Track/);

  const phased = calculateBlueprintPreview({
    projectType: 'ai',
    features: ['RAG Pipeline', 'Eval Harness', 'CRM Sync'],
    timelineSpeed: 'relaxed'
  });
  assert.equal(phased.sprints, 3);
  assert.equal(phased.complexity, 'Growth Ready');
  assert.equal(phased.weeks, 8);
});

test('filterCaseStudies filters by category and keyword search accurately', () => {
  const dataset = [
    { id: '1', title: 'FinTech Wallet', category: 'mobile', industry: 'Finance', summary: 'Flutter payments', stack: ['Flutter', 'Stripe'] },
    { id: '2', title: 'Autonomous AI Concierge', category: 'ai', industry: 'SaaS', summary: 'RAG support agent', stack: ['Python', 'OpenAI'] },
    { id: '3', title: 'Cloud Telemetry Suite', category: 'web', industry: 'Enterprise', summary: 'WebSockets analytics', stack: ['Next.js', 'AWS'] }
  ];

  assert.equal(filterCaseStudies(dataset, { category: 'all', query: '' }).length, 3);
  assert.equal(filterCaseStudies(dataset, { category: 'ai', query: '' }).length, 1);
  assert.equal(filterCaseStudies(dataset, { category: 'all', query: 'flutter' }).length, 1);
  assert.equal(filterCaseStudies(dataset, { category: 'web', query: 'flutter' }).length, 0);
});

test('filterTechStack and filterOpenRoles filter cleanly by category/department', () => {
  const stack = [
    { name: 'Next.js 15', category: 'frontend' },
    { name: 'Python FastAPI', category: 'ai' },
    { name: 'Docker', category: 'cloud' }
  ];
  assert.equal(filterTechStack(stack, 'all').length, 3);
  assert.equal(filterTechStack(stack, 'ai').length, 1);

  const roles = [
    { title: 'Senior Flutter Engineer', department: 'engineering' },
    { title: 'AI Systems Engineer', department: 'ai' },
    { title: 'Product Designer', department: 'design' }
  ];
  assert.equal(filterOpenRoles(roles, 'all').length, 3);
  assert.equal(filterOpenRoles(roles, 'design').length, 1);
});

test('validateCareerApplication validates required fields and portfolio links', () => {
  const invalid = validateCareerApplication({
    fullName: '',
    email: 'invalid-email',
    role: '',
    portfolioUrl: '',
    summary: 'short'
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.careerName);
  assert.ok(invalid.errors.careerEmail);
  assert.ok(invalid.errors.careerRole);
  assert.ok(invalid.errors.careerPortfolio);
  assert.ok(invalid.errors.careerSummary);

  const valid = validateCareerApplication({
    fullName: 'Sara Khan',
    email: 'sara@example.com',
    role: 'Senior Full-Stack Engineer',
    portfolioUrl: 'https://github.com/sarakhan',
    summary: '5+ years building Next.js, Node.js, and PostgreSQL enterprise applications.'
  });
  assert.equal(valid.valid, true);
});

test('validateContactBrief enforces name, valid email, and project summary', () => {
  const bad = validateContactBrief({ name: '', email: 'nope', message: 'hi' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.message);

  const good = validateContactBrief({
    name: 'Alex Johnson',
    email: 'alex@company.com',
    message: 'We need a Flutter mobile app and Node.js backend for logistics tracking.'
  });
  assert.equal(good.valid, true);
});

test('getStudioOverlapWindows computes PKT active window accurately', () => {
  // 10:30 UTC -> 15:30 PKT (3:30 PM PKT, studio active)
  const activeRes = getStudioOverlapWindows(new Date('2026-12-05T10:30:00Z'));
  assert.equal(activeRes.pktTime, '3:30 PM PKT');
  assert.equal(activeRes.isStudioOpen, true);
  assert.equal(activeRes.hubs.length, 4);

  // 21:00 UTC -> 02:00 PKT (2:00 AM PKT, after hours)
  const afterHoursRes = getStudioOverlapWindows(new Date('2026-12-05T21:00:00Z'));
  assert.equal(afterHoursRes.pktTime, '2:00 AM PKT');
  assert.equal(afterHoursRes.isStudioOpen, false);
});

test('filterInsights filters engineering articles by topic and search keyword', () => {
  const articles = [
    { id: '1', title: 'Production RAG Pipelines', category: 'ai', categoryLabel: 'AI Architecture', excerpt: 'Hybrid search with evals', tags: ['RAG', 'Python'] },
    { id: '2', title: 'Flutter Offline Ledger Sync', category: 'mobile', categoryLabel: 'Mobile Engineering', excerpt: 'Idempotent mobile writes', tags: ['Flutter', 'SQLite'] },
    { id: '3', title: 'Multi-Tenant SaaS Isolation', category: 'cloud', categoryLabel: 'Cloud & Security', excerpt: 'PostgreSQL RLS', tags: ['PostgreSQL', 'AWS'] }
  ];

  assert.equal(filterInsights(articles, { category: 'all', query: '' }).length, 3);
  assert.equal(filterInsights(articles, { category: 'ai', query: '' }).length, 1);
  assert.equal(filterInsights(articles, { category: 'all', query: 'rag' }).length, 1);
  assert.equal(filterInsights(articles, { category: 'mobile', query: 'rag' }).length, 0);
});

test('getIndustryBlueprint selects matching vertical and falls back safely', () => {
  const industries = [
    { key: 'fintech', name: 'FinTech & Digital Banking' },
    { key: 'healthtech', name: 'HealthTech & Telemedicine' }
  ];

  assert.equal(getIndustryBlueprint(industries, 'healthtech').name, 'HealthTech & Telemedicine');
  assert.equal(getIndustryBlueprint(industries, 'unknown').key, 'fintech');
  assert.equal(getIndustryBlueprint([], 'fintech'), null);
});

test('validateSecurityRequest validates NDA & compliance packet fields', () => {
  const bad = validateSecurityRequest({ fullName: 'A', email: 'bad', company: '', requestType: '' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.secName);
  assert.ok(bad.errors.secEmail);
  assert.ok(bad.errors.secCompany);
  assert.ok(bad.errors.secRequestType);

  const good = validateSecurityRequest({
    fullName: 'Nadia Rahman',
    email: 'nadia@enterprise.io',
    company: 'NorthStar FinTech',
    requestType: 'Mutual NDA & Security Architecture Packet'
  });
  assert.equal(good.valid, true);
});

test('formatTrackerStatus maps inquiry and blueprint statuses to a 4-stage milestone model', () => {
  const stage0 = formatTrackerStatus({ status: 'New' });
  assert.equal(stage0.currentStageIndex, 0);
  assert.equal(stage0.progressPercent, 25);
  assert.equal(stage0.stages[0].state, 'current');
  assert.equal(stage0.stages[1].state, 'upcoming');

  const stage1 = formatTrackerStatus({ status: 'Call Scheduled' });
  assert.equal(stage1.currentStageIndex, 1);
  assert.equal(stage1.progressPercent, 50);
  assert.equal(stage1.stages[0].state, 'done');
  assert.equal(stage1.stages[1].state, 'current');

  const stage2 = formatTrackerStatus({ status: 'Proposal & NDA Sent' });
  assert.equal(stage2.currentStageIndex, 2);
  assert.equal(stage2.progressPercent, 75);

  const stage3 = formatTrackerStatus({ status: 'Sprint Active' });
  assert.equal(stage3.currentStageIndex, 3);
  assert.equal(stage3.progressPercent, 100);
  assert.equal(stage3.stages[3].state, 'current');
});
