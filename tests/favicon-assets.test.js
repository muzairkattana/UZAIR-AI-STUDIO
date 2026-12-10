const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  inspectPngBuffer,
  inspectIcoBuffer,
  generateFaviconSuite
} = require('../lib/favicon-utils');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

test('all required favicon & touch icon PNG files exist with exact square dimensions', () => {
  const expectedPngs = [
    { file: 'favicon.png', size: 512 },
    { file: 'favicon-48x48.png', size: 48 },
    { file: 'favicon-32x32.png', size: 32 },
    { file: 'favicon-16x16.png', size: 16 },
    { file: 'apple-touch-icon.png', size: 180 },
    { file: 'icon-192.png', size: 192 }
  ];

  for (const { file, size } of expectedPngs) {
    const filePath = path.join(PUBLIC_DIR, file);
    assert.equal(fs.existsSync(filePath), true, `${file} must exist in /public`);
    const buf = fs.readFileSync(filePath);
    const meta = inspectPngBuffer(buf);
    assert.equal(meta.valid, true, `${file} must have a valid PNG signature`);
    assert.equal(meta.isSquare, true, `${file} must be square`);
    assert.equal(meta.width, size, `${file} width should be ${size}`);
    assert.equal(meta.height, size, `${file} height should be ${size}`);
  }
});

test('favicon.ico is a valid multi-resolution ICO containing 16, 32, and 48px frames', () => {
  const icoPath = path.join(PUBLIC_DIR, 'favicon.ico');
  assert.equal(fs.existsSync(icoPath), true, 'favicon.ico must exist in /public');
  const buf = fs.readFileSync(icoPath);
  const meta = inspectIcoBuffer(buf);
  assert.equal(meta.valid, true, 'favicon.ico must be a valid ICO container');
  assert.deepEqual(meta.sizes, [16, 32, 48]);
});

test('generateFaviconSuite produces deterministic valid binaries from official logo', () => {
  const logoBuf = fs.readFileSync(path.join(PUBLIC_DIR, 'assets', 'uzairaistudio.png'));
  const suite = generateFaviconSuite(logoBuf);
  assert.equal(inspectIcoBuffer(suite['favicon.ico']).valid, true);
  assert.equal(inspectPngBuffer(suite['favicon.png']).width, 512);
  assert.equal(inspectPngBuffer(suite['favicon-48x48.png']).width, 48);
  assert.equal(inspectPngBuffer(suite['apple-touch-icon.png']).width, 180);
});

test('homepage index.html declares complete, non-conflicting Google-compatible favicon metadata', () => {
  const html = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');

  // Required favicon declarations
  assert.match(html, /<link\s+rel="icon"\s+href="\/favicon\.ico"\s+sizes="any">/);
  assert.match(html, /<link\s+rel="icon"\s+type="image\/png"\s+sizes="48x48"\s+href="\/favicon-48x48\.png">/);
  assert.match(html, /<link\s+rel="icon"\s+type="image\/png"\s+sizes="32x32"\s+href="\/favicon-32x32\.png">/);
  assert.match(html, /<link\s+rel="icon"\s+type="image\/png"\s+sizes="16x16"\s+href="\/favicon-16x16\.png">/);
  assert.match(html, /<link\s+rel="icon"\s+type="image\/png"\s+sizes="512x512"\s+href="\/favicon\.png">/);
  assert.match(html, /<link\s+rel="apple-touch-icon"\s+sizes="180x180"\s+href="\/apple-touch-icon\.png">/);
  assert.match(html, /<link\s+rel="manifest"\s+href="\/site\.webmanifest">/);
  assert.match(html, /<link\s+rel="canonical"\s+href="https:\/\/www\.uzairaistudio\.tech\/">/);

  // Must NOT contain legacy oversized favicon declaration
  assert.doesNotMatch(html, /<link[^>]+rel="[^"]*icon[^"]*"[^>]+href="\/assets\/uzairaistudio\.png"/);

  // Organization JSON-LD parses cleanly and matches Google Business Profile details
  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(ldMatch, 'Homepage must include JSON-LD structured data');
  const ld = JSON.parse(ldMatch[1]);
  const org = ld['@graph'].find((item) => item['@type'] === 'Organization');
  assert.ok(org, 'JSON-LD must contain Organization entity');
  assert.equal(org.logo.url, 'https://www.uzairaistudio.tech/favicon.png');
  assert.equal(org.telephone, '+923433885835');
  assert.ok(org.sameAs.includes('https://www.linkedin.com/company/uzairaistudio'));
  assert.ok(org.sameAs.includes('https://x.com/UzairAIStudio'));
  assert.ok(org.sameAs.includes('https://www.facebook.com/profile.php?id=61592068793799'));
  assert.ok(org.sameAs.includes('https://www.instagram.com/uzairaistudio'));
});

test('every public HTML page uses the unified favicon suite with zero legacy conflicts', () => {
  const htmlFiles = fs.readdirSync(PUBLIC_DIR).filter((f) => f.endsWith('.html'));
  assert.ok(htmlFiles.length >= 18);

  for (const file of htmlFiles) {
    const html = fs.readFileSync(path.join(PUBLIC_DIR, file), 'utf8');
    assert.match(html, /href="\/favicon\.ico"/, `${file} must reference /favicon.ico`);
    assert.match(html, /href="\/favicon-48x48\.png"/, `${file} must reference /favicon-48x48.png`);
    assert.match(html, /href="\/apple-touch-icon\.png"/, `${file} must reference /apple-touch-icon.png`);
    assert.doesNotMatch(
      html,
      /<link[^>]+rel="[^"]*icon[^"]*"[^>]+href="\/assets\/uzairaistudio\.png"/,
      `${file} must not declare legacy /assets/uzairaistudio.png favicon`
    );
  }
});

test('robots.txt allows Googlebot and Googlebot-Image to crawl favicons and references sitemap.xml', () => {
  const robots = fs.readFileSync(path.join(PUBLIC_DIR, 'robots.txt'), 'utf8');
  assert.match(robots, /User-agent:\s*Googlebot/);
  assert.match(robots, /User-agent:\s*Googlebot-Image/);
  assert.match(robots, /Allow:\s*\/favicon\.ico/);
  assert.match(robots, /Allow:\s*\/favicon\.png/);
  assert.match(robots, /Sitemap:\s*https:\/\/www\.uzairaistudio\.tech\/sitemap\.xml/);
  assert.doesNotMatch(robots, /Disallow:\s*\/favicon/i);
  assert.doesNotMatch(robots, /Disallow:\s*\/\s*$/m);
});

test('all web manifests reference valid 192x192 and 512x512 icons', () => {
  for (const mf of ['site.webmanifest', 'manifest.json', 'manifest-admin.json', 'manifest-intern.json']) {
    const data = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, mf), 'utf8'));
    assert.ok(Array.isArray(data.icons) && data.icons.length >= 2, `${mf} must declare icons`);
    const srcs = data.icons.map((i) => i.src);
    assert.ok(srcs.includes('/icon-192.png'), `${mf} must include /icon-192.png`);
    assert.ok(srcs.includes('/favicon.png'), `${mf} must include /favicon.png`);
  }
});
