# jjconnect.jp 全面改版 · 工作计划（2026-12-05 起）

主站 www.jjconnect.jp（`public/` 静态页 + Next.js）。学习站 jp.jjconnect.jp 不在本计划内。

## 已定的决定

| # | 项目 | 决定 |
|---|---|---|
| 1 | WordPress 遗留 | 所有插件功能用自己的代码重写，功能保持不变；无效的旧代码清除 |
| 2 | 首页 | 上半部分不动；「Drop a Message」之后的 AIかつよ 预告撤下，换成 About 全文；之后还会追加内容（由站长口述） |
| 3 | About 页 | 保留 `about.html`，内容与首页重复也无妨；入口放到页脚等不显眼的位置 |
| 4 | 导航 | 删 About Us；Arena 撤下；管理台、发布入口移进头像菜单，仅管理员可见 |
| 5 | 个人 blog | 以后再定（Arena 的位置留给它） |
| 6 | Services | RAFT2.03 ＋ rakusalab.com ＋ 个人 APP。rakusalab 不直接外链，本站做专业介绍页（文案随后起草）；个人 APP 文案由站长口述 |
| 7 | Mansion Manager / Property Report | 删除并下线 |
| 8 | AIかつよ | 改成文章系列：每篇一个 block，显示摘要，可配小装饰图；第 1 篇保留；Q&A 由我审阅修改，站长之后再看；「ご相談」入口保留 |
| 9 | 日语标语 | 「世界を結び、自由を生きる」换成出自《鬼滅の刃》的一句（写法待确认，见「待确认」） |
| 10 | About 末尾 | 标语＋图＋日英对照这一整块原样移到 About 的最后，布局和气氛不变，日英混排可以 |
| 11 | 语言 | 繁體中文 / 日本語 / English 三种，每种独立成页，按浏览器语言自动选择 |
| 12 | 注册登录 | 不关闭，也不隐藏 |

## 工作分批

### 第一批：结构调整（不需要等文案）

- [ ] **P0 修联系表单**：`feedback.html`（Drop a Message 和 AIかつよ「ご相談・お問い合わせ」都链接到这里）的表单还在往旧 WordPress 的 `admin-ajax.php` 提交，这个地址已经不存在了，留言大概率收不到。用自己的 API 重写，提交后发邮件通知站长、存进数据库
- [ ] About 页两张表单（留邮箱、上传 logo）同样重写，功能不变
- [ ] 清除各页 WooCommerce、Give、Popup Maker、Events Calendar、reCAPTCHA 等无效脚本；Kadence 的布局样式改成自己的 CSS，外观不变
- [ ] 导航：删 About Us 和 Arena；Services 下拉改为三项；管理台和发布入口移进头像菜单（仅管理员可见）
- [ ] 页脚加 About 链接
- [ ] 首页：撤下 AIかつよ 预告，嵌入 About 全文；「Explore」改为滚动到首页内的 About 部分
- [ ] About（首页和 `about.html` 两处）：标语＋图整块移到最后；日语标语换成新的那句
- [ ] 下线 Mansion Manager / Property Report：删除 `mansion_*`、`property_report*`、`joint-mamori-*` 等页面，旧网址跳转到 Services；清理所有引用（导航、Services、AIかつよ、`raft_info.html`、`gettingready.html`、`category.html`、`home.html`、`login.html`，以及 `src/components/RightSidebar.tsx`、`lib/categories/displayName.ts` 等）
- [ ] Services 页：去掉 `/publish` 按钮；三张卡片（rakusalab 和个人 APP 的文案到位前先不上线这两张，或站长同意后放「準備中」）
- [ ] 只保留一套页面：仓库根目录和 `public/` 下各有一份 HTML，`about.html` 两份已不一致。确认线上用的是 `public/`，删掉根目录的副本

### 第二批：内容（等站长口述或起草）

- [ ] 首页追加的内容
- [ ] rakusalab.com 本站介绍页（我先出草稿）
- [ ] 个人 APP 介绍
- [ ] AIかつよ：改成系列目录（每篇一个 block，含摘要和装饰图）；第 1 篇保留；第 2 篇「当下 AI 使用的方向与 JJ Connect 的判断」
- [ ] AIかつよ：Q&A 独立成 section，由我审阅后出修改稿
- [ ] AIかつよ：第 1 篇中「構想ではなく、動いているもの」和第 05 节「三つに共通していること」以三个旧产品为前提，产品换掉后需改写

### 第三批：三语独立成页（独立工作）

站长确认（2026-12-05）：本站的语言要求精确，**不使用自动翻译**，这一点与站长的其他网站不同。

方案：**只是按浏览器语言自动选版本，翻译本身不做自动化**。三种语言都是存成文件的定稿文本，网站运行时不做任何机器翻译，所以「自动」和「日语定稿」不冲突。

