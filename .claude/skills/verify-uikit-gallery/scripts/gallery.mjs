#!/usr/bin/env node
/**
 * Drives the UIKit example gallery in headless Chromium and writes proof artifacts.
 *
 *   gallery.mjs check [--url U]
 *       Loads the gallery and fails unless the shell renders without page errors.
 *   gallery.mjs snap --demo <sidebar label> [--category <group>] [--theme light|dark]
 *                    [--name <slug>] [--width 1440] [--height 900] [--url U]
 *       Opens one demo page and captures a screenshot plus an ARIA snapshot of <main>.
 *   gallery.mjs run <journey.mjs> [--name <slug>] [--no-video] [--url U]
 *       Runs a journey module (see journeys/) with video, a step journal and captures.
 *
 * URL: --url, else $VERIFY_URL, else the instance launch.sh recorded for $VERIFY_PORT.
 * Evidence: <repo>/.verify/evidence/<timestamp>-<name>/ (printed at the end).
 * Exit codes: 0 pass, 1 journey/assertion failure, 2 usage or setup error.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = execFileSync('git', ['-C', SCRIPT_DIR, 'rev-parse', '--show-toplevel'], {
  encoding: 'utf8',
}).trim();
const APP_DIR = join(REPO_ROOT, 'examples/basic-react-app');
// Playwright is a devDependency of the example app; reuse that install and its browser.
const appRequire = createRequire(join(APP_DIR, 'package.json'));
const { chromium } = appRequire('playwright');
const { expect } = appRequire('playwright/test');

const usage = (message) => {
  console.error(`gallery: ${message}\nSee the header of ${fileURLToPath(import.meta.url)}.`);
  process.exit(2);
};

function resolveUrl(flagUrl) {
  if (flagUrl) return flagUrl;
  if (process.env.VERIFY_URL) return process.env.VERIFY_URL;
  const port = process.env.VERIFY_PORT ?? '3200';
  const urlFile = join(REPO_ROOT, '.verify/state', port, 'url');
  if (existsSync(urlFile)) return readFileSync(urlFile, 'utf8').trim();
  return usage(`no instance recorded for port ${port}; run launch.sh or pass --url`);
}

/** Lowercase a-z0-9 and dashes only, so a run name can never escape the evidence root. */
function slugify(text) {
  const slug = String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || usage(`name '${text}' has no letters or digits`);
}

/** Creates a new evidence dir; a second run in the same second gets a -2, -3... suffix. */
function createEvidenceDir(name) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const base = `${stamp}-${slugify(name)}`;
  const root = join(REPO_ROOT, '.verify/evidence');
  mkdirSync(root, { recursive: true });
  for (let attempt = 1; ; attempt += 1) {
    const dir = join(root, attempt > 1 ? `${base}-${attempt}` : base);
    try {
      mkdirSync(dir); // not recursive: fails with EEXIST instead of sharing a dir
      return dir;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
  }
}

function gitState() {
  const git = (...args) => execFileSync('git', ['-C', REPO_ROOT, ...args], { encoding: 'utf8' });
  return {
    head: git('rev-parse', 'HEAD').trim(),
    branch: git('rev-parse', '--abbrev-ref', 'HEAD').trim(),
    uncommitted: git('status', '--porcelain').split('\n').filter(Boolean),
  };
}

