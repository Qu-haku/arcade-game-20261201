import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const chrome = process.argv[2];
if (!chrome) throw new Error('Pass the path to a local Chrome executable.');
const profile = mkdtempSync(fileURLToPath(new URL('.chrome-capture-', root)));
const browser = spawn(chrome, [
  '--headless', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-networking',
  '--disable-extensions', '--disable-sync', '--no-first-run', '--no-default-browser-check',
  '--allow-file-access-from-files', '--remote-debugging-pipe', '--hide-scrollbars',
  '--user-data-dir=' + profile, 'about:blank'
], { stdio: ['ignore', 'ignore', 'inherit', 'pipe', 'pipe'] });
const commands = browser.stdio[3];
const responses = browser.stdio[4];
const pending = new Map();
let sequence = 0;
let buffered = '';

function fail(error) {
  for (const { reject } of pending.values()) reject(error);
  pending.clear();
}
for (const stream of [commands, responses, browser]) stream.on('error', fail);
browser.once('exit', (code, signal) => fail(new Error('Chrome exited (' + (signal ?? code) + ')')));
responses.setEncoding('utf8');
responses.on('data', data => {
  buffered += data;
  let index = buffered.indexOf('\0');
  while (index >= 0) {
    const payload = JSON.parse(buffered.slice(0, index));
    buffered = buffered.slice(index + 1);
    const handler = pending.get(payload.id);
    if (handler) {
      pending.delete(payload.id);
      if (payload.error) handler.reject(new Error(payload.error.message));
      else handler.resolve(payload.result);
    }
    index = buffered.indexOf('\0');
  }
});
function call(method, params = {}, sessionId) {
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(new Error('Chrome did not answer ' + method));
    }, 12000);
    pending.set(id, {
      resolve: value => { clearTimeout(timeout); resolve(value); },
      reject: error => { clearTimeout(timeout); reject(error); }
    });
    commands.write(JSON.stringify({ id, method, params, sessionId }) + '\0');
  });
}
try {
  const shots = JSON.parse(readFileSync(new URL('shots.json', root), 'utf8'));
  const { targetId } = await call('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params) => call(method, params, sessionId);
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  for (const { query, name } of shots) {
    const url = new URL('game/index.html' + query, root).href;
    const nav = await send('Page.navigate', { url });
    if (nav.errorText) throw new Error(nav.errorText);
    let ready;
    for (let attempt = 0; attempt < 60 && !ready; attempt++) {
      try {
        const { result } = await send('Runtime.evaluate', {
          expression: `location.href === ${JSON.stringify(url)} && document.readyState === "complete" &&
            document.querySelector("canvas")?.getContext("2d")?.getImageData(640, 415, 1, 1).data[0] > 0`,
          returnByValue: true
        });
        ready = result.value;
      } catch (error) {
        if (!/context|navigation/i.test(error.message)) throw error;
      }
      if (!ready) await new Promise(resolve => setTimeout(resolve, 60));
    }
    if (!ready) throw new Error('Game did not render ' + query);
    let jpeg;
    for (const quality of [94, 88, 81, 73, 63, 48]) {
      const encoded = await send('Page.captureScreenshot', { format: 'jpeg', quality, fromSurface: true });
      jpeg = Buffer.from(encoded.data, 'base64');
      if (jpeg.length <= 262144) break;
    }
    if (jpeg.length > 262144) throw new Error(name + ' is over 256 KiB');
    writeFileSync(new URL('screenshots/' + name, root), jpeg);
    if (process.argv.includes('--png')) {
      const encoded = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
      writeFileSync(join(fileURLToPath(root), '.capture-' + name.replace(/\.jpg$/, '.png')), Buffer.from(encoded.data, 'base64'));
    }
    console.log(name, jpeg.length + ' bytes');
  }
} finally {
  if (browser.exitCode === null && browser.signalCode === null) {
    const exited = new Promise(resolve => browser.once('exit', resolve));
    if (browser.kill()) await exited;
  }
  rmSync(profile, { recursive: true, force: true });
}
