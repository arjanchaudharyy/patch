// Checks the Chrome extension without a browser: every script parses, and the
// manifest is valid MV3 JSON whose referenced files all exist.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

let fail = 0;
const bad = (m) => { fail++; console.log('  ✗', m); };

const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'));
if (manifest.manifest_version !== 3) bad('manifest_version must be 3');
for (const key of ['name', 'version', 'description']) if (!manifest[key]) bad(`manifest is missing "${key}"`);
if (!/^\d+(\.\d+){0,3}$/.test(manifest.version || '')) bad(`version "${manifest.version}" is not a Chrome version`);

const files = new Set();
Object.values(manifest.icons || {}).forEach((f) => files.add(f));
if (manifest.background?.service_worker) files.add(manifest.background.service_worker);
if (manifest.options_ui?.page) files.add(manifest.options_ui.page);
if (manifest.action?.default_popup) files.add(manifest.action.default_popup);
Object.values(manifest.action?.default_icon || {}).forEach((f) => files.add(f));
for (const cs of manifest.content_scripts || []) [...(cs.js || []), ...(cs.css || [])].forEach((f) => files.add(f));
for (const f of files) if (!existsSync(f)) bad(`manifest points to a missing file: ${f}`);

const scripts = readdirSync('.').filter((f) => f.endsWith('.js'));
for (const f of scripts) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
  catch (e) { bad(`${f} does not parse: ${String(e.stderr).split('\n')[0]}`); }
}

console.log(`${files.size} manifest files, ${scripts.length} scripts checked, ${fail} problems`);
process.exit(fail ? 1 : 0);
