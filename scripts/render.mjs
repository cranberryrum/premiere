#!/usr/bin/env node
/*
 * Render a Premiere film to video, one exact frame at a time.
 *
 *   node render.mjs film.html                      -> film.mp4 (1080p60 H.264)
 *   node render.mjs film.html -o launch.mov --codec hevc
 *   node render.mjs film.html --scale 2            -> 3840x2160
 *   node render.mjs film.html --still 4.2          -> film@4.2s.png
 *   node render.mjs film.html --sheet              -> film-sheet.png (contact sheet, 4 fps)
 *
 * Options
 *   -o, --out <file>     output path (default: next to the html)
 *   --fps <n>            frames per second (default 60)
 *   --scale <n>          device pixel ratio: 1 = 1920x1080, 2 = 4K (default 1)
 *   --codec <c>          h264 (default) | hevc | prores
 *   --from <s> --to <s>  render a slice
 *   --still <s>          write a single PNG at time s
 *   --sheet              write a contact sheet instead of a video
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { resolve, dirname, basename, extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

const argv = process.argv.slice(2);
const opt = (name, alias, def) => {
  const i = argv.findIndex(a => a === `--${name}` || (alias && a === `-${alias}`));
  if (i < 0) return def;
  const v = argv[i + 1];
  argv.splice(i, 2);
  return v;
};
const flag = name => {
  const i = argv.indexOf(`--${name}`);
  if (i < 0) return false;
  argv.splice(i, 1);
  return true;
};

const fps = +opt('fps', null, 60);
const scale = +opt('scale', null, 1);
const codec = opt('codec', null, 'h264');
const from = opt('from', null);
const to = opt('to', null);
const still = opt('still', null);
const sheet = flag('sheet');
let out = opt('out', 'o');
const input = argv[0];
if (!input) {
  console.error('usage: node render.mjs <film.html> [-o out.mp4] [--codec h264|hevc|prores] [--scale 2] [--still t] [--sheet]');
  process.exit(1);
}
const html = resolve(input);
const stem = join(dirname(html), basename(html, extname(html)));

const browser = await chromium.launch({ args: ['--font-render-hinting=none', '--disable-lcd-text', '--force-color-profile=srgb'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: scale });
page.on('pageerror', e => { console.error('page error:', e.message); });
page.on('console', m => { if (m.type() === 'error') console.error('console:', m.text()); });
await page.goto(pathToFileURL(html).href + '?render');
await page.waitForFunction(() => window.__premiere, null, { timeout: 15000 });
await page.evaluate(() => window.__premiere.ready);
const meta = await page.evaluate(() => ({ duration: window.__premiere.duration, width: window.__premiere.width, height: window.__premiere.height }));
if (meta.width !== 1920 || meta.height !== 1080) await page.setViewportSize({ width: meta.width, height: meta.height });

const shoot = async t => {
  await page.evaluate(t => window.__premiere.seek(t), t);
  return page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide' });
};

if (still != null) {
  out = out || `${stem}@${still}s.png`;
  writeFileSync(out, await shoot(+still));
  console.log(out);
  await browser.close();
  process.exit(0);
}

const t0 = from != null ? +from : 0;
const t1 = to != null ? +to : meta.duration;

if (sheet) {
  // 4 frames a second, tiled 6 across, for reviewing timing at a glance.
  const dir = mkdtempSync(join(tmpdir(), 'premiere-'));
  const step = 0.25;
  let n = 0;
  for (let t = t0; t <= t1 + 1e-6; t += step) writeFileSync(join(dir, `f${String(n++).padStart(4, '0')}.png`), await shoot(t));
  await browser.close();
  out = out || `${stem}-sheet.png`;
  const rows = Math.ceil(n / 6);
  await run('ffmpeg', ['-y', '-v', 'error', '-i', join(dir, 'f%04d.png'), '-vf', `scale=480:-1,drawtext=text='%{eif\\:n*${step}+${t0}\\:d\\:2}s':x=8:y=8:fontsize=16:fontcolor=0x888888,tile=6x${rows}:padding=4:color=white`, '-frames:v', '1', out]).catch(async () => {
    await run('ffmpeg', ['-y', '-v', 'error', '-i', join(dir, 'f%04d.png'), '-vf', `scale=480:-1,tile=6x${rows}:padding=4:color=white`, '-frames:v', '1', out]);
  });
  rmSync(dir, { recursive: true, force: true });
  console.log(out);
  process.exit(0);
}

const ext = codec === 'h264' ? '.mp4' : '.mov';
out = out || stem + ext;
const enc = {
  h264: ['-c:v', 'libx264', '-preset', 'slow', '-crf', '12', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-x264-params', 'colorprim=bt709:transfer=bt709:colormatrix=bt709'],
  hevc: ['-c:v', 'libx265', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', '-tag:v', 'hvc1', '-x265-params', 'log-level=error:colorprim=bt709:transfer=bt709:colormatrix=bt709'],
  prores: ['-c:v', 'prores_ks', '-profile:v', '3', '-pix_fmt', 'yuv422p10le', '-vendor', 'apl0'],
}[codec];
if (!enc) { console.error('codec must be h264, hevc or prores'); process.exit(1); }

const ff = spawn('ffmpeg', [
  '-y', '-v', 'error',
  '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
  // Tag and convert as BT.709 so the #F5F5F5 canvas survives the trip.
  '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int',
  ...enc,
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
  out,
], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg exited ' + c)))));

const total = Math.round((t1 - t0) * fps) + 1;
const started = Date.now();
for (let i = 0; i < total; i++) {
  const buf = await shoot(t0 + i / fps);
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if (i % fps === 0 || i === total - 1) {
    const pct = Math.round(((i + 1) / total) * 100);
    process.stdout.write(`\rframe ${i + 1}/${total}  ${pct}%  ${((Date.now() - started) / 1000).toFixed(0)}s`);
  }
}
ff.stdin.end();
await done;
await browser.close();
process.stdout.write('\n');
console.log(out);

function run(cmd, args) {
  return new Promise((res, rej) => {
    const p = spawn(cmd, args, { stdio: 'inherit' });
    p.on('close', c => (c === 0 ? res() : rej(new Error(cmd + ' exited ' + c))));
  });
}
