// node lab/icons.mjs   – photographs lab/icons.html and lab/textures.html (needs the dev server) into src/ui/*.webp
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const url = process.env.LAB ?? 'http://localhost:4794/spojovacka/lab/icons.html';
const b = process.env.WS ? await chromium.connect(readFileSync(process.env.WS, 'utf8').trim()) : await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext();
const dir = mkdtempSync(join(tmpdir(), 'spojovacka-ikony-'));
const print = async (set, cell) => {
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log(m.text()));
  p.on('pageerror', (e) => console.log(String(e)));
  await p.goto(`${url}?cell=${cell}&set=${set}`);
  await p.waitForFunction(() => document.title === 'ready', null, { timeout: 100000 });
  const data = await p.evaluate(() => document.querySelector('#sheet').toDataURL('image/png'));
  const png = join(dir, `${set}.png`);
  writeFileSync(png, Buffer.from(data.split(',')[1], 'base64'));
  await p.close();
  return png;
};
const tiles = async () => {
  const p = await ctx.newPage();
  await p.goto(url.replace('icons.html', 'textures.html'));
  await p.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 });
  const [data, list] = await p.evaluate(() => [document.querySelector('#sheet').toDataURL('image/png'), JSON.parse(document.body.dataset.list)]);
  const png = join(dir, 'latky.png');
  writeFileSync(png, Buffer.from(data.split(',')[1], 'base64'));
  await p.close();
  for (const [name, x, px] of list) execFileSync('cwebp', ['-quiet', '-q', '62', '-m', '6', '-crop', String(x), '0', String(px), String(px), png, '-o', `src/ui/latka-${name}.webp`]);
};
const [icons, large] = await Promise.all([print('ikony', 128), print('velke', 440), tiles()]);
execFileSync('cwebp', ['-quiet', '-q', '82', '-alpha_q', '88', '-m', '6', icons, '-o', 'src/ui/ikony.webp']);
['babicka', 'jezdec'].forEach((name, i) => execFileSync('cwebp', ['-quiet', '-q', '86', '-alpha_q', '92', '-m', '6', '-crop', String(i * 440), '0', '440', '440', large, '-o', `src/ui/${name}.webp`]));
if (process.env.KEEP) for (const [n, f] of [['ikony', icons], ['velke', large]]) writeFileSync(`${process.env.KEEP}-${n}.png`, readFileSync(f));
await ctx.close();
await b.close();
rmSync(dir, { recursive: true });
