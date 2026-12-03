// `npm run snapshot` — turn the live atlas.db into a self-contained, read-only
// static site under dist/, deployable to any plain static host with no server and
// no database behind it.
//
// The public pages (the front page with the receptor pages inside it, and the
// medication page) already run offline: each embeds its full dataset and
// only *overlays* live values via fetch('/api/...'), inside a try/catch that keeps
// the embedded data when the API is unreachable. So publishing is two moves:
//   1. Emit the five read-only API payloads as static JSON (reusing the exact same
//      query functions the server uses, so the snapshot can never drift in shape).
//   2. Copy the pages and inject a tiny shim that reroutes those five /api paths to
//      the bundled JSON. The pages' own code runs unchanged, so the published site
//      is visually and behaviourally identical to the live one — just frozen.
// The Conservator's Desk (the old, server-backed editor) is deliberately left out; the
// public site is strictly read-only. The hosted Desk's single file ships too, but only
// as an unlinked fallback at /desk/ — see step 4b below.

import { readFile, writeFile, rm, mkdir, copyFile, cp, access } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { openDb } from '../db/index.js';
import { atlasVolume, cabinetBinding, ledgerClinical, archiveNarrative } from '../lib/queries.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(HERE, '..', 'public');

// data file -> how to build it from the DB. These mirror, one for one, the five
// read-only GET endpoints the volume pages fetch (see the SHIM map below).
function dataFiles(db) {
  return {
    'cabinet.json':          atlasVolume(db, 'cabinet'),
    'cabinet-binding.json':  cabinetBinding(db),
    'ledger.json':           atlasVolume(db, 'ledger'),
    'ledger-clinical.json':  ledgerClinical(db),
    'archive-narrative.json': archiveNarrative(db),
  };
}

// Injected at the top of each volume page's <head>. Wraps window.fetch so the five
// known /api paths resolve to the bundled JSON instead. Paths are RELATIVE so the
// bundle works at a domain root or a /repo/ subpath (e.g. GitHub Pages). Any other
// URL passes straight through; a missing file still leaves the page's own offline
// fallback intact. Data files are fetched with cache: 'no-store': GitHub Pages sends
// max-age=600, so a reload after a publish would otherwise show the old data for ten minutes.
const SHIM = `<script>
/* Published snapshot: read-only API served as bundled static JSON. */
(function () {
  var MAP = {
    '/api/atlas/cabinet': 'data/cabinet.json',
    '/api/atlas/cabinet/binding': 'data/cabinet-binding.json',
    '/api/atlas/ledger': 'data/ledger.json',
    '/api/atlas/ledger/clinical': 'data/ledger-clinical.json',
    '/api/atlas/archive/narrative': 'data/archive-narrative.json'
  };
  var real = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url);
    return real(MAP[url] || input, MAP[url] ? Object.assign({}, init, { cache: 'no-store' }) : init);
  };
})();
</script>
`;

// The site is two pages: the front page with every receptor's page inside it, and the
// medication page. The old dashboard and clinical table stay in public/ only as the
// files the seed reads; they are not published.
const VOLUME_PAGES = [
  'receptor-function.html',   // front page and receptor pages
  'cabinet-medication.html',  // one medication, or two side by side
];
const STANDALONE_PAGES = [];
const SHELL = 'receptor-function.html';                // also served at / -> index.html

// Shared CSS/JS that every page links RELATIVELY (assets/tokens.css, …). Copied
// wholesale so the bundle is self-contained and works at a domain root or a
// /repo/ subpath. Pages reference these with relative hrefs — see SHIM above.
const ASSET_DIR = 'assets';

// The commit this bundle is built from: GitHub Actions' GITHUB_SHA, else the local HEAD,
// else "uncommitted". Written to data/build.json so the Desk can tell when its publish is live.
function buildCommit() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try { return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: join(HERE, '..'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || 'uncommitted'; }
  catch { return 'uncommitted'; }
}

function injectShim(html) {
  // Every page has exactly one <head>; place the shim first so it wraps fetch
  // before any page script runs.
  return html.replace('<head>', '<head>\n' + SHIM);
}

