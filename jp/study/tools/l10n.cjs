#!/usr/bin/env node
/* Build one English / Japanese edition of a lecture page.

     node tools/l10n.cjs <lang> <strings.json> <out.html> <part>...

   Parts are concatenated in order. A part written as ~path gets the UI-string
   replacements from <strings.json> ({"中文原文": "translation", …}, longest key
   first); a plain path (the translated data file) is copied as is. <html lang="zh">
   becomes <lang>.

   Fails when a key no longer occurs in any ~part (the Chinese source changed:
   update the strings file), or when simplified-Chinese-only characters are left
   anywhere outside comments (something was not translated). */
const fs = require('fs');
const [lang, mapFile, out, ...parts] = process.argv.slice(2);
if (!/^(en|ja)$/.test(lang || '') || !out || !parts.length) { console.error('usage: l10n.cjs <en|ja> <strings.json> <out.html> [~]part...'); process.exit(2); }

const map = JSON.parse(fs.readFileSync(mapFile, 'utf8'));
const keys = Object.keys(map).filter((k) => !k.startsWith('_')).sort((a, b) => b.length - a.length);
const used = new Set();
let html = '';
for (const p of parts) {
  const loc = p.startsWith('~');
  let s = fs.readFileSync(loc ? p.slice(1) : p, 'utf8');
  if (loc) {
    for (const k of keys) if (s.includes(k)) { s = s.split(k).join(map[k]); used.add(k); }
  }
  html += s;
}
const stale = keys.filter((k) => !used.has(k));
if (stale.length) { console.error(`l10n ${out}: ${stale.length} key(s) not found in the source (Chinese changed?):\n  ` + stale.slice(0, 10).join('\n  ')); process.exit(1); }

html = html.replace(/<html lang="zh[^"]*">/, `<html lang="${lang}">`);

// characters that exist only in simplified Chinese (never in Japanese text)
const ZH_ONLY = new Set([...'们这说为对时么还过从让词语题种类动后应该级习练讲义记别关样发现问实务书读听见觉间际验证议运车单压长头汉纪给结经济两员术业齐权吗呢吧较须虽简译释']);
// en pages: no Chinese at all. ja pages carry Chinese on purpose (中文 · English annotations and
// example translations, inside lang="zh-CN"), so they are checked on the rendered page instead:
// docs/L10N.md → "Check".
if (lang === 'en') {
  const code = html.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, '');
  const left = [];
  code.split('\n').forEach((line, i) => { const bad = [...line].filter((c) => ZH_ONLY.has(c)); if (bad.length) left.push(`  line ${i + 1}: ${bad.join('')}  …${line.trim().slice(0, 80)}`); });
  if (left.length) { console.error(`l10n ${out}: Chinese left in ${left.length} line(s):\n` + left.slice(0, 15).join('\n')); process.exit(1); }
}

fs.writeFileSync(out, html);
console.log(`  l10n ${lang}: ${out} (${keys.length} UI strings)`);