- 写作顺序：繁體中文先写 → 我出日语和英语译稿 → 日语逐句审阅、改成自然的日语 → 定稿
- **锁定**：定稿的日语文本标为「已审定」（记录日期和内容指纹）。构建检查会拒绝未经解锁就改动已审定的文本，任何工具都不会覆盖它
- **原文变了怎么办**：中文改动后，对应的日语段落标为「待重审」，列入清单，由人来改，不重新机器翻译、不覆盖
- 网址结构、自动选择、手动切换按钮：参照 rakusalab.com 已有的做法，保持两站一致
- 日语审阅：我先出逐句的问题清单（生硬、AI 腔、不自然的地方）和修改建议，由站长或母语者定稿

### 域名邮箱重新配置（第一批的前提）

现状（2026-12-05 查）：
- 收信：MX 指向 Cloudflare Email Routing，收到的信会转发到别的邮箱。哪些地址转发到哪里，要在 Cloudflare 后台看
- 发信：网站代码（`lib/email.ts`）经 Cloudflare Worker 调用 MailChannels 发信。但 www 上的 `/api/internal/send-email` 返回 404，而且 MailChannels 给 Cloudflare Workers 的免费发信服务在 2024 年中已经停了。所以网站现在发不出任何邮件
- Resend：域名验证记录和 `send.jjconnect.jp` 子域的 SPF、DKIM、MX 都在，`package.json` 里也已经有 `resend` 依赖，但 Vercel 上没有 `RESEND_API_KEY`

方案：
- [ ] 发信统一改用 Resend（发件人 `noreply@jjconnect.jp`），去掉 MailChannels 和 Worker 中转
- [ ] 站长在 Resend 后台确认域名状态为 Verified，生成 API Key，填进 Vercel 环境变量 `RESEND_API_KEY`
- [ ] 收信：在 Cloudflare Email Routing 里确认或新建对外地址，转发到 iCloud
- [ ] 清理旧的 `default._domainkey` DKIM 记录（疑似旧主机遗留，确认后删）
- [ ] 发一封测试信，检查 SPF、DKIM、DMARC 都通过、没进垃圾箱

### 官网的数据库去留：已定方向为「官网不用 Supabase」（站长 2026-12-05）

站长的原则：Supabase 只给需要多层次、按数据段分配权限的多用户应用（Rakusalab、孵化器里的两个项目）。官网和日语学习站没有这种需求，所以不用 Supabase，**但仍然要有会员**：要能登录，还要存会员自己的数据（自己发布的文章、浏览记录、学习进度等）。这些用更简单的方案来做（站长 2026-12-05 澄清）。torimemo 将来会变复杂，安排另议。

**会员系统方案（2026-12-05 定，代码已写好，在本地提交 `839643f`、`6c3a5b8`，未推送）**：Auth.js v5（Google 加邮箱登录链接）＋ Neon Postgres（Vercel Marketplace，库名 `neon-charcoal-queen`，连 jjconnect.jp 和 jp-learn）＋ 私有 Vercel Blob `jjconnect-files`。表结构见 `db/schema.sql`。

上线前站长要做的：
- [ ] 在 Neon 的 SQL Editor 里运行 `db/schema.sql`
- [ ] Vercel 环境变量：`AUTH_SECRET`、`RESEND_API_KEY`、`ADMIN_EMAILS`
- [ ] Google OAuth 凭据加上两条 redirect URI（`https://www.jjconnect.jp/api/auth/callback/google` 和 `http://localhost:3100/api/auth/callback/google`）
- [x] Neon 断开 ym 和 jjcashflowdiary 的连接（误连；2026-12-05 已用命令行断开并核实）

以下为当时的分析：

- 现状：官网线上连的是 Supabase `iagbrhyqatsccwdlxoww`。按 JJcashflow `docs/INCUBATOR.md`，这是 jjpp / BIT 的免费位 ①，第二阶段会暂停释放。官网的登录和用户资料都寄住在里面
- jp.jjconnect.jp 和 torimemo 都只用 Vercel Blob，不用 Supabase
- 方案 A（建议）：官网不用数据库，表单用 Resend 发邮件，附件和存档放 Vercel Blob；去掉登录和 Auth0；`iagb…` 里官网的数据导出存档后断开连接
- 方案 B：以后真需要时进孵化器，按应用分表名前缀（`jjc_` / `jp_` / `tm_`）
- **决定之前**：不要运行迁移 019；联系表单的提交 `26bc45d` 只在本地，暂不推送

### 后台核查（与第一批并行）

- [ ] 管理员登录：系统按 Auth0 身份来对应网站账号，不按邮箱（`lib/auth/identity.ts`）。Google 登录和邮箱加密码登录很可能是两个不同的账号，管理员身份（`role_level = 'A'`）只在其中一个上。要查数据库确认；需要时把两种登录合并到同一账号
- [ ] 仓库清理：已被忽略却仍在版本控制中的文件（`.DS_Store`、根目录 `wp-content/`、`wp-includes/` 下带 `?ver=` 的文件）、60 多份过时说明文档、`drafts/rakusalab-intro`

## 已确认（2026-12-05）

1. 新标语：「連れて進め」
2. 表单通知邮件发到现有的 `REVIEW_ADMIN_EMAIL`（iCloud 地址）
3. Services 的 rakusalab 和个人 APP 两张卡片与文案一次性完成，不挂「準備中」
4. 重新配置 jjconnect.jp 的域名邮箱（以前配置过，可能已失效）