// Remove any link from the front page to the Conservator's Desk — the editor is local-only and
// must not appear on the public site. Matches the whole <a href="…desk…">…</a>.
function scrubDeskLink(html) {
  return html.replace(/<a\b[^>]*href="the-conservators-desk\.html"[^>]*>[\s\S]*?<\/a>\s*/i, '');
}

/**
 * Fail the build if any published page references an assets/ file that isn't in
 * the bundle. Without this guard, extracting a new shared file silently ships an
 * unstyled site — a failure that only shows up in production.
 */
export async function verifyAssetRefs(outDir, pages) {
  for (const page of pages) {
    const html = await readFile(join(outDir, page), 'utf8');
    for (const m of html.matchAll(/(?:href|src)="(assets\/[^"]+)"/g)) {
      try { await access(join(outDir, m[1])); }
      catch { throw new Error(`publish: ${page} references missing asset ${m[1]}`); }
    }
  }
}

/**
 * Build the static snapshot from an open DB handle into `outDir`. Pure enough to
 * test: pass a seeded in-memory/temp DB and any output dir.
 */
export async function publish(db, outDir) {
  await rm(outDir, { recursive: true, force: true });
  await mkdir(join(outDir, 'data'), { recursive: true });

  // Shared assets first — the guard at the end checks every page reference
  // against what actually landed here.
  await cp(join(PUBLIC, ASSET_DIR), join(outDir, ASSET_DIR), { recursive: true });

  // 1. Data payloads (reusing the server's own query functions).
  for (const [name, payload] of Object.entries(dataFiles(db)))
    await writeFile(join(outDir, 'data', name), JSON.stringify(payload, null, 2));
  await writeFile(join(outDir, 'data', 'build.json'),
    JSON.stringify({ commit: buildCommit(), builtAt: new Date().toISOString() }, null, 2));

  // 2. Volume pages: reroute /api -> bundled JSON, keep everything else.
  for (const page of VOLUME_PAGES) {
    const html = injectShim(await readFile(join(PUBLIC, page), 'utf8'));
    await writeFile(join(outDir, page), html);
  }

  // 3. The front page, minus any Desk affordance, as index.html so a static host serves
  //    it at /. Its iframe/link paths are relative and resolve inside dist/.
  //    It is already written under its own name in step 2, which is what pages link to.
  const shell = scrubDeskLink(await readFile(join(outDir, SHELL), 'utf8'));
  await writeFile(join(outDir, 'index.html'), shell);

  // 4. Fully standalone pages, verbatim.
  for (const page of STANDALONE_PAGES)
    await copyFile(join(PUBLIC, page), join(outDir, page));

  // 4b. The hosted Desk's fallback: the same single file the artifact publishes, reachable
  // without claude.ai. Deliberately unlinked from every page; it writes nothing.
  await mkdir(join(outDir, 'desk'), { recursive: true });
  await copyFile(join(HERE, '..', 'desk', 'desk.html'), join(outDir, 'desk', 'index.html'));

  // 5. Guard the invariant: nothing in the published bundle may reference the Desk.
  for (const page of ['index.html', SHELL, ...VOLUME_PAGES, ...STANDALONE_PAGES]) {
    const html = await readFile(join(outDir, page), 'utf8');
    if (html.includes('the-conservators-desk'))
      throw new Error(`publish: ${page} still references the Conservator's Desk`);
  }

  // 6. Guard the other invariant: no page may reference an asset we didn't ship.
  await verifyAssetRefs(outDir, ['index.html', ...VOLUME_PAGES, ...STANDALONE_PAGES]);
}

// CLI: read the live DB as-is and build into dist/. Publishing is strictly a read
// of the current content — it never seeds or otherwise mutates atlas.db, so a
// snapshot can't disturb what you're editing at the Desk. Run `npm run migrate`
// first if the DB is empty.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const outDir = join(HERE, '..', 'dist');
  const db = openDb();
  const { c } = db.prepare('SELECT COUNT(*) c FROM receptors').get();
  if (c === 0) console.warn('warning: atlas.db has no receptors — run `npm run migrate` first, or the snapshot will be empty.');
  await publish(db, outDir);
  db.close();
  console.log(`Snapshot of ${c} receptors written to ${outDir}`);
}
