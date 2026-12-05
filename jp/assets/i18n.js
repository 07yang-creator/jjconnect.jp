/* UI language: 中文 (source) · 日本語 · English.
   Choice order: the visitor's pick (localStorage) → browser language → English.
   Strings are keyed by their Chinese text, so untranslated keys fall back to Chinese.
   Topic titles/summaries come from /content/i18n.json (see app.js). Load this first. */
window.I18N = (function () {
  const LANGS = [['zh', '中文'], ['ja', '日本語'], ['en', 'English']];
  const HTML_LANG = { zh: 'zh-CN', ja: 'ja', en: 'en' };
  const KEY = 'jp-lang';

  function detect() {
    try { const s = localStorage.getItem(KEY); if (HTML_LANG[s]) return s; } catch {}
    for (const l of navigator.languages || [navigator.language || '']) {
      const p = String(l).toLowerCase().slice(0, 2);
      if (HTML_LANG[p]) return p;
    }
    return 'en';
  }
  const lang = detect();
  document.documentElement.lang = HTML_LANG[lang];

  // [en, ja]; a value may be a function of the vars (plurals)
  const pl = (one, many) => (v) => (+v.n === 1 ? one : many).replace('{n}', v.n);
  const D = {
    '日语学习': ['Japanese Study', '日本語学習'],
    '语言': ['Language', '言語'],
    // nav
    '首页': ['Home', 'ホーム'],
    '专题': ['Topics', 'トピック'],
    '在线测试': ['Tests', 'テスト'],
    '学习资料': ['Materials', '学習資料'],
    '搜索单词・例句・题目': ['Search words, examples, questions', '単語・例文・問題を検索'],
    '搜索站内内容': ['Search this site', 'サイト内を検索'],
    '清空': ['Clear', 'クリア'],
    '搜索建议': ['Suggestions', '検索候補'],
    '搜索': ['Search', '検索'],
    '新建专题 / 上传资料': ['New topic / upload files', '新規トピック／資料のアップロード'],
    '新建': ['New', '新規'],
    '菜单': ['Menu', 'メニュー'],
    '词条': ['Entries', '見出し語'],
    '内容': ['Content', 'コンテンツ'],
    '测试': ['Test', 'テスト'],
    '资料': ['Material', '資料'],
    '{n} 处': [pl('{n} hit', '{n} hits'), '{n} 件'],
    '没有找到「{q}」': ['No results for “{q}”', '「{q}」は見つかりませんでした'],
    '打开搜索页 →': ['Open the search page →', '検索ページを開く →'],
    '查看全部结果（{hits} 处 · {items} 个文件）→': ['All results ({hits} hits · {items} files) →', 'すべての結果（{hits} 件・{items} ファイル）→'],
    '搜索暂时不可用': ['Search is unavailable right now', '検索は現在利用できません'],
    '在搜索页重试 →': ['Retry on the search page →', '検索ページで再試行 →'],
    '新建专题': ['New topic', '新規トピック'],
    // home
    '专题 · 学习资料 · 在线测试': ['Topics · Materials · Tests', 'トピック・学習資料・オンラインテスト'],
    '测试与单词表目前只有中文版。': ['Tests and word lists are in Chinese for now.', 'テストと単語表は現在、中国語版のみです。'],
    '视图': ['View', '表示'],
    '最新': ['Latest', '新着'],
    '按分类': ['By category', 'カテゴリ別'],
    '全部': ['All', 'すべて'],
    '筛选专题…': ['Filter topics…', 'トピックを絞り込む…'],
    '加载中…': ['Loading…', '読み込み中…'],
    '＋ 新建专题': ['＋ New topic', '＋ 新規トピック'],
    '没有匹配的专题': ['No matching topics', '該当するトピックはありません'],
    '还没有专题 — 点右上角「＋ 新建」创建第一个': ['No topics yet — click “＋ New” at the top right to create one', 'トピックはまだありません。右上の「＋ 新規」から作成できます'],
    '查看全部 {n} 个专题': ['View all {n} topics', '全 {n} 件のトピックを見る'],
    '未分类': ['Uncategorized', '未分類'],
    '在全部内容中搜索「{q}」：词条・用法・例句・题目': ['Search all content for “{q}”: entries, usage, examples, questions', 'すべてのコンテンツから「{q}」を検索：見出し語・用法・例文・問題'],
    '打开搜索 →': ['Open search →', '検索を開く →'],
    '{n} 套': [pl('{n} set', '{n} sets'), '{n} セット'],
    '{n} 份': [pl('{n} item', '{n} items'), '{n} 件'],
    '还没有测试': ['No tests yet', 'テストはまだありません'],
    '还没有资料': ['No materials yet', '資料はまだありません'],
    'stat:专题': ['Topics', 'トピック', '专题'],
    'stat:资料': ['Materials', '資料', '资料'],
    'stat:测试': ['Tests', 'テスト', '测试'],
    '加载失败：{e}': ['Failed to load: {e}', '読み込みに失敗しました：{e}'],
    '拖入 HTML / PDF / Markdown 直接上传': ['Drop HTML / PDF / Markdown here to upload', 'HTML／PDF／Markdown をドロップしてアップロード'],
    '会打开新建向导，文件已附上 · 也可点击选择文件': ['Opens the new-topic wizard with the files attached · or click to choose files', '新規作成ウィザードがファイル付きで開きます・クリックして選択することもできます'],
    // cards & rows
    '网页': ['Web page', 'Webページ'],
    '{n} 资料': [pl('{n} material', '{n} materials'), '資料 {n}'],
    '{n} 测试': [pl('{n} test', '{n} tests'), 'テスト {n}'],
    '更新 {d}': ['Updated {d}', '更新 {d}'],
    '开始': ['Start', '開始'],
    '打开': ['Open', '開く'],
    '新窗口打开原文件': ['Open the original file in a new tab', '元のファイルを新しいタブで開く'],
    // topic page
    '未找到专题「{s}」': ['Topic “{s}” not found', 'トピック「{s}」が見つかりません'],
    '返回首页': ['Back to home', 'ホームへ戻る'],
    '创建 {c} · 更新 {u}': ['Created {c} · Updated {u}', '作成 {c}・更新 {u}'],
    '开始测试': ['Start test', 'テストを始める'],
    '打开资料': ['Open material', '資料を開く'],
    '编辑 / 追加内容': ['Edit / add content', '編集／コンテンツを追加'],
    '暂无资料': ['No materials', '資料はありません'],
    '暂无测试': ['No tests', 'テストはありません'],
    // viewer
    '查看': ['View', '表示'],
    '未找到内容': ['Content not found', 'コンテンツが見つかりません'],
    '来自搜索': ['From search', '検索から'],
    '找：{q}': ['Find: {q}', '検索語：{q}'],
    '返回结果': ['Back to results', '結果に戻る'],
    '新窗口打开 ↗': ['Open in new tab ↗', '新しいタブで開く ↗'],
    '无法渲染：{e}': ['Cannot render: {e}', '表示できません：{e}'],
    '找：{q}（本页请手动查找）': ['Find: {q} (search this page by hand)', '検索語：{q}（このページは手動で検索してください）'],
    '该页面由脚本渲染，无法自动定位': ['This page is drawn by a script, so the match cannot be located automatically', 'このページはスクリプトで描画されるため、自動で位置を特定できません'],
    // search page
    '输入单词、语法或例句中的字': ['Type a word, a grammar point or text from an example', '単語・文法・例文の一部を入力'],
    '范围': ['Scope', '範囲'],
    '正文': ['Body', '本文'],
    '在该页查看全部 {n} 处 →': ['See all {n} hits on that page →', 'このページの全 {n} 件を見る →'],
    '标题': ['Title', 'タイトル'],
    '标题或备注匹配': ['Title or note matches', 'タイトルまたは備考に一致'],
    '该文件按标题收录（PDF 不检索正文）': ['Indexed by title only (PDF text is not searched)', 'タイトルのみ収録（PDF の本文は検索対象外）'],
    '找到 <b>{hits}</b> 处匹配，分布在 <b>{items}</b> 个文件': ['Found <b>{hits}</b> hits in <b>{items}</b> files', '<b>{items}</b> ファイルで <b>{hits}</b> 件見つかりました'],
    ' · <b>{n}</b> 个词条': [' · <b>{n}</b> entries', '・見出し語 <b>{n}</b> 件'],
    ' · <b>{n}</b> 个专题': [' · <b>{n}</b> topics', '・トピック <b>{n}</b> 件'],
    ' · 另有 {n} 个文件未显示': [' · {n} more files not shown', '・ほか {n} ファイルは非表示'],
    '只用了前 {n} 个词（忽略了 {m} 个）': ['Only the first {n} terms were used ({m} ignored)', '最初の {n} 語のみ使用しました（{m} 語は無視）'],
    '试试更短的词，或去掉 ～ 和括号。搜索会匹配词条、用法说明、例句和题目。': ['Try a shorter word, or drop ～ and brackets. Search covers entries, usage notes, examples and questions.', '短い語で試すか、～ や括弧を外してください。見出し語・用法説明・例文・問題が検索対象です。'],
    '出现位置': ['Where it appears', '出現箇所'],
    '{n} 项内容': [pl('{n} item', '{n} items'), 'コンテンツ {n} 件'],
    '搜索站内所有内容': ['Search everything on this site', 'サイト内のすべてを検索'],
    '词条、用法说明、例句、测试题都会被检索；点击结果直接跳到它在页面中的位置。': ['Entries, usage notes, examples and test questions are all searched; click a result to jump straight to it on the page.', '見出し語・用法説明・例文・テスト問題をすべて検索します。結果をクリックすると、ページ内の該当箇所へ移動します。'],
    '搜索中…': ['Searching…', '検索中…'],
    '搜索失败，请重试。': ['Search failed. Please try again.', '検索に失敗しました。もう一度お試しください。'],
    '重新加载': ['Reload', '再読み込み'],
    // /new/
    '上传学习资料与在线测试，三步发布': ['Upload materials and tests, published in three steps', '学習資料とテストをアップロードし、3 ステップで公開'],
    '1 · 专题': ['1 · Topic', '1 · トピック'],
    '2 · 内容': ['2 · Content', '2 · コンテンツ'],
    '3 · 发布': ['3 · Publish', '3 · 公開'],
    '起标题、选分类、加标签和一句简介；也可以选择「追加到已有专题」。': ['Give it a title, a category, tags and a one-line summary, or choose “Add to an existing topic”.', 'タイトル・カテゴリ・タグ・一行の概要を入力します。「既存トピックに追加」も選べます。'],
    '拖入 HTML 网页 / PDF / Markdown，或直接粘贴文本；每个文件标为「资料」或「测试」。': ['Drop HTML pages, PDFs or Markdown, or paste text; mark each file as “Material” or “Test”.', 'HTML ページ／PDF／Markdown をドロップするか、テキストを貼り付けます。各ファイルを「資料」か「テスト」に指定します。'],
    '确认后立即上线，专题页与首页同步更新。之后随时可在专题页「编辑 / 追加内容」。': ['It goes live as soon as you confirm, and the topic page and home page update together. Use “Edit / add content” on the topic page at any time.', '確定するとすぐに公開され、トピックページとホームが同時に更新されます。後からトピックページの「編集／コンテンツを追加」でいつでも変更できます。'],
    '＋ 打开向导': ['＋ Open the wizard', '＋ ウィザードを開く'],
    // wizard
    '关闭': ['Close', '閉じる'],
    '无法读取专题列表：{e}': ['Could not read the topic list: {e}', 'トピック一覧を読み込めません：{e}'],
    '未找到专题 {s}': ['Topic not found: {s}', 'トピックが見つかりません：{s}'],
    '不支持的文件类型：{n}（仅 HTML / PDF / Markdown）': ['Unsupported file type: {n} (HTML / PDF / Markdown only)', '対応していないファイル形式です：{n}（HTML／PDF／Markdown のみ）'],
    '文件过大：{n}（上限 3.5 MB）': ['File too large: {n} (limit 3.5 MB)', 'ファイルが大きすぎます：{n}（上限 3.5 MB）'],
    '粘贴的网页': ['Pasted page', '貼り付けたページ'],
    '粘贴的笔记': ['Pasted note', '貼り付けたメモ'],
    '发布完成': ['Published', '公開しました'],
    '编辑专题': ['Edit topic', 'トピックを編集'],
    '追加到已有专题': ['Add to an existing topic', '既存トピックに追加'],
    '发布': ['Publish', '公開'],
    '打开专题 →': ['Open topic →', 'トピックを開く →'],
    '⚠ 在线存储尚未配置（缺少 BLOB_READ_WRITE_TOKEN）。可以填写并预览，但发布会失败。': ['⚠ Online storage is not set up (BLOB_READ_WRITE_TOKEN is missing). You can fill in and preview, but publishing will fail.', '⚠ オンラインストレージが未設定です（BLOB_READ_WRITE_TOKEN がありません）。入力とプレビューはできますが、公開はできません。'],
    '删除专题': ['Delete topic', 'トピックを削除'],
    '正在发布…': ['Publishing…', '公開中…'],
    '可多选文件；类型可手动切换': ['You can pick several files; switch each type by hand', '複数のファイルを選べます。種類は手動で切り替えられます'],
    '上一步': ['Back', '戻る'],
    '取消': ['Cancel', 'キャンセル'],
    '下一步': ['Next', '次へ'],
    '发布专题': ['Publish topic', 'トピックを公開'],
    '保存更改': ['Save changes', '変更を保存'],
    '选择专题': ['Choose a topic', 'トピックを選択'],
    '— 请选择 —': ['— Select —', '— 選択してください —'],
    '专题标题 *': ['Topic title *', 'トピック名 *'],
    '例：日语接续表达': ['e.g. Japanese connectives', '例：日本語の接続表現'],
    '分类': ['Category', 'カテゴリ'],
    '语法 / 词汇 / …': ['语法 / 词汇 / …', '语法 / 词汇 / …'],
    '标签（逗号分隔）': ['Tags (comma-separated)', 'タグ（カンマ区切り）'],
    '简介': ['Summary', '概要'],
    '一两句话说明这个专题包含什么': ['A sentence or two on what this topic contains', 'このトピックの内容を 1〜2 文で'],
    '此专题的原有内容由代码库管理（不可在此删除）；在这里追加的资料会保存到在线存储。': ['This topic’s original content is managed in the code repository and cannot be deleted here; anything you add here is saved to online storage.', 'このトピックの既存コンテンツはコードリポジトリで管理されているため、ここでは削除できません。ここで追加した資料はオンラインストレージに保存されます。'],
    '已有内容（{n}）': ['Existing content ({n})', '既存コンテンツ（{n}）'],
    '由代码库管理': ['Managed in the code repository', 'コードリポジトリで管理'],
    '恢复': ['Restore', '元に戻す'],
    '移除': ['Remove', '削除'],
    '显示标题': ['Display title', '表示タイトル'],
    '备注（如：100 题 · 五级）': ['Note (e.g. 100 questions · 5 levels)', '備考（例：100 問・5 段階）'],
    '添加内容': ['Add content', 'コンテンツを追加'],
    '拖入文件，或点击选择': ['Drop files here, or click to choose', 'ファイルをドロップ、またはクリックして選択'],
    'HTML 网页 · PDF · Markdown（单个 ≤ 3.5 MB）': ['HTML pages · PDF · Markdown (up to 3.5 MB each)', 'HTML ページ・PDF・Markdown（1 ファイル 3.5 MB まで）'],
    '或粘贴 HTML / Markdown 文本': ['Or paste HTML / Markdown text', 'または HTML／Markdown のテキストを貼り付け'],
    '粘贴完整的 HTML 页面，或 Markdown 笔记': ['Paste a complete HTML page or a Markdown note', '完全な HTML ページか Markdown のメモを貼り付け'],
    '加入列表': ['Add to list', 'リストに追加'],
    '本次新增（{n}）': ['Adding now ({n})', '今回の追加（{n}）'],
    '标签': ['Tags', 'タグ'],
    '保留': ['Keep', '保持'],
    '新增': ['Add', '追加'],
    '{n} 项': [pl('{n} item', '{n} items'), '{n} 件'],
    '✓ 已发布：': ['✓ Published: ', '✓ 公開しました：'],
    '共 {n} 项内容 · 地址 ': ['{n} items · address ', 'コンテンツ {n} 件・URL '],
    '请选择要追加的专题': ['Choose the topic to add to', '追加先のトピックを選択してください'],
    '删除专题「{t}」及其在线存储的全部内容？此操作不可恢复。': ['Delete the topic “{t}” and everything it has in online storage? This cannot be undone.', 'トピック「{t}」とオンラインストレージ上のすべてのコンテンツを削除しますか？この操作は取り消せません。'],
  };
  // stored category values (written in Chinese) → display name
  const CAT = {
    语法: ['Grammar', '文法'], 词汇: ['Vocabulary', '語彙'], 汉字: ['Kanji', '漢字'], 听力: ['Listening', '聴解'],
    阅读: ['Reading', '読解'], 会话: ['Conversation', '会話'], 写作: ['Writing', '作文'],
    商务日语: ['Business Japanese', 'ビジネス日本語'], 其他: ['Other', 'その他'], 未分类: ['Uncategorized', '未分類'],
  };
  const COL = { en: 0, ja: 1, zh: 2 };

  function t(key, vars = {}) {
    const row = D[key];
    let s = row && lang !== 'zh' ? row[COL[lang]] : row?.[2];
    if (s == null) s = key.replace(/^stat:/, '');
    if (typeof s === 'function') return s(vars);
    return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  }
  const cat = (c) => (lang === 'zh' || !CAT[c] ? c : CAT[c][COL[lang]]);

  function setLang(l) {
    if (!HTML_LANG[l] || l === lang) return;
    try { localStorage.setItem(KEY, l); } catch {}
    location.reload();
  }

  // static markup: data-i18n (text), data-i18n-attr="placeholder,aria-label" (attributes)
  function apply(root = document) {
    if (lang === 'zh') return;
    root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n || el.textContent.trim()); });
    root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      el.dataset.i18nAttr.split(',').forEach((a) => { a = a.trim(); if (el.hasAttribute(a)) el.setAttribute(a, t(el.getAttribute(a))); });
    });
    const ti = document.querySelector('title');
    if (ti && ti.dataset.i18n == null) document.title = document.title.split(' | ').map((p) => t(p)).join(' | ');
  }
  apply();

  return { lang, LANGS, t, cat, setLang, apply };
})();