/** Collects page errors and console errors/warnings so a run can't hide them. */
function watchConsole(page, sink) {
  page.on('pageerror', (error) => sink.push(`[pageerror] ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      sink.push(`[console.${message.type()}] ${message.text()}`);
    }
  });
}

/** User-path helpers: everything goes through visible controls, never store setters. */
function createGallery(page, url) {
  // The sidebar is rendered twice: the desktop column (hidden below 1280 px) and the
  // `Navigation menu` drawer (aria-hidden while closed). Role queries skip both hidden
  // copies, so `sidebarButton` finds whichever one the user can reach right now.
  const sidebarButton = (name) => page.getByRole('button', { name, exact: true });
  // Both copies carry the same aria-current, so the first one, hidden or not, is enough.
  const anySidebarCopy = (name) =>
    page.getByRole('button', { name, exact: true, includeHidden: true }).first();
  const openMenu = page.getByRole('button', { name: 'Open menu' });

  return {
    url,
    async open() {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { level: 1, name: 'OpenZeppelin UI' })).toBeVisible({
        timeout: 60_000,
      });
      await expect(anySidebarCopy('Overview')).toHaveAttribute('aria-current', 'page');
    },
    /**
     * Opens a sidebar demo; pass the collapsible group title for Component Gallery items.
     * Below 1280 px it opens the `Navigation menu` drawer first, as a user would.
     */
    async goTo(label, { category } = {}) {
      const usesDrawer = await openMenu.isVisible();
      if (usesDrawer) {
        await openMenu.click();
        await expect(page.getByRole('dialog', { name: 'Navigation menu' })).toBeVisible();
      }
      if (category) {
        const group = sidebarButton(category);
        if ((await group.getAttribute('aria-expanded')) !== 'true') await group.click();
      }
      await sidebarButton(label).click();
      await expect(anySidebarCopy(label)).toHaveAttribute('aria-current', 'page');
      if (usesDrawer) {
        // The drawer turns aria-hidden at once but slides out over a CSS transition;
        // wait until it has left the viewport so captures show the page, not the drawer.
        await expect(
          page.locator('[role="dialog"][aria-label="Navigation menu"]')
        ).not.toBeInViewport();
      }
      return page.getByRole('main');
    },
    /** The demo <section> whose level-2 heading is exactly `heading`. */
    section(heading) {
      return page.locator('section').filter({
        has: page.getByRole('heading', { level: 2, name: heading, exact: true }),
      });
    },
    /** Sets the theme through the header toggle, the way a user does. */
    async setTheme(theme) {
      const toggle = page.getByRole('button', { name: 'Dark mode' });
      const wantPressed = theme === 'dark' ? 'true' : 'false';
      if ((await toggle.getAttribute('aria-pressed')) !== wantPressed) await toggle.click();
      await expect(toggle).toHaveAttribute('aria-pressed', wantPressed);
    },
  };
}

function createRecorder(page, dir) {
  let captureIndex = 0;
  let stepIndex = 0;
  const journal = join(dir, 'journal.md');
  writeFileSync(journal, `# Journal\n\n`);
  return {
    journal,
    step(text) {
      stepIndex += 1;
      appendFileSync(journal, `${stepIndex}. ${text}\n`);
      console.log(`  step ${stepIndex}: ${text}`);
    },
    /** Screenshot (locator or viewport) plus ARIA snapshot (locator or <main>). */
    async capture(name, { locator, fullPage = false } = {}) {
      captureIndex += 1;
      const base = join(dir, `${String(captureIndex).padStart(2, '0')}-${name}`);
      if (locator) await locator.screenshot({ path: `${base}.png` });
      else await page.screenshot({ path: `${base}.png`, fullPage });
      const aria = await (locator ?? page.getByRole('main')).ariaSnapshot();
      writeFileSync(`${base}.aria.yml`, `${aria}\n`);
      appendFileSync(journal, `   - capture: ${basename(base)}.png, ${basename(base)}.aria.yml\n`);
      return base;
    },
  };
}

async function withPage({ url, dir, video, width = 1440, height = 900 }, body) {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width, height },
    ...(video ? { recordVideo: { dir: join(dir, 'video'), size: { width, height } } } : {}),
  });
  const page = await context.newPage();
  const consoleLines = [];
  watchConsole(page, consoleLines);
  try {
    return await body(page, consoleLines);
  } finally {
    await context.close(); // flushes the video file
    await browser.close();
    if (dir) writeFileSync(join(dir, 'console.log'), consoleLines.join('\n') + '\n');
  }
}

