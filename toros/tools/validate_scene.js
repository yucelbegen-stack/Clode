#!/usr/bin/env node
// Validate a scene JS file for common errors before rendering.
// Usage: node validate_scene.js <scene_file.js>
const fs = require('fs');
const file = process.argv[2];
if (!file) { console.error('Usage: node validate_scene.js <file>'); process.exit(1); }
const src = fs.readFileSync(file, 'utf8');
let errors = 0;
function err(msg) { console.error(`  ERROR: ${msg}`); errors++; }
function warn(msg) { console.warn(`  WARN: ${msg}`); }

console.log(`Validating: ${file}\n`);

// 1. No Math.random()
if (/Math\.random\s*\(/.test(src)) err('Math.random() detected - use hash() for deterministic rendering');

// 2. Canvas size constants
if (/(?:width|height)\s*=\s*(?!1080|1920)\d{3,4}/.test(src) && !/wheelSize|wheelR|blocksize/.test(src))
  warn('Non-standard canvas dimension found - should be 1080x1920');

// 3. render() function exists
if (!/(?:window\.)?render\s*=\s*function|function\s+render/.test(src) && !/scene\d+/.test(src))
  warn('No render() or sceneN() function found');

// 4. finish() call
const sceneFns = src.match(/function\s+scene\w+\s*\([^)]*\)\s*\{/g) || [];
for (const fn of sceneFns) {
  const name = fn.match(/function\s+(\w+)/)[1];
  const fnBody = extractFnBody(src, src.indexOf(fn));
  if (fnBody && !fnBody.includes('finish(')) warn(`${name}() missing finish() call at end`);
}

// 5. Timing gaps - check scene definitions
const sceneDefs = [...src.matchAll(/const\s+S(\d+)\s*=\s*\{\s*a:\s*([\d.]+)\s*,\s*b:\s*([\d.]+)\s*\}/g)];
if (sceneDefs.length > 1) {
  sceneDefs.sort((a, b) => +a[2] - +b[2]);
  for (let i = 1; i < sceneDefs.length; i++) {
    const prevEnd = +sceneDefs[i - 1][3];
    const curStart = +sceneDefs[i][2];
    if (Math.abs(prevEnd - curStart) > 0.01)
      err(`Timing gap between S${sceneDefs[i - 1][1]} (ends ${prevEnd}) and S${sceneDefs[i][1]} (starts ${curStart})`);
  }
}

// 6. drawCar() calls have required fields
const carCalls = [...src.matchAll(/drawCar\s*\(\s*\w+\s*,\s*\{([^}]+)\}/g)];
const required = ['kind', 'color', 'x', 'gy', 'ppm', 'dist', 'v'];
for (const call of carCalls) {
  const body = call[1];
  for (const field of required) {
    // Match both `field: value` and shorthand `field` (or `, field,` or `{ field,`)
    const hasExplicit = new RegExp(`\\b${field}\\s*:`).test(body);
    const hasShorthand = new RegExp(`[{,\\s]\\s*${field}\\s*[,}]`).test('{' + body + '}');
    if (!hasExplicit && !hasShorthand) err(`drawCar() missing required field: ${field}`);
  }
}

// 7. Font references
const badFonts = [...src.matchAll(/font.*?['"]([^'"]+)['"]/g)].filter(m =>
  /inter|Inter/.test(m[1]) && !/IBlack|IBlackI|IXB|IBold/.test(m[1])
);
if (badFonts.length) err(`Wrong font name - use IBlack/IBlackI/IXB/IBold, not: ${badFonts.map(m => m[1]).join(', ')}`);

// 8. ppm consistency per scene
for (const fn of sceneFns) {
  const name = fn.match(/function\s+(\w+)/)[1];
  const fnBody = extractFnBody(src, src.indexOf(fn));
  if (!fnBody) continue;
  const ppms = [...fnBody.matchAll(/ppm\s*[=:]\s*(\d+)/g)].map(m => +m[1]);
  const unique = [...new Set(ppms)];
  if (unique.length > 1) warn(`${name}() has multiple ppm values: ${unique.join(', ')} - should be consistent`);
}

console.log(`\n${errors ? `FAILED: ${errors} error(s)` : 'PASSED'}`);
process.exit(errors ? 1 : 0);

function extractFnBody(src, start) {
  let depth = 0, i = src.indexOf('{', start);
  if (i < 0) return null;
  const begin = i;
  for (; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(begin, i + 1); }
  }
  return null;
}
