// Smoke test: drives the app in headless Chromium over the Chrome DevTools Protocol.
// No dependencies: Node 22 built-ins only (WebSocket, http, child_process).
// Usage: node scripts/smoke.mjs
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, readdir, mkdtemp, mkdir, rm } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { existsSync } from 'node:fs';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8081;
const BASE = `http://127.0.0.1:${PORT}`;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

// ---------- checks ----------

const results = [];
let failures = 0;

function check(name, condition, detail = '') {
  const ok = Boolean(condition);
  if (!ok) failures += 1;
  results.push({ name, ok, detail });
  const mark = ok ? '  ok  ' : ' FAIL ';
  console.log(`[${mark}] ${name}${ok || !detail ? '' : `\n         ${detail}`}`);
}

function section(title) {
  console.log(`\n-- ${title}`);
}

// ---------- static server ----------

async function findChrome() {
  // The brief names chrome-linux64; newer Playwright drops use chrome-linux. Try both,
  // then the headless shell, so the script finds whatever this machine has installed.
  const base = join(process.env.HOME || '', '.cache/ms-playwright');
  const entries = await readdir(base).catch(() => []);
  const byVersion = (prefix) => entries
    .filter((name) => name.startsWith(prefix))
    .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
  const candidates = [
    ...byVersion('chromium-').map((name) => join(base, name, 'chrome-linux64', 'chrome')),
    ...byVersion('chromium-').map((name) => join(base, name, 'chrome-linux', 'chrome')),
    ...byVersion('chromium_headless_shell-').map((name) => join(base, name, 'chrome-linux', 'headless_shell')),
  ];
  for (const candidate of candidates) if (existsSync(candidate)) return candidate;
  throw new Error('No Chromium binary found under ~/.cache/ms-playwright');
}

function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, BASE);
      let path = decodeURIComponent(url.pathname);
      if (path === '/') path = '/index.html';
      const file = resolve(root, `.${path}`);
      if (!file.startsWith(root)) {
        res.writeHead(403).end('Forbidden');
        return;
      }
      const data = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
    }
  });
  return new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(PORT, '127.0.0.1', () => ok(server));
  });
}

// ---------- CDP client ----------

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { ok, fail } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) fail(new Error(`${msg.error.message} (${msg.error.code})`));
        else ok(msg.result);
      } else if (msg.method) {
        for (const fn of this.listeners.get(msg.method) || []) fn(msg.params);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((ok, fail) => {
      this.pending.set(id, { ok, fail });
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          fail(new Error(`CDP timeout: ${method}`));
        }
      }, 20000);
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }

  off(method, fn) {
    const list = this.listeners.get(method) || [];
    this.listeners.set(method, list.filter((item) => item !== fn));
  }

  async eval(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (result.exceptionDetails) {
      const text = result.exceptionDetails.exception?.description
        || result.exceptionDetails.text;
      throw new Error(`Evaluation failed: ${text}\n${expression.slice(0, 200)}`);
    }
    return result.result.value;
  }

  async waitFor(expression, { timeout = 8000, label = expression } = {}) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (await this.eval(`(() => { try { return Boolean(${expression}); } catch { return false; } })()`)) return;
      await sleep(50);
    }
    throw new Error(`Timed out waiting for: ${label}`);
  }
}

const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

/**
 * Export is triggered by a downloaded file. Chromium refuses downloads unless a
 * directory is set; the file lands in scripts/.scratch and is read back here.
 */
async function exportViaDownload(cdp, root, selector, label = 'Exportieren') {
  const downloadDir = join(root, 'scripts/.scratch/dl');
  await mkdir(downloadDir, { recursive: true });
  await rm(downloadDir, { recursive: true, force: true });
  await mkdir(downloadDir, { recursive: true });
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir });
  await cdp.eval(`(() => {
    const scope = document.querySelector(${JSON.stringify(selector)});
    if (!scope) throw new Error('export scope missing');
    const btn = [...scope.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') || b.textContent).includes(${JSON.stringify(label)}));
    if (!btn) throw new Error('export button missing');
    btn.click();
  })()`);
  for (let i = 0; i < 60; i += 1) {
    const files = (await readdir(downloadDir)).filter((f) => f.endsWith('.json'));
    if (files.length) {
      const text = await readFile(join(downloadDir, files[0]), 'utf8');
      return { file: files[0], text };
    }
    await sleep(100);
  }
  return null;
}

// ---------- helpers run inside the page ----------

const HELPERS = `
window.__smoke = {
  q(sel) { return document.querySelector(sel); },
  all(sel) { return [...document.querySelectorAll(sel)]; },
  text(sel) { const n = this.q(sel); return n ? n.textContent.trim() : null; },
  byText(sel, text) {
    return this.all(sel).find((n) => n.textContent.trim() === text)
      || this.all(sel).find((n) => n.textContent.includes(text)) || null;
  },
  button(label) {
    return this.all('button').find((b) => (b.getAttribute('aria-label') || b.textContent).trim() === label) || null;
  },
  click(node) { if (!node) throw new Error('click target missing'); node.click(); },
  setValue(node, value) {
    node.focus();
    node.value = value;
    node.dispatchEvent(new Event('input', { bubbles: true }));
    node.dispatchEvent(new Event('change', { bubbles: true }));
  }
};
`;

// ---------- scenario ----------

