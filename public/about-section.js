/**
 * About section forms (home page and about.html): "Contact Us" (leave an e-mail address) and
 * "Contribute Us" (send a company logo). Both post to /api/contact, which stores the message and
 * mails the owner; logo images go to private Blob storage first via /api/contact/upload.
 * Needs /vendor/vercel-blob-client.js for the logo upload.
 */
(function () {
  var openedAt = Date.now();
  var htmlLang = (document.documentElement.lang || 'ja').toLowerCase();
  var LANG = htmlLang.indexOf('zh') === 0 ? 'zh-tw' : htmlLang.indexOf('en') === 0 ? 'en' : 'ja';
  var M = {
    ja: {
      fail: '送信に失敗しました。時間をおいて再度お試しください。', badEmail: 'メールアドレスの形式が正しくありません。',
      sending: '送信中…', subscribed: 'ありがとうございます。登録しました。', needName: 'お名前を入力してください。',
      needLogo: 'ロゴ画像を選択してください。', notImage: '画像ファイルを選択してください。', tooBig: '50MB 以下の画像を選択してください。',
      notReady: 'アップロードの準備ができていません。ページを再読み込みしてください。', uploading: 'アップロード中… ', logoDone: 'ありがとうございます。ロゴを受け取りました。'
    },
    'zh-tw': {
      fail: '送出失敗，請稍後再試。', badEmail: '電子郵件地址格式不正確。',
      sending: '送出中…', subscribed: '謝謝！已完成登記。', needName: '請輸入姓名。',
      needLogo: '請選擇標誌圖片。', notImage: '請選擇圖片檔案。', tooBig: '請選擇 50MB 以下的圖片。',
      notReady: '上傳功能尚未就緒，請重新整理頁面。', uploading: '上傳中… ', logoDone: '謝謝！我們已收到你的標誌。'
    },
    en: {
      fail: 'Sending failed. Please try again later.', badEmail: 'Please check the email address.',
      sending: 'Sending…', subscribed: 'Thank you — you are signed up.', needName: 'Please enter your name.',
      needLogo: 'Please choose a logo image.', notImage: 'Please choose an image file.', tooBig: 'Please choose an image under 50 MB.',
      notReady: 'The uploader is not ready. Please reload the page.', uploading: 'Uploading… ', logoDone: 'Thank you — we have received your logo.'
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

  var logo = document.getElementById('ja-logo');
  if (logo) {
    logo.addEventListener('submit', async function (e) {
      e.preventDefault();
      var name = logo.elements.namedItem('name');
      var fileInput = logo.elements.namedItem('logo');
      var files = Array.prototype.slice.call(fileInput.files || [], 0, 2);
      if (!name.value.trim()) { name.focus(); return status(logo, M.needName, 'err'); }
      if (!files.length) { fileInput.focus(); return status(logo, M.needLogo, 'err'); }
      for (var i = 0; i < files.length; i++) {
        if (!/^image\//.test(files[i].type)) return status(logo, M.notImage, 'err');
        if (files[i].size > 50 * 1024 * 1024) return status(logo, M.tooBig, 'err');
      }
      if (typeof VercelBlobClient === 'undefined') return status(logo, M.notReady, 'err');

      var btn = logo.querySelector('button');
      btn.disabled = true;
      try {
        var paths = [];
        for (var j = 0; j < files.length; j++) {
          status(logo, M.uploading + (j + 1) + ' / ' + files.length);
          var safe = files[j].name.replace(/[^A-Za-z0-9._-]+/g, '_').slice(-80) || 'logo';
          var blob = await VercelBlobClient.upload('contact/logo/' + safe, files[j], {
            access: 'private',
            handleUploadUrl: '/api/contact/upload',
            contentType: files[j].type
          });
          paths.push(blob.pathname);
        }
        status(logo, M.sending);
        await post(Object.assign({
          form: 'logo',
          name: name.value.trim(),
          message: logo.elements.namedItem('company').value.trim(),
          attachments: paths
        }, common(logo)));
        logo.reset();
        status(logo, M.logoDone, 'ok');
      } catch (err) {
        status(logo, err.message, 'err');
      } finally {
        btn.disabled = false;
      }
    });
  }
})();
