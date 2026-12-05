#!/usr/bin/env bash
# Build all three pages from src/ into dist/. No dependencies.
set -e
cd "$(dirname "$0")"
mkdir -p dist

cat src/quiz/shell.html \
    src/quiz/data/set1-basic.js \
    src/quiz/data/set2-advanced.js \
    src/quiz/data/set3-bunkei-goi.js \
    src/quiz/data/set4-ichiran.js \
    src/quiz/app.js \
    src/quiz/footer.html > dist/quiz.html

cat src/benseki/shell.html src/benseki/sec.js src/benseki/render.js src/benseki/footer.html > dist/benseki.html
cat src/fukushu/shell.html src/fukushu/sec.js src/fukushu/render.js src/fukushu/footer.html > dist/fukushu.html

# 動詞 topic is a STATIC topic of the site: built straight into jp/content/doushi/ (git-tracked, deployed by push)
mkdir -p ../content/doushi
node tools/gen_jita_index.cjs > /dev/null
cat src/doushi/shell.html src/doushi/data.js src/doushi/jita_index.js src/doushi/render.js src/doushi/footer.html > ../content/doushi/material.html
cat src/doushi-quiz/shell.html \
    src/doushi-quiz/data/katsuyo.js \
    src/doushi-quiz/data/ukemi.js \
    src/doushi-quiz/data/jita.js \
    src/doushi-quiz/app.js \
    src/doushi-quiz/footer.html > ../content/doushi/quiz.html

# N2 語彙 / 自他動詞 / 動詞活用ドリル: shared engine (src/_engine) + per-page config + data, assembled by tools/assemble.cjs
mkdir -p ../content/goi ../content/jita ../content/doushi
GOI_DATA="src/goi-quiz/data/meishi.js src/goi-quiz/data/doushi.js src/goi-quiz/data/keiyoushi.js src/goi-quiz/data/fukushi.js"
node tools/assemble.cjs src/goi-quiz/meta.json ../content/goi/quiz.html $GOI_DATA src/goi-quiz/config.js
cat src/goi-list/shell.html $GOI_DATA src/goi-list/render.js src/goi-list/footer.html > ../content/goi/list.html
node tools/gen_jita.cjs > /dev/null
cp src/jita/map.html ../content/jita/map.html
node tools/assemble.cjs src/jita-quiz/meta.json ../content/jita/quiz.html src/jita-quiz/data/tota.js src/jita-quiz/data/toji.js src/jita-quiz/data/ukemi.js src/jita-quiz/data/shieki.js src/jita-quiz/data/teiru.js src/jita-quiz/data/hantei.js src/jita-quiz/config.js
node tools/gen_katsuyo.cjs > /dev/null
D=src/doushi-drill/data
node tools/assemble.cjs src/doushi-drill/meta1.json ../content/doushi/drill1.html $D/masu.js $D/nai.js $D/te.js $D/ta.js $D/ishi.js $D/meirei.js $D/katei.js src/doushi-drill/config1.js
cat src/doushi-godan/shell.html src/doushi-godan/data.js src/doushi-godan/render.js src/doushi-godan/footer.html > ../content/doushi/godan.html
Q2=src/doushi-quiz2/data
node tools/assemble.cjs src/doushi-quiz2/meta.json ../content/doushi/quiz2.html $Q2/renyou.js $Q2/kishi.js $Q2/hitei.js $Q2/jisei.js $Q2/jouken.js $Q2/hin1.js $Q2/hin2.js $Q2/hin3.js $Q2/hin4.js $Q2/hin5.js src/doushi-quiz2/config.js
node tools/gen_godan_drill.cjs > /dev/null
node tools/assemble.cjs src/doushi-drill/meta3.json ../content/doushi/drill3.html $D/freq1.js $D/freq2.js $D/freq3.js src/doushi-drill/config3.js
node tools/assemble.cjs src/doushi-drill/meta2.json ../content/doushi/drill2.html $D/kanou.js $D/ukemi.js $D/shieki.js $D/shiekiukemi.js src/doushi-drill/config2.js

# 音便: static topic; material from src/onbin, sets 1–3 generated from its VERBS table, sets 4–6 hand-written
mkdir -p ../content/onbin
cat src/onbin/shell.html src/onbin/data.js src/onbin/render.js src/onbin/footer.html > ../content/onbin/material.html
node tools/gen_onbin.cjs > /dev/null
O=src/onbin-quiz/data
node tools/assemble.cjs src/onbin-quiz/meta.json ../content/onbin/quiz.html $O/shurui.js $O/te.js $O/ta.js $O/n.js $O/ndesu.js $O/sougou.js src/onbin-quiz/config.js

# English / Japanese editions of the lectures (讲义). Each lecture has src/<page>/l10n.<lang>.json
# (UI strings in shell/render, keyed by the Chinese) + a translated data file; the site's viewer
# opens <name>.<lang>.html when the visitor picked that language (content/i18n.json → url).
# Pages without a translation yet are skipped. l10n.cjs fails on stale keys or leftover Chinese.
mkdir -p ../content/300 ../content/t260924-h8rz
for L in en ja; do
  [ -f src/onbin/l10n.$L.json ] && node tools/l10n.cjs $L src/onbin/l10n.$L.json ../content/onbin/material.$L.html \
    ~src/onbin/shell.html src/onbin/data.$L.js ~src/onbin/render.js src/onbin/footer.html
  [ -f src/doushi/l10n.$L.json ] && node tools/l10n.cjs $L src/doushi/l10n.$L.json ../content/doushi/material.$L.html \
    ~src/doushi/shell.html src/doushi/data.$L.js src/doushi/jita_index.js ~src/doushi/render.js src/doushi/footer.html
  [ -f src/benseki/l10n.$L.json ] && node tools/l10n.cjs $L src/benseki/l10n.$L.json ../content/t260924-h8rz/benseki.$L.html \
    ~src/benseki/shell.html src/benseki/sec.$L.js ~src/benseki/render.js src/benseki/footer.html
  [ -f src/fukushu/l10n.$L.json ] && node tools/l10n.cjs $L src/fukushu/l10n.$L.json ../content/300/fukushu.$L.html \
    ~src/fukushu/shell.html src/fukushu/sec.$L.js ~src/fukushu/render.js src/fukushu/footer.html
  # 自他動詞マップ: the owner's artifact stays verbatim; its editions are whole translated copies
  [ -f src/jita/map.$L.html ] && node tools/l10n.cjs $L tools/l10n.none.json ../content/jita/map.$L.html src/jita/map.$L.html
  # 接续表达一览 has no source split (content/setsuzoku/material.html is the source): same as the map
  [ -f src/setsuzoku/material.$L.html ] && node tools/l10n.cjs $L tools/l10n.none.json ../content/setsuzoku/material.$L.html src/setsuzoku/material.$L.html
  true
done

echo "built:"; ls -l dist/*.html ../content/doushi/*.html ../content/goi/*.html ../content/jita/*.html ../content/onbin/*.html | awk '{print "  "$9" "$5" bytes"}'
