/**
 * Generador de íconos PNG PWA, apple-touch-icon, OG cover y capturas móviles
 * sin dependencias nativas pesadas (usa únicamente zlib de Node.js).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const ICONS_DIR = path.join(PUBLIC_DIR, 'icons');

fs.mkdirSync(ICONS_DIR, { recursive: true });

// Utilidades de codificación PNG RGBA pura
function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const crcVal = crc32(Buffer.concat([typeBuf, data]));
  crcBuf.writeUInt32BE(crcVal, 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgbaBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter none
    rgbaBuffer.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function hexToRgba(hex, alpha = 255) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
    alpha,
  ];
}

function createCanvas(w, h, bgHex = '#2A2B22') {
  const buf = Buffer.alloc(w * h * 4);
  const [r, g, b, a] = hexToRgba(bgHex);
  for (let i = 0; i < w * h; i++) {
    buf[i * 4] = r;
    buf[i * 4 + 1] = g;
    buf[i * 4 + 2] = b;
    buf[i * 4 + 3] = a;
  }
  return { w, h, buf };
}

function blendPixel(canvas, x, y, rgba) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || iy < 0 || ix >= canvas.w || iy >= canvas.h) return;
  const idx = (iy * canvas.w + ix) * 4;
  const sa = rgba[3] / 255;
  const da = canvas.buf[idx + 3] / 255;
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return;
  canvas.buf[idx] = Math.round((rgba[0] * sa + canvas.buf[idx] * da * (1 - sa)) / outA);
  canvas.buf[idx + 1] = Math.round((rgba[1] * sa + canvas.buf[idx + 1] * da * (1 - sa)) / outA);
  canvas.buf[idx + 2] = Math.round((rgba[2] * sa + canvas.buf[idx + 2] * da * (1 - sa)) / outA);
  canvas.buf[idx + 3] = Math.round(outA * 255);
}

function fillRect(canvas, x, y, w, h, hex, alpha = 255) {
  const rgba = hexToRgba(hex, alpha);
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(canvas.w, Math.ceil(x + w));
  const y1 = Math.min(canvas.h, Math.ceil(y + h));
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      blendPixel(canvas, px, py, rgba);
    }
  }
}

function fillRoundRect(canvas, x, y, w, h, r, hex, alpha = 255) {
  const rgba = hexToRgba(hex, alpha);
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(canvas.w, Math.ceil(x + w));
  const y1 = Math.min(canvas.h, Math.ceil(y + h));
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      const dx = Math.max(x + r - px, 0, px - (x + w - r));
      const dy = Math.max(y + r - py, 0, py - (y + h - r));
      if (dx * dx + dy * dy <= r * r) {
        blendPixel(canvas, px, py, rgba);
      }
    }
  }
}

// Tipografía pixel-grid limpia para "ANTONIO" en íconos y capturas
const FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10001', '10001', '10001', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
};

function drawWord(canvas, text, cx, cy, pixelW, pixelH, hex, alpha = 255) {
  const chars = text.toUpperCase().split('');
  const charW = 5 * pixelW;
  const gap = pixelW * 1.4;
  const totalW = chars.length * charW + (chars.length - 1) * gap;
  const startX = cx - totalW / 2;
  const startY = cy - (7 * pixelH) / 2;

  chars.forEach((ch, idx) => {
    const grid = FONT_5X7[ch] || FONT_5X7[' '];
    const gx = startX + idx * (charW + gap);
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (grid[row][col] === '1') {
          fillRect(canvas, gx + col * pixelW, startY + row * pixelH, pixelW, pixelH, hex, alpha);
        }
      }
    }
  });
}

function generateBrandIcon(size, maskable = false) {
  const canvas = createCanvas(size, size, '#2A2B22');

  // Patrón sutil tono sobre tono del texto ANTONIO
  const pScale = Math.max(1, Math.floor(size / 96));
  for (let row = 0; row < 5; row++) {
    drawWord(
      canvas,
      'ANTONIO ANTONIO',
      size / 2 + (row % 2 === 0 ? 0 : size * 0.12),
      size * (0.1 + row * 0.2),
      pScale,
      pScale * 1.3,
      '#35362B',
      180
    );
  }

  // Marco interior sutil (solo si no es maskable)
  if (!maskable) {
    const pad = Math.round(size * 0.06);
    const border = Math.max(2, Math.round(size * 0.015));
    fillRoundRect(canvas, pad, pad, size - pad * 2, size - pad * 2, size * 0.14, '#4FA33A', 90);
    fillRoundRect(
      canvas,
      pad + border,
      pad + border,
      size - (pad + border) * 2,
      size - (pad + border) * 2,
      size * 0.13,
      '#2A2B22',
      255
    );
  }

  // Zona segura para maskable (80% central)
  const scaleFactor = maskable ? 0.72 : 0.86;
  const unit = (size * scaleFactor) / 56;
  drawWord(canvas, 'ANTONIO', size / 2, size * 0.44, unit * 1.15, unit * 2.1, '#D9DAD0', 255);

  // Cinta verde inferior "PIDE NOMAS"
  const badgeW = size * (maskable ? 0.56 : 0.68);
  const badgeH = size * (maskable ? 0.11 : 0.13);
  fillRoundRect(
    canvas,
    size / 2 - badgeW / 2,
    size * 0.64,
    badgeW,
    badgeH,
    badgeH * 0.25,
    '#4FA33A',
    255
  );
  const subUnit = badgeH * 0.085;
  drawWord(canvas, 'LOMOS & COSTILLAS', size / 2, size * 0.64 + badgeH / 2, subUnit * 0.68, subUnit, '#FFFFFF', 255);

  return encodePNG(size, size, canvas.buf);
}

function generateOgCover() {
  const w = 1200;
  const h = 630;
  const canvas = createCanvas(w, h, '#2A2B22');

  for (let row = 0; row < 6; row++) {
    drawWord(canvas, 'ANTONIO ANTONIO ANTONIO', w / 2, 70 + row * 105, 5, 7, '#34352A', 190);
  }

  fillRoundRect(canvas, 60, 60, w - 120, h - 120, 32, '#4FA33A', 80);
  fillRoundRect(canvas, 64, 64, w - 128, h - 128, 30, '#2A2B22', 255);

  drawWord(canvas, 'ANTONIO', w / 2, 240, 18, 28, '#D9DAD0', 255);
  fillRoundRect(canvas, w / 2 - 260, 385, 520, 68, 16, '#4FA33A', 255);
  drawWord(canvas, 'LOMOS & COSTILLAS', w / 2, 419, 4.5, 5.5, '#FFFFFF', 255);
  drawWord(canvas, 'CARTA DIGITAL HUANCAYO', w / 2, 505, 3, 4, '#ABADA9', 230);

  return encodePNG(w, h, canvas.buf);
}

function generateMobileScreenshot(variant = 1) {
  const w = 540;
  const h = 960;
  const canvas = createCanvas(w, h, variant === 1 ? '#D9DAD0' : '#2A2B22');

  if (variant === 1) {
    // Cabecera verde oliva
    fillRect(canvas, 0, 0, w, 120, '#2A2B22');
    drawWord(canvas, 'ANTONIO', 140, 60, 4, 6, '#D9DAD0');
    fillRoundRect(canvas, 340, 40, 160, 40, 12, '#4FA33A');
    drawWord(canvas, 'PIDE NOMAS', 420, 60, 2, 2.8, '#FFFFFF');

    // Tarjetas simuladas de carta
    const colors = ['#EE3C8C', '#3BB8E0', '#8E3FA0', '#4FA33A'];
    for (let i = 0; i < 4; i++) {
      const y = 160 + i * 175;
      fillRoundRect(canvas, 28, y, w - 56, 150, 20, '#FFFFFF');
      fillRoundRect(canvas, 44, y + 20, 110, 110, 14, '#2A2B22');
      fillRoundRect(canvas, 174, y + 24, 160, 26, 6, colors[i]);
      fillRoundRect(canvas, 174, y + 66, 280, 16, 4, '#ABADA9');
      fillRoundRect(canvas, 174, y + 92, 220, 16, 4, '#ABADA9');
    }
    // Barra inferior
    fillRect(canvas, 0, h - 88, w, 88, '#2A2B22');
  } else {
    for (let row = 0; row < 8; row++) {
      drawWord(canvas, 'ANTONIO ANTONIO', w / 2, 70 + row * 120, 4, 5, '#34352A', 180);
    }
    drawWord(canvas, 'ANTONIO', w / 2, 410, 11, 18, '#D9DAD0');
    fillRoundRect(canvas, w / 2 - 170, 520, 340, 56, 14, '#4FA33A');
    drawWord(canvas, 'LOMOS & COSTILLAS', w / 2, 548, 3, 4, '#FFFFFF');
  }
  return encodePNG(w, h, canvas.buf);
}

const sizes = [48, 72, 96, 144, 192, 512];
for (const s of sizes) {
  fs.writeFileSync(path.join(ICONS_DIR, `pwa-${s}x${s}.png`), generateBrandIcon(s, false));
}
fs.writeFileSync(path.join(ICONS_DIR, 'pwa-maskable-192x192.png'), generateBrandIcon(192, true));
fs.writeFileSync(path.join(ICONS_DIR, 'pwa-maskable-512x512.png'), generateBrandIcon(512, true));
fs.writeFileSync(path.join(PUBLIC_DIR, 'apple-touch-icon.png'), generateBrandIcon(180, false));
fs.writeFileSync(path.join(PUBLIC_DIR, 'favicon-32x32.png'), generateBrandIcon(32, false));
fs.writeFileSync(path.join(PUBLIC_DIR, 'og-cover.png'), generateOgCover());
fs.writeFileSync(path.join(ICONS_DIR, 'screenshot-carta.png'), generateMobileScreenshot(1));
fs.writeFileSync(path.join(ICONS_DIR, 'screenshot-portada.png'), generateMobileScreenshot(2));

console.log('Íconos PWA y recursos gráficos generados correctamente.');
