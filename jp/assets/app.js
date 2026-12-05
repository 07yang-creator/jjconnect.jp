/* Shared data layer + render helpers */
window.JP = (function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const { t: tr, cat, lang } = window.I18N;
  const KIND = { html: tr('网页'), pdf: 'PDF', md: 'Markdown' };
  const TYPE = { material: tr('资料'), test: tr('测试') };

  // English / Japanese titles and summaries live in /content/i18n.json, keyed by
  // slug and file. The originals stay on `raw` (the wizard edits those).
  let _tr = null;
  const trLoad = () => (lang === 'zh' ? Promise.resolve({})
    : (_tr ||= fetch('/content/i18n.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}))));
  function localize(data, T) {
    for (const t of data.topics) {
      t.raw = { title: t.title, summary: t.summary, category: t.category };
      const L = T[t.slug]?.[lang];
      if (L?.title) t.title = L.title;
      if (L?.summary) t.summary = L.summary;
      for (const i of t.items) {
        const LI = L?.items?.[i.file];
        if (LI?.title) i.title = LI.title;
        if (LI?.note) i.note = LI.note;
        if (LI?.url) i.url = LI.url;   // translated edition of the page itself
      }
    }
    return data;
  }
  // search results come from the server in Chinese: swap in the loaded titles
  function localizeSearch(d, data) {
    if (lang === 'zh' || !data) return d;
    const find = (slug, file) => { const t = data.topics.find((x) => x.slug === slug); return [t, t?.items.find((i) => i.file === file)]; };
    for (const r of d.results || []) { const [t, i] = find(r.slug, r.file); if (t) r.topicTitle = t.title; if (i) r.itemTitle = i.title; }
    for (const w of d.words || []) { const [t, i] = find(w.topic?.slug, w.item?.file); if (t) w.topic.title = t.title; if (i) w.item.title = i.title; }
    for (const x of d.topics || []) { const [t] = find(x.slug); if (t) { x.title = t.title; x.summary = t.summary; } }
    return d;
  }

  let _p = null;
  async function load(force) {
    if (_p && !force) return _p;
    const T = trLoad();
    _p = fetch('/api/topics', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('api ' + r.status))))
      .catch(async () => {
        // static fallback (e.g. plain file server without functions)
        const j = await fetch('/content/index.json', { cache: 'no-store' }).then((r) => r.json());
        return {
          storage: false, fallback: true,
          topics: j.topics.map((t) => ({ ...t, source: 'static', items: t.items.map((i) => ({ ...i, source: 'static', url: `/content/${t.slug}/${i.file}` })) })),
        };
      })
      .then(async (data) => localize(data, await T));
    return _p;
  }

  const isNew = (d) => d && (Date.now() - new Date(d).getTime()) < 7 * 86400e3;
  const fmtDate = (d) => (d ? String(d).slice(0, 10) : '');

  // Mark the matches in the RAW text, then escape: marking escaped text would
  // let a query like "amp" highlight the inside of an &amp; entity.
  function mark(text, terms) {
    let s = String(text ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ');
    for (const t of terms || []) {
      const term = String(t ?? '');
      if (!term) continue;
      s = s.replace(new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (m) => `\u0001${m}\u0002`);
    }
    return esc(s).split('\u0001').join('<mark>').split('\u0002').join('</mark>');
  }

  // A search hit's destination: the viewer, carrying the exact text that matched
  // (not the whole query, which may be several words the page cannot find as one
  // string) plus whatever jump the page declared for itself, e.g. n=42.
  const viewHref = (view, q, link) => `${view}?q=${encodeURIComponent(q ?? '')}${link ? '&' + link : ''}`;
  const snipHTML = (s, terms) => (s.head ? '…' : '') + mark(s.text, terms) + (s.tail ? '…' : '');

  function topicCard(t) {
    const nm = t.items.filter((i) => i.type === 'material').length;
    const nt = t.items.filter((i) => i.type === 'test').length;
    return `<a class="card" href="/t/${esc(t.slug)}">
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <span class="chip">${esc(cat(t.category || '未分类'))}</span>
        ${isNew(t.updated) ? '<span class="chip new">NEW</span>' : ''}
      </div>
      <h3>${esc(t.title)}</h3>
      ${t.summary ? `<p class="sum">${esc(t.summary)}</p>` : ''}
      ${t.tags?.length ? `<div class="tags">${t.tags.slice(0, 5).map((x) => `<span class="tag">${esc(x)}</span>`).join('')}</div>` : ''}
      <div class="meta"><span>📄 ${tr('{n} 资料', { n: nm })}</span><span>✎ ${tr('{n} 测试', { n: nt })}</span><span>${tr('更新 {d}', { d: fmtDate(t.updated) })}</span></div>
    </a>`;
  }

  function itemRow(i, t, opts = {}) {
    const view = `/v/${esc(t.slug)}/${esc(i.file)}`;
    return `<div class="row">
      <div class="ico ${i.type}">${i.type === 'test' ? '問' : i.kind === 'pdf' ? 'PDF' : '資'}</div>
      <div class="body">
        <b><a href="${view}">${esc(i.title)}</a></b>
        <span>${opts.showTopic ? `<a href="/t/${esc(t.slug)}">${esc(t.title)}</a> · ` : ''}${esc(KIND[i.kind] || i.kind)}${i.note ? ' · ' + esc(i.note) : ''}${opts.showDate && i.created ? ' · ' + fmtDate(i.created) : ''}</span>
      </div>
      <div class="act">
        <a class="btn sm primary" href="${view}">${i.type === 'test' ? tr('开始') : tr('打开')}</a>
        <a class="btn sm" href="${esc(i.url)}" target="_blank" rel="noopener" title="${tr('新窗口打开原文件')}">↗</a>
      </div>
    </div>`;
  }

  return { esc, load, topicCard, itemRow, KIND, TYPE, fmtDate, isNew, mark, viewHref, snipHTML, t: tr, cat, lang, localizeSearch };
})();
