// かつよ度 self-test: fold open, pick one, confirm -> reveal every result, highlight the reader's
(function () {
    Array.prototype.forEach.call(document.querySelectorAll('.quiz'), function (quiz) {
        var toggle  = quiz.querySelector('.quiz-toggle');
        var body    = quiz.querySelector('.quiz-body');
        var submit  = quiz.querySelector('.quiz-submit');
        var results = quiz.querySelector('.quiz-results');
        var opts    = Array.prototype.slice.call(quiz.querySelectorAll('.quiz-opt'));
        var badge   = quiz.getAttribute('data-badge') || '';

        toggle.addEventListener('click', function () {
            var opening = body.hasAttribute('hidden');
            if (opening) { body.removeAttribute('hidden'); } else { body.setAttribute('hidden', ''); }
            toggle.setAttribute('aria-expanded', String(opening));
        });

        opts.forEach(function (opt) {
            opt.querySelector('input').addEventListener('change', function () {
                opts.forEach(function (o) { o.classList.toggle('is-checked', o.querySelector('input').checked); });
                submit.disabled = false;
            });
        });

        submit.addEventListener('click', function () {
            var picked = quiz.querySelector('.quiz-opt input:checked');
            if (!picked) return;
            results.removeAttribute('hidden');
            Array.prototype.forEach.call(quiz.querySelectorAll('.quiz-result'), function (row) {
                var mine = row.getAttribute('data-k') === picked.value;
                row.classList.toggle('is-you', mine);
                var head = row.querySelector('h4');
                var old  = head.querySelector('.quiz-badge');
                if (old) { head.removeChild(old); }
                if (mine && badge) {
                    var tag = document.createElement('span');
                    tag.className = 'quiz-badge';
                    tag.textContent = badge;
                    head.appendChild(tag);
                }
            });
        });
    });
})();

// in-page nav: highlight the section the reader is currently in.
// no-ops on pages without an .lp-nav (e.g. the front-page teaser)
(function () {
    var nav = document.querySelector('.lp-nav');
    if (!nav) { return; }
    var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
    var targets = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    function sync() {
        var line = window.innerHeight * 0.35, current = -1;
        targets.forEach(function (el, i) {
            if (el && el.offsetParent !== null && el.getBoundingClientRect().top <= line) { current = i; }
        });
        links.forEach(function (a, i) { a.classList.toggle('is-active', i === current); });
    }
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    sync();
})();

