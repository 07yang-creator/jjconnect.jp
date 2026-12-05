/**
 * About section form (home page and about.html): "Contact Us" (leave an e-mail address).
 * Posts to /api/contact, which stores the message and mails the owner.
 */
(function () {
  var openedAt = Date.now();
  var htmlLang = (document.documentElement.lang || 'ja').toLowerCase();
  var LANG = htmlLang.indexOf('zh') === 0 ? 'zh-tw' : htmlLang.indexOf('en') === 0 ? 'en' : 'ja';
  var M = {
    ja: {
      fail: '送信に失敗しました。時間をおいて再度お試しください。', badEmail: 'メールアドレスの形式が正しくありません。',
      sending: '送信中…', subscribed: 'ありがとうございます。登録しました。'
    },
    'zh-tw': {
      fail: '送出失敗，請稍後再試。', badEmail: '電子郵件地址格式不正確。',
      sending: '送出中…', subscribed: '謝謝！已完成登記。'
    },
    en: {
      fail: 'Sending failed. Please try again later.', badEmail: 'Please check the email address.',
      sending: 'Sending…', subscribed: 'Thank you — you are signed up.'
    }
  }[LANG];

  function status(form, text, kind) {
    var el = form.querySelector('.ja-status');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'ja-status' + (kind ? ' ' + kind : '');
  }

  async function post(body) {
    var res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.error || M.fail);
    return data;
  }

  function common(form) {
    return {
      page_url: location.href,
      lang: LANG,
      website: form.elements.namedItem('website').value,
      t: Date.now() - openedAt
    };
  }

  var sub = document.getElementById('ja-subscribe');
  if (sub) {
    sub.addEventListener('submit', async function (e) {
      e.preventDefault();
      var email = sub.elements.namedItem('email');
      if (!email.value.trim() || !email.checkValidity()) {
        email.focus();
        return status(sub, M.badEmail, 'err');
      }
      var btn = sub.querySelector('button');
      btn.disabled = true;
      status(sub, M.sending);
      try {
        await post(Object.assign({ form: 'subscribe', email: email.value.trim() }, common(sub)));
        sub.reset();
        status(sub, M.subscribed, 'ok');
      } catch (err) {
        status(sub, err.message, 'err');
      } finally {
        btn.disabled = false;
      }
    });
  }

})();
