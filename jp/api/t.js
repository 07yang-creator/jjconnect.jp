// GET /t/<slug>  (rewritten to /api/t?slug=)
// The topic page shell with that topic's title and summary in its share card (see lib/card.js).
import { ORIGIN, SITE, SLUG, filled, findTopic, plainLink, sendShell } from '../lib/card.js';

// Resolved relative to this module (like content/index.json in lib/store.js), so Vercel bundles it.
const SHELL = new URL('../t/index.html', import.meta.url);

export default async function handler(req, res) {
  const slug = String(req.query.slug || '');
  await sendShell(res, SHELL, `/t/?s=${encodeURIComponent(slug)}`, async () => {
    if (!SLUG.test(slug)) return null;
    const t = await findTopic(slug);
    if (!t || !filled(t.title)) return null;
    return {
      title: `${t.title} | ${SITE}`,
      description: t.summary,
      url: plainLink(req, ['slug']) ? `${ORIGIN}/t/${slug}` : undefined,
    };
  });
}