// article footer (pages with <div class="ak-after" data-page="ai-katsuyo-NN">):
// 1. "share" button — copies the whole article as plain text, with a JJCONNECT credit and link
// 2. comments — anyone may post, signed or anonymous; shows at once; admins hide / delete
(function () {
    var host = document.querySelector('.ak-after[data-page]');
    if (!host) { return; }
    var page = host.getAttribute('data-page');
    var htmlLang = (document.documentElement.lang || 'ja').toLowerCase();
    var lang = htmlLang.indexOf('zh') === 0 ? 'zh-tw' : htmlLang.indexOf('en') === 0 ? 'en' : 'ja';
    var T = {
        ja: {
            share: 'この記事を転載する', shareNote: '本文をすべてコピーします。末尾に出典（JJCONNECT・記事のURL）が付きます。',
            copied: 'コピーしました。そのまま貼り付けてお使いください。', copyFail: 'コピーできませんでした。お手数ですが、本文を選択してコピーしてください。',
            credit: function (t, u) { return '――\n出典：AIかつよ「' + t + '」（株式会社JJCONNECT）\n' + u + '\n© 2026 株式会社JJCONNECT　https://www.jjconnect.jp'; },
            comments: 'コメント', name: 'お名前（任意。空欄なら匿名で表示されます）', body: 'ご意見・ご感想をどうぞ', post: '投稿する',
            note: '投稿はすぐに公開されます。運営の判断で、非表示または削除することがあります。',
            anon: '匿名', empty: 'まだコメントはありません。', posting: '送信中…',
            err: '投稿できませんでした。時間をおいて、もう一度お試しください。', rate: '短い時間に続けて投稿されています。少し時間をおいてからお試しください。', long: '2000字以内でお願いします。',
            hide: '非表示にする', show: '表示に戻す', del: '削除', hiddenTag: '非表示中', confirmDel: 'このコメントを削除します。元に戻せません。よろしいですか？'
        },
        'zh-tw': {
            share: '我要轉發', shareNote: '複製全文，結尾附上出處（JJCONNECT 與本文連結）。',
            copied: '已複製全文，直接貼上即可。', copyFail: '無法自動複製，請手動選取全文複製。',
            credit: function (t, u) { return '——\n本文轉載自 JJCONNECT「AIかつよ」：' + t + '\n原文連結：' + u + '\n© 2026 株式会社JJCONNECT　https://www.jjconnect.jp'; },
            comments: '留言', name: '署名（選填，留空即以匿名顯示）', body: '寫下你的想法', post: '送出留言',
            note: '留言送出後會立即公開。我們可能視情況將留言隱藏或刪除。',
            anon: '匿名', empty: '還沒有留言。', posting: '送出中…',
            err: '留言沒有送出，請稍後再試。', rate: '短時間內留言太多次了，請稍後再試。', long: '請在 2000 字以內。',
            hide: '隱藏', show: '恢復顯示', del: '刪除', hiddenTag: '已隱藏', confirmDel: '確定要刪除這則留言嗎？刪除後無法復原。'
        },
        en: {
            share: 'Share this article', shareNote: 'Copies the full text, ending with a credit to JJCONNECT and a link to this article.',
            copied: 'Copied — paste it wherever you like.', copyFail: 'Could not copy automatically. Please select the text and copy it.',
            credit: function (t, u) { return '—\nRepublished from "' + t + '", AIかつよ by JJCONNECT Co., Ltd.\n' + u + '\n© 2026 JJCONNECT Co., Ltd.  https://www.jjconnect.jp'; },
            comments: 'Comments', name: 'Name (optional — leave blank to post anonymously)', body: 'Share your thoughts', post: 'Post comment',
            note: 'Comments appear right away. We may hide or remove a comment at our discretion.',
            anon: 'Anonymous', empty: 'No comments yet.', posting: 'Posting…',
            err: 'Your comment was not posted. Please try again later.', rate: 'Too many comments in a short time. Please wait a little and try again.', long: 'Please keep it under 2,000 characters.',
            hide: 'Hide', show: 'Unhide', del: 'Delete', hiddenTag: 'Hidden', confirmDel: 'Delete this comment? This cannot be undone.'
        }
    }[lang];

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) { e.className = cls; }
        if (text != null) { e.textContent = text; }
        return e;
    }

    // ---- 1. share ---------------------------------------------------------
    var JOIN = lang === 'en' ? ' ' : '';
    var BLOCK = /^(DIV|P|H1|H2|H3|H4|H5|LI|UL|OL|TABLE|THEAD|TBODY|TR|SECTION|DETAILS|SUMMARY|BLOCKQUOTE|PRE|NAV)$/;
    var SKIP = '.lp-nav, .cta-band, .ak-after, .ak-copyright, .quiz, .th-test, .th-skip, .th-contact, .section-num, .ak-deco, script, style, svg, button';
    function textOf(node) {
        var c = node.cloneNode(true);
        Array.prototype.forEach.call(c.querySelectorAll('br'), function (b) { b.replaceWith('\n'); });
        return c.textContent.replace(/[ \t\r\f\v]+/g, ' ').replace(/ *\n */g, '\n').trim();
    }
    function collect(node, out) {
        if (node.matches && node.matches(SKIP)) { return; }
        if (node.tagName === 'TR') {
            var cells = Array.prototype.map.call(node.children, textOf).filter(Boolean);
            if (cells.length) { out.push({ k: 'tr', t: cells.join(' ｜ ') }); }
            return;
        }
        var kids = Array.prototype.slice.call(node.children);
        if (kids.some(function (k) { return BLOCK.test(k.tagName); })) {
            kids.forEach(function (k) { collect(k, out); });
            return;
        }
        var t = textOf(node);
        if (node.tagName === 'H1') { t = t.replace(/\n/g, JOIN); }
        if (t) { out.push({ k: node.tagName === 'LI' ? 'li' : 'p', t: node.tagName === 'LI' ? '・' + t : t }); }
    }
    function articleText() {
        var out = [];
        var hero = document.querySelector('.hero');
        var main = document.querySelector('.container');
        if (hero) { collect(hero, out); }
        if (main) { collect(main, out); }
        var s = '';
        out.forEach(function (b, i) {
            var prev = out[i - 1];
            s += (i === 0 ? '' : prev && prev.k === b.k && b.k !== 'p' ? '\n' : '\n\n') + b.t;
        });
        var h1 = document.querySelector('.hero h1');
        var title = h1 ? textOf(h1).replace(/\n/g, JOIN) : document.title;
        var url = 'https://www.jjconnect.jp' + location.pathname;
        return s + '\n\n' + T.credit(title, url) + '\n';
    }
    function copy(text) {
        if (navigator.clipboard && window.isSecureContext) { return navigator.clipboard.writeText(text); }
        return new Promise(function (ok, fail) {
            var ta = el('textarea');
            ta.value = text;
            ta.style.position = 'fixed'; ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            var done = false;
            try { done = document.execCommand('copy'); } catch (e) { /* fall through */ }
            document.body.removeChild(ta);
            if (done) { ok(); } else { fail(); }
        });
    }

    var share = el('div', 'ak-share');
    var shareBtn = el('button', 'ak-share-btn', T.share);
    shareBtn.type = 'button';
    var shareMsg = el('p', 'ak-share-note', T.shareNote);
    shareMsg.setAttribute('role', 'status');
    shareBtn.addEventListener('click', function () {
        copy(articleText()).then(function () {
            shareMsg.textContent = T.copied;
            shareMsg.classList.add('is-ok');
        }, function () {
            shareMsg.textContent = T.copyFail;
            shareMsg.classList.remove('is-ok');
        });
    });
    share.appendChild(shareBtn);
    share.appendChild(shareMsg);
    host.appendChild(share);

    // ---- 2. comments ------------------------------------------------------
    var box = el('section', 'ak-comments');
    box.id = 'comments';
    var head = el('h2', 'ak-comments-title', T.comments);
    var count = el('span', 'ak-comments-count');
    head.appendChild(count);
    var list = el('div', 'ak-comment-list');
    var form = el('form', 'ak-comment-form');
    form.noValidate = true;
    var nameIn = el('input');
    nameIn.type = 'text'; nameIn.maxLength = 40; nameIn.placeholder = T.name; nameIn.setAttribute('aria-label', T.name);
    var bodyIn = el('textarea');
    bodyIn.rows = 4; bodyIn.maxLength = 2000; bodyIn.placeholder = T.body; bodyIn.setAttribute('aria-label', T.body); bodyIn.required = true;
    var trap = el('input');
    trap.type = 'text'; trap.name = 'website'; trap.tabIndex = -1; trap.autocomplete = 'off'; trap.className = 'ak-hp'; trap.setAttribute('aria-hidden', 'true');
    var row = el('div', 'ak-comment-row');
    var postBtn = el('button', 'ak-comment-post', T.post);
    postBtn.type = 'submit';
    var formMsg = el('p', 'ak-comment-note', T.note);
    formMsg.setAttribute('role', 'status');
    row.appendChild(formMsg);
    row.appendChild(postBtn);
    form.appendChild(nameIn); form.appendChild(bodyIn); form.appendChild(trap); form.appendChild(row);
    box.appendChild(head); box.appendChild(list); box.appendChild(form);
    host.appendChild(box);

    var opened = Date.now();
    var isAdmin = false;
    var items = [];

    function fmt(d) {
        try { return new Date(d).toLocaleDateString(htmlLang, { year: 'numeric', month: 'short', day: 'numeric' }); }
        catch (e) { return String(d).slice(0, 10); }
    }
    function api(method, url, body) {
        return fetch(url, {
            method: method,
            headers: body ? { 'Content-Type': 'application/json' } : undefined,
            body: body ? JSON.stringify(body) : undefined,
            credentials: 'same-origin'
        });
    }
    function render() {
        list.textContent = '';
        var shown = items.filter(function (c) { return c.status === 'visible'; }).length;
        count.textContent = shown ? ' ' + shown : '';
        if (!items.length) { list.appendChild(el('p', 'ak-comment-empty', T.empty)); return; }
        items.forEach(function (c) {
            var item = el('article', 'ak-comment' + (c.status === 'hidden' ? ' is-hidden' : ''));
            var meta = el('div', 'ak-comment-meta');
            meta.appendChild(el('strong', null, c.name || T.anon));
            meta.appendChild(el('time', null, fmt(c.created_at)));
            if (c.status === 'hidden') { meta.appendChild(el('span', 'ak-comment-tag', T.hiddenTag)); }
            item.appendChild(meta);
            item.appendChild(el('p', 'ak-comment-body', c.body));
            if (isAdmin) {
                var tools = el('div', 'ak-comment-tools');
                var toggle = el('button', null, c.status === 'hidden' ? T.show : T.hide);
                toggle.type = 'button';
                toggle.addEventListener('click', function () {
                    var next = c.status === 'hidden' ? 'visible' : 'hidden';
                    api('PATCH', '/api/comments', { id: c.id, status: next }).then(function (r) {
                        if (r.ok) { c.status = next; render(); }
                    });
                });
                var del = el('button', 'is-danger', T.del);
                del.type = 'button';
                del.addEventListener('click', function () {
                    if (!window.confirm(T.confirmDel)) { return; }
                    api('DELETE', '/api/comments?id=' + c.id).then(function (r) {
                        if (r.ok) { items = items.filter(function (x) { return x.id !== c.id; }); render(); }
                    });
                });
                tools.appendChild(toggle); tools.appendChild(del);
                item.appendChild(tools);
            }
            list.appendChild(item);
        });
    }
    function load() {
        api('GET', '/api/comments?page=' + encodeURIComponent(page)).then(function (r) {
            return r.ok ? r.json() : null;
        }).then(function (d) {
            if (!d) { return; }
            isAdmin = !!d.admin;
            items = d.comments || [];
            render();
        }).catch(function () { /* leave the form usable */ });
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        var body = bodyIn.value.trim();
        if (!body) { bodyIn.focus(); return; }
        if (body.length > 2000) { formMsg.textContent = T.long; return; }
        postBtn.disabled = true;
        postBtn.textContent = T.posting;
        api('POST', '/api/comments', {
            page: page, lang: lang, name: nameIn.value.trim(), body: body,
            website: trap.value, t: Date.now() - opened
        }).then(function (r) {
            return r.json().then(function (d) { return { status: r.status, d: d }; });
        }).then(function (res) {
            if (res.status === 200 && res.d.ok) {
                if (res.d.comment) { items.push(res.d.comment); render(); }
                bodyIn.value = '';
                formMsg.textContent = T.note;
                formMsg.classList.remove('is-err');
            } else {
                formMsg.textContent = res.status === 429 ? T.rate : T.err;
                formMsg.classList.add('is-err');
            }
        }).catch(function () {
            formMsg.textContent = T.err;
            formMsg.classList.add('is-err');
        }).then(function () {
            postBtn.disabled = false;
            postBtn.textContent = T.post;
        });
    });

    render();
    load();
})();

