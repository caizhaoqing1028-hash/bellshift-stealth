// Rebuilds what the judge sees of the entry (dossier-view/v1): the contact sheet of the screenshots
// (cover fitted in 768 x 480, the others in a row of cells under it) and the source outline, cut to
// the entry's 1,536-token budget. The outline comes from the kit's own viewText; the sheet is drawn
// in headless Chrome with the same geometry (the server uses sharp, so pixels differ slightly).
//
//   node tools/judge-view.mjs --kit <unpacked kit dir> --dossier out/dossier.json --out <dir>

import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const kit = resolve(opt('--kit', '.'));
const dossierPath = resolve(opt('--dossier', 'out/dossier.json'));
const outDir = resolve(opt('--out', 'judge-view'));
const chrome = opt('--chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe');
mkdirSync(outDir, { recursive: true });

// The kit's CLI bundles the judge view's own code; expose the parts we need from a copy of it.
// The image library (sharp) needs a native build this machine may not have; the outline does not use
// it, so the copy skips loading it for the judge-view module.
const cli = readFileSync(join(kit, 'cli/makefun.mjs'), 'utf8').replace(
  '"server/judging/dossier-view.ts"() {\n    "use strict";\n    init_dist2();',
  '"server/judging/dossier-view.ts"() {\n    "use strict";',
);
const copy = join(outDir, 'makefun-view.mjs');
writeFileSync(copy, `${cli}\nexport { viewText as __viewText, parseDossier as __parseDossier, judgeImageTokens as __imageTokens, sheetCell as __sheetCell, init_dossier_view as __init };\n`);
const view = await import(pathToFileURL(copy).href);
view.__init();

const dossier = view.__parseDossier(new Uint8Array(readFileSync(dossierPath)));
const images = dossier.images;
const coverBox = { width: 768, height: 480 };
const fit = (w, h, box) => {
  const k = Math.min(1, box.width / w, box.height / h);
  return { width: Math.round(w * k), height: Math.round(h * k) };
};
const dims = images.map((img) => {
  const buf = Buffer.from(img.base64, 'base64');
  if (buf[0] === 0x89) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  let i = 2;
  while (i < buf.length) {
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  throw new Error('cannot read image size');
});
const cover = fit(dims[dossier.cover].w, dims[dossier.cover].h, coverBox);
const rest = images.map((_, i) => i).filter((i) => i !== dossier.cover);
const cell = view.__sheetCell(rest.length);
const fitted = rest.map((i) => fit(dims[i].w, dims[i].h, cell));
const rows = Math.ceil(rest.length / cell.columns);
const sheet = { width: 768, height: cover.height + rows * (cell.height + 4) };
const imageTokens = view.__imageTokens('superbot', sheet);
const budget = (1536 - imageTokens) * 3;
const text = view.__viewText(dossier.text, budget, images.length, false);
writeFileSync(join(outDir, 'outline.txt'), text.text);
console.log(`sheet ${sheet.width} x ${sheet.height}, image tokens ${imageTokens}, text budget ${budget} bytes, ${text.decls} declaration lines`);

// Draw the sheet in Chrome.
const page = join(outDir, 'sheet.html');
const parts = [];
parts.push({ src: `data:${images[dossier.cover].media_type};base64,${images[dossier.cover].base64}`, x: 0, y: 0, ...cover });
rest.forEach((i, n) => {
  const row = Math.floor(n / cell.columns);
  const col = n % cell.columns;
  const inRow = Math.min(cell.columns, rest.length - row * cell.columns);
  const rowWidth = inRow * cell.width + (inRow - 1) * 4;
  const left = Math.floor((768 - rowWidth) / 2) + col * (cell.width + 4) + Math.floor((cell.width - fitted[n].width) / 2);
  const top = cover.height + 4 + row * (cell.height + 4) + Math.floor((cell.height - fitted[n].height) / 2);
  parts.push({ src: `data:${images[i].media_type};base64,${images[i].base64}`, x: left, y: top, ...fitted[n] });
});
writeFileSync(page, `<!doctype html><body style="margin:0;background:#000"><canvas id="c" width="${sheet.width}" height="${sheet.height}"></canvas><script>
const parts = ${JSON.stringify(parts)};
const ctx = document.getElementById('c').getContext('2d');
ctx.fillStyle = '#000'; ctx.fillRect(0, 0, ${sheet.width}, ${sheet.height});
ctx.imageSmoothingQuality = 'high';
Promise.all(parts.map((p) => new Promise((ok) => { const im = new Image(); im.onload = () => { ctx.drawImage(im, p.x, p.y, p.width, p.height); ok(); }; im.src = p.src; })))
  .then(() => { window.__sheet = document.getElementById('c').toDataURL('image/jpeg', 0.82); });
</script></body>`);

const profile = mkdtempSync(join(tmpdir(), 'bellshift-view-'));
// Port 0: Chrome picks a free port (a random one can fall in a range Windows reserves) and writes
// it to DevToolsActivePort in the profile.
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--allow-file-access-from-files', pathToFileURL(page).href], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  let ws = null;
  for (let i = 0; i < 160 && !ws; i += 1) {
    await sleep(250);
    try {
      const port = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim();
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const target = list.find((t) => t.type === 'page' && t.url.startsWith('file:'));
      if (target) ws = new WebSocket(target.webSocketDebuggerUrl);
    } catch {
      // still starting
    }
  }
  if (!ws) throw new Error('Chrome did not open the contact sheet page');
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const ask = (expression) => new Promise((resolveAsk) => {
    id += 1;
    const mine = id;
    const onMsg = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id === mine) {
        ws.removeEventListener('message', onMsg);
        resolveAsk(msg.result?.result?.value);
      }
    };
    ws.addEventListener('message', onMsg);
    ws.send(JSON.stringify({ id: mine, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }));
  });
  let data = null;
  for (let i = 0; i < 80 && !data; i += 1) {
    await sleep(150);
    data = await ask('window.__sheet || null');
  }
  writeFileSync(join(outDir, 'judge-view.jpg'), Buffer.from(data.split(',')[1], 'base64'));
  console.log(`wrote ${join(outDir, 'judge-view.jpg')} and outline.txt`);
  ws.close();
} finally {
  proc.kill();
}
