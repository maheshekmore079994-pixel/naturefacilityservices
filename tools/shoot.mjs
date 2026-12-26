// Playwright inspection: node tools/shoot.mjs <url> <outPrefix> [--mobile] [--scrolls=0,900,1800] [--reduced] [--nowebgl] [--gpu]  (--gpu tries the real GPU via ANGLE D3D11 so frame timings mean something)
// Writes <outPrefix>-<scrollY>.png per stop and prints console errors, WebGL availability, page weight and a rough frame-time sample.
import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import path from 'node:path';

const args = process.argv.slice(2);
const url = args[0]; const outPrefix = args[1] || 'shots/shot';
const mobile = args.includes('--mobile');
const reduced = args.includes('--reduced');
const nowebgl = args.includes('--nowebgl');
const gpu = args.includes('--gpu');
const scrolls = (args.find((a) => a.startsWith('--scrolls=')) || '--scrolls=0,900,1800,2700').slice(10).split(',').map(Number);

const browser = await chromium.launch({
  channel: 'chrome', headless: true,
  args: [...(gpu ? ['--use-angle=d3d11', '--enable-gpu-rasterization', '--enable-zero-copy'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--ignore-gpu-blocklist', '--hide-scrollbars', ...(nowebgl ? ['--disable-webgl', '--disable-3d-apis'] : [])],
});
const ctx = await browser.newContext({
  viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
  deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile,
  reducedMotion: reduced ? 'reduce' : 'no-preference',
  userAgent: mobile ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' : undefined,
});
const page = await ctx.newPage();
const errors = []; let bytes = 0; const requests = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
page.on('requestfailed', (r) => errors.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`));
page.on('response', async (r) => { try { const h = r.headers()['content-length']; const n = h ? Number(h) : (await r.body()).length; bytes += n; requests.push([n, r.url()]); } catch {} });
const t0 = Date.now();
await page.goto(url, { waitUntil: 'load', timeout: 60000 });
const loadMs = Date.now() - t0;
await page.waitForTimeout(2500);
const info = await page.evaluate(() => {
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2') || c.getContext('webgl');
  const h = document.documentElement;
  return { webgl: !!gl, renderer: gl ? (gl.getExtension('WEBGL_debug_renderer_info') ? gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL) : 'n/a') : 'none', scrollHeight: h.scrollHeight, title: document.title, h1: document.querySelector('h1')?.textContent?.trim().slice(0, 80), overflowX: h.scrollWidth > h.clientWidth ? `HORIZONTAL OVERFLOW ${h.scrollWidth}>${h.clientWidth}` : 'ok' };
});
const sampleFrame = () => page.evaluate(() => new Promise((res) => { const t = []; let last = performance.now(); let n = 0; const step = (now) => { t.push(now - last); last = now; if (++n < 60) requestAnimationFrame(step); else res({ avg: +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(1), max: +Math.max(...t).toFixed(1) }); }; requestAnimationFrame(step); }));
const frame = await sampleFrame(); const frames = {};
await fs.mkdir(path.dirname(outPrefix), { recursive: true });
for (const y of scrolls) {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y);
  await page.waitForTimeout(1400);
  await page.screenshot({ path: `${outPrefix}-${y}.png` });
  frames[y] = await sampleFrame();
}
requests.sort((a, b) => b[0] - a[0]);
console.log(JSON.stringify({ url, mobile, reduced, nowebgl, gpu, loadMs, kb: Math.round(bytes / 1024), biggest: requests.slice(0, 5).map(([n, u]) => `${Math.round(n / 1024)}kb ${u.replace(/^https?:\/\/[^/]+/, '')}`), frameMs: frame, frameMsAtScroll: frames, ...info }, null, 1));
if (errors.length) console.log('ERRORS\n' + [...new Set(errors)].slice(0, 20).join('\n'));
await browser.close();