async function commandCheck(values) {
  const url = resolveUrl(values.url);
  await withPage({ url }, async (page, consoleLines) => {
    await createGallery(page, url).open();
    const pageErrors = consoleLines.filter((line) => line.startsWith('[pageerror]'));
    if (pageErrors.length > 0) throw new Error(`page errors:\n${pageErrors.join('\n')}`);
    console.log(`gallery: shell rendered at ${url}`);
  });
}

async function commandSnap(values) {
  if (!values.demo) usage('snap needs --demo <sidebar label>');
  const url = resolveUrl(values.url);
  const dir = createEvidenceDir(values.name ?? values.demo);
  const meta = { command: process.argv.slice(2), url, git: gitState(), startedAt: new Date() };
  await withPage(
    { url, dir, width: Number(values.width), height: Number(values.height) },
    async (page) => {
      const gallery = createGallery(page, url);
      const recorder = createRecorder(page, dir);
      await gallery.open();
      if (values.theme) await gallery.setTheme(values.theme);
      recorder.step(`Open "${values.demo}"${values.category ? ` in ${values.category}` : ''}`);
      await gallery.goTo(values.demo, { category: values.category });
      await recorder.capture('viewport');
      await recorder.capture('full-page', { fullPage: true });
    }
  );
  writeFileSync(join(dir, 'meta.json'), JSON.stringify({ ...meta, verdict: 'captured' }, null, 2));
  console.log(`gallery: evidence at ${dir}`);
}

async function commandRun(journeyPath, values) {
  if (!journeyPath) usage('run needs a journey file');
  const journeyFile = resolve(journeyPath);
  const { default: journey } = await import(pathToFileURL(journeyFile).href);
  if (typeof journey !== 'function') usage(`${journeyFile} has no default export function`);
  const url = resolveUrl(values.url);
  const dir = createEvidenceDir(values.name ?? basename(journeyFile).replace(/\.m?js$/, ''));
  const meta = { journey: journeyFile, url, git: gitState(), startedAt: new Date() };
  let verdict = 'PASS';
  let failure;
  await withPage(
    { url, dir, video: values.video, width: Number(values.width), height: Number(values.height) },
    async (page) => {
      const recorder = createRecorder(page, dir);
      try {
        await journey({ page, expect, gallery: createGallery(page, url), ...recorder });
      } catch (error) {
        verdict = 'FAIL';
        failure = error instanceof Error ? error.message : String(error);
        recorder.step(`FAILED: ${failure.split('\n')[0]}`);
        await recorder.capture('failure').catch(() => {});
      }
    }
  );
  writeFileSync(
    join(dir, 'meta.json'),
    JSON.stringify({ ...meta, finishedAt: new Date(), verdict, failure }, null, 2)
  );
  appendFileSync(join(dir, 'journal.md'), `\nVerdict: ${verdict}\n`);
  console.log(`gallery: ${verdict}, evidence at ${dir}`);
  if (verdict !== 'PASS') {
    console.error(failure);
    process.exit(1);
  }
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    url: { type: 'string' },
    demo: { type: 'string' },
    category: { type: 'string' },
    theme: { type: 'string' },
    name: { type: 'string' },
    width: { type: 'string', default: '1440' },
    height: { type: 'string', default: '900' },
    video: { type: 'boolean', default: true },
    'no-video': { type: 'boolean' },
  },
});
if (values['no-video']) values.video = false;

const [command, ...rest] = positionals;
try {
  if (command === 'check') await commandCheck(values);
  else if (command === 'snap') await commandSnap(values);
  else if (command === 'run') await commandRun(rest[0], values);
  else usage(`unknown command '${command ?? ''}'`);
} catch (error) {
  console.error(`gallery: ${error instanceof Error ? error.message : error}`);
  process.exit(1);
}
