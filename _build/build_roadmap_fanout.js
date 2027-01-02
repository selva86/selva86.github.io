/* Builds the v2 track pages: /roadmap/v2/<slug>.html, one per track.
 *
 * Run: node _build/build_roadmap_fanout.js      (from the repo root)
 *
 * A SECOND presentation of the same curriculum. It does not touch
 * /roadmap/<slug>.html, which stays exactly as it is.
 *
 * Why generated rather than written by hand: the curriculum, the lesson
 * titles and above all which lessons are free all live in courses.json and
 * www/roadmap-curriculum.js, and they move. A hand-written copy would be
 * wrong within a week, and wrong about access is the one thing a pricing page
 * cannot be.
 *
 * Access is read PER LESSON from courses.json. The v1 page infers it from the
 * section number, which the regating made approximate: every section starts
 * with a free lesson now, so no section is wholly free or wholly Pro.
 *
 * The pages carry noindex and canonical to their v1 twin. Two indexable pages
 * holding one curriculum would compete with each other, and the v1 page is the
 * one with the links and the history.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = process.cwd();
global.window = {};
require(path.join(root, 'www', 'roadmap-data.js'));
require(path.join(root, 'www', 'roadmap-curriculum.js'));
const RM = global.window.RM;
const RM2 = global.window.RM2;

/* roadmap-fanout.css and .js are keyed by their CONTENT, not by a number
   somebody has to remember to raise.

   They used to be `const CSS_V` and `const JS_V`, and JS_V spent nearly two
   weeks sitting at 13 while every committed page asked for 14, because the
   commit that changed the asset (fd2933011f) hand-bumped the pages and left
   the constant behind. The same drift is documented at the top of
   build_roadmap_f2.js. A hand-maintained integer is an ASSERTION about a
   file's content; a hash is a MEASUREMENT of it, and measurements cannot
   drift from the thing they measure.

   Only these two are safe to key this way, and that was checked rather than
   assumed. Both are referenced by exactly the 14 pages this builder writes,
   so it owns the format end to end:
     roadmap-fanout.js   14 pages, all in roadmap/v2
     roadmap-fanout.css  14 pages, all in roadmap/v2
   roadmap-role.css is NOT included: 23 pages use it and only 14 are ours, so
   re-keying it here would split it. roadmap-nav.js is not either: 2278 pages
   use it and it sits on the short-cache frozen list in CLAUDE.md section 9,
   where the key is deliberately never bumped.

   Newlines are normalized before hashing for the same reason build.py's
   file_content_hash() does it: .gitattributes keeps blobs at LF while
   core.autocrlf gives a Windows checkout CRLF, so raw bytes would produce one
   key here and another in CI for identical content. */
function assetKey(name) {
  const p = path.join(root, 'www', name);
  const b = fs.readFileSync(p).toString('binary').replace(/\r\n/g, '\n');
  return crypto.createHash('md5').update(Buffer.from(b, 'binary')).digest('hex').slice(0, 8);
}
const CSS_H = assetKey('roadmap-fanout.css');
const JS_H = assetKey('roadmap-fanout.js');
/* Was 13 while every committed page already asked for 14: commit fd2933011f
   (2026-11-13) changed www/roadmap-fanout.js and hand-bumped the 14 pages but
   left this constant behind. Running the builder would have rewritten ?v=14
   down to ?v=13, and /www/ is served immutable for a year, so every roadmap
   reader would have been handed the old script until 2027. Lowering a stamp is
   always the bug; raising it is a cache miss. Same drift as the warning at the
   top of build_roadmap_f2.js, in a second builder. Check both before running:
     grep -oE "(CSS|JS)_V = [0-9]+"        _build/build_roadmap_fanout.js
     grep -ohoE "roadmap-fanout\.(js|css)\?v=[0-9]+" roadmap/v2/*.html | sort -u */

/* Track key to page slug. The same pairing /roadmap/ already publishes, so the
   v2 page sits beside its twin and can canonical to it. */
const SLUG = {
  foundations: 'new-to-r',
  analyst: 'data-analyst',
  ds: 'data-scientist',
  ts: 'forecaster',
  // The KEY stays `researcher` though the track now displays as "Applied
  // Statistician": it is in paying customers' KV scopes and in 105 URLs.
  researcher: 'researcher',
  developer: 'r-developer',
  mleng: 'ml-engineer',
  'product-ds': 'product-data-scientist',
};

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const pad2 = (n) => (n < 10 ? '0' + n : String(n));

/* The outcome lines in roadmap-data.js are written as whole sentences, so the
   first letter comes down when one is joined onto a clause. */
const lower1 = (s) => String(s || '').charAt(0).toLowerCase() + String(s || '').slice(1);

const ICON_STAR =
  '<svg class="rmx-star" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
  '<path d="M12 2.6l2.6 6.3 6.8.5-5.2 4.4 1.6 6.6L12 16.9l-5.8 3.5 1.6-6.6-5.2-4.4 6.8-.5z"/></svg>';

const ICON_PADLOCK =
  '<svg class="rmx-plock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

const ICON_BACK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
  'stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/>' +
  '<polyline points="12 19 5 12 12 5"/></svg>';

const ICON_PLAY =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5l12 7-12 7z"/></svg>';

const ICON_LOCK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ' +
  'stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10.5" width="16" height="10" rx="2.2"/>' +
  '<path d="M8 10.5V7.4A4 4 0 0 1 16 7.4v3.1"/></svg>';

const ICON_LIST =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
  'aria-hidden="true"><line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/>' +
  '<line x1="9" y1="18" x2="20" y2="18"/><line x1="4" y1="6" x2="4.01" y2="6"/>' +
  '<line x1="4" y1="12" x2="4.01" y2="12"/><line x1="4" y1="18" x2="4.01" y2="18"/></svg>';

const ICON_CHART =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
  'stroke-linejoin="round" aria-hidden="true"><polyline points="3 17 9 11 13 15 21 7"/>' +
  '<polyline points="15 7 21 7 21 13"/></svg>';

const ICON_INFO =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
  'aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/>' +
  '<line x1="12" y1="7.5" x2="12" y2="7.6"/></svg>';

const ICON_COPY =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
  'stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/>' +
  '<path d="M5 15V5a2 2 0 012-2h8"/></svg>';

// ---------------------------------------------------------------- data ----

const catalog = JSON.parse(fs.readFileSync(path.join(root, 'courses.json'), 'utf8'));
const COURSES = catalog.courses || catalog;

/* Every built lesson of a track, grouped by the roadmap section its course is
   pinned to, each kept in its taught order. */
function lessonsBySection(trackKey) {
  const out = {};
  COURSES.filter((c) => c.roadmap && c.roadmap.track === trackKey).forEach((c) => {
    const sec = Number(c.roadmap.section);
    if (!sec) return;
    (c.lessons || []).forEach((l) => {
      if (l.built === false) return;
      (out[sec] = out[sec] || []).push({
        slug: l.slug,
        title: l.title || l.slug,
        subtitle: l.subtitle || '',
        order: Number(l.order) || 0,
        kind: l.kind || 'lesson',
        pro: String(l.access).toLowerCase() === 'pro',
        course: c.course_id,
      });
    });
  });
  Object.keys(out).forEach((k) => out[k].sort((a, b) => a.order - b.order));
  return out;
}

function level(trackKey) {
  return (RM.LEVELS || []).find((l) => l.key === trackKey) || {};
}

/* The lesson the player opens on: the first free lesson in the earliest
   section that has one. Never a Pro lesson, and never a quiz. */
function openingLesson(bySec) {
  const secs = Object.keys(bySec).map(Number).sort((a, b) => a - b);
  for (const s of secs) {
    const hit = bySec[s].find((l) => !l.pro && l.kind !== 'quiz');
    if (hit) return hit;
  }
  return null;
}

// ------------------------------------------------------------- chrome ----

