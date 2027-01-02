/* daily-goal.js: the daily goal. A clock that counts learning time, the round
   dial that shows it, and the screen when the day's minutes are done.

   COUNTS while the tab is visible and used in the last 90 seconds: in a
   lesson, on an exercise page, and in the practice games. Reading a tutorial
   or sitting on the dashboard does not count.
   auth-hydrate.js loads this file on lessons and exercise pages, for members.
   /dashboard.html and the practice hubs load it themselves and call start().
   The server holds the total (functions/_lib/minutes.ts), so the dial is the
   same on every device.

   Short cache (_headers): edit and push, never change ?v=. */
(() => {
  'use strict';
  if (window.RSDaily) return;
  const IDLE = 90, SEND = 30, GOALS = [5, 10, 15, 20, 30, 45, 60], $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const pad = (n) => String(n).padStart(2, '0'), ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const clock = (s) => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`, today = () => ymd(new Date());
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private window */ } };
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const D = (window.RSDaily = { day: today(), secs: 0, target: 900, goal: 15, met: false, streak: 0, days: {}, xp: 0 });
  let on = false, demo = false, ready = false, pending = false, unsent = 0, last = 0, used = Date.now(), sending = null, wait = null, hold = 0, guest = false, box = null, back = null;

  /* ---------- the server ---------- */
  const token = () => (window.RSKit ? RSKit.token() : window.__auth && window.__auth.getAccessToken());
  const call = (body, keep) => fetch('/api/me/minutes', { method: body ? 'POST' : 'GET', keepalive: !!keep, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify({ day: D.day, ...body }) : undefined }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('minutes ' + r.status))));
  function take(r) {
    const m = r.minutes || {}; D.goal = m.goal || 15; D.days = {}; (m.days || []).forEach((x) => { D.days[x.day] = x; });
    const t = D.days[D.day]; D.secs = t ? t.secs : 0; D.target = t ? t.target : D.goal * 60; D.met = !!(t && t.met) && D.secs >= D.target;
    if (r.streak != null) D.streak = r.streak; if (r.xp) D.xp = r.xp;
    if (r.met_now) { pending = true; put('rs-day-wait', D.day + ':' + D.target); }
    paint();
  }
  const keep = () => put('rs-day', JSON.stringify([D.day, unsent]));
  function send(extra, leaving) {
    if (demo) return Promise.resolve(local(extra));
    if (!token()) return Promise.resolve();
    if (sending && !leaving) { if (extra) wait = { ...wait, ...extra }; return sending; }      // goes out when this one is back
    const add = Math.floor(unsent); if (!add && !extra) return Promise.resolve();
    unsent -= add; keep();
    return (sending = call({ ...(add ? { add } : {}), ...extra }, leaving).then(take).catch((e) => { if (!leaving) { unsent += add; keep(); } hold = Date.now() + SEND * 1000; console.error('[daily goal]', e); })
      .then(() => { sending = null; const w = wait; wait = null; return w ? send(w) : undefined; }));
  }
  function local(x) {      // the ?demo= pages have no account behind them
    D.secs += Math.floor(unsent); unsent = 0; if (x && x.goal) { D.goal = x.goal; D.target = x.goal * 60; } if (x && x.more) D.target = Math.max(D.target, Math.floor(D.secs / 60) * 60) + 300;
    if (D.secs < D.target) D.met = false; else if (!D.met) { D.met = pending = true; D.xp = guest ? 0 : 20; D.streak++; }
    D.days[D.day] = { day: D.day, secs: D.secs, target: D.target, met: D.met }; paint();
  }

  /* ---------- the clock ---------- */
  ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchmove', 'scroll'].forEach((e) => addEventListener(e, () => { used = Date.now(); }, { passive: true, capture: true }));
  setInterval(() => {
    const now = Date.now(), dt = Math.min(2, (now - last) / 1000); last = now;
    if (!ready) return;
    if (D.day !== today()) { send(null, true); D.day = today(); D.secs = unsent = 0; D.target = D.goal * 60; D.met = pending = false; paint(); }
    if (!on || document.hidden || now - used > IDLE * 1000 || box) return;
    const was = total(); unsent += dt; tick();
    if ((was < D.target && total() >= D.target) || (unsent >= SEND && now > hold)) send(); else if (Math.floor(unsent) % 5 === 0) keep();
  }, 1000);
  addEventListener('pagehide', () => send(null, true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) send(null, true); });
  const total = () => D.secs + Math.floor(unsent);

  /* ---------- the dial ---------- */
  const R = 98, C = 2 * Math.PI * R, off = () => (C * (1 - Math.min(1, total() / D.target))).toFixed(1);
  D.dial = () => `<div class="rsd" data-rsd role="group" aria-label="Daily goal"></div>`;
  function face() {
    const t = total(), done = t >= D.target;
    return `<svg viewBox="0 0 220 220" aria-hidden="true"><circle class="bg" cx="110" cy="110" r="${R}"/><circle class="fg" cx="110" cy="110" r="${R}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off()}"/></svg><div class="in3"><span>Daily goal</span><b>${clock(t)}</b><button type="button" data-rsd-set aria-expanded="false" aria-label="Goal: ${D.target / 60} minutes a day. Change it">${done ? 'achieved' : 'of ' + clock(D.target)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/></svg></button></div>`;
  }
  const mini = () => `<svg viewBox="0 0 220 220" aria-hidden="true"><circle class="bg" cx="110" cy="110" r="${R - 6}"/><circle class="fg" cx="110" cy="110" r="${R - 6}" pathLength="100" stroke-dasharray="${Math.min(100, (100 * total()) / D.target).toFixed(1)} 100"/></svg><b>${clock(total())}</b>`;
  /* Everything is redrawn when the numbers move for a reason, and only the
     time and the arc once a second. */
  function paint() {
    const done = total() >= D.target;
    $$('[data-rsd]').forEach((e) => { const open = !!e.querySelector('.rsd-pop'); if (open) return tick(); e.classList.toggle('done', done); e.innerHTML = face(); });
    $$('[data-rsd-week]').forEach((e) => { e.innerHTML = week(e._studied); });
    tick();
  }
  function tick() {
    const done = total() >= D.target;
    $$('[data-rsd]').forEach((e) => { const f = e.querySelector('.fg'); if (!f) return; f.style.strokeDashoffset = off(); e.querySelector('.in3 b').textContent = clock(total()); if (done !== e.classList.contains('done') && !e.querySelector('.rsd-pop')) { e.classList.toggle('done', done); e.innerHTML = face(); } });
    $$('[data-rsd-mini]').forEach((e) => { e.classList.toggle('done', done); e.innerHTML = mini(); e.setAttribute('aria-label', `Daily goal: ${clock(total())} of ${clock(D.target)}`); });
  }
  const TICK = '<path class="ok" d="M66 112l30 30 58-62"/>';
  /* Monday to Sunday. studied(date) fills in days from before the clock. */
  function week(studied) {
    const now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    return 'Mon,Tue,Wed,Thu,Fri,Sat,Sun'.split(',').map((n, i) => {
      const d = new Date(mon); d.setDate(mon.getDate() + i); const k = ymd(d), r = D.days[k], t = k === D.day, s = t ? total() : r ? r.secs : 0, g = t ? D.target : r ? r.target : 900;
      const met = t ? s >= g : !!(r && r.met), some = !met && !s && studied && studied(k), p = Math.min(100, (100 * s) / g);
      return `<li class="${met ? 'met' : some ? 'some' : ''}${t ? ' now' : ''}" title="${n}: ${met || s ? clock(s) : some ? 'studied' : 'nothing yet'}"><svg viewBox="0 0 220 220" aria-hidden="true"><circle class="bg" cx="110" cy="110" r="92"/>${met || some ? TICK : `<circle class="fg" cx="110" cy="110" r="92" pathLength="100" stroke-dasharray="${p.toFixed(1)} 100"/>`}</svg>${n[0]}</li>`;
    }).join('');
  }
  D.week = (el, studied) => { el._studied = studied; el.dataset.rsdWeek = ''; el.classList.add('rsd-week'); el.innerHTML = week(studied); };

  function options(host) {
    const p = host.querySelector('.rsd-pop'); if (p) { p.remove(); return paint(); }
    host.insertAdjacentHTML('beforeend', `<div class="rsd-pop" role="dialog" aria-label="Minutes a day"><b>Minutes a day</b><div>${GOALS.map((g) => `<button type="button" data-rsd-goal="${g}" aria-pressed="${g === D.goal}">${g}</button>`).join('')}</div></div>`);
  }

  /* ---------- the moment ---------- */
  const STAR = 'M12 0c1 7.500 4.500 11 12 12-7.500 1-11 4.500-12 12-1-7.500-4.500-11-12-12C7.500 11 11 7.500 12 0z';
  function party() {
    pending = false; put('rs-day-shown', D.day + ':' + D.target); if (box) return;
    const mins = clock(D.target), rnd = (a, b) => a + Math.random() * (b - a), cols = ['#f4c64f', '#ffe7a3', '#ffffff', '#7fd3a8', '#f0913d'];
    const stars = Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * 6.283 + rnd(-0.1, 0.1), r = i % 3 ? rnd(210, 430) : rnd(134, 160), y = Math.sin(a) * r * 0.8, z = i % 3 ? rnd(9, 20) : rnd(22, 34); return `<svg viewBox="0 0 24 24" style="--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(y > 120 ? -y : y)}px;width:${z.toFixed(0)}px;fill:${i % 3 ? '#fff' : '#f9d568'};animation-delay:${(0.75 + rnd(0, 0.5)).toFixed(2)}s,${(1.6 + rnd(0, 2)).toFixed(2)}s"><path d="${STAR}"/></svg>`; }).join('');
    const bits = calm() ? '' : Array.from({ length: 90 }, (_, i) => `<i style="left:${rnd(0, 100).toFixed(1)}%;background:${cols[i % 5]};width:${rnd(7, 12).toFixed(0)}px;height:${rnd(9, 18).toFixed(0)}px;--s:${rnd(-90, 90).toFixed(0)}px;--r:${rnd(300, 900).toFixed(0)}deg;animation-duration:${rnd(2.4, 4.4).toFixed(2)}s;animation-delay:${rnd(0.7, 2).toFixed(2)}s"></i>`).join('');
    box = document.createElement('div'); box.className = 'rsd-party'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'rsd-h');
    box.innerHTML = `<div class="rays"></div><div class="fall" aria-hidden="true">${bits}</div><div class="mid"><div class="coinw"><div class="stars" aria-hidden="true">${stars}</div><div class="coin"><svg viewBox="0 0 220 220" aria-hidden="true"><circle class="bg" cx="110" cy="110" r="101"/><circle class="fg" cx="110" cy="110" r="101" pathLength="100" stroke-dasharray="100 100"/></svg><div><span>Daily goal</span><b>${mins}</b><span>achieved</span></div><em></em></div></div>
      <h2 id="rsd-h">You practiced for <b>${clock(total())}</b> today!</h2><p>${guest ? 'Sign in and your minutes and streak are kept.' : D.streak > 1 ? `${D.streak} days in a row` : 'Day 1 of your streak'}${D.xp ? `, and <b>+${D.xp} XP</b>` : ''}</p><ol class="rsd-week"></ol><div class="btns"><button type="button" data-rsd-more>+ Add 5 more minutes</button><button type="button" class="on" data-rsd-close>Continue</button></div></div>`;
    D.xp = 0; back = document.activeElement;
    /* A modal dialog sits above everything else, whatever its z-index. */
    ($$('dialog[open]').pop() || document.body).append(box); D.week(box.querySelector('ol'), ($$('[data-rsd-week]').find((e) => e._studied) || {})._studied);
    box.querySelector('.on').focus({ preventScroll: true }); tick();
    try { gtag('event', 'daily_goal_met', { minutes: D.target / 60 }); } catch (e) { /* no analytics */ }
  }
  function close() { if (!box) return; const b = box; box = null; b.classList.add('bye'); setTimeout(() => b.remove(), 220); if (back && back.focus) back.focus({ preventScroll: true }); document.dispatchEvent(new CustomEvent('rsd-closed')); }
  /* Called wherever stopping costs the reader nothing: between two slides,
     after an answer, at the end of a round. Never in the middle of one. */
  D.pause = () => { if (pending && !box) party(); return !!box; };
  D.party = party; D.paint = paint; D.now = total; D.left = () => Math.max(0, Math.ceil((D.target - total()) / 60)); D.run = (v) => { on = v; last = Date.now(); used = Date.now(); if (!v) send(); };

  document.addEventListener('click', (e) => {
    const t = (s) => e.target.closest && e.target.closest(s); let x;
    if (t('[data-rsd-close]')) return close();
    if (t('[data-rsd-more]')) { send({ more: true }); return close(); }
    if ((x = t('[data-rsd-set]'))) return options(x.closest('[data-rsd]'));
    if ((x = t('[data-rsd-goal]'))) { const h = x.closest('[data-rsd],.rsd-pop'); (x.closest('.rsd-pop') || h).remove(); return send({ goal: +x.dataset.rsdGoal }).then(paint); }
    if (!t('.rsd-pop') && document.querySelector('[data-rsd] .rsd-pop')) { $$('[data-rsd] .rsd-pop').forEach((p) => p.remove()); paint(); }
    if ((x = t('[data-rsd-mini]'))) { if (total() >= D.target) return party(); location.href = '/dashboard.html'; }
    if (t('.lm-cont')) setTimeout(D.pause, 60);
  });
  document.addEventListener('keydown', (e) => {
    if (!box) return; e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); return close(); }
    if (e.key === 'Tab') { const b = $$('button', box), i = b.indexOf(document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); }
  }, true);
  document.addEventListener('exercise-attempt-result', () => setTimeout(D.pause, 1400));

  /* ---------- start ---------- */
  /* data: { minutes, streak } when the page already has it. */
  D.start = (data, opt) => {
    opt = opt || {}; demo = !!opt.demo; guest = !!opt.guest; ready = true; take(data);
    if (!demo) { try { const [d, n] = JSON.parse(get('rs-day') || '[]'); if (d === D.day && n > 0) unsent = Math.min(600, n); } catch (e) { /* nothing kept */ } }
    if (opt.count) D.run(true);
    const k = D.day + ':' + D.target; if (D.met && get('rs-day-wait') === k && get('rs-day-shown') !== k) pending = true;      // finished it, then left before a pause
    paint(); if (unsent >= 1) send(); if (opt.show) D.pause();
  };
  const css = document.createElement('style');
  css.textContent = `
.rsd{position:relative;width:216px;height:216px;border-radius:50%;background:#fff;box-shadow:0 14px 34px -14px rgba(13,40,28,.42),0 0 0 1px rgba(13,40,28,.06);color:#0f1a2b;flex:none}
.rsd>svg,.coin>svg{position:absolute;inset:0;width:100%;height:100%;fill:none;transform:rotate(-90deg)}
.rsd .bg{stroke:#e6ece7;stroke-width:15}.rsd .fg{stroke:#dc9115;stroke-width:15;stroke-linecap:round;transition:stroke-dashoffset .9s cubic-bezier(.2,.7,.3,1)}
.rsd .in3{position:absolute;inset:0;display:grid;align-content:center;justify-items:center;font-family:'Inter Tight',Inter,system-ui,sans-serif}
.rsd .in3>span{font-size:16px;font-weight:700;color:#96701a}
.rsd .in3>b{font-size:54px;line-height:1.08;font-weight:800;letter-spacing:-.035em;font-variant-numeric:tabular-nums}
.rsd .in3 button{display:inline-flex;align-items:center;gap:7px;border:0;background:none;color:#5b6570;font:600 15.5px Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums;padding:3px 8px;border-radius:6px;cursor:pointer}
.rsd .in3 button:hover{background:#eef3ef;color:#0f1a2b}
.rsd .in3 button svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}
.rsd.done{background:#f6cf62}.rsd.done .bg{stroke:#fbe6a6}.rsd.done .fg{stroke:#fff3cd}.rsd.done .in3>span{color:#8a5a08}.rsd.done .in3>b{color:#7a4a00}.rsd.done .in3 button{color:#7a4a00}.rsd.done .in3 button:hover{background:rgba(255,255,255,.4)}
.rsd-pop{position:absolute;z-index:31;left:50%;top:calc(100% - 34px);transform:translateX(-50%);width:292px;max-width:86vw;background:#fff;color:#0f1a2b;border:1px solid #dfe4de;border-radius:12px;box-shadow:0 24px 50px -16px rgba(8,30,20,.45);padding:15px 16px 16px;font:15px Inter,system-ui,sans-serif}
.rsd-pop b{font:700 16px 'Inter Tight',Inter,sans-serif}.rsd-pop div{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:10px}
.rsd-pop button{border:1px solid #dfe4de;background:#fff;border-radius:7px;padding:8px 0;font:600 14.5px Inter,sans-serif;cursor:pointer;color:#0f1a2b}
.rsd-pop button:hover{border-color:#1f7a55}.rsd-pop button[aria-pressed=true]{background:#0d3826;border-color:#0d3826;color:#fff}
.rsd-week{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;list-style:none;margin:0;padding:0;text-align:center;font:500 13px Inter,sans-serif}
.rsd-week svg{display:block;width:100%;max-width:38px;margin:0 auto 4px;fill:none}
.rsd-week .bg{stroke:var(--rsd-off,#e3e9e4);stroke-width:24}.rsd-week .fg{stroke:#dc9115;stroke-width:24;transform:rotate(-90deg);transform-origin:center}
.rsd-week .met .bg{fill:#f0bd3f;stroke:#f0bd3f}.rsd-week .some .bg{fill:#b7dac7;stroke:#b7dac7}
.rsd-week .ok{stroke:#fff;stroke-width:24;stroke-linecap:round;stroke-linejoin:round}.rsd-week .some .ok{stroke:#146b48}.rsd-week .now{font-weight:700}
.rsd-mini{display:inline-flex;align-items:center;gap:6px;border:0;background:none;border-radius:7px;padding:3px 7px 3px 4px;font:600 12.5px Inter,system-ui,sans-serif;color:inherit;cursor:pointer;font-variant-numeric:tabular-nums;white-space:nowrap}
.rsd-mini:hover{background:rgba(31,122,85,.1)}.rsd-mini svg{width:21px;height:21px;fill:none;transform:rotate(-90deg)}
.rsd-mini .bg{stroke:#dce3dd;stroke-width:32}.rsd-mini .fg{stroke:#dc9115;stroke-width:32}.rsd-mini.done .bg{fill:#f0bd3f;stroke:#f0bd3f}
.rsd-mini.done svg{animation:rsdPop .5s ease-out}
.lm-ring-btn,.lm-ring-pop{display:none!important}
.rsd-party{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;overflow:hidden;background:#1f7a55;color:#fff;font-family:'Inter Tight',Inter,system-ui,sans-serif;animation:rsdIn .28s ease-out;text-align:center}
.rsd-party.bye{opacity:0;transition:opacity .2s}
.rsd-party .rays{position:absolute;left:50%;top:38%;width:240vmax;height:240vmax;margin:-120vmax 0 0 -120vmax;background:repeating-conic-gradient(rgba(255,255,255,.13) 0 9deg,transparent 9deg 24deg);-webkit-mask:radial-gradient(circle,#000 0,rgba(0,0,0,.55) 22%,transparent 46%);mask:radial-gradient(circle,#000 0,rgba(0,0,0,.55) 22%,transparent 46%);animation:rsdSpin 90s linear infinite}
.rsd-party .mid{position:relative;display:grid;justify-items:center;padding:24px;max-width:640px;width:100%}
.coinw{position:relative;width:268px;height:268px}
.coin{position:absolute;inset:0;border-radius:50%;background:#f6cf62;color:#7a4a00;display:grid;place-items:center;overflow:hidden;box-shadow:0 24px 60px -14px rgba(4,30,18,.6);animation:rsdCoin .75s .1s cubic-bezier(.2,1.5,.4,1) both}
.coin .bg{stroke:#e9b93f;stroke-width:16}.coin .fg{stroke:#fff1c2;stroke-width:16;stroke-linecap:round;animation:rsdRing .9s .35s ease-out both}
.coin>div{position:relative;display:grid}.coin span{font-size:21px;font-weight:700}.coin b{font-size:70px;line-height:1.05;font-weight:800;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.coin em{position:absolute;top:-20%;bottom:-20%;width:64px;left:-120px;background:rgba(255,255,255,.5);transform:rotate(18deg);animation:rsdShine 1s 1.15s ease-in-out both}
.stars svg{position:absolute;left:50%;top:50%;transform:translate(calc(-50% + var(--x)),calc(-50% + var(--y)));animation:rsdStar .6s cubic-bezier(.2,.8,.3,1) both,rsdTwinkle 2.2s ease-in-out infinite}
.fall{position:absolute;inset:0;pointer-events:none}.fall i{position:absolute;top:-30px;border-radius:2px;animation:rsdFall linear both}
.rsd-party h2{font:500 32px/1.2 'Inter Tight',Inter,sans-serif;letter-spacing:-.02em;margin:34px 0 0;color:#fff}.rsd-party h2 b{font-weight:800}
.rsd-party p{font:500 18px Inter,sans-serif;margin:8px 0 24px;color:#d6efe2}.rsd-party p b{color:#f9d568}
.rsd-party .rsd-week{--rsd-off:rgba(255,255,255,.24);width:min(360px,86vw);color:#d6efe2}.rsd-party .now{color:#fff}
.rsd-party .btns{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;margin-top:32px}
.rsd-party .btns button{border:2px solid rgba(255,255,255,.75);background:none;color:#fff;border-radius:10px;padding:13px 24px;font:700 17px 'Inter Tight',Inter,sans-serif;cursor:pointer}
.rsd-party .btns button:hover{background:rgba(255,255,255,.14)}.rsd-party .btns .on{background:#f6cf62;border-color:#f6cf62;color:#4d2f00;min-width:150px}.rsd-party .btns .on:hover{background:#ffdf85;border-color:#ffdf85}
.rsd-party button:focus-visible{outline:3px solid #fff;outline-offset:3px}
@keyframes rsdIn{from{opacity:0}}@keyframes rsdSpin{to{transform:rotate(1turn)}}@keyframes rsdPop{50%{transform:rotate(-90deg) scale(1.35)}}
@keyframes rsdCoin{from{transform:scale(.2);opacity:0}}@keyframes rsdRing{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}@keyframes rsdShine{to{left:120%}}
@keyframes rsdStar{from{transform:translate(-50%,-50%) scale(0)}}@keyframes rsdTwinkle{50%{opacity:.35}}
@keyframes rsdFall{0%{transform:none}100%{transform:translate(var(--s),110vh) rotate(var(--r))}}
@media(max-width:620px){.rsd{width:196px;height:196px}.coinw{width:212px;height:212px}.coin b{font-size:56px}.coin span{font-size:18px}.rsd-party h2{font-size:25px;margin-top:26px}.rsd-party p{font-size:16px}.rsd-party .btns{width:100%;margin-top:26px}.rsd-party .btns button{width:100%}.stars{transform:scale(.62);position:absolute;inset:0}}
@media(max-height:640px){.coinw{width:176px;height:176px}.coin b{font-size:46px}.coin span{font-size:16px}.rsd-party h2{margin-top:16px}.rsd-party p{margin-bottom:14px}.rsd-party .btns{margin-top:18px}}
@media(prefers-reduced-motion:reduce){.rsd-party,.rsd-party *{animation:none!important}.coin em{display:none}}`;
  document.head.append(css);

  /* On a lesson or an exercise page there is no page script to call start(). */
  function auto() {
    const lesson = document.body.classList.contains('lesson-mode'), at = lesson ? document.querySelector('.lm-ring-btn') : document.querySelector('.snav-right .auth-user');
    call().then((r) => {
      if (at) { at.insertAdjacentHTML(lesson ? 'afterend' : 'beforebegin', '<button type="button" class="rsd-mini" data-rsd-mini title="Daily goal"></button>'); }
      if (lesson) { try { const k = 'rsc-daily-momentum', m = JSON.parse(get(k) || '{}'); put(k, JSON.stringify({ ...m, ...(m.todayDate === today() ? {} : { todayDate: today(), todaySlugs: [], todayXp: 0 }), ringClosed: true })); } catch (e) { /* the player keeps its own message */ } }
      D.start(r, { count: true });
    }).catch((e) => console.error('[daily goal]', e));
  }
  if (!document.querySelector('script[src*="learn-kit.js"]')) auto();
})();
