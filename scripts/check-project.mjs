import { access, readFile } from 'node:fs/promises';

const requiredFiles = [
  'index.html',
  'styles.css',
  'app.js',
  'manifest.webmanifest',
  'service-worker.js',
  'assets/univo-mark.svg',
  'assets/univo-config.js',
  'render.yaml',
];

for (const file of requiredFiles) {
  try {
    await access(file);
  } catch {
    console.error(`Missing required project file: ${file}`);
    process.exitCode = 1;
  }
}

const renderConfig = await readFile('render.yaml', 'utf8');
for (const required of [
  'name: univo-api',
  'runtime: node',
  'buildCommand: npm install && npm run build:api',
  'startCommand: npm run start:api',
  'healthCheckPath: /api/v1/health',
  'value: "false"',
]) {
  if (!renderConfig.includes(required)) {
    console.error(`render.yaml is missing required safe-preview setting: ${required}`);
    process.exitCode = 1;
  }
}
if (/key: DATABASE_URL/.test(renderConfig)) {
  console.error('render.yaml must not request database credentials before a database is provisioned.');
  process.exitCode = 1;
}

const serviceWorker = await readFile('service-worker.js', 'utf8');
if (!/const\s+CACHE_NAME\s*=\s*['"]univo-shell-v12['"]/.test(serviceWorker)) {
  console.error('service-worker.js must use the current app-shell cache version.');
  process.exitCode = 1;
}

const html = await readFile('index.html', 'utf8');
const manifestText = await readFile('manifest.webmanifest', 'utf8');

let manifest;
try {
  manifest = JSON.parse(manifestText);
} catch (error) {
  console.error('manifest.webmanifest is not valid JSON:', error.message);
  process.exit(1);
}

const requiredReferences = [
  'styles.css',
  'app.js',
  'manifest.webmanifest',
];

for (const reference of requiredReferences) {
  if (!html.includes(reference)) {
    console.error(`index.html does not reference ${reference}`);
    process.exitCode = 1;
  }
}

for (const field of ['name', 'short_name', 'start_url', 'display', 'icons']) {
  if (!(field in manifest)) {
    console.error(`manifest.webmanifest is missing required field: ${field}`);
    process.exitCode = 1;
  }
}

if (!Array.isArray(manifest.icons) || manifest.icons.length === 0) {
  console.error('manifest.webmanifest must define at least one icon.');
  process.exitCode = 1;
}


const assistantElements = [
  'id="open-ai"',
  'id="assistant-panel"',
  'id="assistant-input"',
  'id="assistant-send"',
  'id="voice-button"',
  'id="assistant-response"',
  'id="country-filter"',
  'id="city-filter"',
  'id="load-more"',
  'id="reset-search"',
  'id="open-menu"',
  'id="design-popup"',
];
for (const element of assistantElements) {
  if (!html.includes(element)) {
    console.error(`UNIVO AI interface is missing ${element}`);
    process.exitCode = 1;
  }
}

const app = await readFile('app.js', 'utf8');
for (const feature of [
  "document.querySelector('#open-ai')",
  "document.querySelector('#assistant-send')",
  'window.SpeechRecognition',
  "document.querySelector('#close-ai')",
  "document.querySelector('#country-filter')",
  "document.querySelector('#city-filter')",
  "document.querySelector('#reset-search')",
  "resetSearchButton.addEventListener('click'",
  "document.querySelector('#open-menu').addEventListener('click'",
  "function openDesignPopup(view='menu')",
  "params.set('country',country.toUpperCase())",
  "if(category!=='all')params.set('category',category)",
  "params.set('city',city)",
  "countryFilter.addEventListener('keydown'",
  "cityFilter.addEventListener('keydown'",
  "offset:String(discoveryOffset)",
  "pagination?.has_more===true",
  "renderLiveResults(items,append)",
  "article.dataset.category=item.category_slug||categoryForKind(item.kind)",
]) {
  if (!app.includes(feature)) {
    console.error(`UNIVO AI interaction check is missing ${feature}`);
    process.exitCode = 1;
  }
}

if (process.exitCode) {
  console.error('UNIVO project checks failed.');
} else {
  console.log('UNIVO project checks passed.');
}