/* The navbar and the script tags are lifted from the v1 page rather than
   retyped. One navbar sitewide is a project rule, and a second hand-written
   copy would drift the moment the real one changes. */
/* The v1 page a track's chrome is lifted from. A NEW track has no v1 page
   until somebody writes one, and build_roadmap_f2.js, which used to generate
   them, is marked stale in CLAUDE.md section 9 and must never be run. Without
   this guard an unguarded readFileSync throws ENOENT and takes the whole
   roadmap build down, including the 14 pages that were fine.

   Falling back is correct rather than merely convenient: the navbar, footer
   and script set are sitewide and identical on every v1 page, which is the
   entire reason chromeFrom lifts them instead of restating them. */
const CHROME_FALLBACK = 'researcher';

function chromeFrom(slug) {
  let p = path.join(root, 'roadmap', slug + '.html');
  if (!fs.existsSync(p)) {
    const alt = path.join(root, 'roadmap', CHROME_FALLBACK + '.html');
    if (!fs.existsSync(alt)) {
      throw new Error('no v1 page for ' + slug + ' and no fallback at ' + alt);
    }
    console.log('  note: no roadmap/' + slug + '.html, lifting chrome from ' +
                CHROME_FALLBACK + '.html (sitewide navbar, identical on every v1 page)');
    p = alt;
  }
  const h = fs.readFileSync(p, 'utf8');
  const i = h.indexOf('<nav class="nav">');
  const j = h.indexOf('</nav>', i);
  if (i < 0 || j < 0) throw new Error('nav block not found in ' + p);
  const nav = h.slice(i, j + '</nav>'.length);

  // every deferred script except the v1 page controller, which does not apply
  const scripts = (h.match(/<script[^>]*src="\/www\/[^"]*"[^>]*><\/script>/g) || [])
    /* The v1 page controller does not apply here, and the feedback launcher
       parks itself bottom right, exactly over the lesson's Continue button. */
    .filter((s) => !/roadmap-role\.js|feedback-widget\.js/.test(s));

  const cf = h.match(/<script[^>]*cloudflareinsights[^>]*><\/script>/);

  const ga = h.match(/<script>\s*window\.dataLayer[\s\S]*?<\/script>/);

  /* The navbar is not finished by its stylesheet. The v1 page carries an
     inline block that lays out the right-hand group (search, the button, the
     avatar) and styles the signed-out link, and without it that group loses
     its flex row and its spacing and the avatar lands wherever it falls.
     Lifted with the markup for the same reason the markup is lifted: one
     navbar sitewide, and a hand-copied second version drifts. */
  const navcss = (h.match(/<style>[^<]*\.nav \.right[^<]*<\/style>/) || [''])[0];

  const foot = (() => {
    const a = h.lastIndexOf('<footer');
    if (a < 0) return '';
    const b = h.indexOf('</footer>', a);
    return b < 0 ? '' : h.slice(a, b + '</footer>'.length);
  })();

  return { nav, navcss, scripts, cf: cf ? cf[0] : '', ga: ga ? ga[0] : '', foot };
}

// ------------------------------------------------------------ building ----

/* `trackHref` is set on the overview, where there is no player to load into:
   the rows then point at the track page with the lesson in the hash and are
   left to navigate. On the track page itself they stay interceptable. */
function railCurriculum(secs, bySec, trackSlug) {
  return secs.map((s) => {
    const ls = bySec[s.n] || [];
    if (!ls.length) return '';
    /* The href is real so the row works without JavaScript and opens in a new
       tab the way any link should. The script intercepts a plain click and
       loads the lesson into the player instead, which is what keeps a reader
       on this page. */
    const rows = ls.map((l, idx) => {
      const href = trackSlug
        ? '/roadmap/v2/' + trackSlug + '.html#' + esc(l.slug)
        : '/' + esc(l.slug) + '.html';
      const hook = trackSlug
        ? ' data-slug="' + esc(l.slug) + '"' + (l.course ? ' data-course="' + esc(l.course) + '"' : '')
        : ' data-rmx-lesson="' + esc(l.slug) + '" data-slug="' + esc(l.slug) + '"' +
          (l.course ? ' data-course="' + esc(l.course) + '"' : '') +
          (l.pro ? ' data-pro="1"' : '');
      return '<a class="rmx-l" href="' + href + '"' + hook + '>' +
        '<span class="rmx-mk">' + (idx + 1) + '</span>' +
        '<span class="rmx-lt">' + esc(l.title) + '</span>' +
        (l.pro ? ICON_PADLOCK : '') + '</a>';
    }).join('');
    /* Every section open. The rail is a contents page; a reader scanning for
       a lesson should not have to guess which fold it is behind. */
    return '<details class="rmx-sec" open>' +
      '<summary><span class="rmx-sn">' + s.n + '</span>' +
      '<span class="rmx-st">' + esc(s.title) + '</span>' +
      '<span class="rmx-ct">' + ls.length + '</span></summary>' +
      '<div class="rmx-lsns">' + rows + '</div></details>';
  }).join('');
}

/* Shown only while the player holds a locked lesson, which is why it carries
   `hidden`. The lesson's own gate inside the frame says what is locked; this
   says what it costs, which the gate does not.

   Laid out like the reference: the Pro mark, the claim, what the plan opens,
   then the plans as two rows a reader picks between rather than two cards
   they compare, and one button. */
function proPanel(L, tracks) {
  const cert = L.cert ? esc(L.cert) : 'the certificate';
  const chips = tracks.map((t) =>
    '<span class="rmx-chip' + (t.built ? '' : ' soon') + '">' + esc(t.name) +
    (t.built ? '' : '<i>soon</i>') + '</span>'
  ).join('');

  return '<div class="rmx-pro" data-rmx-offertrigger hidden>' +
    '<span class="rmx-prochip">' + ICON_STAR + 'Pro</span>' +
    '<h3>Continue learning</h3>' +
    '<p class="rmx-prosub">Pro opens the rest of this track, every other track on the ' +
    'site, the graded practice and ' + cert + '. Every section starts with a free ' +
    'lesson, whether you buy or not.</p>' +
    '<div class="rmx-unlock"><span class="lab">Unlock full access to</span>' +
    '<span class="rmx-chips">' + chips + '</span></div>' +
    '<div class="rmx-opts">' +
      '<button type="button" class="rmx-opt on" data-rmx-opt="year" aria-pressed="true">' +
        '<span class="l"><b>All-Access annual</b><em>Billed once a year</em></span>' +
        /* The saving is the USD one; the script restates it from the real
           localized figures when Paddle has previewed them. */
        '<span class="rmx-save" data-rmx-save="year">save 60%</span>' +
        '<span class="r"><b data-rmx-price="year">$128</b>' +
        /* The figure the script computes, rounded the way it rounds it, so
           the number does not jump when Paddle answers. */
        '<em data-rmx-permonth="year">about $11 a month</em></span>' +
      '</button>' +
      /* Quarterly deliberately carries no saving badge. .rmx-save is absolutely
         positioned above its own row, so a badge on the second row lands in the
         8px grid gap and sits on the row above it; and leaving it off keeps the
         annual saving as the one number the eye is drawn to, which is the plan
         worth selling. The script removes this row when the quarterly price is
         not provisioned, and it is the only plan here the pricing page does not
         carry, so its button opens Paddle rather than linking away. */
      '<button type="button" class="rmx-opt" data-rmx-opt="quarter" aria-pressed="false">' +
        '<span class="l"><b>All-Access, 3 months</b><em>Billed once a quarter</em></span>' +
        '<span class="r"><b data-rmx-price="quarter">$68</b>' +
        '<em data-rmx-permonth="quarter">about $23 a month</em></span>' +
      '</button>' +
      '<button type="button" class="rmx-opt" data-rmx-opt="lifetime" aria-pressed="false">' +
        '<span class="l"><b>Lifetime</b><em>One payment, no renewal</em></span>' +
        '<span class="r"><b data-rmx-price="lifetime">$278</b><em>paid once</em></span>' +
      '</button>' +
    '</div>' +
    '<a class="rmx-buy" data-rmx-buy href="/pricing.html#plans">Buy now &rarr;</a>' +
    /* Not "all plans" any more: the quarterly row above is sold here and not
       on the pricing page, so a link promising every plan would be false the
       moment somebody followed it. */
    '<p class="rmx-fine"><a href="/pricing.html">Other plans</a> &middot; ' +
    'Already Pro? <a href="/signin.html">Sign in</a></p>' +
    '</div>';
}


/* One drawing per track, of the thing the track is actually about: a fitted
   cloud for the modeller, a forecast fan for the forecaster, a sampling
   distribution for the researcher, and so on. Drawn at 64x64 and scaled, so
   they stay crisp at any size. */
const COVER_ART = {
  // a scatter with a curve through it
  ds: '<path d="M6 54 C 20 50, 30 30, 58 12" /><circle cx="14" cy="46" r="2.6" fill="currentColor" stroke="none"/>' +
      '<circle cx="24" cy="44" r="2.6" fill="currentColor" stroke="none"/><circle cx="30" cy="34" r="2.6" fill="currentColor" stroke="none"/>' +
      '<circle cx="40" cy="28" r="2.6" fill="currentColor" stroke="none"/><circle cx="46" cy="18" r="2.6" fill="currentColor" stroke="none"/>' +
      '<circle cx="20" cy="34" r="2.6" fill="currentColor" stroke="none"/><circle cx="36" cy="42" r="2.6" fill="currentColor" stroke="none"/>',
  // a series, then the fan of what comes next
  ts: '<path d="M5 44 l8 -10 l7 12 l8 -16 l7 9 l6 -12" /><path d="M41 27 l17 -14" stroke-dasharray="4 4"/>' +
      '<path d="M41 27 l17 2" stroke-dasharray="4 4"/><path d="M41 27 C 50 24, 55 18, 58 13" opacity=".55"/>' +
      '<path d="M41 27 C 50 28, 55 28, 58 29" opacity=".55"/>',
  // bars, read left to right
  analyst: '<path d="M8 54 v-14" /><path d="M20 54 v-24" /><path d="M32 54 v-32" /><path d="M44 54 v-20" /><path d="M56 54 v-28" />',
  // the first steps
  foundations: '<path d="M6 52 h12 v-12 h12 v-12 h12 v-12 h12" />',
  // a sampling distribution with its tail
  researcher: '<path d="M5 48 C 18 48, 20 14, 32 14 C 44 14, 46 48, 59 48" />' +
      '<path d="M46 48 C 50 44, 54 40, 59 48 Z" opacity=".5"/><path d="M5 52 h54" opacity=".5"/>',
  // braces, for the one that is about writing R rather than using it
  developer: '<path d="M26 10 C 18 10, 20 28, 12 32 C 20 36, 18 54, 26 54" />' +
      '<path d="M38 10 C 46 10, 44 28, 52 32 C 44 36, 46 54, 38 54" />',
  // a small network
  mleng: '<circle cx="12" cy="18" r="4"/><circle cx="12" cy="46" r="4"/><circle cx="32" cy="32" r="4"/>' +
      '<circle cx="52" cy="18" r="4"/><circle cx="52" cy="46" r="4"/>' +
      '<path d="M16 20 L28 30 M16 44 L28 34 M36 30 L48 20 M36 34 L48 44" />',
};

function coverArt(key) {
  const d = COVER_ART[key];
  if (!d) return '';
  return '<span class="cv-art" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" ' +
    'stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
    d + '</svg></span>';
}

/* Bespoke multi-layer scientific editorial plates + jewel-tone accents for
   all 8 tracks in the r-statistics.co Collector's Edition 3D hardcover series. */
const BOOK_GRID =
  '<g stroke="#0d281f" stroke-opacity="0.085" stroke-width="0.75">' +
    '<line x1="12" y1="24" x2="168" y2="24"/><line x1="12" y1="48" x2="168" y2="48"/>' +
    '<line x1="12" y1="72" x2="168" y2="72"/>' +
    '<line x1="48" y1="12" x2="48" y2="88"/><line x1="90" y1="12" x2="90" y2="88"/>' +
    '<line x1="132" y1="12" x2="132" y2="88"/>' +
  '</g>';

const BOOK_SPECS = {
  researcher: {
    accent: '#c25932',
    plate:
      BOOK_GRID +
      '<path d="M12 86 C 34 85, 50 72, 64 52 C 74 37, 81 30, 90 30 C 99 30, 106 37, 116 52 C 130 72, 146 85, 168 86" stroke="#166b48" stroke-opacity="0.45" stroke-width="1.35" stroke-dasharray="3 2.5"/>' +
      '<path d="M12 86 C 38 86, 54 78, 67 48 C 76 26, 82 14, 90 14 C 98 14, 104 26, 113 48 C 126 78, 142 86, 168 86 Z" fill="#0d281f" fill-opacity="0.06"/>' +
      '<path d="M126 74 C 136 82, 148 86, 168 86 L 126 86 Z" fill="#c25932" fill-opacity="0.34"/>' +
      '<line x1="126" y1="74" x2="126" y2="86" stroke="#c25932" stroke-width="1.4"/>' +
      '<path d="M54 74 C 44 82, 32 86, 12 86 L 54 86 Z" fill="#c25932" fill-opacity="0.22"/>' +
      '<line x1="54" y1="74" x2="54" y2="86" stroke="#c25932" stroke-width="1.2" stroke-opacity="0.75"/>' +
      '<path d="M12 86 C 38 86, 54 78, 67 48 C 76 26, 82 14, 90 14 C 98 14, 104 26, 113 48 C 126 78, 142 86, 168 86" stroke="#0d281f" stroke-width="2" stroke-linecap="round"/>' +
      '<line x1="90" y1="14" x2="90" y2="86" stroke="#0d281f" stroke-opacity="0.35" stroke-width="1" stroke-dasharray="2 2"/>' +
      '<circle cx="90" cy="14" r="2.6" fill="#c25932"/>' +
      '<line x1="10" y1="86" x2="170" y2="86" stroke="#0d281f" stroke-width="1.2"/>' +
      '<line x1="54" y1="98" x2="126" y2="98" stroke="#166b48" stroke-width="1.6" stroke-linecap="round"/>' +
      '<line x1="54" y1="94.5" x2="54" y2="101.5" stroke="#166b48" stroke-width="1.6" stroke-linecap="round"/>' +
      '<line x1="126" y1="94.5" x2="126" y2="101.5" stroke="#166b48" stroke-width="1.6" stroke-linecap="round"/>' +
      '<circle cx="90" cy="98" r="2.8" fill="#166b48"/>',
  },
  ds: {
    accent: '#2563eb',
    plate:
      BOOK_GRID +
      /* confidence ribbon around fitted curve */
      '<path d="M18 74 C 54 70, 92 48, 162 16 L 162 34 C 98 62, 58 84, 18 86 Z" fill="#2563eb" fill-opacity="0.14"/>' +
      /* residual stems */
      '<g stroke="#2563eb" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="2 1.8">' +
        '<line x1="34" y1="68" x2="34" y2="79"/><line x1="68" y1="68" x2="68" y2="57"/>' +
        '<line x1="106" y1="42" x2="106" y2="53"/><line x1="140" y1="38" x2="140" y2="27"/>' +
      '</g>' +
      /* fitted regression spline */
      '<path d="M18 80 C 56 77, 94 55, 162 25" stroke="#0d281f" stroke-width="2" stroke-linecap="round"/>' +
      /* scatter observations */
      '<g fill="#0d281f">' +
        '<circle cx="26" cy="83" r="2.4"/><circle cx="34" cy="68" r="2.8" fill="#2563eb"/>' +
        '<circle cx="52" cy="76" r="2.4"/><circle cx="68" cy="57" r="2.8" fill="#2563eb"/>' +
        '<circle cx="84" cy="63" r="2.4"/><circle cx="96" cy="49" r="2.4"/>' +
        '<circle cx="106" cy="53" r="2.8" fill="#166b48"/><circle cx="122" cy="41" r="2.4"/>' +
        '<circle cx="140" cy="38" r="2.8" fill="#2563eb"/><circle cx="154" cy="24" r="2.6" fill="#166b48"/>' +
      '</g>' +
      '<line x1="12" y1="90" x2="168" y2="90" stroke="#0d281f" stroke-width="1.2"/>' +
      '<line x1="12" y1="14" x2="12" y2="90" stroke="#0d281f" stroke-width="1.2"/>',
  },
  ts: {
    accent: '#c27803',
    plate:
      BOOK_GRID +
      /* 95% and 80% nested forecast fan */
      '<path d="M98 48 L 166 16 L 166 80 Z" fill="#c27803" fill-opacity="0.16"/>' +
      '<path d="M98 48 L 166 28 L 166 64 Z" fill="#c27803" fill-opacity="0.26"/>' +
      /* forecast horizon vertical split */
      '<line x1="98" y1="14" x2="98" y2="90" stroke="#0d281f" stroke-opacity="0.38" stroke-width="1.1" stroke-dasharray="3 2.5"/>' +
      /* observed historical series */
      '<path d="M14 74 L 28 60 L 40 68 L 54 46 L 68 58 L 82 38 L 98 48" stroke="#0d281f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      /* central point forecast */
      '<path d="M98 48 L 116 42 L 132 46 L 148 36 L 166 40" stroke="#c27803" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="4 3"/>' +
      '<circle cx="98" cy="48" r="3" fill="#c27803"/>' +
      '<circle cx="166" cy="40" r="2.8" fill="#166b48"/>' +
      '<line x1="12" y1="90" x2="168" y2="90" stroke="#0d281f" stroke-width="1.2"/>',
  },
  analyst: {
    accent: '#166b48',
    plate:
      BOOK_GRID +
      /* crisp ranked vertical bars */
      '<rect x="22" y="64" width="18" height="24" rx="2" fill="#0d281f" fill-opacity="0.18"/>' +
      '<rect x="48" y="48" width="18" height="40" rx="2" fill="#0d281f" fill-opacity="0.28"/>' +
      '<rect x="74" y="54" width="18" height="34" rx="2" fill="#0d281f" fill-opacity="0.22"/>' +
      '<rect x="100" y="34" width="18" height="54" rx="2" fill="#166b48" fill-opacity="0.72"/>' +
      '<rect x="126" y="22" width="18" height="66" rx="2" fill="#0d281f" fill-opacity="0.86"/>' +
      /* benchmark target line */
      '<line x1="14" y1="42" x2="166" y2="42" stroke="#166b48" stroke-width="1.15" stroke-dasharray="3 2.5"/>' +
      /* trend overlay */
      '<path d="M31 60 L 57 44 L 83 50 L 109 30 L 135 18" stroke="#166b48" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="135" cy="18" r="3.2" fill="#166b48"/>' +
      '<line x1="12" y1="88" x2="168" y2="88" stroke="#0d281f" stroke-width="1.2"/>',
  },
  foundations: {
    accent: '#0f766e',
    plate:
      BOOK_GRID +
      /* stepped R pipeline: vector -> tibble -> plot */
      '<rect x="18" y="66" width="38" height="18" rx="3" fill="#0f766e" fill-opacity="0.18" stroke="#0f766e" stroke-width="1.4"/>' +
      '<line x1="30" y1="66" x2="30" y2="84" stroke="#0f766e" stroke-opacity="0.45" stroke-width="1"/>' +
      '<line x1="43" y1="66" x2="43" y2="84" stroke="#0f766e" stroke-opacity="0.45" stroke-width="1"/>' +
      '<path d="M56 75 H 70 V 50 H 74" stroke="#0d281f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="74" y="38" width="40" height="24" rx="3" fill="#0d281f" fill-opacity="0.10" stroke="#0d281f" stroke-width="1.5"/>' +
      '<line x1="74" y1="46" x2="114" y2="46" stroke="#0d281f" stroke-width="1.2"/>' +
      '<line x1="94" y1="46" x2="94" y2="62" stroke="#0d281f" stroke-opacity="0.35" stroke-width="1"/>' +
      '<path d="M114 50 H 126 V 28 H 130" stroke="#0d281f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="130" y="16" width="34" height="26" rx="3" fill="#166b48" fill-opacity="0.14" stroke="#166b48" stroke-width="1.5"/>' +
      '<path d="M136 36 L 144 28 L 151 31 L 159 22" stroke="#0f766e" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="159" cy="22" r="2.4" fill="#0f766e"/>' +
      '<line x1="12" y1="92" x2="168" y2="92" stroke="#0d281f" stroke-opacity="0.4" stroke-width="1"/>',
  },
  developer: {
    accent: '#4f46e5',
    plate:
      BOOK_GRID +
      /* architectural curly braces framing modular AST/package nodes */
      '<path d="M44 18 C 30 18, 34 46, 20 52 C 34 58, 30 86, 44 86" stroke="#0d281f" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M136 18 C 150 18, 146 46, 160 52 C 146 58, 150 86, 136 86" stroke="#0d281f" stroke-width="2.2" stroke-linecap="round"/>' +
      /* dependency / AST graph inside braces */
      '<path d="M90 28 L 68 54 M90 28 L 112 54 M68 54 L 90 76 M112 54 L 90 76" stroke="#4f46e5" stroke-opacity="0.55" stroke-width="1.5"/>' +
      '<circle cx="90" cy="28" r="5" fill="#4f46e5"/>' +
      '<circle cx="68" cy="54" r="4.5" fill="#fbf8f1" stroke="#0d281f" stroke-width="1.8"/>' +
      '<circle cx="112" cy="54" r="4.5" fill="#fbf8f1" stroke="#0d281f" stroke-width="1.8"/>' +
      '<circle cx="90" cy="76" r="5.5" fill="#166b48"/>' +
      '<path d="M87.5 76 L 89.3 77.8 L 93 74" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  mleng: {
    accent: '#7c3aed',
    plate:
      BOOK_GRID +
      /* 3-layer neural / production inference network */
      '<g stroke="#7c3aed" stroke-opacity="0.34" stroke-width="1.2">' +
        '<line x1="34" y1="26" x2="90" y2="20"/><line x1="34" y1="26" x2="90" y2="52"/><line x1="34" y1="26" x2="90" y2="84"/>' +
        '<line x1="34" y1="52" x2="90" y2="20"/><line x1="34" y1="52" x2="90" y2="52"/><line x1="34" y1="52" x2="90" y2="84"/>' +
        '<line x1="34" y1="78" x2="90" y2="20"/><line x1="34" y1="78" x2="90" y2="52"/><line x1="34" y1="78" x2="90" y2="84"/>' +
        '<line x1="90" y1="20" x2="146" y2="38"/><line x1="90" y1="52" x2="146" y2="38"/><line x1="90" y1="84" x2="146" y2="68"/>' +
        '<line x1="90" y1="52" x2="146" y2="68"/>' +
      '</g>' +
      /* highlighted active inference path */
      '<path d="M34 52 L 90 20 L 146 38" stroke="#7c3aed" stroke-width="2" stroke-linecap="round"/>' +
      '<g fill="#fbf8f1" stroke="#0d281f" stroke-width="1.8">' +
        '<circle cx="34" cy="26" r="4.5"/><circle cx="34" cy="52" r="4.8" fill="#7c3aed" stroke="#7c3aed"/><circle cx="34" cy="78" r="4.5"/>' +
        '<circle cx="90" cy="20" r="5" fill="#7c3aed" stroke="#7c3aed"/><circle cx="90" cy="52" r="4.5"/><circle cx="90" cy="84" r="4.5"/>' +
        '<circle cx="146" cy="38" r="5.5" fill="#166b48" stroke="#166b48"/><circle cx="146" cy="68" r="4.5"/>' +
      '</g>',
  },
  'product-ds': {
    accent: '#be123c',
    plate:
      BOOK_GRID +
      /* control vs treatment A/B lift curves */
      '<path d="M14 86 C 34 86, 46 66, 62 34 C 70 20, 76 20, 84 34 C 98 62, 110 86, 132 86 Z" fill="#0d281f" fill-opacity="0.08"/>' +
      '<path d="M14 86 C 34 86, 46 66, 62 34 C 70 20, 76 20, 84 34 C 98 62, 110 86, 132 86" stroke="#0d281f" stroke-opacity="0.55" stroke-width="1.6" stroke-dasharray="3 2.5"/>' +
      '<path d="M46 86 C 68 86, 82 64, 98 28 C 106 14, 112 14, 120 28 C 134 60, 148 86, 168 86 Z" fill="#be123c" fill-opacity="0.16"/>' +
      '<path d="M46 86 C 68 86, 82 64, 98 28 C 106 14, 112 14, 120 28 C 134 60, 148 86, 168 86" stroke="#be123c" stroke-width="2" stroke-linecap="round"/>' +
      /* delta lift arrow between peaks */
      '<line x1="73" y1="22" x2="109" y2="22" stroke="#166b48" stroke-width="1.6"/>' +
      '<polyline points="104 18.5 109 22 104 25.5" stroke="#166b48" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="73" cy="22" r="2.4" fill="#0d281f"/>' +
      '<circle cx="109" cy="14" r="2.6" fill="#be123c"/>' +
      '<line x1="10" y1="86" x2="170" y2="86" stroke="#0d281f" stroke-width="1.2"/>' +
      /* compact conversion step bar at bottom */
      '<rect x="26" y="95" width="128" height="5" rx="2.5" fill="#0d281f" fill-opacity="0.12"/>' +
      '<rect x="26" y="95" width="84" height="5" rx="2.5" fill="#166b48"/>',
  },
};

/* Tactile 3D quarter-bound collector hardcover for every track */
function cover(trackKey, role) {
  const L = level(trackKey);
  const spec = BOOK_SPECS[trackKey] || {
    accent: L.color || '#166b48',
    plate: BOOK_SPECS.researcher.plate,
  };
  const plate =
    '<svg class="bk-plate" viewBox="0 0 180 112" fill="none" shape-rendering="geometricPrecision" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      spec.plate +
    '</svg>';

  return '<div class="ov-book3d-stage" aria-hidden="true">' +
    '<div class="ov-book3d" style="--bk-accent:' + esc(spec.accent) + '">' +
      '<div class="bk-pages"></div>' +
      '<div class="bk-front">' +
        '<div class="bk-spine">' +
          '<span class="bk-spine-ribs is-top"></span>' +
          '<span class="bk-spine-mark">R</span>' +
          '<span class="bk-spine-ribs is-bot"></span>' +
        '</div>' +
        '<div class="bk-face">' +
          '<div class="bk-artwrap">' + plate + '</div>' +
          '<div class="bk-titlewrap">' +
            '<span class="bk-rule"><i class="bk-rule-ink"></i></span>' +
            '<span class="bk-name">' + esc(role) + '</span>' +
            '<span class="bk-foot">r-statistics.co</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>';
}

const ICON_ARROW =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
  'stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/>' +
  '<polyline points="12 5 19 12 12 19"/></svg>';

/* Every track and whether it has lessons built, for the "unlock full access
   to" row. Tracks with nothing built are marked rather than hidden, which is
   both honest and what the reference does. */
function trackChips() {
  return Object.keys(SLUG).map((key) => {
    const meta = (RM.TRACK_META || {})[key] || {};
    const lvl = level(key);
    const bySec = lessonsBySection(key);
    const n = Object.keys(bySec).reduce((a, k) => a + bySec[k].length, 0);
    return { name: meta.role || lvl.persona || SLUG[key], built: n > 0 };
  });
}

function offerDialog() {
  const conf = new Array(10).fill('<i></i>').join('');
  return '<div class="rmx-offer" id="rmxOffer" role="dialog" aria-modal="true" ' +
    'aria-labelledby="rmxOfferH" aria-hidden="true">' +
    '<div class="rmx-offerbox">' +
      '<button type="button" class="ox" aria-label="Close. This offer will not come back.">×</button>' +
      '<div class="rmx-stage">' +
        '<span class="rmx-conf" aria-hidden="true">' + conf + '</span>' +
        '<div class="rmx-ticket"><span data-rmx-pct>30%</span> off</div>' +
      '</div>' +
      '<div class="rmx-offerbody">' +
        '<h2 id="rmxOfferH">You have unlocked a limited-time coupon</h2>' +
        /* Filled from the server's own list of covered prices, so the promise
           and the Paddle restriction cannot drift apart. The baked wording is
           the conservative one. */
        '<p class="sub">Applies to <span data-rmx-applies>the annual plan and Lifetime</span>. ' +
        'Monthly renews at its displayed price.</p>' +
        '<div class="rmx-code"><code data-rmx-code>CODE</code>' +
          '<button type="button" class="cp" data-rmx-copy aria-label="Copy the code">' +
          ICON_COPY + '<span class="cplab">Copy</span></button></div>' +
        '<p class="rmx-expl">Use it before it expires in</p>' +
        '<div class="rmx-clocks"><b data-rmx-mm>60</b><i>:</i><b data-rmx-ss>00</b></div>' +
        '<a class="ob" data-rmx-take href="/pricing.html">Use 30% coupon →</a>' +
        '<p class="rmx-once">' + ICON_INFO + ' This offer is issued ' +
        '<b>once for your account</b> and will not appear again.</p>' +
      '</div>' +
    '</div></div>';
}

/* Both pages share one shell: the same head, the same navbar, the same rail.
   Only the main column differs, which is what makes the overview read as the
   same place rather than a second site. */
function shell(o) {
  const chrome = chromeFrom(o.slug);
  return '<!DOCTYPE html>\n<html lang="en">\n<head>\n' +
    '<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + esc(o.title) + ' · r-statistics.co</title>\n' +
    '<meta name="description" content="' + esc(o.desc.trim()) + '">\n' +
    /* These are the gateway now: the navbar and the roadmap index open them,
       so they are the indexable version and each one speaks for itself. The
       v1 pages stay live and point their canonical here. */
    '<meta name="robots" content="index, follow">\n' +
    '<link rel="canonical" href="https://r-statistics.co' + o.canon + '">\n' +
    '<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/favicon.svg" type="image/svg+xml">\n' +
    '<meta name="theme-color" content="#1F6B4A">\n' +
    '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
    '<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@700;800;900&family=Inter:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet">\n' +
    '<link rel="stylesheet" href="/www/site-nav.css?v=19">\n' +
    /* The base sheet: the canonical navbar, the body font and half the design
       tokens are defined here. Without it the page renders as unstyled serif
       with every var() falling back to nothing. Loaded before this page's own
       sheet so the page's rules win where the two overlap. */
    '<link rel="stylesheet" href="/www/roadmap-role.css?v=25">\n' +
    '<link rel="stylesheet" href="/www/roadmap-fanout.css?h=' + CSS_H + '">\n' +
    chrome.navcss + chrome.ga + '\n' +
    '</head>\n<body data-page="rmx" data-role="' + o.trackKey + '" data-rmx-view="' + esc(o.view || 'track') + '">\n' +
    chrome.nav + '\n' +
    '<div class="rmx">\n' +
    '<aside class="rmx-rail">\n' + o.rail + '\n</aside>\n' +
    '<main class="rmx-main">\n' + o.main + '\n</main>\n</div>\n' +
    offerDialog() + '\n' +
    (chrome.foot || '') + '\n' +
    chrome.scripts.join('\n') + '\n' +
    /* Only the track page carries the Pro panel, and only the panel needs a
       checkout. The overview page does not get this script. */
    (o.buy ? '<script defer src="/www/checkout.js?v=2"></script>\n' : '') +
    '<script defer src="/www/roadmap-fanout.js?h=' + JS_H + '"></script>\n' +
    chrome.cf + '\n' +
    '</body>\n</html>\n';
}

/* The rail is identical on both pages, so a reader keeps their place in the
   curriculum when they move between them. The overview link sits above the
   curriculum, where a contents link belongs. */
function rail(trackKey, onOverview) {
  const slug = SLUG[trackKey];
  const L = level(trackKey);
  const meta = (RM.TRACK_META || {})[trackKey] || {};
  const secs = (RM2.sections || {})[trackKey] || [];
  const bySec = lessonsBySection(trackKey);
  const role = meta.role || L.persona || slug;
  const builtSecs = secs.filter((s) => (bySec[s.n] || []).length);
  const totalLessons = builtSecs.reduce((acc, s) => acc + (bySec[s.n] || []).length, 0);
  const totalFree = builtSecs.reduce((acc, s) => acc + (bySec[s.n] || []).filter((l) => !l.pro).length, 0);
  const upTitle = (totalLessons && totalFree === totalLessons)
    ? 'Unlock certificates &amp; Pro tracks'
    : 'Unlock the full track';

  return '<div class="rmx-rail-scroll">\n' +
    '<div class="rmx-key">' +
      '<a class="rmx-back" href="/roadmap/">' + ICON_BACK + 'All tracks</a>' +
      '<h1>' + esc(role) + '</h1>' +
      // Renamed 2026-11-26; people who started it as Researcher still look for that name.
      (trackKey === 'researcher' ? '<span class="rmx-cert" style="font-weight:500;color:#8ab4a3">(formerly Researcher)</span>' : '') +
      (L.cert ? '<span class="rmx-cert">' + esc(L.cert) + '</span>' : '') +
      (totalLessons
        ? '<div class="rmx-rail-meta"><span>' + builtSecs.length + ' courses &middot; ' + totalLessons + ' lessons</span><span data-rmx-done>0 done</span></div>' +
          '<div class="rmx-rail-bar"><i data-rmx-bar style="width:0%"></i></div>'
        : '') +
    '</div>\n' +
    '<a class="rmx-ovlink" href="/roadmap/v2/' + slug + '-overview.html"' +
    (onOverview ? ' aria-current="page"' : '') + '>' + ICON_LIST + 'Track syllabus &amp; overview</a>\n' +
    '<h2 class="rmx-currhead">Curriculum</h2>\n' +
    railCurriculum(secs, bySec, onOverview ? slug : null) +
    '\n</div>\n' +
    '<div class="rmx-rail-upbar"><div class="rmx-rail-upcard">' +
      '<div class="rmx-rail-uptitle">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>' +
        '<span>' + upTitle + '</span>' +
      '</div>' +
      '<p class="rmx-rail-upsub">All tracks, graded practice &amp; certificate</p>' +
      '<a class="rmx-rail-upcta" href="/pricing.html">Upgrade to Pro &rarr;</a>' +
    '</div></div>';
}

// ------------------------------------------------------- the track page ----

function page(trackKey) {
  const slug = SLUG[trackKey];
  const L = level(trackKey);
  const meta = (RM.TRACK_META || {})[trackKey] || {};
  const bySec = lessonsBySection(trackKey);
  const open = openingLesson(bySec);
  const role = meta.role || L.persona || slug;

  /* The real lesson, in the page. Emitted as markup rather than mounted by
     script so it is there without JavaScript, and same-origin so the page can
     dress the frame and gate the first run. No bar above it: the lesson names
     itself in its own breadcrumb and the rail highlights the row. */
  /* The player starts covered, in one of two states the script resolves from
     who is asking. Signed out, a free lesson shows a play button and the
     lesson is not loaded at all until they are back from signing in; a Pro
     lesson shows a lock and no play button, and is never loaded for somebody
     who cannot open it. Nothing of the lesson is behind the cover in either
     case the real lesson is behind it: readable under a light wash when they
     are signed out, blurred under the lock when it is a Pro one. A Pro
     lesson's own page is public and serves two steps before its gate, so
     nothing here is shown that was not already open.
     Without JavaScript the play button is an ordinary link to the lesson. */
  const player = open
    ? '<div class="rmx-playwrap" data-rmx-player data-state="signin"' +
      ' data-lesson-href="/' + esc(open.slug) + '.html"' +
      ' data-lesson-title="' + esc(open.title) + '">' +
      '<div class="rmx-cover">' +
        '<div class="rmx-coverin">' +
          '<span class="rmx-lock" aria-hidden="true">' + ICON_LOCK + '</span>' +
          '<a class="rmx-play" data-rmx-play href="/' + esc(open.slug) + '.html" ' +
          'aria-label="Start this lesson">' + ICON_PLAY + '</a>' +
          '<p class="rmx-covertitle" data-rmx-covertitle>' + esc(open.title) + '</p>' +
          '<p class="rmx-covernote" data-rmx-covernote>Sign in to run this lesson in the page.</p>' +
        '</div>' +
      '</div>' +
      '</div>'
    /* No lessons built yet: say so and point at the plan, rather than leaving
       a page with a breadcrumb on it and nothing else. */
    : '<div class="rmx-soon">' +
      '<h2>This track is being written</h2>' +
      '<p>The curriculum is planned and published in full. Lessons are being ' +
      'built section by section, and every section will start with a free ' +
      'lesson you can run.</p>' +
      '<a class="rmx-buy" href="/roadmap/v2/' + esc(slug) + '-overview.html">' +
      'See the plan &rarr;</a></div>';

  const main =
    player + '\n' +
    proPanel(L, trackChips());

  return shell({
    trackKey, slug, view: 'track', rail: rail(trackKey, false), main,
    /* This page has the Pro panel, which sells the quarterly plan and so has
       to be able to open a checkout. */
    buy: true,
    canon: '/roadmap/v2/' + slug + '.html',
    title: role + ' track, lesson by lesson',
    desc: 'Every lesson in the ' + role + ' track, which of them are free, and what Pro opens. ' +
      (L.become ? L.become.slice(0, 110) : ''),
  });
}

// ---------------------------------------------------- the overview page ----

/* The whole curriculum on one page, every section open, built to the
   reference: a progress strip, the track, a jump grid of the sections, then
   each section with its lessons in full. A star marks a Pro lesson and
   nothing marks a free one, the same convention as the rail.

   Lesson rows point back at the track page with the lesson in the hash, so a
   click opens it in the player rather than leaving for the bare lesson page.
   That keeps the rail, the plan box and the gate all in play. */
function overviewPage(trackKey) {
  const slug = SLUG[trackKey];
  const L = level(trackKey);
  const meta = (RM.TRACK_META || {})[trackKey] || {};
  const secs = (RM2.sections || {})[trackKey] || [];
  const bySec = lessonsBySection(trackKey);
  const open = openingLesson(bySec);
  const role = meta.role || L.persona || slug;
  const track = '/roadmap/v2/' + slug + '.html';

  const withLessons = secs.filter((s) => (bySec[s.n] || []).length);
  const shown = withLessons.length ? withLessons : secs;
  const totalLessons = withLessons.reduce((acc, s) => acc + (bySec[s.n] || []).length, 0);
  const totalFree = withLessons.reduce((acc, s) => acc + (bySec[s.n] || []).filter((l) => !l.pro).length, 0);

  const ICON_AWARD =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="8.5" r="5.5"/><path d="M8.5 13.5L7 22l5-2.8L17 22l-1.5-8.5"/>' +
    '</svg>';

  const ICON_LAYERS =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>' +
    '</svg>';
  const ICON_TERM =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>' +
    '</svg>';
  const ICON_SHIELD =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>' +
    '</svg>';

  const scopeCopy = totalLessons
    ? '<b>' + shown.length + ' ' + (shown.length === 1 ? 'course' : 'courses') + '</b> &middot; ' + totalLessons + ' hands-on lessons'
    : '<b>' + shown.length + ' courses</b> in curriculum';

  const metaBits = [
    '<span class="ov-proof">' + ICON_LAYERS + '<span>' + scopeCopy + '</span></span>',
    '<span class="ov-proof">' + ICON_TERM + '<span><b>Live R</b> in browser, zero setup</span></span>',
    '<span class="ov-proof">' + ICON_SHIELD + '<span><b>Graded</b> code checks &amp; exams</span></span>',
  ];

  const certBadge = L.cert
    ? '<a class="ov-cert-strip" href="#track-cert">' +
        '<span class="ov-cert-ic">' + ICON_AWARD + '</span>' +
        '<span class="ov-cert-tx"><b>' + esc(L.cert) + '</b> credential included' +
        (shown.length > 1 ? '<span class="ov-cert-plus"> &middot; plus ' + shown.length + ' course certificates</span>' : '') +
        '</span>' +
        '<span class="ov-cert-ar" aria-hidden="true">&rarr;</span>' +
      '</a>'
    : '';

  const heroCtas = open
    ? '<div class="ov-ctas">' +
        '<a class="ov-cta-primary" href="' + track + '#' + esc(open.slug) + '">Start first free lesson &rarr;</a>' +
        '<a class="ov-cta-sec" href="/pricing.html">Unlock full track</a>' +
      '</div>'
    : '<div class="ov-ctas"><span class="ov-soon-tag">Curriculum in active production</span></div>';

  const sections = shown.map((s) => {
    const ls = bySec[s.n] || [];
    const freeN = ls.filter((l) => !l.pro).length;
    const courseId = (ls[0] && ls[0].course) ? ls[0].course : '';
    const rows = ls.map((l) =>
      '<a class="ov-row ' + (l.pro ? 'is-pro' : 'is-free') + '" ' +
      'href="' + track + '#' + esc(l.slug) + '" ' +
      'data-slug="' + esc(l.slug) + '"' + (l.course ? ' data-course="' + esc(l.course) + '"' : '') + '>' +
      '<span class="ov-node" aria-hidden="true"></span>' +
      '<span class="t">' + esc(l.title) + '</span>' +
      (l.pro
        ? '<span class="ov-lock-end" title="Pro lesson" aria-label="Pro lesson">' + ICON_PADLOCK + '</span>'
        : '<span class="ov-free-tag">Free</span>') +
      '<span class="ov-go" aria-hidden="true">' + ICON_ARROW + '</span></a>'
    ).join('');

    const CERT_MINI_SVG =
      '<svg class="ov-cert-thumb" viewBox="0 0 54 36" fill="none" shape-rendering="geometricPrecision" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<rect x="0.75" y="0.75" width="52.5" height="34.5" rx="3" fill="#FCFBF7" stroke="#CBD5E1" stroke-width="1"/>' +
        '<path d="M1.25 3.75C1.25 2.37 2.37 1.25 3.75 1.25H16V34.75H3.75C2.37 34.75 1.25 33.63 1.25 32.25V3.75Z" fill="#0D281F"/>' +
        '<rect x="16" y="1.25" width="1.4" height="33.5" fill="#C9A85E"/>' +
        '<circle cx="8.8" cy="15.5" r="4.4" fill="#134230" stroke="#D9BE7C" stroke-width="0.95"/>' +
        '<circle cx="8.8" cy="15.5" r="1.5" fill="#E9D49A"/>' +
        '<line x1="5.2" y1="24.5" x2="12.4" y2="24.5" stroke="#D9BE7C" stroke-opacity="0.55" stroke-width="1" stroke-linecap="round"/>' +
        '<line x1="21.5" y1="9.5" x2="36.5" y2="9.5" stroke="#0D281F" stroke-width="1.8" stroke-linecap="round"/>' +
        '<line x1="21.5" y1="15.5" x2="46" y2="15.5" stroke="#334155" stroke-opacity="0.6" stroke-width="1.3" stroke-linecap="round"/>' +
        '<line x1="21.5" y1="20" x2="41" y2="20" stroke="#94A3B8" stroke-width="1.1" stroke-linecap="round"/>' +
        '<line x1="21.5" y1="27.5" x2="31" y2="27.5" stroke="#166B48" stroke-width="1.3" stroke-linecap="round"/>' +
        '<circle cx="45.5" cy="27.5" r="2.2" fill="#E9F5EF" stroke="#166B48" stroke-width="0.9"/>' +
      '</svg>';

    const courseCertRow = ls.length
      ? '<div class="ov-course-cert"' +
          (courseId ? ' data-cert-course="' + esc(courseId) + '" data-cert-total="' + ls.length + '"' : '') + '>' +
          '<span class="ov-cc-emblem" aria-hidden="true">' + CERT_MINI_SVG + '</span>' +
          '<span class="ov-cc-copy">' +
            '<span class="ov-cc-title"><b>Course Certificate</b><span class="ov-cc-dot" aria-hidden="true">&middot;</span>' + esc(s.title) + '</span>' +
            '<span class="ov-cc-sub">Verifiable credential &middot; Shareable on LinkedIn</span>' +
          '</span>' +
          '<span class="ov-cc-status" data-cert-status>Complete ' + ls.length + (ls.length === 1 ? ' lesson' : ' lessons') + '</span>' +
        '</div>'
      : '';

    const body = ls.length
      ? '<div class="ov-rows">' + rows + '</div>' + courseCertRow
      : '<div class="ov-rows"><div class="ov-planned">' +
        esc((s.items || []).join(' \u00b7 ')) + '</div></div>';

    return '<section class="ov-sec" id="s' + pad2(s.n) + '"' +
      (courseId ? ' data-sec-course="' + esc(courseId) + '" data-sec-total="' + ls.length + '"' : '') + '>' +
      '<div class="ov-spine-col" aria-hidden="true"><span class="ov-step-dot">' + s.n + '</span></div>' +
      '<div class="ov-card">' +
        '<div class="ov-sechead">' +
          '<span class="t"><b>' + esc(s.title) + '</b>' +
          (s.outcome ? '<em>' + esc(s.outcome) + '</em>' : '') + '</span>' +
          '<span class="ov-sechead-r">' +
            '<span class="ct">' + (ls.length
              ? ls.length + (ls.length === 1 ? ' lesson' : ' lessons') +
                (freeN ? '<span class="ct-free"> &middot; ' + freeN + ' free</span>' : '')
              : 'In the plan') + '</span>' +
            (ls.length ? '<span class="ov-sec-prog" aria-hidden="true"><i data-sec-bar style="width:0%"></i></span>' : '') +
          '</span>' +
        '</div>' +
        body +
      '</div></section>';
  }).join('\n');

  const TRACK_DIPLOMA_SVG =
    '<svg class="ov-track-diploma" viewBox="0 0 72 48" fill="none" shape-rendering="geometricPrecision" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect x="1" y="1" width="70" height="46" rx="4" fill="#FCFBF7" stroke="#D9BE7C" stroke-width="1.3"/>' +
      '<path d="M1.65 4.8C1.65 3.06 3.06 1.65 4.8 1.65H22.5V46.35H4.8C3.06 46.35 1.65 44.94 1.65 43.2V4.8Z" fill="#0A2119"/>' +
      '<rect x="22.5" y="1.65" width="2" height="44.7" fill="#C9A85E"/>' +
      '<circle cx="12.2" cy="21" r="6.4" fill="#123A2B" stroke="#E2C78A" stroke-width="1.2"/>' +
      '<circle cx="12.2" cy="21" r="4.1" fill="none" stroke="#E2C78A" stroke-opacity="0.55" stroke-width="0.7"/>' +
      '<text x="12.2" y="23.4" text-anchor="middle" fill="#F6E0A5" font-family="Georgia,serif" font-size="7.5" font-weight="700">R</text>' +
      '<line x1="7.4" y1="33.5" x2="17" y2="33.5" stroke="#D9BE7C" stroke-opacity="0.65" stroke-width="1.2" stroke-linecap="round"/>' +
      '<line x1="29.5" y1="12.5" x2="50" y2="12.5" stroke="#0D281F" stroke-width="2.2" stroke-linecap="round"/>' +
      '<line x1="29.5" y1="20.5" x2="62.5" y2="20.5" stroke="#334155" stroke-opacity="0.65" stroke-width="1.6" stroke-linecap="round"/>' +
      '<line x1="29.5" y1="26.5" x2="55.5" y2="26.5" stroke="#94A3B8" stroke-width="1.3" stroke-linecap="round"/>' +
      '<line x1="29.5" y1="36.5" x2="43" y2="36.5" stroke="#166B48" stroke-width="1.6" stroke-linecap="round"/>' +
      '<circle cx="61" cy="36.5" r="3" fill="#E9F5EF" stroke="#166B48" stroke-width="1.1"/>' +
    '</svg>';

  const certNode = L.cert
    ? '<div class="ov-cert-end" id="track-cert">' +
        '<div class="ov-spine-col" aria-hidden="true"><span class="ov-step-dot is-cert">' + ICON_AWARD + '</span></div>' +
        '<div class="ov-cert-card">' +
          '<span class="ov-cert-diploma" aria-hidden="true">' + TRACK_DIPLOMA_SVG + '</span>' +
          '<div class="ov-cert-main">' +
            '<b>' + esc(L.cert) + '</b>' +
            '<span>Complete all ' + shown.length + ' courses and pass the graded assessments to earn your verified track certification.</span>' +
          '</div>' +
          '<a class="ov-cert-cta" href="/pricing.html">Included with Pro &rarr;</a>' +
        '</div>' +
      '</div>'
    : '';

  const main =
    '<nav class="rmx-crumb"><a href="/">Home</a><span>/</span><a href="/roadmap/">Tracks</a>' +
    '<span>/</span><a href="' + track + '">' + esc(role) + '</a>' +
    '<span>/</span><span>Overview</span></nav>\n' +
    '<div class="ov-hero">' +
      '<div class="ov-head">' +
        '<h1>' + esc(role) + '</h1>' +
        certBadge +
        '<p class="ov-desc">' +
          (L.become ? esc(L.become) + ' ' : '') +
          (L.arrive ? '<b>Finish it and ' + esc(lower1(L.arrive)) + '</b>' : '') +
        '</p>' +
        '<div class="ov-meta-row">' + metaBits.join('') + '</div>' +
        heroCtas +
      '</div>' +
      cover(trackKey, role) +
    '</div>\n' +
    '<div class="ov-path">\n' +
      sections + '\n' +
      certNode +
    '\n</div>';

  return shell({
    trackKey, slug, view: 'overview', rail: rail(trackKey, true), main,
    canon: '/roadmap/v2/' + slug + '-overview.html',
    title: role + ' course overview',
    desc: 'The whole ' + role + ' curriculum on one page: every section, every lesson, ' +
      'and which of them are free.',
  });
}

// ----------------------------------------------------------------- run ----

const outDir = path.join(root, 'roadmap', 'v2');
fs.mkdirSync(outDir, { recursive: true });

/* ---------------------------------------------------------------- guard ----
   Every /www/ asset is served immutable for a year, so a `?v=` LOWER than the
   one a committed page already asks for hands readers a year-old cached file.
   Raising a key is a cache miss and self-heals; lowering it cannot be undone
   by a later deploy, only waited out.

   On 2026-11-26 this builder had JS_V = 13 while all 14 committed pages asked
   for roadmap-fanout.js?v=14, because the commit that changed the asset
   (fd2933011f) hand-bumped the pages and left the constant behind. Running it
   would have regressed every roadmap page. The same drift is documented at the
   top of build_roadmap_f2.js, so this is a recurring failure of the workflow,
   not a one-off slip.

   This checks EVERY key the builder emits, not just CSS_V/JS_V: ten of the
   fifteen are lifted out of the v1 page by chromeFrom(), and a v1 page that
   fell behind a v2 page would regress them just as effectively.

   All-or-nothing on purpose: generate and check every page, then write. A
   partial write would leave the roadmap half-regressed. */
const KEY_RE = /([a-z0-9-]+\.(?:js|css))\?([vh])=([0-9a-f]+)/g;

function keysOf(html) {
  const out = {};
  let m;
  KEY_RE.lastIndex = 0;
  while ((m = KEY_RE.exec(html)) !== null) out[m[1]] = { kind: m[2], val: m[3] };
  return out;
}

function regressions(file, nextHtml) {
  const p = path.join(outDir, file);
  if (!fs.existsSync(p)) return [];          // first run: nothing to regress
  const have = keysOf(fs.readFileSync(p, 'utf8'));
  const next = keysOf(nextHtml);
  const bad = [];
  Object.keys(have).forEach((asset) => {
    const a = have[asset], b = next[asset];
    if (b === undefined) {
      bad.push(file + ': ' + asset + ' would be DROPPED (page asks ' + a.kind + '=' + a.val + ')');
      return;
    }
    // Only a hand-numbered ?v= can go BACKWARDS. A content ?h= changes when the
    // file changes, which is the whole point, and a ?v= upgrading to a ?h= is a
    // deliberate move to content keying: a new key, so a cache miss, never a
    // stale hit. Neither is a regression.
    if (a.kind === 'v' && b.kind === 'v' && Number(b.val) < Number(a.val)) {
      bad.push(file + ': ' + asset + ' would be LOWERED v=' + a.val + ' -> v=' + b.val);
    }
  });
  return bad;
}

const pending = [];
const bad = [];
Object.keys(SLUG).forEach((key) => {
  if (!((RM2.sections || {})[key] || []).length) {
    console.log('  skipped ' + key + ': no sections in the curriculum data');
    return;
  }
  [[SLUG[key] + '.html', page(key)],
   [SLUG[key] + '-overview.html', overviewPage(key)]].forEach(([file, html]) => {
    bad.push.apply(bad, regressions(file, html));
    pending.push([key, file, html]);
  });
});

if (bad.length) {
  console.error('\nREFUSING TO WRITE: ' + bad.length + ' asset key regression(s).');
  bad.forEach((b) => console.error('  ' + b));
  console.error('\n/www/ is immutable for a year, so a lowered key serves a stale\n' +
    'asset until it expires. Raise the constant to match the pages:\n' +
    '  grep -oE "(CSS|JS)_V = [0-9]+" _build/build_roadmap_fanout.js\n' +
    '  grep -ohoE "[a-z0-9-]+\\.(js|css)\\?v=[0-9]+" roadmap/v2/*.html | sort -u\n' +
    'Nothing was written.');
  process.exit(1);
}

let n = 0;
const seen = {};
pending.forEach(([key, file, html]) => {
  fs.writeFileSync(path.join(outDir, file), html, 'utf8');
  if (seen[key]) return;
  seen[key] = 1;
  const bySec = lessonsBySection(key);
  const all = Object.keys(bySec).reduce((a, k) => a.concat(bySec[k]), []);
  console.log('  wrote roadmap/v2/' + SLUG[key] + '.html + -overview.html  ' +
    all.length + ' lessons, ' + all.filter((l) => !l.pro).length + ' free');
  n++;
});
console.log('done: ' + n + ' track(s), ' + pending.length + ' page(s), 0 key regressions');
