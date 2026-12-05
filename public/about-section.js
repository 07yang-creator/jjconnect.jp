/**
 * About section forms (home page and about.html): "Contact Us" (leave an e-mail address) and
 * "Contribute Us" (send a company logo). Both post to /api/contact, which stores the message and
 * mails the owner; logo images go to private Blob storage first via /api/contact/upload.
 * Needs /vendor/vercel-blob-client.js for the logo upload.
 */
(function () {
  var openedAt = Date.now();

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
    if (!res.ok) throw new Error(data.error || '送信に失敗しました。時間をおいて再度お試しください。');
    return data;
  }

  function common(form) {
    return {
      page_url: location.href,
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
        return status(sub, 'メールアドレスの形式が正しくありません。', 'err');
      }
      var btn = sub.querySelector('button');
      btn.disabled = true;
      status(sub, '送信中…');
      try {
        await post(Object.assign({ form: 'subscribe', email: email.value.trim() }, common(sub)));
        sub.reset();
        status(sub, 'ありがとうございます。登録しました。', 'ok');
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
      if (!name.value.trim()) { name.focus(); return status(logo, 'お名前を入力してください。', 'err'); }
      if (!files.length) { fileInput.focus(); return status(logo, 'ロゴ画像を選択してください。', 'err'); }
      for (var i = 0; i < files.length; i++) {
        if (!/^image\//.test(files[i].type)) return status(logo, '画像ファイルを選択してください。', 'err');
        if (files[i].size > 50 * 1024 * 1024) return status(logo, '50MB 以下の画像を選択してください。', 'err');
      }
      if (typeof VercelBlobClient === 'undefined') return status(logo, 'アップロードの準備ができていません。ページを再読み込みしてください。', 'err');

      var btn = logo.querySelector('button');
      btn.disabled = true;
      try {
        var paths = [];
        for (var j = 0; j < files.length; j++) {
          status(logo, 'アップロード中… ' + (j + 1) + ' / ' + files.length);
          var safe = files[j].name.replace(/[^A-Za-z0-9._-]+/g, '_').slice(-80) || 'logo';
          var blob = await VercelBlobClient.upload('contact/logo/' + safe, files[j], {
            access: 'private',
            handleUploadUrl: '/api/contact/upload',
            contentType: files[j].type
          });
          paths.push(blob.pathname);
        }
        status(logo, '送信中…');
        await post(Object.assign({
          form: 'logo',
          name: name.value.trim(),
          message: logo.elements.namedItem('company').value.trim(),
          attachments: paths
        }, common(logo)));
        logo.reset();
        status(logo, 'ありがとうございます。ロゴを受け取りました。', 'ok');
      } catch (err) {
        status(logo, err.message, 'err');
      } finally {
        btn.disabled = false;
      }
    });
  }
})();
