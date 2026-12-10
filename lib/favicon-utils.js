const { PNG } = require('pngjs');

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * Downsample or resize a PNG using premultiplied-alpha area averaging (box filter)
 * so logos with transparency and sharp white-on-black contrast stay crisp at
 * 16x16, 32x32, 48x48, 180x180, 192x192, and 512x512 without halo artifacts.
 *
 * @param {PNG} sourcePng
 * @param {number} targetSize - Square output dimension in pixels
 * @param {{ background?: [number, number, number] | null, paddingRatio?: number }} [options]
 * @returns {PNG}
 */
function resizeSquarePng(sourcePng, targetSize, options = {}) {
  const size = Math.round(Number(targetSize));
  if (!Number.isInteger(size) || size <= 0) {
    throw new Error(`Invalid targetSize: ${targetSize}`);
  }
  const { background = null, paddingRatio = 0 } = options;
  if (paddingRatio < 0 || paddingRatio >= 0.45) {
    throw new Error(`Invalid paddingRatio: ${paddingRatio}`);
  }

  const out = new PNG({ width: size, height: size, colorType: background ? 2 : 6 });
  const pad = Math.round(size * paddingRatio);
  const innerSize = Math.max(1, size - pad * 2);

  // Fill background first if opaque canvas requested (e.g., Apple Touch Icon)
  if (background) {
    const [br, bg, bb] = background;
    for (let i = 0; i < out.data.length; i += 4) {
      out.data[i] = br;
      out.data[i + 1] = bg;
      out.data[i + 2] = bb;
      out.data[i + 3] = 255;
    }
  } else {
    out.data.fill(0);
  }

  const srcW = sourcePng.width;
  const srcH = sourcePng.height;
  const scaleX = srcW / innerSize;
  const scaleY = srcH / innerSize;

  for (let dy = 0; dy < innerSize; dy++) {
    const sy0 = dy * scaleY;
    const sy1 = (dy + 1) * scaleY;
    const yStart = Math.floor(sy0);
    const yEnd = Math.min(srcH - 1, Math.ceil(sy1) - 1);

    for (let dx = 0; dx < innerSize; dx++) {
      const sx0 = dx * scaleX;
      const sx1 = (dx + 1) * scaleX;
      const xStart = Math.floor(sx0);
      const xEnd = Math.min(srcW - 1, Math.ceil(sx1) - 1);

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumA = 0;
      let totalWeight = 0;

      for (let sy = yStart; sy <= yEnd; sy++) {
        const wy = Math.min(sy + 1, sy1) - Math.max(sy, sy0);
        if (wy <= 0) continue;

        for (let sx = xStart; sx <= xEnd; sx++) {
          const wx = Math.min(sx + 1, sx1) - Math.max(sx, sx0);
          if (wx <= 0) continue;

          const w = wx * wy;
          const idx = (srcW * sy + sx) << 2;
          const a = sourcePng.data[idx + 3] / 255;
          sumR += sourcePng.data[idx] * a * w;
          sumG += sourcePng.data[idx + 1] * a * w;
          sumB += sourcePng.data[idx + 2] * a * w;
          sumA += a * w;
          totalWeight += w;
        }
      }

      const outIdx = (size * (dy + pad) + (dx + pad)) << 2;
      const avgA = totalWeight > 0 ? sumA / totalWeight : 0;

      if (background) {
        const [br, bg, bb] = background;
        const fgR = sumA > 0 ? sumR / sumA : 0;
        const fgG = sumA > 0 ? sumG / sumA : 0;
        const fgB = sumA > 0 ? sumB / sumA : 0;
        out.data[outIdx] = Math.round(fgR * avgA + br * (1 - avgA));
        out.data[outIdx + 1] = Math.round(fgG * avgA + bg * (1 - avgA));
        out.data[outIdx + 2] = Math.round(fgB * avgA + bb * (1 - avgA));
        out.data[outIdx + 3] = 255;
      } else if (sumA > 0) {
        out.data[outIdx] = Math.round(sumR / sumA);
        out.data[outIdx + 1] = Math.round(sumG / sumA);
        out.data[outIdx + 2] = Math.round(sumB / sumA);
        out.data[outIdx + 3] = Math.round(Math.min(1, Math.max(0, avgA)) * 255);
      }
    }
  }

  return out;
}

/**
 * Encode one or more square PNG buffers into a standard multi-resolution ICO binary.
 * Uses the official ICO container format with embedded PNG frames (supported by all
 * modern browsers, Windows, macOS, and Googlebot/Googlebot-Image).
 *
 * @param {Array<{ size: number, buffer: Buffer }>} entries
 * @returns {Buffer}
 */