// threshold test (No.05): one question at a time, score in the browser only, then reveal #after.
// Markup carries everything language-specific: data-pts per option, data-tip links an option to the
// tip shown when it is NOT chosen, data-none = "none of these" in a checkbox group.
(function () {
    var test = document.querySelector('.th-test');
    if (!test) { return; }
    var qs = Array.prototype.slice.call(test.querySelectorAll('.th-q'));
    var stepEl = test.querySelector('.th-step');
    var progress = test.querySelector('.th-progress');
    var nav = test.querySelector('.th-nav');
    var back = test.querySelector('.th-back');
    var next = test.querySelector('.th-next');
    var done = test.querySelector('.th-done');
    var result = test.querySelector('.th-result');
    var after = document.querySelector('.th-after');
    var skip = document.querySelector('[data-th-skip]');
    var contact = document.querySelector('.th-contact');
    var withResult = contact && contact.querySelector('.th-with-result');
    var more = test.querySelector('.th-more');
    var idx = 0;
    var summary = '';
    if (more) {
        more.addEventListener('click', function () {
            Array.prototype.forEach.call(test.querySelectorAll('.th-tips .th-extra'), function (li) { li.hidden = false; });
            more.hidden = true;
        });
    }
    test.querySelector('.th-total').textContent = qs.length;

    function inputs(scope) { return Array.prototype.slice.call((scope || test).querySelectorAll('.th-q input')); }
    function groups(q) {
        var names = [];
        inputs(q).forEach(function (i) { if (names.indexOf(i.name) < 0) { names.push(i.name); } });
        return names;
    }
    function answered(q) {
        return groups(q).every(function (n) { return q.querySelector('input[name="' + n + '"]:checked'); });
    }
    function sync() {
        qs.forEach(function (q, i) { q.hidden = i !== idx; });
        stepEl.textContent = idx + 1;
        back.hidden = idx === 0;
        var last = idx === qs.length - 1;
        next.hidden = last; done.hidden = !last;
        next.disabled = done.disabled = !answered(qs[idx]);
        inputs().forEach(function (i) { i.closest('.th-opt').classList.toggle('is-on', i.checked); });
    }
    function revealAfter() {
        if (after) { after.hidden = false; }
        if (skip) { skip.parentNode.hidden = true; }
    }

    test.addEventListener('change', function (e) {
        var i = e.target;
        if (i.type === 'checkbox') {
            Array.prototype.forEach.call(test.querySelectorAll('input[name="' + i.name + '"]'), function (o) {
                if (o !== i && i.checked && (i.hasAttribute('data-none') || o.hasAttribute('data-none'))) { o.checked = false; }
            });
        }
        sync();
    });
    next.addEventListener('click', function () { idx++; sync(); qs[idx].scrollIntoView({ block: 'nearest' }); });
    back.addEventListener('click', function () { idx--; sync(); });

    done.addEventListener('click', function () {
        var score = 0, max = 0;
        qs.forEach(function (q) {
            groups(q).forEach(function (n) {
                var opts = Array.prototype.slice.call(q.querySelectorAll('input[name="' + n + '"]'));
                var pts = opts.map(function (o) { return Number(o.getAttribute('data-pts') || 0); });
                max += opts[0].type === 'radio' ? Math.max.apply(null, pts) : pts.reduce(function (a, b) { return a + b; }, 0);
                opts.forEach(function (o, k) { if (o.checked) { score += pts[k]; } });
            });
        });
        var ratio = max ? score / max : 0;
        var tier = ratio >= Number(test.getAttribute('data-pass')) ? 'pass' : ratio >= Number(test.getAttribute('data-near')) ? 'near' : 'start';
        Array.prototype.forEach.call(result.querySelectorAll('.th-verdict'), function (v) { v.hidden = v.getAttribute('data-tier') !== tier; });

        var chosen = {};
        inputs().forEach(function (i) { if (i.checked && i.getAttribute('data-tip')) { chosen[i.getAttribute('data-tip')] = true; } });
        var room = Number(test.getAttribute('data-tips') || 4);
        var tips = result.querySelector('.th-tips');
        // glossary always shows: terms the reader did not pick come first, the first `room` are open,
        // the rest sit behind the "more" button
        var items = Array.prototype.slice.call(tips.children);
        var ordered = items.filter(function (li) { return !chosen[li.getAttribute('data-tip')]; })
            .concat(items.filter(function (li) { return chosen[li.getAttribute('data-tip')]; }));
        ordered.forEach(function (li, k) {
            tips.appendChild(li);
            li.hidden = k >= room;
            li.classList.toggle('th-extra', k >= room);
        });
        if (more) { more.hidden = ordered.length <= room; }
        // blocks shown only for some answers: data-if="flag" <- an input with data-flag="flag" is checked
        var flags = {};
        inputs().forEach(function (i) { if (i.checked && i.getAttribute('data-flag')) { flags[i.getAttribute('data-flag')] = true; } });
        Array.prototype.forEach.call(result.querySelectorAll('[data-if]'), function (b) { b.hidden = !flags[b.getAttribute('data-if')]; });

        summary = '[' + document.title.split(' | ')[0] + '] ' + tier + '\n' + qs.map(function (q) {
            var picked = inputs(q).filter(function (i) { return i.checked; }).map(function (i) { return i.nextElementSibling.textContent.trim(); });
            return q.querySelector('legend').textContent.trim() + '\n  → ' + picked.join(' / ');
        }).join('\n');

        qs.forEach(function (q) { q.hidden = true; });
        nav.hidden = true; progress.hidden = true; result.hidden = false;
        if (withResult) { withResult.hidden = false; }
        revealAfter();
        result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    test.querySelector('.th-retry').addEventListener('click', function () {
        inputs().forEach(function (i) { i.checked = false; });
        idx = 0; summary = '';
        nav.hidden = false; progress.hidden = false; result.hidden = true;
        if (withResult) { withResult.hidden = true; }
        sync();
        test.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    if (skip) { skip.addEventListener('click', revealAfter); }
    sync();

    // contact form at the end -> /api/contact (form 'feedback'), test result appended if allowed
    if (!contact) { return; }
    var opened = Date.now();
    var msg = contact.querySelector('.th-contact-msg');
    var send = contact.querySelector('.th-contact-send');
    function say(key, ok) {
        msg.textContent = msg.getAttribute('data-' + key);
        msg.classList.toggle('is-ok', !!ok); msg.classList.toggle('is-err', !ok);
    }
    contact.addEventListener('submit', function (e) {
        e.preventDefault();
        var f = contact.elements;
        var name = f.name.value.trim(), email = f.email.value.trim(), text = f.message.value.trim();
        if (!name || !email || !text) { return say('need'); }
        if (!f.agreed.checked) { return say('agree'); }
        if (summary && f.with_result.checked) { text += '\n\n——\n' + summary; }
        send.disabled = true;
        fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                form: 'feedback', lang: contact.getAttribute('data-lang'), kind: contact.getAttribute('data-kind'),
                name: name, email: email, message: text, may_contact: true, agreed: true,
                page_url: location.href, website: f.website.value, t: Date.now() - opened
            })
        }).then(function (r) { return r.json().then(function (d) { return r.ok && d.ok; }); })
          .then(function (ok) {
              if (ok) { say('ok', true); contact.reset(); } else { say('fail'); send.disabled = false; }
          }, function () { say('fail'); send.disabled = false; });
    });
})();
