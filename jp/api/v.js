// GET /v/<slug>/<file>  (rewritten to /api/v?slug=&file=)
// The viewer shell with that item's title, its note (or the topic summary) in its share card (see lib/card.js).
import { ORIGIN, SITE, SLUG, FILE, filled, findTopic, plainLink, sendShell } from '../lib/card.js';

// Resolved relative to this module (like content/index.json in lib/store.js), so Vercel bundles it.
const SHELL = new URL('../v/index.html', import.meta.url);

export default async function handler(req, res) {
  const slug = String(req.query.slug || '');
  const file = String(req.query.file || '');
  await sendShell(res, SHELL, `/t/${encodeURIComponent(slug)}`, async () => {
    if (!SLUG.test(slug) || !FILE.test(file)) return null;
    const t = await findTopic(slug);
    // same lookup as the viewer's script: the first item with that file name
    const it = t?.items.find((i) => i.file === file);
    if (!it || !filled(it.title)) return null;
    return {
      title: [it.title, t.title, SITE].filter(filled).join(' | '),
      description: filled(it.note) ? it.note : t.summary,
      url: plainLink(req, ['slug', 'file']) ? `${ORIGIN}/v/${slug}/${file}` : undefined,
    };
  });
}
