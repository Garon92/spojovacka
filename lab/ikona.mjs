// node lab/ikona.mjs   – prints the icon of the app into public/ (needs the dev server and ImageMagick)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const url = process.env.LAB ?? 'http://localhost:4794/spojovacka/lab/ikona.html';
const b = process.env.WS ? await chromium.connect(readFileSync(process.env.WS, 'utf8').trim()) : await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
const dir = mkdtempSync(join(tmpdir(), 'spojovacka-ikona-'));
for (const [id, query] of [['ikona', '?stoj'], ['maska', '?stoj&maska']]) {
  await p.goto(url + query);
  await p.waitForFunction(() => window.shot, null, { timeout: 60000 });
  writeFileSync(join(dir, `${id}.png`), Buffer.from((await p.evaluate(() => window.shot(0.1))).split(',')[1], 'base64'));
}
await ctx.close();
await b.close();
const save = (from, size, to, round, look = []) =>
  execFileSync('magick', [
    join(dir, `${from}.png`),
    ...(round ? ['(', '-size', '1024x1024', 'xc:none', '-fill', 'white', '-draw', 'roundrectangle 0,0 1023,1023 232,232', ')', '-compose', 'DstIn', '-composite'] : []),
    '-filter', 'Lanczos', '-resize', `${size}x${size}`, ...look, '-strip', to,
  ]);
const small = ['+dither', '-colors', '220', '-define', 'png:compression-level=9', '-define', 'png:compression-filter=5'];
save('ikona', 192, 'public/pwa-192.png', true, small);
save('ikona', 512, 'public/pwa-512.png', true, small);
save('maska', 512, 'public/pwa-maskable-512.png', false, small);
save('ikona', 180, 'public/apple-touch-icon.png', false, small);
rmSync(dir, { recursive: true });
