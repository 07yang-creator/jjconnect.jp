/**
 * JJCONNECT shared chrome for the static pages: navbar (with the member menu) + footer.
 * Who is signed in comes from GET /api/me (Auth.js session in the Neon members database).
 */

(function() {
    'use strict';

    const LOGO_IMG_PRIMARY = '/brand/jjconnect-logo.png';
    const LOGO_IMG_FALLBACK = '/brand/jjconnect-logo.png';

    const USER_PLACEHOLDER_SVG = '<svg class="jjc-user-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>';

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    function signInHrefForCurrentPage() {
        const returnPath = (window.location.pathname || '/') + (window.location.search || '');
        return '/login?next=' + encodeURIComponent(returnPath);
    }

    /** Services menu items (desktop + mobile). */
    const SERVICES = [
        { href: '/raft_info.html', label: 'RAFT2.03' },
        { href: '/rakusalab.html', label: 'Rakusalab 落札ラボ' },
        { href: '/ai-apps.html', label: 'AI活用' },
    ];

    /*
     * Languages. Japanese pages live at the root (/, /about.html), the others under /zh-tw/ and /en/.
     * LOCALIZED = the root pages that have all three versions; keep in step with site/pages.json
     * (scripts/build-site.mjs checks it) and middleware.ts.
     */
    const LANGS = [
        { code: 'ja', label: '日本語', short: '日本語', prefix: '' },
        { code: 'zh-tw', label: '繁體中文', short: '繁中', prefix: '/zh-tw' },
        { code: 'en', label: 'English', short: 'EN', prefix: '/en' },
    ];
    const LOCALIZED = ['/', '/about.html', '/raft_info.html', '/services.html', '/rakusalab.html', '/ai-apps.html', '/ai-katsuyo.html', '/ai-katsuyo-01.html', '/ai-katsuyo-02.html', '/ai-katsuyo-03.html', '/ai-katsuyo-04.html', '/ai-katsuyo-05.html', '/ai-katsuyo-qa.html'];
    const LANG_COOKIE = 'jjc_lang';

    function currentLang() {
        const l = (document.documentElement.lang || 'ja').toLowerCase();
        if (l.startsWith('zh')) return 'zh-tw';
        if (l.startsWith('en')) return 'en';
        return 'ja';
    }
    const LANG = currentLang();

    /** This page without its language prefix (/zh-tw/about.html → /about.html). */
    function basePath() {
        let p = window.location.pathname.replace(/\/index\.html$/, '/');
        for (const L of LANGS) {
            if (L.prefix && (p === L.prefix || p.startsWith(L.prefix + '/'))) { p = p.slice(L.prefix.length) || '/'; break; }
        }
        return p;
    }
    /** Does this page exist in that language? Only pages built in all three have other versions. */
    function hasVersion(code) {
        return code === LANG || LOCALIZED.includes(basePath());
    }
    /** The same page in another language. Switching never leaves the current page. */
    function pathInLang(code) {
        const p = basePath();
        const target = LANGS.find((L) => L.code === code) || LANGS[0];
        if (!target.prefix) return p;
        return p === '/' ? target.prefix : target.prefix + p;
    }

    /** Remember the choice; go to that version, or stay on this page (the original) when there is none yet. */
    function chooseLang(code) {
        document.cookie = LANG_COOKIE + '=' + code + ';path=/;max-age=31536000;samesite=lax';
        if (hasVersion(code)) { window.location.href = pathInLang(code) + window.location.hash; return false; }
        return true;
    }
    /** Shown in the chosen language when a page has no version in it yet. */
    const FALLBACK = {
        ja: 'このページには日本語版がまだないため、原文のまま表示しています。',
        'zh-tw': '此頁面尚無繁體中文版，先以原文顯示。',
        en: 'There is no English version of this page yet, so it stays in the original.',
    };

    /** Navbar and footer wording per language. */
    const T = {
        ja: { services: 'Services', signIn: 'ログイン', myPage: 'マイページ', admin: '管理', logout: 'ログアウト', about: 'About Us', help: 'ヘルプ', privacy: 'プライバシー', terms: '利用規約', lang: '言語', aiApps: 'AI活用' },
        'zh-tw': { services: '服務', signIn: '登入', myPage: '我的頁面', admin: '管理', logout: '登出', about: '關於我們', help: '說明', privacy: '隱私權政策', terms: '使用條款', lang: '語言', aiApps: 'AI 活用' },
        en: { services: 'Services', signIn: 'Sign in', myPage: 'My page', admin: 'Admin', logout: 'Sign out', about: 'About Us', help: 'Help & support', privacy: 'Privacy', terms: 'Terms', lang: 'Language', aiApps: 'Putting AI to Work' },
    }[LANG];
    const HOME = (LANGS.find((L) => L.code === LANG) || LANGS[0]).prefix || '/';
    const ABOUT = pathInLangStatic(LANG, '/about.html');
    /** A link to a page in the current language when that page has all three versions. */
    function localHref(p) {
        return LOCALIZED.includes(p) ? pathInLangStatic(LANG, p) : p;
    }
    function pathInLangStatic(code, p) {
        const L = LANGS.find((x) => x.code === code) || LANGS[0];
        return (L.prefix || '') + p;
    }

    const GLOBE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';

    function langMenuHTML() {
        const cur = LANGS.find((L) => L.code === LANG) || LANGS[0];
        const items = LANGS.map((L) => {
            return '<button type="button" class="jjc-lang-item' + (L.code === LANG ? ' is-current' : '') + '" data-lang="' + L.code + '"' +
                (L.code === LANG ? ' aria-current="true"' : '') +
                ' lang="' + (L.code === 'zh-tw' ? 'zh-Hant-TW' : L.code) + '">' + L.label + '</button>';
        }).join('');
        const note = '<p class="jjc-lang-note" id="jjc-lang-note" hidden></p>';
        return '<div class="jjc-lang" id="jjc-lang">' +
            '<button type="button" class="jjc-lang-button" id="jjc-lang-btn" aria-haspopup="true" aria-expanded="false" aria-label="' + T.lang + ' / Language">' +
            GLOBE_SVG + '<span>' + cur.short + '</span></button>' +
            '<div class="jjc-lang-menu" id="jjc-lang-menu" role="menu">' + items + note + '</div></div>';
    }

    function createNavbarHTML(user) {
        const isLoggedIn = !!user;
        const isAdmin = !!(user && user.isAdmin);
        const signInHref = signInHrefForCurrentPage();
        const avatar = user && user.image
            ? '<img class="jjc-user-avatar" src="' + esc(user.image) + '" alt="" referrerpolicy="no-referrer">'
            : USER_PLACEHOLDER_SVG;
        const servicesDesktop = SERVICES.map((s) =>
            '<a href="' + localHref(s.href) + '" class="jjc-nav-dropdown-item"><span>' + (s.href === '/ai-apps.html' ? T.aiApps : s.label) + '</span></a>'
        ).join('');
        const servicesMobile = SERVICES.map((s) =>
            '<a href="' + localHref(s.href) + '" class="jjc-mobile-service-link"><span>' + (s.href === '/ai-apps.html' ? T.aiApps : s.label) + '</span></a>'
        ).join('');
        return `
        <nav class="jjc-navbar">
            <div class="jjc-navbar-container">
                <a href="${HOME}" class="jjc-navbar-logo" aria-label="JJCONNECT home">
                    <img src="${LOGO_IMG_PRIMARY}" alt="" height="40" decoding="async" onerror="this.onerror=null;this.src='${LOGO_IMG_FALLBACK}'">
                    <span>JJCONNECT</span>
                </a>

                <div class="jjc-navbar-nav">
                    <div class="jjc-nav-dropdown" id="jjc-services-dropdown">
                        <a href="${localHref('/services.html')}" class="jjc-nav-link jjc-nav-dropdown-toggle">${T.services}</a>
                        <div class="jjc-nav-dropdown-menu">${servicesDesktop}</div>
                    </div>
                    <a href="${localHref('/ai-katsuyo.html')}" class="jjc-nav-link">AIかつよ</a>
                </div>

                <div class="jjc-navbar-user">
                    ${langMenuHTML()}
                    ${isLoggedIn ? `
                        <div class="jjc-user-menu">
                            <button type="button" class="jjc-user-button" id="jjc-user-menu-btn" aria-label="Account menu" aria-haspopup="true">${avatar}</button>
                            <div class="jjc-user-dropdown" id="jjc-user-dropdown">
                                <a href="/account" class="jjc-user-dropdown-item">${T.myPage}</a>
                                ${isAdmin ? '<a href="/admin" class="jjc-user-dropdown-item">' + T.admin + '</a>' : ''}
                                <button id="jjc-logout-btn" class="jjc-user-dropdown-item">${T.logout}</button>
                            </div>
                        </div>
                    ` : `
                        <a href="${signInHref}" class="jjc-user-button jjc-user-button--guest" id="jjc-user-signin-link" aria-label="${T.signIn}">${USER_PLACEHOLDER_SVG}</a>
                    `}
                </div>

                <button class="jjc-mobile-toggle" id="jjc-mobile-toggle" aria-label="Menu">
                    <span></span><span></span><span></span>
                </button>
            </div>

            <div class="jjc-mobile-menu" id="jjc-mobile-menu">
                <div class="jjc-mobile-divider"></div>
                <a href="${localHref('/services.html')}" class="jjc-mobile-link" style="font-weight: 600;">${T.services}</a>
                <div class="jjc-mobile-services">${servicesMobile}</div>
                <a href="${localHref('/ai-katsuyo.html')}" class="jjc-mobile-link">AIかつよ</a>
                <div class="jjc-mobile-divider"></div>
                ${isLoggedIn ? `
                    <a href="/account" class="jjc-mobile-link">${T.myPage}</a>
                    ${isAdmin ? '<a href="/admin" class="jjc-mobile-link">' + T.admin + '</a>' : ''}
                    <button id="jjc-mobile-logout" class="jjc-mobile-link">${T.logout}</button>
                ` : `
                    <a href="${signInHref}" class="jjc-mobile-link">${T.signIn}</a>
                `}
            </div>
        </nav>
        `;
    }

    let mePromise = null;
    /** The signed-in member, or null. Cached per page load; also used by other scripts (window.JJCNavbar.me). */
    function fetchMe() {
        if (!mePromise) {
            mePromise = fetch('/api/me', { credentials: 'include', cache: 'no-store' })
                .then((r) => (r.ok ? r.json() : { user: null }))
                .then((j) => (j && j.user) || null)
                .catch(() => null);
        }
        return mePromise;
    }

    async function checkAuthStatus() {
        const user = await fetchMe();
        return { isLoggedIn: !!user, userData: user };
    }

    /** Auth.js sign-out: needs its CSRF token, then reload. */
    async function handleLogout() {
        try {
            const { csrfToken } = await fetch('/api/auth/csrf', { credentials: 'include' }).then((r) => r.json());
            await fetch('/api/auth/signout', {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({ csrfToken, callbackUrl: window.location.href }),
            });
        } catch (error) {
            console.error('Logout failed:', error);
        }
        window.location.reload();
    }

    /**
     * 生成 Footer HTML
     */
    function createFooterHTML() {
        return `
        <footer class="jjc-footer">
            <div class="jjc-footer-container">
                <!-- Logo & Copyright -->
                <div class="jjc-footer-logo">
                    <img src="${LOGO_IMG_PRIMARY}" alt="" height="40" decoding="async" onerror="this.onerror=null;this.src='${LOGO_IMG_FALLBACK}'">
                    <span class="jjc-footer-copy">©JJCONNECT 2025</span>
                    <span style="display:block;margin-top:8px;font-size:0.8125rem;">
                        <a href="${ABOUT}" class="jjc-footer-support-link" style="color:inherit;text-decoration:underline;text-underline-offset:2px;opacity:0.88;">${T.about}</a>
                        <span style="opacity:0.5;margin:0 6px;">·</span>
                        <a href="/support" class="jjc-footer-support-link" style="color:inherit;text-decoration:underline;text-underline-offset:2px;opacity:0.88;">${esc(T.help)}</a>
                        <span style="opacity:0.5;margin:0 6px;">·</span>
                        <a href="/privacy.html" class="jjc-footer-support-link" style="color:inherit;text-decoration:underline;text-underline-offset:2px;opacity:0.88;">${T.privacy}</a>
                        <span style="opacity:0.5;margin:0 6px;">·</span>
                        <a href="/terms.html" class="jjc-footer-support-link" style="color:inherit;text-decoration:underline;text-underline-offset:2px;opacity:0.88;">${T.terms}</a>
                    </span>
                </div>
                
                <!-- Social Media Links -->
                <div class="jjc-footer-social">
                    <a href="https://twitter.com/jjconnect" target="_blank" rel="noopener noreferrer" class="jjc-social-link" aria-label="X (Twitter)">
                        <svg fill="currentColor" version="1.1" xmlns="http://www.w3.org/2000/svg" width="23" height="24" viewBox="0 0 23 24">
                            <path d="M13.969 10.157l8.738-10.157h-2.071l-7.587 8.819-6.060-8.819h-6.989l9.164 13.336-9.164 10.651h2.071l8.012-9.313 6.4 9.313h6.989l-9.503-13.831zM11.133 13.454l-8.316-11.895h3.181l14.64 20.941h-3.181l-6.324-9.046z"></path>
                        </svg>
                    </a>
                    <a href="https://instagram.com/jjconnect" target="_blank" rel="noopener noreferrer" class="jjc-social-link" aria-label="Instagram">
                        <svg fill="currentColor" version="1.1" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
                            <path d="M7 1c-1.657 0-3.158 0.673-4.243 1.757s-1.757 2.586-1.757 4.243v10c0 1.657 0.673 3.158 1.757 4.243s2.586 1.757 4.243 1.757h10c1.657 0 3.158-0.673 4.243-1.757s1.757-2.586 1.757-4.243v-10c0-1.657-0.673-3.158-1.757-4.243s-2.586-1.757-4.243-1.757zM7 3h10c1.105 0 2.103 0.447 2.828 1.172s1.172 1.723 1.172 2.828v10c0 1.105-0.447 2.103-1.172 2.828s-1.723 1.172-2.828 1.172h-10c-1.105 0-2.103-0.447-2.828-1.172s-1.172-1.723-1.172-2.828v-10c0-1.105 0.447-2.103 1.172-2.828s1.723-1.172 2.828-1.172zM16.989 11.223c-0.15-0.972-0.571-1.857-1.194-2.567-0.754-0.861-1.804-1.465-3.009-1.644-0.464-0.074-0.97-0.077-1.477-0.002-1.366 0.202-2.521 0.941-3.282 1.967s-1.133 2.347-0.93 3.712 0.941 2.521 1.967 3.282 2.347 1.133 3.712 0.93 2.521-0.941 3.282-1.967 1.133-2.347 0.93-3.712zM15.011 11.517c0.122 0.82-0.1 1.609-0.558 2.227s-1.15 1.059-1.969 1.18-1.609-0.1-2.227-0.558-1.059-1.15-1.18-1.969 0.1-1.609 0.558-2.227 1.15-1.059 1.969-1.18c0.313-0.046 0.615-0.042 0.87-0.002 0.74 0.11 1.366 0.47 1.818 0.986 0.375 0.428 0.63 0.963 0.72 1.543zM17.5 7.5c0.552 0 1-0.448 1-1s-0.448-1-1-1-1 0.448-1 1 0.448 1 1 1z"></path>
                        </svg>
                    </a>
                    <a href="https://facebook.com/jjconnect" target="_blank" rel="noopener noreferrer" class="jjc-social-link" aria-label="Facebook">
                        <svg fill="currentColor" version="1.1" xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
                            <path d="M31.997 15.999c0-8.836-7.163-15.999-15.999-15.999s-15.999 7.163-15.999 15.999c0 7.985 5.851 14.604 13.499 15.804v-11.18h-4.062v-4.625h4.062v-3.525c0-4.010 2.389-6.225 6.043-6.225 1.75 0 3.581 0.313 3.581 0.313v3.937h-2.017c-1.987 0-2.607 1.233-2.607 2.498v3.001h4.437l-0.709 4.625h-3.728v11.18c7.649-1.2 13.499-7.819 13.499-15.804z"></path>
                        </svg>
                    </a>
                </div>
                
                <div style="width: 100px;"></div>
            </div>
        </footer>
        `;
    }
    
    /**
     * 初始化导航栏
     */
    async function initNavbar() {
        if (window.__JJC_NAVBAR_INIT_DONE__) {
            return;
        }
        // 检查是否已存在导航栏 (id check or class check)
        if (document.getElementById('jjconnect-navbar') || document.querySelector('.jjc-navbar')) {
            window.__JJC_NAVBAR_INIT_DONE__ = true;
            return;
        }
        
        // 检查登录状态
        const user = await fetchMe();
        const isLoggedIn = !!user;

        const temp = document.createElement('div');
        temp.innerHTML = createNavbarHTML(user);
        const navElement = temp.firstElementChild;
        
        if (navElement) {
            navElement.id = 'jjconnect-navbar';
            // 插入到 body 开头
            document.body.insertBefore(navElement, document.body.firstChild);
            // 绑定事件
            setupEventListeners(isLoggedIn);
            window.__JJC_NAVBAR_INIT_DONE__ = true;
        }
    }

    /** Ensure refresh can bypass the flag to actually update the UI */
    async function refreshNavbar() {
        window.__JJC_NAVBAR_INIT_DONE__ = false;
        mePromise = null;
        document.getElementById('jjconnect-navbar')?.remove();
        document.querySelector('.jjc-navbar')?.remove();
        return initNavbar();
    }
    
    /**
     * 初始化 Footer
     */
    function initFooter() {
        // 检查是否已存在 footer
        if (document.getElementById('jjconnect-footer') || document.querySelector('.jjc-footer')) {
            return;
        }
        
        // 创建临时容器以解析 HTML
        const temp = document.createElement('div');
        temp.innerHTML = createFooterHTML();
        const footerElement = temp.firstElementChild;
        
        if (footerElement) {
            footerElement.id = 'jjconnect-footer';
            // 插入到 body 末尾
            document.body.appendChild(footerElement);
        }
    }
    
    /**
     * 设置事件监听
     */
    function setupEventListeners(isLoggedIn) {
        // Services dropdown
        const servicesDropdown = document.getElementById('jjc-services-dropdown');
        if (servicesDropdown) {
            const toggle = servicesDropdown.querySelector('.jjc-nav-dropdown-toggle');

            toggle.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                servicesDropdown.classList.toggle('active');
            });
            
            document.addEventListener('click', (e) => {
                if (!servicesDropdown.contains(e.target)) {
                    servicesDropdown.classList.remove('active');
                }
            });

            servicesDropdown.querySelectorAll('.jjc-nav-dropdown-item').forEach((item) => {
                item.addEventListener('click', () => {
                    servicesDropdown.classList.remove('active');
                });
            });
        }

        // Language switcher
        const langBtn = document.getElementById('jjc-lang-btn');
        const langBox = document.getElementById('jjc-lang');
        if (langBtn && langBox) {
            langBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const open = langBox.classList.toggle('active');
                langBtn.setAttribute('aria-expanded', String(open));
            });
            document.addEventListener('click', (e) => {
                if (!langBox.contains(e.target)) { langBox.classList.remove('active'); langBtn.setAttribute('aria-expanded', 'false'); }
            });
            langBox.querySelectorAll('.jjc-lang-item').forEach((b) => {
                b.addEventListener('click', () => {
                    if (b.dataset.lang === LANG) { langBox.classList.remove('active'); return; }
                    if (chooseLang(b.dataset.lang)) {
                        const n = document.getElementById('jjc-lang-note');
                        if (n) { n.textContent = FALLBACK[b.dataset.lang]; n.lang = b.lang; n.hidden = false; }
                    }
                });
            });
        }

        // 用户菜单下拉
        const userMenuBtn = document.getElementById('jjc-user-menu-btn');
        const userDropdown = document.getElementById('jjc-user-dropdown');
        
        if (userMenuBtn && userDropdown) {
            userMenuBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                userDropdown.classList.toggle('active');
            });
            
            // 点击外部关闭
            document.addEventListener('click', () => {
                userDropdown.classList.remove('active');
            });
        }
        
        // 退出登录按钮
        const logoutBtn = document.getElementById('jjc-logout-btn');
        const mobileLogoutBtn = document.getElementById('jjc-mobile-logout');
        
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                void handleLogout();
            });
        }
        
        if (mobileLogoutBtn) {
            mobileLogoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                void handleLogout();
            });
        }
        
        // 移动菜单切换
        const mobileToggle = document.getElementById('jjc-mobile-toggle');
        const mobileMenu = document.getElementById('jjc-mobile-menu');
        
        if (mobileToggle && mobileMenu) {
            mobileToggle.addEventListener('click', () => {
                mobileMenu.classList.toggle('active');
            });
        }
    }
    
    /**
     * 页面加载完成后初始化
     */
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            void initNavbar();
            initFooter();
        });
    } else {
        void initNavbar();
        initFooter();
    }
    
    // 暴露到全局，以便其他脚本调用
    window.JJCNavbar = {
        refresh: refreshNavbar,
        refreshFooter: initFooter,
        logout: handleLogout,
        checkAuth: checkAuthStatus,
        me: fetchMe,
        lang: LANG
    };
})();
