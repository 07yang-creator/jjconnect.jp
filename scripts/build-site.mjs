#!/usr/bin/env node
/**
 * Builds the trilingual pages of www.jjconnect.jp from site/templates + site/i18n.
 *
 *   node scripts/build-site.mjs          write public/index.html, public/about.html,
 *                                        public/zh-tw/…, public/en/…
 *   node scripts/build-site.mjs --check  fail if public/ is out of date (nothing written)
 *   node scripts/build-site.mjs --lock   record the current Japanese text as reviewed
 *   node scripts/build-site.mjs --preview  write pages even with unreviewed Japanese (local look only;
 *                                        the deploy build runs --check, which still refuses them)
 *
 * Every language is stored, human-reviewed text: nothing here translates anything.
 * Japanese is locked: site/i18n/ja.lock.json holds a fingerprint of every reviewed Japanese string,
 * and the build stops if one changed without being re-locked (--lock, after the owner's review).
 *
 * site/pages.json "static" lists hand-written pages (the AIかつよ articles) that must exist in all three languages.
 *
 * Template syntax: {{key}} inserts a string from site/i18n/<lang>.json (raw HTML allowed),
 * {{>name}} inserts site/templates/_name.html, {{#if key}}…{{/if}} keeps the block only when the
 * language has that key, {{@htmlLang}} / {{@alternates}} are filled in by this script.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(root, 'site');
const PUBLIC = join(root, 'public');
const ORIGIN = 'https://www.jjconnect.jp';

const config = JSON.parse(readFileSync(join(SITE, 'pages.json'), 'utf8'));
const mode = process.argv.includes('--check') ? 'check' : process.argv.includes('--lock') ? 'lock' : 'build';

const dict = Object.fromEntries(
  config.langs.map((l) => [l.code, JSON.parse(readFileSync(join(SITE, 'i18n', `${l.code}.json`), 'utf8'))])
);

const fingerprint = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const LOCK = join(SITE, 'i18n', 'ja.lock.json');

if (mode === 'lock') {
  const lock = { _note: 'Reviewed Japanese text. Update only with --lock after the owner has reviewed the change.', _date: new Date().toISOString().slice(0, 10) };
  for (const [k, v] of Object.entries(dict.ja)) if (!k.startsWith('_')) lock[k] = fingerprint(v);
  writeFileSync(LOCK, JSON.stringify(lock, null, 2) + '\n');
  console.log(`Locked ${Object.keys(lock).length - 2} Japanese strings.`);
  process.exit(0);
}

const problems = [];

// 1. Japanese lock
const lockProblems = [];
if (existsSync(LOCK)) {
  const lock = JSON.parse(readFileSync(LOCK, 'utf8'));
  for (const [k, v] of Object.entries(dict.ja)) {
    if (k.startsWith('_')) continue;
    if (!(k in lock)) lockProblems.push(`ja: "${k}" is new and not reviewed yet — review it, then run --lock`);
    else if (lock[k] !== fingerprint(v)) lockProblems.push(`ja: "${k}" changed after review — review it, then run --lock`);
  }
} else {
  lockProblems.push('site/i18n/ja.lock.json is missing — run --lock once the Japanese text is reviewed');
}
const preview = process.argv.includes('--preview');
if (preview && lockProblems.length) {
  console.warn(`build-site --preview: ${lockProblems.length} unreviewed Japanese strings (not deployable until --lock)`);
} else {
  problems.push(...lockProblems);
}

// 2. The localized-page list must match navbar.js and middleware.ts
const statics = config.static || [];
const paths = config.pages.map((p) => p.path).concat(statics.map((p) => p.path));
// Hand-written pages (AIかつよ articles) must exist in every language, so switching always has somewhere to go.
for (const s of statics) {
  for (const l of config.langs) {
    if (!existsSync(join(PUBLIC, l.prefix, s.file))) problems.push(`${s.path}: no ${l.code} version (public${l.prefix}/${s.file})`);
  }
}
const navbar = readFileSync(join(PUBLIC, 'navbar.js'), 'utf8');
const mw = readFileSync(join(root, 'middleware.ts'), 'utf8');
const listIn = (src, name) => {
  const m = src.match(new RegExp(`${name}\\s*=\\s*\\[([^\\]]*)\\]`));
  return m ? [...m[1].matchAll(/'([^']*)'/g)].map((x) => x[1]) : null;
};
for (const [file, src] of [['public/navbar.js', navbar], ['middleware.ts', mw]]) {
  const got = listIn(src, 'LOCALIZED');
  if (!got || got.join() !== paths.join()) problems.push(`${file}: LOCALIZED should be [${paths.map((p) => `'${p}'`).join(', ')}]`);
}

// 3. Render
const partial = (name) => readFileSync(join(SITE, 'templates', `_${name}.html`), 'utf8');
const urlFor = (lang, path) => {
  if (!lang.prefix) return path;
  return path === '/' ? lang.prefix : lang.prefix + path;
};

function render(tpl, lang, page) {
  const d = dict[lang.code];
  let out = tpl;
  for (let i = 0; i < 5 && /\{\{>/.test(out); i++) out = out.replace(/\{\{>([\w-]+)\}\}/g, (_, n) => partial(n));
  out = out.replace(/\{\{#if ([\w.]+)\}\}([\s\S]*?)\{\{\/if\}\}\n?/g, (_, k, body) => (d[k] ? body : ''));
  const alternates = config.langs
    .map((l) => `<link rel="alternate" hreflang="${l.htmlLang}" href="${ORIGIN}${urlFor(l, page.path)}">`)
    .concat(`<link rel="alternate" hreflang="x-default" href="${ORIGIN}${page.path}">`)
    .join('\n');
  out = out.replace(/\{\{@prefix\}\}/g, lang.prefix).replace(/\{\{@htmlLang\}\}/g, lang.htmlLang).replace(/\{\{@alternates\}\}/g, alternates);
  out = out.replace(/\{\{([\w.]+)\}\}/g, (_, k) => {
    if (!(k in d)) {
      problems.push(`${lang.code}: missing "${k}" (${page.template})`);
      return '';
    }
    return d[k];
  });
  return out;
}

const outputs = [];
for (const page of config.pages) {
  const tpl = readFileSync(join(SITE, 'templates', page.template), 'utf8');
  for (const lang of config.langs) {
    const file = join(PUBLIC, lang.prefix, page.file);
    outputs.push([file, render(tpl, lang, page)]);
  }
}

if (problems.length) {
  console.error('build-site: stopped\n  ' + problems.join('\n  '));
  process.exit(1);
}

if (mode === 'check') {
  const stale = outputs.filter(([f, html]) => !existsSync(f) || readFileSync(f, 'utf8') !== html).map(([f]) => f);
  if (stale.length) {
    console.error('build-site --check: out of date, run `npm run build:site`\n  ' + stale.join('\n  '));
    process.exit(1);
  }
  console.log(`build-site --check: ${outputs.length} pages up to date`);
} else {
  for (const [f, html] of outputs) {
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, html);
  }
  const drafts = config.langs.filter((l) => dict[l.code]._status !== 'reviewed' && dict[l.code]._status !== 'locked');
  console.log(`build-site: wrote ${outputs.length} pages` + (drafts.length ? ` (draft text: ${drafts.map((l) => l.code).join(', ')})` : ''));
}
