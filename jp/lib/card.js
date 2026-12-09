// Share cards for the page shells served by api/t.js (/t/<slug>) and api/v.js (/v/<slug>/<file>).
// Each shell is one HTML file whose script fills in the topic or item. Link-preview crawlers (X, Facebook,
// LINE, LinkedIn, Threads …) read only the HTML and never run that script, so the server puts the same
// title and text the page shows into <title> and the share-card tags. Any failure keeps the generic card.

import fs from 'node:fs';
import { staticIndex, readMeta } from './store.js';

export const ORIGIN = 'https://jp.jjconnect.jp';
export const SITE = '日语学习';
export const SLUG = /^[a-z0-9][a-z0-9-]{1,60}$/;
export const FILE = /^[a-z0-9._-]{1,64}$/i;

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const filled = (v) => typeof v === 'string' && v.trim() !== '';
const clip = (s, max) => {
  const t = String(s).replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max - 1) + '…' : t;
};
const within = (p, ms) => Promise.race([p, new Promise((resolve) => setTimeout(() => resolve(null), ms))]);

// The topic as /api/topics shows it (allTopics in store.js): a Blob overlay overrides the static
// title and summary and adds its items after the static ones.
export async function findTopic(slug) {
  const s = staticIndex().find((t) => t.slug === slug);
  const b = await within(readMeta(slug).catch(() => null), 2500);
  if (!s && !b) return null;
  return {
    title: filled(b?.title) ? b.title : s?.title,
    summary: filled(b?.summary) ? b.summary : s?.summary,
    items: [...(s?.items || []), ...(b?.items || [])],
  };
}

// og:url names the page only when the shared link carries nothing else. A link with a query (?q= / ?n=
// from search, utm_… from a post) keeps its own address, because Facebook and LinkedIn open og:url.
export const plainLink = (req, routeKeys) => Object.keys(req.query || {}).every((k) => routeKeys.includes(k));

// card: { title, description?, url? }
function withCard(html, card) {
  const title = esc(clip(card.title, 200));
  const tags = [
    `<meta property="og:title" content="${title}">`,
    filled(card.description) && `<meta property="og:description" content="${esc(clip(card.description, 300))}">`,
    card.url && `<meta property="og:url" content="${card.url}">`,
  ].filter(Boolean);
  // replacer functions, so a "$&" or "$'" typed into a title stays literal text
  return html
    .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
    .replace(/<meta property="og:title" content="[^"]*">/, () => tags.join('\n'));
}

// Send the shell with its card. makeCard() returns a card, or null to keep the shell's generic one.
// If the shell itself cannot be read, send the visitor to `fallback`, which works without this function.
export async function sendShell(res, shellUrl, fallback, makeCard) {
  let html;
  try {
    html = fs.readFileSync(shellUrl, 'utf8');
  } catch (e) {
    console.error('card: cannot read', String(shellUrl), e?.message || e);
    return res.redirect(307, fallback);
  }
  try {
    const card = await makeCard();
    if (card && filled(card.title)) html = withCard(html, card);
  } catch (e) {
    console.error('card:', e?.message || e);
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // Edge-cached for a few minutes: the page's own data still comes fresh from /api/topics.
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600');
  res.status(200).send(html);
}
