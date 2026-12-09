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
 * site/pages.json "single" lists hand-written pages that exist in one language only (privacy, terms, …).
 *
 * Share cards: every page in site/pages.json (generated, static and single, in every language) gets Open Graph +
 * X card tags (site/pages.json "share") in a marked block after its hreflang links. Their text is the page's own
 * <title> and <meta name="description">, so they add no wording of their own. In hand-written pages this script
 * owns only that block: change the title or description by hand, then run the build; --check fails while it is stale.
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

// 4. Share cards (Open Graph + X), made from the page's own title, description and address.
const share = config.share || {};
for (const k of ['siteName', 'image', 'imageWidth', 'imageHeight', 'imageAlt']) {
  if (!share[k]) problems.push(`site/pages.json: share.${k} is missing`);
}
if (share.image && !existsSync(join(PUBLIC, share.image))) problems.push(`share image public${share.image} is missing`);
for (const l of config.langs) if (!l.ogLocale) problems.push(`site/pages.json: ${l.code} has no ogLocale`);

const SHARE_BLOCK = /^[ \t]*<!-- share card\b[\s\S]*?<!-- \/share card -->\n/m;
const attr = (s) => String(s).replace(/\s+/g, ' ').trim().replace(/"/g, '&quot;');

// card: { url, type, locales: [own, ...alternates] }. The page's description is used when it has one.
function withShareCard(html, card, where) {
  html = html.replace(SHARE_BLOCK, '');
  const title = html.match(/<title>([\s\S]*?)<\/title>/i);
  const desc = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  const lines = [...html.matchAll(/^([ \t]*)<link rel="alternate" hreflang=[^\n]*\n/gm)];
  const at = lines.length
    ? lines[lines.length - 1]
    : html.match(/^([ \t]*)<meta\s+name="description"[^\n]*\n/im) || html.match(/^([ \t]*)<title>[^\n]*<\/title>[^\n]*\n/im);
  if (!title || !at || !card.locales[0]) {
    problems.push(`${where}: a share card needs the page's <title> (on its own line) and its language`);
    return html;
  }
  const tags = [
    ['property', 'og:site_name', share.siteName],
    ['property', 'og:type', card.type],
    ['property', 'og:title', title[1]],
    ...(desc ? [['property', 'og:description', desc[1]]] : []),
    ['property', 'og:url', card.url],
    ['property', 'og:locale', card.locales[0]],
    ...card.locales.slice(1).map((l) => ['property', 'og:locale:alternate', l]),
    ['property', 'og:image', ORIGIN + share.image],
    ['property', 'og:image:width', share.imageWidth],
    ['property', 'og:image:height', share.imageHeight],
    ['property', 'og:image:alt', share.imageAlt],
    ['name', 'twitter:card', 'summary_large_image'],
  ];
  const block = [
    '<!-- share card (Open Graph / X): written by scripts/build-site.mjs from this page\'s title and description -->',
    ...tags.map(([key, name, value]) => `<meta ${key}="${name}" content="${attr(value)}">`),
    '<!-- /share card -->',
  ].map((line) => at[1] + line + '\n').join('');
  const pos = at.index + at[0].length;
  return html.slice(0, pos) + block + html.slice(pos);
}

const cardFor = (lang, page, type) => ({
  url: ORIGIN + urlFor(lang, page.path),
  type: page.ogType || type,
  locales: [lang, ...config.langs.filter((l) => l !== lang)].map((l) => l.ogLocale),
});

const outputs = [];
for (const page of config.pages) {
  const tpl = readFileSync(join(SITE, 'templates', page.template), 'utf8');
  for (const lang of config.langs) {
    const file = join(PUBLIC, lang.prefix, page.file);
    outputs.push([file, withShareCard(render(tpl, lang, page), cardFor(lang, page, 'website'), page.template)]);
  }
}
// Hand-written pages keep their text; only their share-card block is (re)written.
for (const page of statics) {
  for (const lang of config.langs) {
    const file = join(PUBLIC, lang.prefix, page.file);
    if (!existsSync(file)) continue; // reported above
    outputs.push([file, withShareCard(readFileSync(file, 'utf8'), cardFor(lang, page, 'article'), `public${lang.prefix}/${page.file}`)]);
  }
}
for (const page of config.single || []) {
  const file = join(PUBLIC, page.file);
  if (!existsSync(file)) {
    problems.push(`${page.path}: public/${page.file} is missing`);
    continue;
  }
  const html = readFileSync(file, 'utf8');
  const htmlLang = (html.match(/<html[^>]*\blang="([^"]+)"/i) || [])[1] || '';
  const locale = config.langs.find((l) => l.htmlLang === htmlLang)?.ogLocale || htmlLang.replace('-', '_');
  outputs.push([file, withShareCard(html, { url: ORIGIN + page.path, type: page.ogType || 'website', locales: [locale] }, `public/${page.file}`)]);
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
  let written = 0;
  for (const [f, html] of outputs) {
    if (existsSync(f) && readFileSync(f, 'utf8') === html) continue;
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, html);
    written++;
  }
  const drafts = config.langs.filter((l) => dict[l.code]._status !== 'reviewed' && dict[l.code]._status !== 'locked');
  const same = outputs.length - written;
  console.log(`build-site: wrote ${written} pages` + (same ? `, ${same} already up to date` : '') + (drafts.length ? ` (draft text: ${drafts.map((l) => l.code).join(', ')})` : ''));
}
