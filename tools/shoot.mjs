// Take the game's screenshots in headless Chrome over the DevTools protocol: for each entry of
// shots.json, open game/index.html?shot=<scene>, wait for the scene to say it is painted
// (window.__shotReady), and save a JPEG of the viewport (quality lowered until it fits 256 KiB).
//
//   node tools/shoot.mjs [--base http://localhost:8093] [--out screenshots] [--only name] [--size 1280x800]

import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const base = opt('--base', 'http://localhost:8093');
const outDir = opt('--out', 'screenshots');
const only = opt('--only', null);
const [width, height] = opt('--size', '1280x800').split('x').map(Number);
const chrome = opt('--chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const shots = JSON.parse(readFileSync(opt('--shots', 'shots.json'), 'utf8')).filter((s) => !only || s.name.startsWith(only));
const MAX_BYTES = 250 * 1024;

const profile = mkdtempSync(join(tmpdir(), 'bellshift-shoot-'));
const proc = spawn(chrome, [
  '--headless=new',
  // Port 0: Chrome picks a free port itself (a fixed or random one can fall in a range Windows
  // reserves) and writes it to DevToolsActivePort in the profile.
  '--remote-debugging-port=0',
  `--user-data-dir=${profile}`,
  `--window-size=${width},${height}`,
  '--hide-scrollbars',
  '--mute-audio',
  '--no-first-run',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function targetSocket() {
  for (let i = 0; i < 160; i += 1) {
    try {
      const port = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim();
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // Chrome is still starting.
    }
    await sleep(250);
  }
  throw new Error('Chrome did not open a page target');
}

function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const waiting = new Map();
  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && waiting.has(msg.id)) {
      const { resolve, reject } = waiting.get(msg.id);
      waiting.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  });
  const ready = new Promise((resolve) => ws.addEventListener('open', resolve));
  return {
    ready,
    send(method, params = {}) {
      id += 1;
      ws.send(JSON.stringify({ id, method, params }));
      return new Promise((resolve, reject) => waiting.set(id, { resolve, reject }));
    },
    close() {
      ws.close();
    },
  };
}

try {
  const cdp = connect(await targetSocket());
  await cdp.ready;
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  mkdirSync(outDir, { recursive: true });
  for (const shot of shots) {
    await cdp.send('Page.navigate', { url: `${base}/${shot.query}` });
    let ready = false;
    for (let i = 0; i < 120 && !ready; i += 1) {
      await sleep(250);
      const r = await cdp.send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
      ready = r.result.value === true;
    }
    if (!ready) throw new Error(`${shot.name}: the scene never said it was ready`);
    let quality = 90;
    let bytes;
    for (;;) {
      const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality, clip: { x: 0, y: 0, width, height, scale: 1 } });
      bytes = Buffer.from(r.data, 'base64');
      if (bytes.length <= MAX_BYTES || quality <= 40) break;
      quality -= 4;
    }
    writeFileSync(join(outDir, shot.name), bytes);
    console.log(`${shot.name}: ${bytes.length} bytes at quality ${quality}`);
  }
  cdp.close();
} finally {
  proc.kill();
}
