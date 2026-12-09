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
            if (el && el.getBoundingClientRect().top <= line) { current = i; }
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
    var SKIP = '.lp-nav, .cta-band, .ak-after, .ak-copyright, .quiz, .section-num, .ak-deco, script, style, svg, button';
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
