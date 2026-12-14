// Auth state hydration — shared across all auth-aware pages.
//
// Sets body.state-anon / body.state-pro from /api/me result.
// When state-pro, REPLACES the contents of every .auth-user span on the
// page with a uniform avatar+dropdown UI (initials circle that opens a
// menu: Saved posts, Account, Sign out). Pages just need an empty
// <span class="auth-user"></span> placeholder; this script handles the
// rest. Design adapted from _mocks/blog-page-mock-v2.html.
//
// Anon UI: pages provide their own <span class="auth-anon">Sign in</span>
// element; this script only toggles visibility via body class.
//
// Cross-tab sync via storage events on Supabase auth-token key.

(function () {
  'use strict';

  // Optimistic initial state: if there's any Supabase auth token in
  // localStorage, assume state-pro at first paint so the avatar slot stays
  // hidden-but-reserved instead of briefly showing 'Sign in'. /api/me will
  // correct course (back to state-anon) within ~300ms if the token turns
  // out to be invalid. Net effect: zero flash for signed-in users; anon
  // users still see Sign in immediately.
  function hasLocalSupabaseToken() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
          const v = localStorage.getItem(k);
          if (v && v.length > 0) return true;
        }
      }
    } catch (_) {}
    return false;
  }
  document.body.classList.add(hasLocalSupabaseToken() ? 'state-pro' : 'state-anon');

  const ME_TIMEOUT_MS = 3000;
  let cachedAccessToken = null;
  let cssInjected = false;

  // ===== Standardized avatar + dropdown HTML =====
  // Filled per-instance with initials + display name + email at hydration.
  const AUTH_USER_HTML = (
    '<button class="masthead-avatar" type="button" aria-label="Open account menu" aria-haspopup="true" aria-expanded="false">' +
      '<span class="auth-initials">?</span>' +
    '</button>' +
    '<div class="masthead-udrop" role="menu">' +
      '<div class="udrop-head">' +
        '<b class="auth-display-name"></b>' +
        '<span class="auth-email"></span>' +
      '</div>' +
      // Stats rows (Phase 3) — XP always shown (0 motivates first solve);
      // streak only shown when >= 1 so we never say "0 day streak".
      // Populated by hydrateStats() after a /api/me/stats fetch + on every
      // 'exercise-progress-changed' event from exercise-hub.js.
      '<div class="udrop-stats">' +
        '<div class="udrop-stat" data-stat="xp">' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>' +
          '<span class="udrop-stat-label"><b data-xp-num>--</b> XP</span>' +
        '</div>' +
        '<div class="udrop-stat" data-stat="streak" hidden>' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>' +
          '<span class="udrop-stat-label"><b data-streak-num>--</b> <span data-streak-label>day streak</span></span>' +
        '</div>' +
      '</div>' +
      '<div class="udrop-sep"></div>' +
      // Profile link: unhidden by fillAuthUser once /api/me supplies the
      // user's handle (generated lazily server-side on first request).
      '<a href="#" class="auth-profile-link" role="menuitem" hidden>' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' +
        '<span>My profile</span>' +
      '</a>' +
      '<a href="/dashboard.html" role="menuitem">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 17 9 11 13 14 21 5"/><line x1="3" y1="20" x2="21" y2="20"/></svg>' +
        '<span>Dashboard</span>' +
      '</a>' +
      '<a href="/saved-posts.html" role="menuitem">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>' +
        '<span>Saved posts</span>' +
      '</a>' +
      '<a href="/account-certificates.html" role="menuitem">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5h8v5a4 4 0 0 1-8 0V5z"/><path d="M16 7h3a2 2 0 0 1 0 4h-3"/><path d="M8 7H5a2 2 0 0 0 0 4h3"/><line x1="9" y1="18" x2="15" y2="18"/><line x1="12" y1="15" x2="12" y2="18"/><line x1="8" y1="21" x2="16" y2="21"/></svg>' +
        '<span>My certificates</span>' +
      '</a>' +
      '<a href="/account.html" role="menuitem">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>' +
        '<span>Account settings</span>' +
      '</a>' +
      '<a href="/account-billing.html" role="menuitem">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>' +
        '<span>Billing &amp; plan</span>' +
      '</a>' +
      '<div class="udrop-sep"></div>' +
      '<button class="auth-signout udrop-item" role="menuitem" type="button">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8"/><polyline points="14 17 19 12 14 7"/><line x1="19" y1="12" x2="9" y2="12"/></svg>' +
        '<span>Sign out</span>' +
      '</button>' +
    '</div>'
  );

  const AUTH_CSS = (
    /* Uniform auth-user styling, scoped under .auth-user to coexist with page CSS */
    '.auth-user{position:relative;display:none;align-items:center}' +
    'body.state-pro .auth-user{display:inline-flex}' +
    '.auth-user .masthead-avatar{width:34px;height:34px;border-radius:50%;border:2px solid transparent;' +
      'background:linear-gradient(135deg,#1c2c4f,#33508c);color:#fff;cursor:pointer;padding:0;' +
      'display:flex;align-items:center;justify-content:center;font-family:inherit;' +
      'transition:border-color .15s,box-shadow .15s}' +
    '.auth-user .masthead-avatar:hover{border-color:#2056d2}' +
    '.auth-user .masthead-avatar .auth-initials{font-weight:700;font-size:12.5px;letter-spacing:.02em;line-height:1}' +
    '.auth-user .masthead-udrop{position:absolute;top:calc(100% + 8px);right:0;width:248px;background:#fff;' +
      'border:1px solid #d4d9e3;border-radius:12px;box-shadow:0 20px 44px -16px rgba(13,20,38,.4);' +
      'z-index:70;overflow:hidden;display:none;font-family:\'IBM Plex Sans\',-apple-system,sans-serif}' +
    '.auth-user .masthead-udrop.show{display:block}' +
    '.auth-user .masthead-udrop .udrop-head{padding:14px 15px;border-bottom:1px solid #e4e7ee;' +
      'display:flex;flex-direction:column;gap:1px}' +
    '.auth-user .masthead-udrop .udrop-head b{font-size:13.5px;font-weight:600;color:#0a0d14;' +
      'overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.auth-user .masthead-udrop .udrop-head span{font-size:11.5px;color:#6b7280;' +
      'overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.auth-user .masthead-udrop a, .auth-user .masthead-udrop .udrop-item{' +
      'display:flex;align-items:center;gap:10px;padding:9px 15px;font-size:13px;' +
      'color:#0a0d14;font-weight:500;text-decoration:none;background:none;border:0;width:100%;' +
      'text-align:left;font-family:inherit;cursor:pointer}' +
    '.auth-user .masthead-udrop a:hover, .auth-user .masthead-udrop .udrop-item:hover{background:#f1f3f6}' +
    '.auth-user .masthead-udrop a svg, .auth-user .masthead-udrop .udrop-item svg{flex:none;color:#6b7280}' +
    '.auth-user .masthead-udrop .udrop-sep{height:1px;background:#e4e7ee;margin:4px 0}' +
    /* Phase 3 stats rows (XP + streak) */
    '.auth-user .masthead-udrop .udrop-stats{padding:8px 15px 4px;display:flex;flex-direction:column;gap:3px}' +
    '.auth-user .masthead-udrop .udrop-stat{display:flex;align-items:center;gap:9px;font-size:12.5px;color:#4b5260;line-height:1.4}' +
    '.auth-user .masthead-udrop .udrop-stat svg{flex:none;color:#2056d2}' +
    '.auth-user .masthead-udrop .udrop-stat[data-stat="streak"] svg{color:#d76d2a}' +
    '.auth-user .masthead-udrop .udrop-stat-label b{font-weight:700;color:#0a0d14;font-variant-numeric:tabular-nums}' +
    /* Dark mode (when page sets html.dark) */
    'html.dark .auth-user .masthead-udrop{background:#14161a;border-color:#262a31}' +
    'html.dark .auth-user .masthead-udrop .udrop-head{border-bottom-color:#262a31}' +
    'html.dark .auth-user .masthead-udrop .udrop-head b{color:#eef2fa}' +
    'html.dark .auth-user .masthead-udrop a, html.dark .auth-user .masthead-udrop .udrop-item{color:#eef2fa}' +
    'html.dark .auth-user .masthead-udrop a:hover, html.dark .auth-user .masthead-udrop .udrop-item:hover{background:#1f242c}' +
    'html.dark .auth-user .masthead-udrop .udrop-sep{background:#262a31}' +
    'html.dark .auth-user .masthead-udrop .udrop-stat{color:#aeb6c2}' +
    'html.dark .auth-user .masthead-udrop .udrop-stat-label b{color:#eef2fa}'
  );

  function injectCssOnce() {
    if (cssInjected) return;
    cssInjected = true;
    const s = document.createElement('style');
    s.setAttribute('data-auth-hydrate', '1');
    s.textContent = AUTH_CSS;
    document.head.appendChild(s);
  }

  // Page requests are identified at the edge by `rsc-id`, an httpOnly cookie
  // the SERVER signs and sets on every /api/me response (30-day sliding) and
  // clears on /api/auth/signout. The old client-set 1-hour JWT mirror
  // (`rsc-at`) is retired: it expired hourly and made paying members see the
  // Pro wall flash. This only removes any leftover copy of it.
  function syncAuthCookie(token) {
    try { document.cookie = 'rsc-at=; Path=/; Max-Age=0; SameSite=Lax; Secure'; } catch (_) {}
  }

  // The stored Supabase session: { key, s } with s in supabase-js's own shape (access_token, refresh_token,
  // expires_at, user...), or null when there is none.
  function readStored() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith('sb-') || !key.endsWith('-auth-token')) continue;
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.access_token === 'string') return { key, s: parsed };
        if (Array.isArray(parsed) && typeof parsed[0] === 'string') return { key, s: { access_token: parsed[0] } };
      }
    } catch (_) { /* invalid storage, treat as anon */ }
    return null;
  }

  async function fetchMe(token) {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), ME_TIMEOUT_MS);
    try {
      const headers = { 'Accept': 'application/json' };
      if (token) headers['Authorization'] = 'Bearer ' + token;
      const resp = await fetch('/api/me', { headers, signal: controller.signal });
      if (resp.status === 401) return { user: null, pro: false };   // refused: hydrate renews the token once
      if (!resp.ok) return null;
      return await resp.json();
    } catch (_) {
      return null;
    } finally {
      clearTimeout(t);
    }
  }

  function computeInitials(displayName, email) {
    const source = (displayName || email || '?').trim();
    const parts = source.split(/[\s@._-]+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return (parts[0] || '?').slice(0, 2).toUpperCase();
  }

  function fillAuthUser(span, user) {
    // Always replace contents so re-hydration produces a clean tree (no
    // duplicate listeners, no stale data).
    span.innerHTML = AUTH_USER_HTML;
    const initials = computeInitials(user.display_name, user.email);
    const display = user.display_name || (user.email ? user.email.split('@')[0] : 'You');
    span.querySelectorAll('.auth-initials').forEach(el => { el.textContent = initials; });
    span.querySelectorAll('.auth-display-name').forEach(el => { el.textContent = display; });
    span.querySelectorAll('.auth-email').forEach(el => { el.textContent = user.email || ''; });
    if (user.handle) {
      span.querySelectorAll('.auth-profile-link').forEach(el => {
        el.href = '/u/' + encodeURIComponent(user.handle);
        el.hidden = false;
      });
    }

    const avatarBtn = span.querySelector('.masthead-avatar');
    const dropdown = span.querySelector('.masthead-udrop');
    if (avatarBtn && dropdown) {
      avatarBtn.addEventListener('click', e => {
        e.stopPropagation();
        const open = dropdown.classList.toggle('show');
        avatarBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    span.querySelectorAll('.auth-signout').forEach(btn => {
      btn.addEventListener('click', async e => {
        e.preventDefault();
        await signOut();
      });
    });
  }

  function closeAllDropdowns(except) {
    document.querySelectorAll('.auth-user .masthead-udrop.show').forEach(d => {
      if (d === except) return;
      d.classList.remove('show');
      const btn = d.parentElement && d.parentElement.querySelector('.masthead-avatar');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }

  // Global click-outside dismissal.
  document.addEventListener('click', e => {
    if (!e.target.closest('.auth-user .masthead-udrop') && !e.target.closest('.masthead-avatar')) {
      closeAllDropdowns(null);
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeAllDropdowns(null);
  });

  function setAuthState(me) {
    const body = document.body;
    if (!me || !me.user) {
      body.classList.add('state-anon');
      body.classList.remove('state-pro', 'pro');
      // Clear any previously-injected dropdown content.
      document.querySelectorAll('.auth-user').forEach(span => { span.innerHTML = ''; });
      return;
    }
    body.classList.remove('state-anon');
    body.classList.add('state-pro');
    if (me.pro) body.classList.add('pro'); else body.classList.remove('pro');
    // Lifetime members have nothing left to buy; the navbar hides its pricing CTA on body.lifetime.
    if (me.pro && me.pro_source === 'lifetime') body.classList.add('lifetime'); else body.classList.remove('lifetime');

    document.querySelectorAll('.auth-user').forEach(span => fillAuthUser(span, me.user));
  }

  // Signup attribution hand-off: signin.html parks the source (page, trigger,
  // next) in localStorage because OAuth cannot carry metadata pre-auth. On the
  // first authenticated hydrate, post it once so the admin signup email can
  // include it; stale entries (abandoned sign-in attempts) are dropped.
  function postSignupContext(me, token) {
    if (!me || !me.user || !token) return;
    let raw = null;
    try { raw = localStorage.getItem('rsc-signup-src'); } catch (_) {}
    if (!raw) return;
    try { localStorage.removeItem('rsc-signup-src'); } catch (_) {}
    let src = null;
    try { src = JSON.parse(raw); } catch (_) { return; }
    if (!src || !src.ts || (Date.now() - src.ts) > 3600000) return;
    fetch('/api/me/signup-context', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify({ page: src.signup_page || '', trigger: src.signup_trigger || '', next: src.signup_next || '' }),
    }).catch(() => {});
  }

  async function signOut() {
    try {
      const cfgResp = await fetch('/api/_auth-config');
      if (cfgResp.ok) {
        const cfg = await cfgResp.json();
        const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
        const supa = createClient(cfg.url, cfg.anonKey, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: 'implicit' },
        });
        await supa.auth.signOut();
      }
    } catch (_) { /* fall through */ }
    // Belt+suspenders: clear sb-* localStorage entries. Also clear any
    // anon-era exercise progress + the per-user backfill flag so a subsequent
    // sign-in (possibly as a different account) cannot inherit this user's
    // localStorage state. Same applies to pending intents.
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (!k) continue;
        if (k.startsWith('sb-') ||
            k.startsWith('rsc-exercise-hub-v1:') ||
            k.startsWith('rsc-lesson-v1:') ||
            k.startsWith('rsc-backfill-done-')) {
          localStorage.removeItem(k);
        }
      }
      sessionStorage.removeItem('rs-pending-intent');
    } catch (_) {}
    syncAuthCookie(null);
    // Server-side identity cookie: must be cleared by the server (httpOnly).
    // Awaited with a short cap so a slow network never traps the user on a
    // signed-in page; the reload happens either way.
    try {
      await Promise.race([
        fetch('/api/auth/signout', { method: 'POST', credentials: 'same-origin', keepalive: true }),
        new Promise(function (r) { setTimeout(r, 1500); }),
      ]);
    } catch (_) {}
    window.location.reload();
  }

  window.addEventListener('storage', function (e) {
    if (e.key && e.key.startsWith('sb-') && e.key.endsWith('-auth-token')) hydrate();
  });

  // Rewrite every <a href="/signin.html"> on the page so it carries
  // ?next=<current_url>. Without this, the user signs in but then lands on
  // /account.html instead of returning to the post / tool / page they
  // started from. Idempotent: skips signin links that already have a query.
  // Skipped entirely when we are already on signin.html or account.html
  // (auth surfaces — no point routing back to themselves).
  function rewriteSigninLinks() {
    const path = window.location.pathname.replace(/\/$/, '');
    if (path === '/signin.html' || path === '/signin' ||
        path === '/account.html' || path === '/account') return;
    const nextPath = window.location.pathname + window.location.search + window.location.hash;
    const encoded = encodeURIComponent(nextPath);
    document.querySelectorAll('a[href]').forEach(a => {
      const href = a.getAttribute('href');
      if (!href) return;
      // Only rewrite bare /signin or /signin.html (no existing query/hash).
      if (href === '/signin' || href === '/signin.html') {
        a.setAttribute('href', '/signin.html?next=' + encoded);
      }
    });
  }

  // Cache so the dropdown can paint without an extra fetch when it re-opens.
  let cachedStats = null;

  function paintStats(stats) {
    if (!stats) return;
    cachedStats = stats;
    document.querySelectorAll('.auth-user [data-xp-num]').forEach(el => {
      el.textContent = (stats.total_xp || 0).toLocaleString();
    });
    document.querySelectorAll('.auth-user .udrop-stat[data-stat="streak"]').forEach(row => {
      const n = stats.current_streak_days || 0;
      const num = row.querySelector('[data-streak-num]');
      const label = row.querySelector('[data-streak-label]');
      if (num) num.textContent = n;
      if (label) label.textContent = n === 1 ? 'day streak' : 'day streak';
      // Hide entirely when streak is 0 — "0 day streak" reads worse than absence.
      row.hidden = n < 1;
    });
  }

  async function hydrateStats(token) {
    if (!token) return null;
    try {
      const resp = await fetch('/api/me/stats', {
        headers: { 'Authorization': 'Bearer ' + token, 'Accept': 'application/json' },
      });
      if (!resp.ok) return null;
      const stats = await resp.json();
      paintStats(stats);
      return stats;
    } catch (_) {
      return null;
    }
  }

  // exercise-hub.js dispatches this whenever an attempt or backfill changes
  // the user's XP / streak. We update the dropdown in-place without an extra
  // /api/me/stats round-trip — the event detail already carries the totals.
  document.addEventListener('exercise-progress-changed', ev => {
    const d = ev && ev.detail;
    if (!d || typeof d.total_xp !== 'number') return;
    paintStats({
      total_xp: d.total_xp,
      current_streak_days: d.current_streak_days || (cachedStats && cachedStats.current_streak_days) || 0,
      longest_streak_days: d.longest_streak_days || (cachedStats && cachedStats.longest_streak_days) || 0,
      last_active_date: (cachedStats && cachedStats.last_active_date) || null,
    });
  });

  // Newsletter opt-in replay (Phase 6/A). The sign-in nudge stores the
  // opt-in in localStorage before auth completes; Supabase metadata cannot
  // carry it on the OAuth and existing-user magic-link paths. Key is removed
  // only on a 2xx so a transient failure retries on the next page view.
  function claimNewsletterOptIn(me, token) {
    if (!me || !me.user || !token) return;
    let rec = null;
    try { rec = JSON.parse(localStorage.getItem('rs-marketing-optin') || 'null'); } catch (_) {}
    if (!rec || rec.opted_in !== true) return;
    fetch('/api/newsletter/claim-optin', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: rec.source || 'signin-nudge' }),
    }).then(function (resp) {
      if (resp.ok) { try { localStorage.removeItem('rs-marketing-optin'); } catch (_) {} }
    }).catch(function () { /* retry next page view */ });
  }

  // ===== A current access token: window.rsAuth.freshToken() =====
  // A Supabase access token lives one hour, so someone who comes back later (an
  // email link to the dashboard) holds an expired one. Before any page decides
  // they are signed out (hydrate below, and the gated pages: www/dashboard.js,
  // account.js, team.js), the token is renewed with the stored refresh token,
  // straight from Supabase's token endpoint (no client library download). The
  // new session is written back to the same localStorage key in supabase-js's
  // own shape, so supabase-js (signin.html) and other tabs (storage event)
  // agree. One renewal at a time per page. Refresh tokens are
  // single-use: when Supabase refuses one (refresh_token_already_used, or any
  // 400), storage is read once more, since another tab may have renewed first.
  //   freshToken()          the stored token, renewed first when it expires within a minute
  //   freshToken(rejected)  the server refused `rejected`: renewed, unless storage already holds a newer one
  // Resolves to null when there is no session or the renewal failed: signed out.
  const RENEW_TIMEOUT_MS = 8000;
  let renewing = null, authCfg = null;

  function expiresSoon(token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return typeof payload.exp === 'number' && (payload.exp * 1000 - Date.now()) < 60000;
    } catch (_) { return false; }
  }

  function authConfig() {
    if (!authCfg) {
      authCfg = fetch('/api/_auth-config').then(r => { if (!r.ok) throw new Error('auth config ' + r.status); return r.json(); });
      authCfg.catch(() => { authCfg = null; });   // a failed fetch is tried again on the next renewal
    }
    return authCfg;
  }

  async function renew(cur) {
    let resp, body;
    try {
      const cfg = await authConfig();
      resp = await fetch(String(cfg.url).replace(/\/+$/, '') + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey,
                   'X-Supabase-Api-Version': '2024-01-01' },
        body: JSON.stringify({ refresh_token: cur.s.refresh_token }),
      });
      body = await resp.json().catch(() => null);
    } catch (_) { return null; }   // no config or no network
    if (resp.ok && body && body.access_token && body.refresh_token) {
      // supabase-js stores the token response as is, with expires_at (seconds) added when it has none
      const s = Object.assign({}, body);
      if (!s.expires_at && s.expires_in) s.expires_at = Math.round(Date.now() / 1000) + s.expires_in;
      if (!s.user && cur.s.user) s.user = cur.s.user;
      try { localStorage.setItem(cur.key, JSON.stringify(s)); } catch (_) {}
      return s.access_token;
    }
    if (resp.status === 400 || (body && body.error_code === 'refresh_token_already_used')) {
      const again = readStored();
      if (again && again.s.access_token !== cur.s.access_token && !expiresSoon(again.s.access_token)) return again.s.access_token;
      // No newer session anywhere: the refresh token is dead. Remove it, as supabase-js does on such a refusal, so
      // later pages neither try again nor paint the signed-in header first (only if storage still holds that token).
      if (resp.status === 400 && again && again.key === cur.key && again.s.refresh_token === cur.s.refresh_token) {
        try { localStorage.removeItem(cur.key); } catch (_) {}
      }
    }
    return null;
  }

  function freshToken(rejected) {
    const cur = readStored();
    if (!cur) return Promise.resolve(null);
    const t = cur.s.access_token;
    if (!expiresSoon(t) && (!rejected || t !== rejected)) return Promise.resolve(t);
    if (!cur.s.refresh_token) return Promise.resolve(rejected ? null : t);
    if (!renewing) {
      renewing = Promise.race([renew(cur), new Promise(r => setTimeout(r, RENEW_TIMEOUT_MS, null))])
        .then(t2 => { renewing = null; return t2; }, () => { renewing = null; return null; });
    }
    return renewing;
  }

  async function hydrate() {
    injectCssOnce();
    rewriteSigninLinks();
    let token = await freshToken();
    // Fetch /api/me and /api/me/stats in parallel — both gated on the same
    // bearer token. Stats failure (network, server) is non-blocking; the
    // dropdown shows the user without the XP/streak rows.
    let [me, stats] = await Promise.all([fetchMe(token), hydrateStats(token)]);
    // The server answered "signed out" for a token that looked current (revoked,
    // or this device's clock is off): renew it once and ask again.
    if (token && me && !me.user) {
      const t2 = await freshToken(token);
      if (t2 && t2 !== token) {
        token = t2;
        [me, stats] = await Promise.all([fetchMe(token), hydrateStats(token)]);
      }
    }
    cachedAccessToken = token;
    syncAuthCookie(token);
    setAuthState(me);
    claimNewsletterOptIn(me, token);
    postSignupContext(me, token);
    // Re-run after setAuthState because anon-state may have injected the
    // sign-in dropdown link (and saved-posts-button.js may have just
    // inserted the actionbar's "Sign in" anchor). Also re-paint stats in
    // case fillAuthUser replaced the dropdown contents with a fresh tree.
    rewriteSigninLinks();
    if (stats) paintStats(stats);
    document.dispatchEvent(new CustomEvent('auth-hydrated', { detail: { me, token } }));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hydrate);
  } else {
    hydrate();
  }

  window.__auth = {
    getAccessToken: () => cachedAccessToken,
    rehydrate: hydrate,
    signOut: signOut,
  };
  window.rsAuth = { freshToken: freshToken };
})();