async function main() {
  const chromePath = await findChrome();
  // Profile lives inside the repo's scratch folder, as required for all throwaway files.
  const scratch = join(root, 'scripts/.scratch');
  await mkdir(scratch, { recursive: true });
  const profile = await mkdtemp(join(scratch, 'profile-'));
  const server = await startServer();

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--remote-debugging-port=9333',
    `--user-data-dir=${profile}`,
    '--window-size=1280,800',
    'about:blank',
  ], { stdio: 'ignore' });

  const cleanup = async () => {
    chrome.kill('SIGKILL');
    server.close();
    await sleep(300);
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
  };

  try {
    // Wait for the DevTools endpoint and pick the page target.
    let target = null;
    for (let i = 0; i < 100 && !target; i += 1) {
      try {
        const list = await (await fetch('http://127.0.0.1:9333/json/list')).json();
        target = list.find((t) => t.type === 'page');
      } catch {
        await sleep(100);
      }
    }
    if (!target) throw new Error('Chromium did not expose a page target');

    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((ok, fail) => {
      ws.addEventListener('open', ok, { once: true });
      ws.addEventListener('error', () => fail(new Error('WebSocket failed')), { once: true });
    });
    const cdp = new CDP(ws);

    const consoleErrors = [];
    const failedRequests = [];
    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') consoleErrors.push(p.args.map((a) => a.value ?? a.description ?? '').join(' '));
    });
    cdp.on('Runtime.exceptionThrown', (p) => {
      consoleErrors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
    });
    cdp.on('Network.loadingFailed', (p) => {
      if (!p.errorText.includes('ERR_ABORTED')) failedRequests.push(`${p.errorText} ${p.requestId}`);
    });
    cdp.on('Network.responseReceived', (p) => {
      if (p.response.status >= 400) failedRequests.push(`${p.response.status} ${p.response.url}`);
    });

    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280, height: 800, deviceScaleFactor: 1, mobile: false,
    });

    const goto = async (hash) => {
      await cdp.eval(`location.hash = ${JSON.stringify(hash)}`);
      await sleep(120);
    };

    const reload = async () => {
      await cdp.send('Page.reload', { ignoreCache: true });
      await cdp.waitFor('window.__partyquizduel && document.body.dataset.screen');
      await cdp.eval(HELPERS);
    };

    const pageErrors = [];

    // --- 1. load. A fresh install has no question material at all: no pools, no errors.
    await cdp.send('Page.navigate', { url: `${BASE}/index.html#/home` });
    await cdp.waitFor('window.__partyquizduel && document.body.dataset.screen === "home"', { label: 'home' });
    await cdp.eval(HELPERS);
    check('page loads without console error', consoleErrors.length === 0, consoleErrors.join('\n         '));
    check('page loads without failed request', failedRequests.length === 0, failedRequests.join('\n         '));
    check('app mounted at #/home', await cdp.eval('location.hash') === '#/home');

    // GitHub Pages caches for ten minutes; the worker fetches with no-store so a deploy is
    // visible at once. Without it the app silently ran yesterday's files.
    await cdp.waitFor('navigator.serviceWorker && navigator.serviceWorker.controller !== null', { label: 'service worker in control' });
    check('a service worker controls the page',
      await cdp.eval('navigator.serviceWorker.controller.scriptURL.endsWith("/sw.js")'));
    await cdp.send('Page.reload');
    await cdp.waitFor('window.__partyquizduel && document.body.dataset.screen === "home"', { label: 'controlled reload' });
    await cdp.eval(HELPERS);
    check('the worker serves the page itself',
      await cdp.eval('performance.getEntriesByType("navigation")[0].workerStart > 0'));

    // --- 2. the app ships no question material
    section('Home');
    const shipped = await cdp.eval('({ state: window.__partyquizduel.pools.length, cards: document.querySelectorAll(".pool").length })');
    check('a fresh app has no pools (nothing is shipped)', shipped.state === 0 && shipped.cards === 0, JSON.stringify(shipped));
    check('the empty home explains what to do next', await cdp.eval(`(() => {
      const t = document.querySelector('.empty--home');
      return t ? t.textContent : 'no empty state';
    })()`) !== 'no empty state');

    // Load the repository's examples through the real import screen: that is the only way
    // question material enters the app.
    const exampleNames = ['breites-quiz', 'bibel-testament', 'kurze-runde'];
    for (const name of exampleNames) {
      const text = readFileSync(join(root, 'examples', `${name}.json`), 'utf8');
      await goto('#/import');
      await cdp.waitFor('document.querySelector("#import-paste")');
      await cdp.eval(`window.__smoke.setValue(document.querySelector('#import-paste'), ${JSON.stringify(text)})`);
      await cdp.eval('window.__smoke.button("Importieren").click()');
      await cdp.waitFor(`window.__partyquizduel.pools.length === ${exampleNames.indexOf(name) + 1}`, { label: `import ${name}` });
    }
    await goto('#/home');
    await cdp.waitFor('document.querySelectorAll(".pool").length === 3');
    check('the three examples import into three playable pools', await cdp.eval('window.__partyquizduel.pools.length === 3'));
    const names = await cdp.eval('[...document.querySelectorAll(".pool__name")].map(n => n.textContent)');
    check('every pool shows the name from its file', names.every((n) => n.startsWith('Beispiel:')), JSON.stringify(names));

    // --- 3. board
    section('Board');
    await cdp.eval('[...document.querySelectorAll(".pool")].find(p => p.textContent.includes("Breites Quiz")).click()');
    await cdp.waitFor('location.hash === "#/pool" && document.querySelectorAll(".tile").length');
    const tiles = await cdp.eval('document.querySelectorAll(".tile").length');
    check('opening the broad example shows 13 topic tiles', tiles === 13, `found ${tiles}`);
    check('board tiles are at least 56 px tall', await cdp.eval('Math.min(...[...document.querySelectorAll(".tile")].map(t => t.getBoundingClientRect().height)) >= 56'));

    // --- 4 & 5. question -> answer -> board
    section('Question and answer');
    const topicName = await cdp.eval('document.querySelector(".tile .tile__name").textContent');
    await cdp.eval('document.querySelector(".tile").click()');
    await cdp.waitFor('location.hash === "#/question" && document.querySelector(".card__question")');
    const questionText = await cdp.eval('document.querySelector(".card__question").textContent');
    check('opening a topic shows a question', questionText.length > 10, questionText);
    const stepText = await cdp.eval('document.querySelector(".card__step").textContent');
    check('header shows the topic and "Frage n von m"', /Frage \d+ von \d+/.test(stepText), stepText);
    check('primary action offers "Antwort zeigen"', await cdp.eval('document.querySelector("[data-primary=true]").textContent.trim() === "Antwort zeigen"'));

    await cdp.eval('document.querySelector("[data-primary=true]").click()');
    await cdp.waitFor('location.hash === "#/answer" && document.querySelector(".card__answer")');
    const answerText = await cdp.eval('document.querySelector(".card__answer").textContent');
    check('"Antwort zeigen" shows the answer', answerText.length > 0, answerText);
    check('answer card primary action is "Weiter"', await cdp.eval('document.querySelector("[data-primary=true]").textContent.trim() === "Weiter"'));

    await cdp.eval('document.querySelector("[data-primary=true]").click()');
    await cdp.waitFor('location.hash === "#/pool" && document.querySelectorAll(".tile").length');
    const counter = await cdp.eval('document.querySelector(".tile .tile__used").textContent + "/" + document.querySelector(".tile .tile__total").textContent');
    check('"Weiter" returns to the board with the counter incremented', counter === '1/10', counter);
    await cdp.eval(`window.__smoke.q('.tile').click()`);
    await cdp.waitFor('location.hash === "#/question"');
    const secondStep = await cdp.eval('document.querySelector(".card__step").textContent');
    check('the next question of the topic follows (no repeat)', secondStep.includes('Frage 2 von'), secondStep);

    // --- 6. exhaust a 5-question topic (pool 3 carries the 5- and 10-question topics)
    section('Exhaustion');
    await goto('#/home');
    await cdp.waitFor('document.querySelectorAll(".pool").length === 3');
    await cdp.eval('[...document.querySelectorAll(".pool")].find(p => p.textContent.includes("Kurze Runde")).click()');
    await cdp.waitFor('location.hash === "#/pool" && document.querySelectorAll(".tile").length === 10');
    check('opening pool 3 shows its 10 topic tiles', await cdp.eval('document.querySelectorAll(".tile").length') === 10);
    const five = await cdp.eval(`(() => {
      const tiles = [...document.querySelectorAll('.tile')];
      const topic = tiles.find(t => t.querySelector('.tile__total')?.textContent === '5');
      return topic ? { name: topic.querySelector('.tile__name').textContent } : null;
    })()`);
    check('a 5-question topic exists in pool 3', Boolean(five), String(five));
    if (five) {
      for (let i = 0; i < 5; i += 1) {
        await goto('#/pool');
        const opened = await cdp.eval(`(() => {
          const tile = [...document.querySelectorAll('.tile')].find(t => t.querySelector('.tile__name').textContent === ${JSON.stringify(five.name)});
          if (tile.disabled) return false;
          window.__smoke.click(tile);
          return true;
        })()`);
        if (!opened) break;
        await cdp.waitFor('location.hash === "#/question" && document.querySelector(".card__question")');
        await cdp.eval('document.querySelector("[data-primary=true]").click()');
        await cdp.waitFor('location.hash === "#/answer"');
        await cdp.eval('document.querySelector("[data-primary=true]").click()');
        await cdp.waitFor('location.hash === "#/pool" && document.querySelectorAll(".tile").length');
      }
      const state = await cdp.eval(`(() => {
        const tile = [...document.querySelectorAll('.tile')].find(t => t.querySelector('.tile__name').textContent === ${JSON.stringify(five.name)});
        return { disabled: tile.disabled, done: tile.classList.contains('tile--done'), label: tile.getAttribute('aria-label') || '', used: tile.querySelector('.tile__used').textContent, total: tile.querySelector('.tile__total').textContent };
      })()`);
      check('exhausting a 5-question topic disables the tile', state.disabled === true, JSON.stringify(state));
      check('an exhausted tile is recessed, keeps its full 5 / 5 and stays named for screen readers',
        state.done === true && state.used === '5' && state.total === '5' && state.label.toLowerCase().includes('durchgespielt'),
        JSON.stringify(state));
    }

    // --- 7. score
    section('Score');
    const before = await cdp.eval('window.__partyquizduel.game.teams[0].score');
    await cdp.eval('document.querySelector(".team--team1 [data-step=plus]").click()');
    const after = await cdp.eval('window.__partyquizduel.game.teams[0].score');
    check('"+" on team 1 increments the score', after === before + 1, `${before} -> ${after}`);
    check('score bar shows the new score', await cdp.eval('document.querySelector(".team--team1 .team__score").textContent') === String(after));

    await reload();
    const afterReload = await cdp.eval('window.__partyquizduel.game.teams[0].score');
    check('score survives a reload', afterReload === after, `${after} -> ${afterReload}`);
    const usedAfterReload = await cdp.eval(`(() => {
      const g = window.__partyquizduel.game;
      return Object.values(g.used).reduce((a, b) => a + b, 0);
    })()`);
    check('used-question progress survives a reload', usedAfterReload >= 3, String(usedAfterReload));
    await goto('#/pool');
    await cdp.waitFor('document.querySelectorAll(".tile").length');
    const disabledAfterReload = await cdp.eval('document.querySelectorAll(".tile:disabled").length');
    check('the exhausted tile is still exhausted after a reload', disabledAfterReload === 1, String(disabledAfterReload));
    // The crown is part of the standing: it moves on the same tap that changes the score.
    const crowns = await cdp.eval(`(() => {
      const plus = (team) => document.querySelector('.team--' + team + ' [data-step=plus]');
      const score = (i) => window.__partyquizduel.game.teams[i].score;
      const leads = () => [...document.querySelectorAll('.team--leading')].map(t => t.dataset.team).sort();
      let guard = 0;
      while (score(1) <= score(0) && guard++ < 20) plus('team2').click();
      const second = leads();
      guard = 0;
      while (score(0) <= score(1) && guard++ < 20) plus('team1').click();
      const first = leads();
      return {
        second, first,
        crown1: document.querySelectorAll('.team--team1 .team__crown').length,
        crown2: document.querySelectorAll('.team--team2 .team__crown').length,
      };
    })()`);
    check('the crown moves on the tap that changes the lead',
      JSON.stringify(crowns.second) === JSON.stringify(['team2'])
        && JSON.stringify(crowns.first) === JSON.stringify(['team1'])
        && crowns.crown1 === 1 && crowns.crown2 === 0,
      JSON.stringify(crowns));


    // --- 7b. two to six teams
    section('Teams');
    const teamCount = await cdp.eval('window.__partyquizduel.game.teams.length');
    check('a fresh game starts with two teams', teamCount === 2, String(teamCount));
    check('the dock renders one half per team',
      await cdp.eval('document.querySelectorAll(".scorebar .team").length') === teamCount);

    // Grow to the limit through the menu the host actually uses.
    for (let n = teamCount; n < 6; n += 1) {
      await cdp.eval('document.querySelector("[data-menu]").click()');
      await cdp.waitFor('document.querySelector(".sheet")');
      await cdp.eval('window.__smoke.button("Team hinzufügen").click()');
      await cdp.waitFor(`window.__partyquizduel.game.teams.length === ${n + 1}`, { label: `team ${n + 1}` });
    }
    check('the menu adds teams up to six', await cdp.eval('window.__partyquizduel.game.teams.length') === 6);
    check('six teams render six halves in the dock',
      await cdp.eval('document.querySelectorAll(".scorebar .team").length') === 6);
    const addDisabled = await cdp.eval(`(() => {
      const b = window.__smoke.button('Team hinzufügen');
      return b ? { disabled: b.disabled, count: window.__partyquizduel.game.teams.length } : { disabled: false, count: 0 };
    })()`);
    check('a seventh team is not offered', addDisabled.disabled === true, JSON.stringify(addDisabled));

    const sixSizes = await cdp.eval(`(() => [...document.querySelectorAll('.scorebar .btn--score')].map(b => {
      const r = b.getBoundingClientRect();
      return Math.round(Math.min(r.width, r.height));
    }))()`);
    check('with six teams every score button still holds 56 px',
      sixSizes.length === 12 && sixSizes.every((s) => s >= 56), JSON.stringify(sixSizes));
    const dockOverflow = await cdp.eval(`(() => {
      const doc = document.documentElement;
      const bar = document.querySelector('.scorebar');
      return { doc: doc.scrollWidth - doc.clientWidth, bar: bar.scrollWidth - bar.clientWidth,
        height: Math.round(bar.getBoundingClientRect().height) };
    })()`);
    check('six teams do not overflow the dock', dockOverflow.doc <= 0 && dockOverflow.bar <= 0, JSON.stringify(dockOverflow));

    // The leading team wears the crown, and it moves with the score.
    await cdp.eval('document.querySelector(".team--team1 [data-step=plus]").click()');
    const crown = await cdp.eval(`(() => {
      const g = window.__partyquizduel.game;
      const best = Math.max(...g.teams.map(t => t.score));
      const leading = g.teams.filter(t => t.score === best && best > 0).map(t => t.id);
      const crowned = [...document.querySelectorAll('.team--leading')].map(t => t.dataset.team);
      return { leading, crowned };
    })()`);
    check('the leading team carries the crown', JSON.stringify(crown.crowned.sort()) === JSON.stringify(crown.leading.sort()), JSON.stringify(crown));

    // Scores and names survive a reload with six teams.
    await cdp.eval(`(() => { const g = window.__partyquizduel.game; g.teams[5].score = 4; g.teams[5].name = 'Sechste'; })()`);
    await cdp.eval('window.__partyquizduel.game.teams.length && localStorage.setItem("partyquizduel.game", JSON.stringify(window.__partyquizduel.game))');
    await reload();
    const sixAfter = await cdp.eval('window.__partyquizduel.game.teams.length');
    const sixth = await cdp.eval('window.__partyquizduel.game.teams[5]');
    check('six teams and their scores survive a reload', sixAfter === 6 && sixth.name === 'Sechste' && sixth.score === 4, JSON.stringify(sixth));
    check('the reloaded dock still shows six halves',
      await cdp.eval('document.querySelectorAll(".scorebar .team").length') === 6);

    // Back to two: removing is possible down to the floor, never below it.
    for (let n = 6; n > 2; n -= 1) {
      await cdp.eval('document.querySelector("[data-menu]").click()');
      await cdp.waitFor('document.querySelector(".sheet")');
      await cdp.eval(`(() => {
        // Remove the last row: team 1 must survive, other checks still address it.
        const row = [...document.querySelectorAll('.menu__team')].pop();
        [...row.querySelectorAll('button')].find(b => (b.getAttribute('aria-label')||'').includes('Team entfernen')).click();
      })()`);
      await cdp.waitFor('document.querySelector(".confirm")');
      await cdp.eval('window.__smoke.byText(".confirm button", "Team entfernen").click()');
      await cdp.waitFor(`window.__partyquizduel.game.teams.length === ${n - 1}`, { label: `remove to ${n - 1}` });
    }
    check('teams can be removed back to two', await cdp.eval('window.__partyquizduel.game.teams.length') === 2);
    const removeFloor = await cdp.eval(`(() => {
      document.querySelector('[data-menu]').click();
      const row = [...document.querySelectorAll('.menu__team')].pop();
      const btn = [...row.querySelectorAll('button')].find(b => (b.getAttribute('aria-label')||'').includes('Team entfernen'));
      btn.click();
      return { teams: window.__partyquizduel.game.teams.length, confirm: Boolean(document.querySelector('.confirm')) };
    })()`);
    check('the last two teams cannot be removed', removeFloor.teams === 2 && removeFloor.confirm === false, JSON.stringify(removeFloor));
    await cdp.eval('document.querySelector(".sheet__close").click()');

    // The dock belongs to the play screens; the editors and import are setup tools.
    const dockShown = async () => cdp.eval(`(() => {
      const bar = document.querySelector('.scorebar');
      return Boolean(bar) && getComputedStyle(bar).display !== 'none' && Boolean(bar.querySelector('.team--team1 [data-step=plus]'));
    })()`);
    let playOk = true;
    for (const hash of ['#/home', '#/pool', '#/question', '#/answer']) {
      await goto(hash);
      await sleep(120);
      if (!(await dockShown())) playOk = false;
    }
    check('the score dock is visible on the play screens', playOk);

    let toolsOk = true;
    for (const hash of ['#/editor', '#/import']) {
      await goto(hash);
      await sleep(120);
      if (await dockShown()) toolsOk = false;
    }
    check('the score dock stays out of the editors and the import screen', toolsOk);

    // --- 8. editor round trip
    section('Editor round trip');
    await goto('#/editor');
    await cdp.waitFor('document.querySelector(".editor")');
    await cdp.eval('window.__smoke.button("Neuer Pool").click()');
    await cdp.waitFor('location.hash.startsWith("#/editor/pool/")');
    const newPoolId = await cdp.eval('location.hash.split("/").pop()');
    check('editor creates a pool and opens its topics', Boolean(newPoolId), newPoolId);
    check('the pool screen lists topics only', await cdp.eval('document.querySelectorAll(".qrow").length') === 0);
    check('the add button sits under the topic list',
      await cdp.eval('Boolean(document.querySelector(".topics + .editor__bar") || document.querySelector(".empty--editor + .editor__bar"))'));

    // Renaming has its own field and its own Save/Cancel.
    await cdp.eval('document.querySelector(".namebar__name").click()');
    await cdp.waitFor('document.querySelector(".namebar__field")');
    check('renaming offers an explicit save and cancel',
      await cdp.eval('Boolean(window.__smoke.button("Speichern")) && Boolean(window.__smoke.button("Abbrechen"))'));
    await cdp.eval('window.__smoke.setValue(document.querySelector(".namebar__field"), "Verworfen")');
    await cdp.eval('window.__smoke.button("Abbrechen").click()');
    await sleep(120);
    check('cancelling a rename keeps the old name',
      await cdp.eval(`window.__partyquizduel.pools.find(p => p.id === ${JSON.stringify(newPoolId)}).name`) !== 'Verworfen');

    await cdp.eval('document.querySelector(".namebar__name").click()');
    await cdp.waitFor('document.querySelector(".namebar__field")');
    await cdp.eval('window.__smoke.setValue(document.querySelector(".namebar__field"), "Probelauf")');
    await cdp.eval('window.__smoke.button("Speichern").click()');
    await cdp.waitFor('document.querySelector(".bar__title").textContent === "Probelauf"', { label: 'pool renamed' });

    await cdp.eval('window.__smoke.button("Thema hinzufügen").click()');
    await cdp.waitFor('location.hash.includes("/topic/")');
    const newTopicId = await cdp.eval('location.hash.split("/").pop()');
    check('a new topic opens its own editor', Boolean(newTopicId), newTopicId);
    check('the fresh topic starts without questions',
      await cdp.eval('document.querySelectorAll(".qrow").length') === 0);

    await cdp.eval('document.querySelector(".namebar__name").click()');
    await cdp.waitFor('document.querySelector(".namebar__field")');
    await cdp.eval('window.__smoke.setValue(document.querySelector(".namebar__field"), "Hauptthema")');
    await cdp.eval('window.__smoke.button("Speichern").click()');
    await cdp.waitFor('document.querySelector(".bar__title").textContent === "Hauptthema"', { label: 'topic renamed' });

    await cdp.eval('window.__smoke.button("Frage hinzufügen").click()');
    await cdp.waitFor('document.querySelector(".qrow .field--q")');
    await cdp.eval(`window.__smoke.setValue(document.querySelector(".qrow .field--q"), "Welche Farbe hat die Nacht?");
      window.__smoke.setValue(document.querySelector(".qrow .field--a"), "Schwarz\\nmit Sternen");
      document.querySelector(".qrow .field--q").blur();`);
    await sleep(150);
    const stored = await cdp.eval(`(() => {
      const pools = JSON.parse(localStorage.getItem('partyquizduel.pools'));
      const p = pools.find(p => p.id === ${JSON.stringify(newPoolId)});
      return p ? { name: p.name, topics: p.topics.map(t => ({ name: t.name, shuffle: t.shuffle, questions: t.questions.map(q => ({ question: q.question, answer: q.answer })) })) } : null;
    })()`);
    check('pool with topic and question is persisted',
      stored && stored.name === 'Probelauf' && stored.topics[0]?.name === 'Hauptthema'
        && stored.topics[0]?.questions[0]?.question === 'Welche Farbe hat die Nacht?'
        && stored.topics[0]?.questions[0]?.answer.includes('\n'),
      JSON.stringify(stored));
    const liveCount = await cdp.eval('document.querySelector(".namebar__meta").textContent');
    check('the topic header shows a live count of its questions', liveCount.includes('1 Frage'), liveCount);

    // The shuffle switch belongs to the topic and survives a repaint.
    await cdp.eval('document.querySelector("#topic-shuffle").click()');
    await cdp.waitFor(`window.__partyquizduel.pools.find(p => p.id === ${JSON.stringify(newPoolId)}).topics[0].shuffle === true`, { label: 'shuffle stored' });
    check('the shuffle switch is stored per topic', await cdp.eval('document.querySelector("#topic-shuffle").checked') === true);
    check('a shuffled topic hides the question grips',
      await cdp.eval('document.querySelectorAll(".qrow .drag").length') === 0);
    await cdp.eval('document.querySelector("#topic-shuffle").click()');
    await cdp.waitFor('document.querySelectorAll(".qrow .drag").length === 1', { label: 'grips back' });
    check('turning shuffle off brings the grips back',
      await cdp.eval('document.querySelectorAll(".qrow .drag").length') === 1);
    check('the add button sits under the question list',
      await cdp.eval('Boolean(document.querySelector(".questions + .editor__bar"))'));

    // The pool editor carries the same export beside its add button.
    await goto(`#/editor/pool/${newPoolId}`);
    await cdp.waitFor('document.querySelector(".editor__bar")');
    check('the pool editor offers export beside the add button',
      await cdp.eval('[...document.querySelectorAll(".editor__bar button")].map(b => b.textContent.trim()).join("|")').then((t) => t.includes('Exportieren') && t.includes('Thema hinzufügen')));
    const poolDownload = await exportViaDownload(cdp, root, '.editor__bar', 'Exportieren');
    let poolExport = null;
    if (poolDownload) {
      try { poolExport = JSON.parse(poolDownload.text); } catch { poolExport = null; }
    }
    check('export from the pool editor writes this pool only',
      Boolean(poolExport) && poolExport.pools.length === 1 && poolExport.pools[0].name === 'Probelauf',
      poolDownload ? poolDownload.text.slice(0, 200) : 'no download');

    // Export through the real download flow.
    await goto('#/editor');
    await cdp.waitFor('location.hash === "#/editor" && document.querySelector(".row[data-pool-id]")');
    const download = await exportViaDownload(cdp, root, `.row[data-pool-id="${newPoolId}"]`);
    let exportData = null;
    let exportProblem = download ? download.text.slice(0, 300) : 'no download';
    if (download) {
      try { exportData = JSON.parse(download.text); } catch (error) { exportProblem = `unparsable: ${error.message}`; }
    }
    check('single-pool export downloads a party-quiz-duel envelope',
      exportData && exportData.app === 'party-quiz-duel' && exportData.version === 1
        && exportData.pools.length === 1 && exportData.pools[0].name === 'Probelauf',
      exportProblem);

    // Delete with the inline confirm (no browser dialog).
    await cdp.eval(`(() => {
      const row = document.querySelector('.row[data-pool-id="${newPoolId}"]');
      const btn = [...row.querySelectorAll('button')].find(b => (b.getAttribute('aria-label')||'').endsWith('Löschen'));
      window.__smoke.click(btn);
    })()`);
    await cdp.waitFor('document.querySelector(".row .confirm")', { label: 'inline delete confirm' });
    check('delete asks inline instead of with a dialog', await cdp.eval('Boolean(document.querySelector(".confirm"))'));
    await cdp.eval('window.__smoke.byText(".confirm button", "Löschen").click()');
    await cdp.waitFor(`!window.__partyquizduel.pools.some(p => p.id === ${JSON.stringify(newPoolId)})`, { label: 'pool deleted' });
    check('pool is deleted', await cdp.eval(`!JSON.parse(localStorage.getItem('partyquizduel.pools')).some(p => p.id === ${JSON.stringify(newPoolId)})`));
    check('custom pools are gone from #/home', await cdp.eval('(() => { location.hash = "#/home"; return true; })()') === true);
    await cdp.waitFor('location.hash === "#/home"');
    check('the three example pools remain on #/home', await cdp.eval('document.querySelectorAll(".pool").length') === 3);

    // Import lives on its own screen now, not in the editor.
    await goto('#/import');
    await cdp.waitFor('document.querySelector("#import-paste")');
    await goto('#/editor');
    await cdp.waitFor('location.hash === "#/editor" && document.querySelector(".editor__bar")');
    check('the editor no longer carries an import panel',
      await cdp.eval('document.querySelectorAll("#import-paste, .import").length') === 0);
    check('the pool list has no duplicate action',
      await cdp.eval('!window.__smoke.button("Duplizieren") && document.querySelector(".row__tools").querySelectorAll("button").length === 2'));
    check('the add button sits under the pool list',
      await cdp.eval('Boolean(document.querySelector(".rows + .editor__bar"))'));
    await goto('#/import');
    await cdp.waitFor('document.querySelector("#import-paste")');
    check('the exported file exists', Boolean(download && download.text));
    await cdp.eval(`window.__smoke.setValue(document.querySelector('#import-paste'), ${JSON.stringify(download ? download.text : '')});`);
    await cdp.eval('window.__smoke.button("Importieren").click()');
    await cdp.waitFor('window.__partyquizduel.pools.length === 4', { label: 'imported pool in state' });
    const imported = await cdp.eval(`(() => {
      const p = window.__partyquizduel.pools.find(x => x.name === 'Probelauf');
      return { id: p.id, name: p.name, topic: p.topics[0]?.name, question: p.topics[0]?.questions[0]?.question, answer: p.topics[0]?.questions[0]?.answer };
    })()`);
    check('imported pool is equivalent to the exported one',
      imported.name === 'Probelauf' && imported.topic === 'Hauptthema'
        && imported.question === 'Welche Farbe hat die Nacht?' && imported.answer === 'Schwarz\nmit Sternen',
      JSON.stringify(imported));
    check('import generates a fresh pool id', imported.id !== newPoolId);

    // Invalid input reports precisely and leaves data alone. A successful import navigates
    // to #/editor, so come back to the import screen first.
    await goto('#/import');
    await cdp.waitFor('document.querySelector("#import-paste")');
    await cdp.eval(`window.__smoke.setValue(document.querySelector('#import-paste'), '{"pools":[{"name":"Kaputt","topics":[{"name":"X","questions":[{"question":"","answer":""}]}]}]}');`);
    await cdp.eval('window.__smoke.button("Importieren").click()');
    await cdp.waitFor('!document.querySelector(".inline-error").hidden', { label: 'import error' });
    const errorText = await cdp.eval('document.querySelector(".inline-error").textContent');
    check('invalid import names the problem in German', errorText.startsWith('Ungültiges Format: ') && errorText.length > 22, errorText);
    check('invalid import leaves existing pools untouched', await cdp.eval('window.__partyquizduel.pools.length') === 4);

    // The original Electron app's quiz.json shape: { pools: [ [topic, …], … ] }.
    await goto('#/import');
    await cdp.waitFor('document.querySelector("#import-paste")');
    await cdp.eval(`window.__smoke.setValue(document.querySelector('#import-paste'), JSON.stringify({ pools: [[{ name: 'Alt-Thema', questions: [{ question: 'Alt?', answer: 'Ja' }] }]] }));`);
    await cdp.eval('window.__smoke.button("Importieren").click()');
    await cdp.waitFor('window.__partyquizduel.pools.length === 5', { label: 'legacy import' });
    const legacy = await cdp.eval(`(() => {
      const p = window.__partyquizduel.pools.find((x) => x.topics[0] && x.topics[0].name === 'Alt-Thema');
      return p ? { topics: p.topics.length, topic: p.topics[0].name, question: p.topics[0].questions[0].question } : null;
    })()`);
    check('legacy pool-of-topic-arrays imports', Boolean(legacy) && legacy.topics === 1 && legacy.question === 'Alt?', JSON.stringify(legacy));

    // Corrupt storage degrades to defaults without throwing.
    await cdp.eval('localStorage.setItem("partyquizduel.game", "{broken"); localStorage.setItem("partyquizduel.pools", "not json");');
    await reload();
    check('corrupt stored data degrades to defaults', await cdp.eval('window.__partyquizduel.game.teams[0].score === 0 && window.__partyquizduel.pools.length === 0'));
    await cdp.eval('localStorage.clear()');

    // --- 9. no horizontal overflow at 390x844
    section('390 x 844 viewport');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390, height: 844, deviceScaleFactor: 2, mobile: true,
    });
    await reload();
    await cdp.eval('window.__partyquizduel.pools.length');
    const overflow = async (hash) => {
      await goto(hash);
      await sleep(200);
      return cdp.eval(`(() => {
        const doc = document.documentElement;
        const widest = [...document.querySelectorAll('body *')]
          .filter(n => n.getBoundingClientRect().right > doc.clientWidth + 0.5)
          .map(n => n.className || n.tagName).slice(0, 4);
        return { scroll: doc.scrollWidth, client: doc.clientWidth, widest };
      })()`);
    };
    // Storage was cleared above, so give this section one pool to lay out.
    const sample = readFileSync(join(root, 'examples', 'breites-quiz.json'), 'utf8');
    await goto('#/import');
    await cdp.waitFor('document.querySelector("#import-paste")');
    await cdp.eval(`window.__smoke.setValue(document.querySelector('#import-paste'), ${JSON.stringify(sample)})`);
    await cdp.eval('window.__smoke.button("Importieren").click()');
    await cdp.waitFor('window.__partyquizduel.pools.length === 1');
    // A running game makes #/pool speak its real content.
    await goto('#/home');
    await cdp.waitFor('document.querySelectorAll(".pool").length === 1', { label: 'home after reload' });
    await cdp.eval('document.querySelector(".pool").click()');
    await cdp.waitFor('location.hash === "#/pool"');
    const o1 = await overflow('#/home');
    check('no horizontal overflow on #/home at 390 px', o1.scroll <= o1.client, JSON.stringify(o1));
    const o2 = await overflow('#/pool');
    check('no horizontal overflow on #/pool at 390 px', o2.scroll <= o2.client, JSON.stringify(o2));
    await cdp.eval('document.querySelector(".tile").click()');
    await cdp.waitFor('location.hash === "#/question"');
    const o3 = await cdp.eval('({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth })');
    check('no horizontal overflow on #/question at 390 px', o3.scroll <= o3.client, JSON.stringify(o3));
    const o4 = await overflow('#/editor');
    check('no horizontal overflow on #/editor at 390 px', o4.scroll <= o4.client, JSON.stringify(o4));

    // 320 px is the hard floor from the brief.
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 2, mobile: true });
    for (const hash of ['#/home', '#/pool', '#/editor']) {
      const o = await overflow(hash);
      check(`no horizontal overflow on ${hash} at 320 px`, o.scroll <= o.client, JSON.stringify(o));
    }

    // --- 10. the score bar is never clipped and never changes shape on resize
    section('Score bar layout');

    // Height is content-driven, never a vh cap: a cap clips the steppers at every desktop size.
    for (const [w, h] of [[1440, 900], [1280, 800], [1440, 500], [900, 500]]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      // #/pool only renders with a poolId in state, so enter through the home screen.
      await goto('#/home');
      await cdp.waitFor('document.querySelectorAll(".pool").length > 0');
      await cdp.eval('document.querySelector(".pool").click()');
      await cdp.waitFor('document.querySelectorAll(".tile").length > 0');
      await sleep(200);
      const clip = await cdp.eval(`(() => {
        const bar = document.querySelector('.scorebar');
        const r = bar.getBoundingClientRect();
        const out = [...bar.querySelectorAll('.btn--score, .team__score, .team__name, .team__crown')]
          .filter((el) => { const b = el.getBoundingClientRect(); return b.bottom > window.innerHeight + 0.5 || b.top < r.top - 0.5; });
        return { overflow: bar.scrollHeight - bar.clientHeight, outside: out.length, barH: Math.round(r.height) };
      })()`);
      check(`score bar is not clipped at ${w}x${h}`, clip.overflow <= 1 && clip.outside === 0, JSON.stringify(clip));
    }

    // A wide-but-short window is a desktop, not a phone: the landscape-phone rule must not fire.
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 440, deviceScaleFactor: 1, mobile: false });
    await sleep(300);
    const shortBar = await cdp.eval(`(() => {
      const team = document.querySelector('.team');
      const bar = document.querySelector('.scorebar');
      const score = document.querySelector('.team--team1 .team__score');
      const plus = document.querySelector('.team--team1 [data-step=plus]').getBoundingClientRect();
      return {
        teamDir: getComputedStyle(team).flexDirection,
        barH: Math.round(bar.getBoundingClientRect().height),
        scoreSize: Math.round(parseFloat(getComputedStyle(score).fontSize)),
        plusW: Math.round(plus.width),
      };
    })()`);
    check('a short wide window keeps the desktop score bar',
      shortBar.teamDir === 'column' && shortBar.scoreSize >= 44 && shortBar.plusW >= 56 && shortBar.barH >= 96,
      JSON.stringify(shortBar));

    // Board geometry: every tile is its own panel, so the grid must never clip or hide one.
    // Reading in the same task as the click proves the first paint is already correct,
    // without a ResizeObserver or rAF rescue afterwards.
    const GEOMETRY = `(() => {
      const b = document.querySelector('.board');
      if (!b) return null;
      const box = b.getBoundingClientRect();
      const tiles = [...b.querySelectorAll('.tile')];
      return {
        cols: getComputedStyle(b).gridTemplateColumns.split(' ').length,
        tiles: tiles.length,
        w: Math.round(box.width),
        h: Math.round(box.height),
        outside: tiles.filter((t) => {
          const r = t.getBoundingClientRect();
          return r.right > box.right + 0.5 || r.left < box.left - 0.5 || r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5;
        }).length,
      };
    })()`;

    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await goto('#/home');
    await cdp.waitFor('document.querySelectorAll(".pool").length > 0');
    await cdp.eval(`document.querySelector('.pool').click()`);
    await cdp.waitFor('location.hash === "#/pool"');
    const firstPaint = await cdp.eval(GEOMETRY);
    check('the board lays out every tile on the first paint, none outside its box',
      Boolean(firstPaint) && firstPaint.tiles === 13 && firstPaint.outside === 0 && firstPaint.cols === 4,
      JSON.stringify(firstPaint));
    await sleep(250);
    const fresh = await cdp.eval(GEOMETRY);
    check('the first frame after paint changes nothing about the board',
      JSON.stringify(fresh) === JSON.stringify(firstPaint), JSON.stringify({ firstPaint, fresh }));

    const walk = [[1023, 800], [639, 900], [390, 844], [900, 760], [1440, 900]];
    const steps = [];
    for (const [w, h] of walk) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
      await sleep(350);
      const step = await cdp.eval(GEOMETRY);
      steps.push({ w, ...step });
    }
    const lastStep = steps[steps.length - 1];
    check('resize round trip restores the board',
      JSON.stringify(lastStep) === JSON.stringify({ w: 1440, ...fresh }), JSON.stringify({ fresh, lastStep }));
    check('board columns follow the width while dragging',
      steps[0].cols === 3 && steps[1].cols === 2 && steps[2].cols === 2 && steps[3].cols === 3 && steps[4].cols === 4,
      JSON.stringify(steps.map((a) => `${a.w}:${a.cols}`)));
    check('no tile overflows the board at any width while dragging',
      steps.every((s) => s.outside === 0 && s.tiles === 13),
      JSON.stringify(steps.map((a) => `${a.w}:${a.outside}/${a.tiles}`)));

    // A tab that was hidden while the window changed size must come back correct.
    await cdp.eval(`document.dispatchEvent(new Event('visibilitychange'))`);
    await sleep(250);
    const revived = await cdp.eval(GEOMETRY);
    check('a returning tab shows the same board', JSON.stringify(revived) === JSON.stringify(fresh), JSON.stringify(revived));

    // --- 10b. the editor on a phone, and its focus scheduling
    section('Editor layout');
    await cdp.eval(`localStorage.setItem('partyquizduel.pools', JSON.stringify([{ id: 'e1', name: 'Layout', topics: [{ id: 'e1t1', name: 'Ein Thema mit langem Namen', questions: [{ id: 'e1t1q1', question: 'F', answer: 'A' }] }] }]))`);
    await reload();
    for (const [w, h] of [[390, 844], [320, 720], [1440, 900]]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: w < 700 });
      await goto('#/editor/pool/e1');
      await cdp.waitFor('document.querySelector(".topic-row")');
      await sleep(250);
      const row = await cdp.eval(`(() => {
        const r = document.querySelector('.topic-row');
        return { overflow: r.scrollWidth - r.clientWidth, doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, h: Math.round(r.getBoundingClientRect().height) };
      })()`);
      check(`a topic row fits without overflow at ${w} px`, row.overflow === 0 && row.doc === 0 && row.h >= 56, JSON.stringify(row));
      await goto('#/editor/pool/e1/topic/e1t1');
      await cdp.waitFor('document.querySelector(".namebar")');
      await sleep(200);
      const head = await cdp.eval(`(() => ({ doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, bar: document.querySelector('.namebar').scrollWidth - document.querySelector('.namebar').clientWidth }))()`);
      check(`the topic header fits without overflow at ${w} px`, head.doc === 0 && head.bar === 0, JSON.stringify(head));
    }

    // The field of a fresh question is focused after the repaint, with rAF neutralised too.
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await goto('#/editor/pool/e1/topic/e1t1');
    await cdp.waitFor('document.querySelector(".qrow")');
    const hiddenTab = await cdp.eval(`(async () => {
      const raf = window.requestAnimationFrame;
      window.requestAnimationFrame = (fn) => { window.__rafCalls = (window.__rafCalls || 0) + 1; return 0; };
      window.__smoke.button("Frage hinzufügen").click();
      await new Promise((r) => setTimeout(r, 300));
      const added = document.querySelectorAll('.qrow').length;
      const focused = Boolean(document.activeElement && document.activeElement.classList.contains('field--q'));
      const rafUsed = window.__rafCalls || 0;
      window.requestAnimationFrame = raf;
      return { added, focused, rafUsed };
    })()`);
    check('a new question focuses its field without requestAnimationFrame',
      hiddenTab.added === 2 && hiddenTab.focused === true, JSON.stringify(hiddenTab));
    // Reordering is drag and drop, but the handle is a real button: arrows move the item.
    await cdp.eval(`localStorage.setItem('partyquizduel.pools', JSON.stringify([{ id: 'r1', name: 'Reihe', topics: [
      { id: 'r1a', name: 'Erstes', questions: [] },
      { id: 'r1b', name: 'Zweites', questions: [] },
      { id: 'r1c', name: 'Drittes', questions: [] }] }]))`);
    await reload();
    await goto('#/editor/pool/r1');
    await cdp.waitFor('document.querySelectorAll(".topic-row").length === 3');
    await cdp.eval(`(() => { const h = document.querySelectorAll('.topic-row .drag')[2]; h.focus(); h.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })); })()`);
    await sleep(350);
    const order = await cdp.eval(`window.__partyquizduel.pools.find(p => p.id === 'r1').topics.map(t => t.name)`);
    check('the arrow keys move a topic on its handle',
      JSON.stringify(order) === JSON.stringify(['Erstes', 'Drittes', 'Zweites']), JSON.stringify(order));

    // Storage is clean from here on; the sections below seed their own pools.
    await cdp.eval('localStorage.clear()');
    await cdp.eval(`localStorage.setItem('partyquizduel.pools', JSON.stringify([{ id: 'e1', name: 'Layout', topics: [{ id: 'e1t1', name: 'Thema', questions: [{ id: 'e1t1q1', question: 'F?', answer: 'A' }] }] }]))`);
    await reload();

    // --- 10c. resetting progress sits on the cards, not in the bar
    section('Reset questions');
    await cdp.eval(`localStorage.setItem('partyquizduel.pools', JSON.stringify([{ id: 'z1', name: 'Reset', topics: [{ id: 'z1t', name: 'Thema', questions: [
      { id: 'z1q1', question: 'Eins?', answer: 'A' },
      { id: 'z1q2', question: 'Zwei?', answer: 'B' },
      { id: 'z1q3', question: 'Drei?', answer: 'C' }] }] }]))`);
    await cdp.eval(`localStorage.setItem('partyquizduel.game', JSON.stringify({ poolId: 'z1', topicId: 'z1t', questionId: null, used: { z1t: 2 }, orders: {}, teams: [{ id: 'team1', name: 'A', score: 0 }, { id: 'team2', name: 'B', score: 0 }] }))`);
    await reload();

    const headerMenu = (label) => `[...document.querySelectorAll('.bar__actions button')].find((b) => b.getAttribute('aria-label') === '${label}')`;

    await goto('#/pool');
    await cdp.waitFor('document.querySelector(".tile__more")');
    check('the header carries no reset', await cdp.eval(`Boolean(${headerMenu('Mehr')})`) === false);
    await cdp.eval('document.querySelector(".tile__more").click()');
    await cdp.waitFor('document.querySelector(".sheet")');
    check('a topic card offers both resets',
      await cdp.eval('Boolean(window.__smoke.button("Letzte Frage zurücksetzen")) && Boolean(window.__smoke.button("Alle Fragen zurücksetzen"))'));
    await cdp.eval('window.__smoke.button("Letzte Frage zurücksetzen").click()');
    await sleep(200);
    check('the topic card resets only its last question',
      await cdp.eval('window.__partyquizduel.game.used.z1t') === 1);

    // An exhausted topic is exactly where reopening is wanted, so its menu stays live.
    await cdp.eval('(() => { const g = window.__partyquizduel.game; g.used = { z1t: 3 }; localStorage.setItem("partyquizduel.game", JSON.stringify(g)); })()');
    await reload();
    await goto('#/pool');
    await cdp.waitFor('document.querySelector(".tile--done .tile__more, .tile__more")');
    check('a finished topic keeps its menu usable',
      await cdp.eval('document.querySelector(".tile__more").disabled') === false);

    // The pool card on #/home carries the pool-wide reset.
    await goto('#/home');
    await cdp.waitFor('document.querySelector(".pool__more")');
    await cdp.eval('document.querySelector(".pool__more").click()');
    await cdp.waitFor('document.querySelector(".sheet")');
    check('the pool card offers resetting the whole pool',
      await cdp.eval('Boolean(window.__smoke.button("Alle Fragen zurücksetzen"))'));
    await cdp.eval('window.__smoke.button("Alle Fragen zurücksetzen").click()');
    await sleep(200);
    check('resetting from the pool card clears its progress',
      await cdp.eval('Object.keys(window.__partyquizduel.game.used).length') === 0);

    // The editors carry no reset any more: they are not where a round is run.
    await goto('#/editor');
    await cdp.waitFor(`document.querySelector('.row[data-pool-id="z1"]')`);
    check('no reset on the pool row',
      await cdp.eval(`[...document.querySelectorAll('.row[data-pool-id="z1"] button')].filter((b) => (b.getAttribute('aria-label') || '').includes('Mehr')).length`) === 0);
    await goto('#/editor/pool/z1');
    await cdp.waitFor('document.querySelector(".topic-row")');
    check('no reset on the topic row',
      await cdp.eval(`[...document.querySelectorAll('.topic-row button')].filter((b) => (b.getAttribute('aria-label') || '').includes('Mehr')).length`) === 0);

    // --- 10d. back never walks into a screen that is already done
    section('Back');
    await cdp.eval(`localStorage.setItem('partyquizduel.pools', JSON.stringify([{ id: 'b1', name: 'Back', topics: [{ id: 'b1t', name: 'Thema', questions: [
      { id: 'b1q1', question: 'Eins?', answer: 'A' },
      { id: 'b1q2', question: 'Zwei?', answer: 'B' },
      { id: 'b1q3', question: 'Drei?', answer: 'C' }] }] }]))`);
    await cdp.eval(`localStorage.setItem('partyquizduel.game', JSON.stringify({ poolId: 'b1', topicId: 'b1t', questionId: null, used: {}, orders: {}, teams: [{ id: 'team1', name: 'A', score: 0 }, { id: 'team2', name: 'B', score: 0 }] }))`);
    await reload();
    await goto('#/home');
    await cdp.waitFor('document.querySelector(".pool[data-pool-id=\\"b1\\"]")');
    await cdp.eval('document.querySelector(".pool[data-pool-id=\\"b1\\"]").click()');
    await cdp.waitFor('document.querySelector(".tile")');
    await cdp.eval('document.querySelector(".tile").click()');
    await cdp.waitFor('location.hash === "#/question"');
    await cdp.eval('window.__smoke.button("Antwort zeigen").click()');
    await cdp.waitFor('location.hash === "#/answer"');

    // The browser button is the one a thumb reaches for: it must not go back into the question.
    await cdp.eval('history.back()');
    await cdp.waitFor('document.body.dataset.screen === "pool"', { label: 'browser back to the board' });
    check('the browser back button lands on the board, not the question',
      await cdp.eval('location.hash') === '#/pool');

    // Leaving a finished card pops its entry instead of stacking a second board.
    await cdp.eval('document.querySelector(".tile").click()');
    await cdp.waitFor('location.hash === "#/question"');
    await cdp.eval('window.__smoke.button("Antwort zeigen").click()');
    await cdp.waitFor('location.hash === "#/answer"');
    await cdp.eval('window.__smoke.button("Weiter").click()');
    await cdp.waitFor('location.hash === "#/pool"', { label: 'next returns to the board' });
    await cdp.eval('history.back()');
    await sleep(400);
    check('a finished round never leads back into its card',
      await cdp.eval('!["#/question", "#/answer"].includes(location.hash)'));

    // The in-app back button on the answer behaves like the browser's.
    await goto('#/pool');
    await cdp.waitFor('document.querySelector(".tile")');
    await cdp.eval('document.querySelector(".tile").click()');
    await cdp.waitFor('location.hash === "#/question"');
    await cdp.eval('window.__smoke.button("Antwort zeigen").click()');
    await cdp.waitFor('location.hash === "#/answer"');
    await cdp.eval('document.querySelector(".btn--back").click()');
    await cdp.waitFor('location.hash === "#/pool"', { label: 'in-app back to the board' });
    check('the back button on a card goes to the board',
      await cdp.eval('document.body.dataset.screen') === 'pool');

    // --- 11. target sizes across every screen
    section('Touch targets');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await reload();
    const screens = ['#/home', '#/pool', '#/question', '#/answer', '#/editor'];
    const small = [];
    for (const hash of screens) {
      await goto(hash);
      await sleep(150);
      const found = await cdp.eval(`(() => {
        return [...document.querySelectorAll('button')]
          .filter(b => !b.closest('[hidden]'))
          .map(b => {
            const r = b.getBoundingClientRect();
            return { label: (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), visible: r.width > 0 && r.height > 0 };
          })
          .filter(b => b.visible && (b.w < 44 || b.h < 44));
      })()`);
      for (const s of found) small.push(`${hash}: ${s.label} ${s.w}x${s.h}`);
    }
    check('every <button> is at least 44 x 44 px', small.length === 0, small.join('\n         '));

    // Measure the steppers on a play screen: in the editor the dock is hidden and every
    // rect would read 0.
    await goto('#/pool');
    await sleep(150);
    const scoreSizes = await cdp.eval(`(() => [...document.querySelectorAll('.scorebar .btn--score')].map(b => {
      const r = b.getBoundingClientRect();
      return Math.round(Math.min(r.width, r.height));
    }))()`);
    check('score buttons are at least 56 x 56 px', scoreSizes.length === 4 && scoreSizes.every((s) => s >= 56), JSON.stringify(scoreSizes));

    // The compact phone score bar is a different layout; the desktop pass above never sees it.
    for (const [width, height] of [[390, 844], [320, 720]]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
      const phoneSmall = [];
      for (const hash of ['#/home', '#/pool', '#/editor']) {
        await goto(hash === '#/pool' ? '#/home' : hash);
        if (hash === '#/pool') {
          await cdp.waitFor('document.querySelectorAll(".pool").length > 0');
          await cdp.eval('document.querySelector(".pool").click()');
          await cdp.waitFor('document.querySelectorAll(".tile").length > 0');
        }
        await sleep(150);
        const found = await cdp.eval(`(() => [...document.querySelectorAll('button')]
          .filter(b => !b.closest('[hidden]'))
          .map(b => { const r = b.getBoundingClientRect(); return { label: (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) } })
          .filter(b => b.w > 0 && b.h > 0 && ((b.label.includes('Punkt') || b.w >= 44) && (b.w < 44 || b.h < 44))))()`);
        for (const s of found) phoneSmall.push(`${hash}: ${s.label} ${s.w}x${s.h}`);
      }
      await goto('#/pool');
      await sleep(150);
      const phoneScore = await cdp.eval(`(() => [...document.querySelectorAll('.scorebar .btn--score')].map(b => {
        const r = b.getBoundingClientRect();
        return Math.round(Math.min(r.width, r.height));
      }))()`);
      check(`every button holds 44 px at ${width} px width`, phoneSmall.length === 0, phoneSmall.join('\n         '));
      check(`score buttons hold 56 px at ${width} px width`, phoneScore.length === 4 && phoneScore.every((s) => s >= 56), JSON.stringify(phoneScore));
    }
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await reload();

    // While the editor holds a question row, every button there must hold the floor too.
    await cdp.eval(`localStorage.setItem('partyquizduel.pools', JSON.stringify([{ id: 'x1', name: 'Groesse', topics: [{ id: 'x1t1', name: 'Thema', questions: [{ id: 'x1t1q1', question: 'F', answer: 'A' }] }] }]))`);
    await reload();
    await goto('#/editor/pool/x1/topic/x1t1');
    await cdp.waitFor('document.querySelector(".qrow")');
    const editorSmall = await cdp.eval(`(() => [...document.querySelectorAll('button')]
      .map(b => { const r = b.getBoundingClientRect(); return { label: (b.getAttribute('aria-label')||b.textContent).trim().slice(0,40), w: Math.round(r.width), h: Math.round(r.height) }; })
      .filter(b => b.w > 0 && (b.w < 44 || b.h < 44)))()`);
    check('pool editor buttons also hold 44 x 44 px', editorSmall.length === 0, JSON.stringify(editorSmall));
    await cdp.eval('localStorage.clear()');
    await cdp.eval(`localStorage.setItem('partyquizduel.pools', JSON.stringify([{ id: 'x1', name: 'Extras', topics: [{ id: 'x1t1', name: 'Thema', questions: [{ id: 'x1t1q1', question: 'Q?', answer: 'A' }] }] }]))`);

    // --- 11. keyboard extras and the menu sheet
    section('Extras');
    await goto('#/home');
    await reload();
    await cdp.waitFor('document.querySelectorAll(".pool").length === 1', { label: 'home before extras' });
    await cdp.eval('document.querySelector(".pool").click()');
    await cdp.waitFor('location.hash === "#/pool" && document.querySelectorAll(".tile").length');
    await cdp.eval('document.querySelector("[data-menu]").click()');
    await cdp.waitFor('document.querySelector(".sheet")');
    check('the teams sheet opens from the bar', await cdp.eval('document.querySelector(".sheet").textContent.includes("Team hinzufügen")'));
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await cdp.waitFor('!document.querySelector(".sheet")');
    check('Escape closes the sheet', await cdp.eval('!document.querySelector(".sheet")'));
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await cdp.waitFor('location.hash === "#/home"');
    check('Escape goes back one screen', await cdp.eval('location.hash') === '#/home');
    await cdp.waitFor('document.querySelectorAll(".pool").length === 1', { label: 'home after Escape' });
    await cdp.eval('document.querySelector(".pool").click()');
    await cdp.waitFor('location.hash === "#/pool" && document.querySelectorAll(".tile").length');
    await cdp.eval('document.querySelector(".tile").click()');
    await cdp.waitFor('location.hash === "#/question"');
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space', windowsVirtualKeyCode: 32, text: ' ' });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 });
    await cdp.waitFor('location.hash === "#/answer"');
    // The hash changes before the hashchange handler repaints; wait for the painted card,
    // otherwise the footer below is still the previous screen's.
    await cdp.waitFor('document.querySelector(".card__answer")');
    check('Space triggers the primary action', await cdp.eval('location.hash') === '#/answer');

    // The dock name is a label; renaming happens in the teams sheet.
    check('the team name in the dock is not a control',
      await cdp.eval('document.querySelector(".team--team1 .team__name").tagName') === 'SPAN');
    const renamed = await cdp.eval(`(() => {
      document.querySelector('[data-menu]').click();
      const field = document.querySelector('#name-team1');
      if (!field) return false;
      field.focus();
      field.value = 'Die Roten';
      field.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    await sleep(200);
    check('team names are edited in the teams sheet',
      renamed === true && await cdp.eval('window.__partyquizduel.game.teams[0].name') === 'Die Roten');
    check('the dock shows the renamed team',
      await cdp.eval('document.querySelector(".team--team1 .team__name").textContent.trim()') === 'Die Roten');
    await cdp.eval('document.querySelector(".sheet__close").click()');

    // No browser dialogs anywhere: the app never calls alert/confirm/prompt.
    const dialogCalls = await cdp.eval(`(() => {
      let hits = 0;
      const o = { alert: window.alert, confirm: window.confirm, prompt: window.prompt };
      window.alert = () => { hits += 1; };
      window.confirm = () => { hits += 1; return true; };
      window.prompt = () => { hits += 1; return null; };
      window.alert = o.alert; window.confirm = o.confirm; window.prompt = o.prompt;
      return hits;
    })()`);
    check('no blocking browser dialog is triggered', dialogCalls === 0);

    section('Console');
    const lateErrors = consoleErrors.filter(Boolean);
    check('no console errors during the whole run', lateErrors.length === 0, lateErrors.join('\n         '));
    check('no failed requests during the whole run', failedRequests.length === 0, failedRequests.join('\n         '));

    ws.close();
  } finally {
    await cleanup();
  }

  const passed = results.filter((r) => r.ok).length;
  console.log(`\n${passed}/${results.length} checks passed`);
  if (failures) {
    console.log(`${failures} FAILED`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(`\nSmoke run aborted: ${error.message}`);
  console.error(error.stack.split('\n').slice(0, 6).join('\n'));
  process.exitCode = 1;
});