function buildIcoFromPngBuffers(entries) {
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error('At least one PNG entry is required to build favicon.ico');
  }

  const headerSize = 6;
  const dirEntrySize = 16;
  const count = entries.length;
  let offset = headerSize + dirEntrySize * count;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);     // Reserved (must be 0)
  header.writeUInt16LE(1, 2);     // Image type: 1 = ICO
  header.writeUInt16LE(count, 4); // Number of images

  const dirBuffers = [];
  const dataBuffers = [];

  for (const entry of entries) {
    if (!Buffer.isBuffer(entry.buffer) || entry.buffer.length === 0) {
      throw new Error('Each ICO entry must include a non-empty PNG Buffer');
    }
    const dim = entry.size >= 256 ? 0 : entry.size;
    const dir = Buffer.alloc(dirEntrySize);
    dir.writeUInt8(dim, 0);                 // Width (0 represents 256)
    dir.writeUInt8(dim, 1);                 // Height (0 represents 256)
    dir.writeUInt8(0, 2);                   // Color palette count (0 = no palette)
    dir.writeUInt8(0, 3);                   // Reserved
    dir.writeUInt16LE(1, 4);                // Color planes
    dir.writeUInt16LE(32, 6);               // Bits per pixel
    dir.writeUInt32LE(entry.buffer.length, 8);  // Byte size of image data
    dir.writeUInt32LE(offset, 12);          // Offset from start of file

    dirBuffers.push(dir);
    dataBuffers.push(entry.buffer);
    offset += entry.buffer.length;
  }

  return Buffer.concat([header, ...dirBuffers, ...dataBuffers]);
}

/**
 * Parse and validate a PNG buffer, returning its dimensions.
 * @param {Buffer} buf
 * @returns {{ valid: boolean, width: number, height: number, isSquare: boolean }}
 */
function inspectPngBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 24) {
    return { valid: false, width: 0, height: 0, isSquare: false };
  }
  if (!buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return { valid: false, width: 0, height: 0, isSquare: false };
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return {
    valid: width > 0 && height > 0,
    width,
    height,
    isSquare: width > 0 && width === height
  };
}

/**
 * Parse and validate an ICO container buffer and its embedded image entries.
 * @param {Buffer} buf
 * @returns {{ valid: boolean, count: number, sizes: number[] }}
 */
function inspectIcoBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 22) {
    return { valid: false, count: 0, sizes: [] };
  }
  const reserved = buf.readUInt16LE(0);
  const type = buf.readUInt16LE(2);
  const count = buf.readUInt16LE(4);
  if (reserved !== 0 || type !== 1 || count < 1) {
    return { valid: false, count: 0, sizes: [] };
  }
  if (buf.length < 6 + count * 16) {
    return { valid: false, count: 0, sizes: [] };
  }

  const sizes = [];
  for (let i = 0; i < count; i++) {
    const base = 6 + i * 16;
    const w = buf.readUInt8(base) || 256;
    const h = buf.readUInt8(base + 1) || 256;
    const bytesInRes = buf.readUInt32LE(base + 8);
    const imgOffset = buf.readUInt32LE(base + 12);
    if (w !== h || bytesInRes <= 0 || imgOffset + bytesInRes > buf.length) {
      return { valid: false, count, sizes };
    }
    sizes.push(w);
  }
  return { valid: true, count, sizes };
}

/**
 * Generate the complete set of favicon & touch icon binary buffers from a source PNG buffer.
 * @param {Buffer} sourcePngBuffer
 */
function generateFaviconSuite(sourcePngBuffer) {
  const sourcePng = PNG.sync.read(sourcePngBuffer);

  const png16 = PNG.sync.write(resizeSquarePng(sourcePng, 16), { colorType: 6 });
  const png32 = PNG.sync.write(resizeSquarePng(sourcePng, 32), { colorType: 6 });
  const png48 = PNG.sync.write(resizeSquarePng(sourcePng, 48), { colorType: 6 });
  const png192 = PNG.sync.write(resizeSquarePng(sourcePng, 192), { colorType: 6 });
  const png512 = PNG.sync.write(resizeSquarePng(sourcePng, 512), { colorType: 6 });

  // iOS strips transparency on apple-touch-icon; composite cleanly onto brand dark canvas (#080607)
  // with subtle breathing room so the circular logo fits iOS's squircle mask without clipping.
  const appleTouch180 = PNG.sync.write(
    resizeSquarePng(sourcePng, 180, { background: [8, 6, 7], paddingRatio: 0.04 }),
    { colorType: 2 }
  );

  // Multi-resolution ICO containing 16x16, 32x32, and 48x48 (Google preferred 48x48 included)
  const faviconIco = buildIcoFromPngBuffers([
    { size: 16, buffer: png16 },
    { size: 32, buffer: png32 },
    { size: 48, buffer: png48 }
  ]);

  return {
    'favicon.ico': faviconIco,
    'favicon.png': png512,
    'favicon-48x48.png': png48,
    'favicon-32x32.png': png32,
    'favicon-16x16.png': png16,
    'apple-touch-icon.png': appleTouch180,
    'icon-192.png': png192
  };
}

module.exports = {
  resizeSquarePng,
  buildIcoFromPngBuffers,
  inspectPngBuffer,
  inspectIcoBuffer,
  generateFaviconSuite
};
