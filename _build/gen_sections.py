"""Generate the v3 standalone "section" pages (certification, tools, tutorials,
exercises, roadmap, topic) with the exact v3 look-and-feel.

These are standalone pages (no article template, no sidebar) that share one set
of chrome: head (meta/og/canonical/JSON-LD + IBM Plex incl. italics + sections-v3.css),
the v3 masthead with REAL auth slots (.auth-anon / .auth-user filled by auth-hydrate.js),
the site footer, and the standard script stack (auth-hydrate, sections-v3, consent,
GA4 consent-mode, Cloudflare beacon, sign-in nudge). Page-specific body markup, CSS,
inline SVG sprite, and per-page JS are passed in by each section builder.

Run: `python _build/gen_sections.py` (builds every section page wired below).
Imported by build_with_pagefind.py so it runs on every CF Pages build.
"""
import os, json, re
import html as htmllib

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://r-statistics.co'

# v3 masthead nav: (label, href, active-key)
NAV = [
    ('Roadmap', '/roadmap/', 'roadmap'),
    ('Tutorials', '/tutorials/', 'tutorials'),
    ('Practice', '/exercises/', 'exercises'),
    ('Pricing', '/pricing.html', 'pricing'),
    ('Tools', '/tools/', 'tools'),
    ('Certification', '/certifications', 'certification'),
]

FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n'
         '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
         '<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700'
         '&family=IBM+Plex+Serif:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500'
         '&family=IBM+Plex+Mono:wght@400;500'
         '&family=Inter+Tight:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">')

# Set html.js (gates reveal) + html.dark from saved theme, before paint (no FOUC).
FOUC = ("<script>(function(){var c='js';try{if(localStorage.getItem('theme')==='dark')"
        "c+=' dark';}catch(e){}document.documentElement.className=c;})();</script>")

# GA4 + Consent Mode v2 (copied verbatim from _build/template.html) + consent banner + CF beacon.
ANALYTICS = '''  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('consent', 'default', {
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
      analytics_storage: 'denied', wait_for_update: 1500
    });
    gtag('config', 'G-D5XKCMN7FR');
    (function () {
      var loaded = false;
      function load() { if (loaded) return; loaded = true; cleanup();
        var s = document.createElement('script'); s.async = true;
        s.src = 'https://www.googletagmanager.com/gtag/js?id=G-D5XKCMN7FR';
        document.head.appendChild(s); }
      var events = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
      function cleanup() { events.forEach(function (e) { window.removeEventListener(e, load, { capture: true }); }); }
      function arm() { events.forEach(function (e) { window.addEventListener(e, load, { capture: true, once: true, passive: true }); }); setTimeout(load, 6000); }
      if (document.readyState === 'complete') arm();
      else window.addEventListener('load', arm, { once: true });
    })();
  </script>
  <script defer src="/www/consent-banner.js?v=2"></script>
  <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "edf7e3d50c3e4130a913e7f144643624"}'></script>'''


def _esc(s):
    return htmllib.escape(s, quote=True)


def render_masthead(active):
    """Canonical sitewide navbar (owner rule 2026-07-12): the exact /roadmap/
    .nav design via www/site-nav.css (.sitenav). Mobile drawer + active-link
    marking come from www/site-nav.js ([data-snav-burger])."""
    links = []
    for label, href, key in NAV:
        if key == 'certification':
            continue  # canonical navbar carries the 4 roadmap links only
        cls = ' class="on"' if key == active else ''
        caret = ' <span class="ex-caret" aria-hidden="true">&#9662;</span>' if key == 'exercises' else ''
        links.append(f'      <a href="{href}"{cls}>{label}{caret}</a>')
    nav = '\n'.join(links)
    burger_svg = ('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
                  'stroke-width="2" stroke-linecap="round" aria-hidden="true">'
                  '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/>'
                  '<line x1="3" y1="18" x2="21" y2="18"/></svg>')
    return f'''<nav class="sitenav" aria-label="Site">
  <div class="snav-wrap">
    <button data-snav-burger class="snav-burger" type="button" aria-label="Menu">{burger_svg}</button>
    <a class="snav-brand" href="/"><span class="brand-mark">R</span><span>r&#8209;statistics<span class="co">.co</span></span></a>
    <div class="snav-links">
{nav}
    </div>
    <div class="snav-right">
      <form class="snav-search" role="search" aria-label="Search r-statistics.co" onsubmit="var q=(this.q.value||'').trim();if(q)window.open('https://www.google.com/search?q='+encodeURIComponent(q+' site:r-statistics.co'));return false"><svg class="snav-sicon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/></svg><input type="search" name="q" placeholder="Search" aria-label="Search r-statistics.co"></form><button class="snav-sbtn" data-snav-search type="button" aria-label="Search"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/></svg></button>
      <a class="snav-btn" href="/pricing.html">Get Certified <span class="a">&rarr;</span></a>
      <span class="auth-anon"><a href="/signin.html" class="masthead-auth-link">Sign in</a></span>
      <span class="auth-user"></span>
    </div>
  </div>
</nav>'''


def render_scripts(page_js=None):
    parts = [ANALYTICS,
             '  <script defer src="/www/auth-hydrate.js?v=17"></script>',
             '  <script defer src="/www/signin-modal.js?v=1"></script>',
             '  <script defer src="/www/sections-v3.js?v=2"></script>',
             '  <script defer src="/www/site-nav.js?v=9"></script>',
             '  <script defer src="/www/feedback-widget.js?v=4"></script>',
             '  <script defer src="/www/practice-nav.js?v=17"></script>',
             '  <script defer src="/www/roadmap-nav.js?v=11"></script>',
             '  <script defer src="/www/tutorials-nav.js?v=9"></script>',
             '  <script defer src="/www/signin-nudge.js?v=17"></script>']
    for src in (page_js or []):
        parts.append(f'  <script defer src="{src}"></script>')
    return '\n'.join(parts)


def render_page(out_relpath, canonical, title, description, body_html, *,
                page_css='', sprite='', active='', page_js=None,
                keywords='', jsonld=None, og_image='/screenshots/og-default.png',
                inline_js='', robots='index, follow'):
    """Assemble + write one standalone section page; inject the site footer."""
    jsonld_blocks = ''
    for obj in (jsonld or []):
        jsonld_blocks += ('\n<script type="application/ld+json">\n'
                          + json.dumps(obj, ensure_ascii=False, indent=2) + '\n</script>')
    head = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{_esc(title)}</title>
<meta name="description" content="{_esc(description)}">
<meta name="keywords" content="{_esc(keywords)}">
<meta name="author" content="Selva Prabhakaran">
<meta name="robots" content="{robots}">
<link rel="canonical" href="{canonical}">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest"><meta name="theme-color" content="#1F6B4A">
<meta property="og:type" content="website">
<meta property="og:title" content="{_esc(title)}">
<meta property="og:description" content="{_esc(description)}">
<meta property="og:url" content="{canonical}">
<meta property="og:site_name" content="r-statistics.co">
<meta property="og:image" content="{SITE}{og_image}">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{_esc(title)}">
<meta name="twitter:description" content="{_esc(description)}">
<meta name="twitter:image" content="{SITE}{og_image}">{jsonld_blocks}
{FOUC}
{FONTS}
<link rel="stylesheet" href="/www/sections-v3.css?v=3">
<link rel="stylesheet" href="/www/site-nav.css?v=19">
<style>html,body{{overflow-x:clip;max-width:100vw}}</style>
<style>
{page_css}
</style>
</head>
<body{' data-pagefind-ignore' if 'noindex' in robots else ''}>
{sprite}
{render_masthead(active)}
{body_html}
{render_scripts(page_js)}
{('  <script>' + inline_js + '</script>') if inline_js else ''}
</body>
</html>
'''
    footer = open(os.path.join(REPO_ROOT, '_build', 'site_footer.html'), encoding='utf-8').read()
    footer = footer.replace(
        '<span>&copy; 2016-2026 r-statistics.co</span>',
        '<span>&copy; 2016-2026 r-statistics.co</span>\n    '
        '<button id="darkBtn" onclick="toggleDark()" type="button" aria-label="Toggle dark mode" title="Toggle dark mode" '
        'style="background:none;border:1px solid rgba(255,255,255,.18);border-radius:6px;width:28px;height:28px;'
        'color:#aeb9d4;cursor:pointer;font-size:13px;line-height:1">&#9789;</button>', 1)
    page = head.replace('</body>', footer + '</body>', 1)
    out = os.path.join(REPO_ROOT, *out_relpath.split('/'))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f:
        f.write(page)
    print(f'Wrote {out} ({len(page):,} bytes)')
    return out


# Minimal inline sprite providing the masthead's spark icon (each real page ships its full sprite).
SPARK_SPRITE = ('<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'
                '<symbol id="i-spark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" '
                'stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 L13.8 9.4 L20 11 L13.8 12.6 L12 19 '
                'L10.2 12.6 L4 11 L10.2 9.4 Z"/></symbol></defs></svg>')


def _render_smoketest():
    """Phase-0 foundation check: render a throwaway page exercising the shared chrome."""
    body = '''<main class="wrap" style="padding:60px 24px">
  <section class="reveal">
    <h1 style="font-size:42px">Foundation smoke test</h1>
    <p style="color:var(--mut);font-size:18px;margin-top:14px">v3 chrome: masthead + auth slots + dark mode + reveal + footer.
      <em style="font-family:'IBM Plex Serif',serif;font-style:italic;color:var(--accent)"> italic serif renders.</em></p>
    <p style="margin-top:20px"><a class="btn btn-primary" href="#">Primary</a> <a class="btn btn-ghost btn-sm" href="#">Ghost</a></p>
  </section>
</main>'''
    render_page('_sections-smoketest.html', SITE + '/_sections-smoketest.html',
                'Foundation smoke test', 'sections-v3 foundation check', body,
                sprite=SPARK_SPRITE, active='')


SECTIONS_DIR = os.path.join(REPO_ROOT, '_build', 'sections')


def load_fragment(name):
    """Read _build/sections/<name>-fragment.html and split on the CSS/SPRITE/BODY markers."""
    with open(os.path.join(SECTIONS_DIR, name + '-fragment.html'), encoding='utf-8') as f:
        raw = f.read()
    css = raw.split('<!--===CSS===-->', 1)[1].split('<!--===SPRITE===-->', 1)[0].strip()
    sprite = raw.split('<!--===SPRITE===-->', 1)[1].split('<!--===BODY===-->', 1)[0].strip()
    body = raw.split('<!--===BODY===-->', 1)[1].strip()
    return css, sprite, body


def build_certification():
    css, sprite, body = load_fragment('certification')
    # Real numbers for the worked example, from the certificate manifest
    # (built just before this step by _build/build_tracks_manifest.py).
    with open(os.path.join(REPO_ROOT, 'functions', '_data', 'tracks.json'), encoding='utf-8') as f:
        da = next(t for t in json.load(f)['tracks'] if t['id'] == 'data-analyst')
    body = body.replace('{{CERT_DA_LESSONS}}', str(da['lessons'])).replace('{{CERT_DA_CHECKS}}', str(da['total_exercises']))
    if '{{CERT_' in body:
        raise RuntimeError('certification: unfilled {{CERT_*}} placeholder')
    breadcrumb = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': SITE + '/'},
        {'@type': 'ListItem', 'position': 2, 'name': 'Certifications', 'item': SITE + '/certifications'}]}
    webpage = {'@context': 'https://schema.org', '@type': 'WebPage',
               'name': 'R Certifications, r-statistics.co',
               'url': SITE + '/certifications',
               'description': 'Verifiable R certifications, one per roadmap track, earned by passing the graded checks in its lessons, each graded by running your code.'}
    render_page(
        'certifications.html', SITE + '/certifications',
        'Certifications · r-statistics.co',
        'Verifiable R certifications, one per roadmap track. Earn one by passing 80% of the graded checks in the track. Certified R Fundamentals is free; the others come with Pro.',
        body, page_css=css, sprite=sprite, active='certification',
        page_js=['/www/cert-page.js?v=4'], jsonld=[webpage, breadcrumb],
        keywords='R certification, R programming certificate, verifiable credential, data science certificate, tidyverse certification, machine learning R certificate, statistics certificate, open badges')


# Tools index bands render from gen_tools_landing.C3META / C3CATS (C3 design).


def build_tools():
    css, sprite, body = load_fragment('tools')
    from gen_tools_landing import collect_tools, CATEGORIES, C3META, C3CATS
    tools = collect_tools()
    GENERIC_DIAL = ('<path class="s" d="M7 5 V38 H40"/><circle class="af" cx="14" cy="28" r="2.4"/>'
                    '<circle class="af" cx="22" cy="18" r="2.4"/><circle class="af" cx="31" cy="24" r="2.4"/>')
    blocks, rail, total = [], [], 0
    for cat_name, slugs in CATEGORIES:
        present = [sl for sl in slugs if sl in tools]
        if not present:
            continue
        total += len(present)
        acc, intro = C3CATS[cat_name]
        key = re.sub(r'[^a-z]+', '-', cat_name.lower()).strip('-')
        disp = cat_name.replace(' and ', ' &amp; ')
        rail.append(f'<a href="#c3-{key}" style="--acc:{acc}"><span class="dot"></span>{disp}'
                    f'<span class="n">{len(present)}</span></a>')
        cards = []
        for slug in present:
            meta = C3META.get(slug)
            if meta:
                name, badge, blurb, dial = meta
            else:
                print(f'  (tools index: WARNING no C3META for {slug}, generic card)')
                t = tools[slug]
                name = t['title'].split(':')[0].replace('<', '&lt;').replace('>', '&gt;')
                badge = '&#183;'
                blurb = (t['desc'].split('. ')[0] + '.') if t['desc'] else name + '.'
                dial = GENERIC_DIAL
            cards.append(
                f'      <a class="c3-card" href="/tools/{slug}.html">'
                f'<span class="c3-dial" aria-hidden="true"><svg viewBox="0 0 44 44">{dial}</svg></span>'
                f'<span><span class="c3-name">{name}<span class="go">&rarr;</span></span>'
                f'<p class="c3-blurb">{blurb}</p></span>'
                f'<span class="c3-badge">{badge}</span></a>')
        n = len(present)
        blocks.append(
            f'<section class="c3-band" id="c3-{key}" style="--acc:{acc}">\n'
            f'  <div class="c3-side">\n'
            f'    <h2><span class="tick"></span>{disp}</h2>\n'
            f'    <p>{intro}</p>\n'
            f'    <span class="cnt">{n} tool{"s" if n != 1 else ""}</span>\n'
            f'  </div>\n'
            '  <div class="c3-cards">\n' + '\n'.join(cards) + '\n  </div>\n</section>')
    body = body.replace('{{TOOL_RAIL}}', '\n'.join(rail))
    body = body.replace('{{TOOL_INDEX}}', '\n'.join(blocks))

    item_list = {'@context': 'https://schema.org', '@type': 'CollectionPage',
                 'name': 'Statistical Tools, r-statistics.co', 'url': SITE + '/tools/',
                 'mainEntity': {'@type': 'ItemList', 'numberOfItems': total, 'itemListElement': []}}
    pos = 1
    for cat_name, slugs in CATEGORIES:
        for slug in slugs:
            t = tools.get(slug)
            if not t:
                continue
            item_list['mainEntity']['itemListElement'].append(
                {'@type': 'ListItem', 'position': pos, 'name': t['title'],
                 'description': t['desc'], 'url': f'{SITE}/tools/{slug}.html'})
            pos += 1
    breadcrumb = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': SITE + '/'},
        {'@type': 'ListItem', 'position': 2, 'name': 'Tools', 'item': SITE + '/tools/'}]}
    render_page(
        'tools/index.html', SITE + '/tools/',
        'Statistical Calculators & R Interpreters · r-statistics.co',
        'Free in-browser statistical calculators and R output interpreters: t-test, chi-square, power analysis, lm and glm readers, ROC/AUC and more, verified against R.',
        body, page_css=css, sprite=sprite, active='tools',
        page_js=['/www/tools-page.js?v=1'], jsonld=[item_list, breadcrumb],
        keywords='statistical calculator, R output interpreter, t-test calculator, A/B test calculator, power analysis, lm summary interpreter, glm interpreter, ANOVA, Bayes factor, ROC AUC, confusion matrix, online statistics tools')
    print(f'  (tools index: {total} tools across {len(CATEGORIES)} categories)')


# One plain line per subject on the tutorials page.
_ATLAS_BLURB = {
    'Learn R': 'The language itself and the habits that make it feel natural.',
    'Data Wrangling': 'Import data then clean and reshape it with dplyr and tidyr.',
    'Statistics': 'From probability to regression and Bayesian models.',
    'Visualization': 'Build charts with ggplot2 and get them ready to publish.',
    'Time Series': 'Decompose a series then model and forecast it.',
    'Advanced R': 'How R works under the hood.',
    'Classic Tutorials': 'The most read guides since 2016.',
    'Practice Exercises': 'Solve problems in the browser and get instant feedback.',
}
_ATLAS_SHOW = 5  # links visible per group before "Show more"


def _atlas_html():
    """Build the subject nav + link lists from www/sidebar.json (the sidebar is
    the hand-curated SSOT, so the page stays current on every CI build).
    Every link is in the HTML; long groups fold the rest into a <details>.
    Section ids (atl-*) are linked from the homepage: keep them."""
    sections = json.load(open(os.path.join(REPO_ROOT, 'www', 'sidebar.json'), encoding='utf-8'))

    def links(items):
        out = []
        for it in items:
            label = it['text']
            if label.endswith(' (Course)'):
                label = label[:-9]
            out.append(f'<li><a href="/{it["href"]}">{_esc(label)}</a></li>')
        return '<ul>' + ''.join(out) + '</ul>'

    def folded(items, show):
        if len(items) <= show + 1:
            return links(items)
        return (links(items[:show]) + '<details><summary class="tu-more"><span class="m">Show '
                f'{len(items) - show} more</span><span class="l">Show fewer</span></summary>'
                + links(items[show:]) + '</details>')

    chips, blocks = ['<a href="#start">Start here</a>'], []
    for sec in sections:
        title = sec['title']
        anchor = 'atl-' + re.sub(r'[^a-z]', '', title.lower())
        groups = []
        for i in sec.get('items', []):
            if i.get('divider'):
                groups.append((i['text'], []))
            else:
                if not groups:
                    groups.append(('', []))
                groups[-1][1].append(i)
        groups = [g for g in groups if g[1]]
        if not groups:
            continue
        chips.append(f'<a href="#{anchor}">{_esc(title)}</a>')
        if len(groups) == 1:
            inner = f'<div class="tu-g tu-one">{folded(groups[0][1], 18)}</div>'
        else:
            inner = '<div class="tu-grid">' + ''.join(
                f'<div class="tu-g"><h3>{_esc(name or title)}</h3>{folded(items, _ATLAS_SHOW)}</div>'
                for name, items in groups) + '</div>'
        blurb = _ATLAS_BLURB.get(title, '')
        blocks.append(f'<section class="tu-sec" data-cat id="{anchor}"><h2>{_esc(title)}</h2>'
                      + (f'<p>{blurb}</p>' if blurb else '') + inner + '</section>')
    return ''.join(chips), '\n'.join(blocks)


def build_tutorials():
    css, sprite, body = load_fragment('tutorials')
    chips, atlas = _atlas_html()
    body = body.replace('{{CHIPS}}', chips).replace('{{ATLAS}}', atlas)
    webpage = {'@context': 'https://schema.org', '@type': 'CollectionPage',
               'name': 'R Tutorials, r-statistics.co', 'url': SITE + '/tutorials/',
               'description': 'Free, runnable R tutorials across nine learning paths.'}
    breadcrumb = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': SITE + '/'},
        {'@type': 'ListItem', 'position': 2, 'name': 'Tutorials', 'item': SITE + '/tutorials/'}]}
    render_page(
        'tutorials/index.html', SITE + '/tutorials/',
        'R Tutorials · r-statistics.co',
        'Free, runnable R tutorials across nine learning paths: base R, data wrangling, visualization, statistics, time series, and machine learning. Every lesson runs live in the browser, and it has never been behind a paywall.',
        body, page_css=css, sprite=sprite, active='tutorials',
        page_js=['/www/tutorials-page.js?v=2'], jsonld=[webpage, breadcrumb],
        keywords='R tutorials, learn R, R programming tutorial, tidyverse, ggplot2, dplyr, R statistics, data science in R, runnable R examples')


# Topic classifier for the exercises landing: ordered, first-match-wins over the
# exercise-manifest hub slugs. Every one of the 127 hubs maps to exactly one topic.
_EX_TOPIC_RULES = [
    ('T_WRANGLE', ['dplyr', 'tidyr', 'tidyverse', 'data-table', 'data.table', 'stringr', 'lubridate',
                   'forcats', 'readr', 'broom', 'Data-Cleaning', 'Missing-Data', 'Data-Import', 'dbplyr',
                   'Web-Scraping', 'API-Calls', 'Data-Wrangling', 'Regex', 'Date-Time']),
    ('T_VIZ', ['ggplot2', 'plotly', 'leaflet', 'gt-Tables', 'Data-Visualization', 'Visualization-Project', 'EDA-']),
    ('T_ML', ['Machine-Learning', 'Cross-Validation', 'Decision-Tree', 'Random-Forest', 'XGBoost', 'caret',
              'tidymodels', 'Clustering', 'Cluster-Analysis', 'PCA', 'Ridge', 'Time-Series', 'ARIMA']),
    ('T_STATS', ['Hypothesis', 't-Test', 'ANOVA', 'Chi-Square', 'Correlation', 'Confidence', 'Regression',
                 'GLM', 'GAM', 'Logistic', 'Poisson', 'Linear', 'Multiple-Testing', 'Nonparametric', 'Post-Hoc',
                 'Power-Analysis', 'Probability', 'Distribution', 'Central-Limit', 'Bayesian', 'Sampling',
                 'Experimental', 'Mixed-Effects', 'Repeated', 'SEM', 'Survey', 'A-B-Testing', 'AB-Testing']),
    ('T_ADV', ['purrr', 'OOP', 'Debugging', 'Performance', 'Parallel', 'Package-Development', 'testthat',
               'Functional-Programming', 'Shiny', 'Markdown']),
    ('T_SPEC', ['Finance', 'Genomics', 'Biostatistics', 'Healthcare', 'Marketing', 'Sports', 'Text-Mining',
                'Network', 'Spatial', 'Survival']),
    ('T_FUND', ['R-Basics', 'R-Beginner', 'R-Vectors', 'R-Lists', 'R-Data-Frames', 'R-Subsetting',
                'R-Control-Flow', 'R-Functions', 'R-Apply', 'Apply-Family', 'R-String', 'Loops-vs',
                'Interview', 'R-for-Data-Science']),
]


def build_exercises():
    # The exercises landing is owned by _build/gen_exercises_index.py (the A3
    # workbook design, rendered from the committed www/exercise-catalog.json).
    # Delegate so every pipeline entry point produces the same page. The old
    # fragment-based builder below is retired but kept for reference.
    import subprocess, sys
    subprocess.run([sys.executable, os.path.join(REPO_ROOT, '_build', 'gen_exercises_index.py')],
                   check=True, cwd=REPO_ROOT)
    print('  exercises/index.html <- gen_exercises_index.py')


def _retired_build_exercises_fragment():
    import glob
    css, sprite, body = load_fragment('exercises')
    manifest = json.load(open(os.path.join(REPO_ROOT, 'functions', '_data', 'exercise-manifest.json'), encoding='utf-8'))
    hubs = manifest['hubs']
    lessons_dir = os.path.join(REPO_ROOT, '_lessons')

    # classify every hub into exactly one topic (first-match-wins, fail loudly).
    # Interactive-lesson hubs share the exercise grading manifest (their gated
    # steps award XP through the same backend) but are NOT exercise hubs - they
    # belong to the lesson player, not the Exercises landing - so skip them.
    counts = {key: 0 for key, _ in _EX_TOPIC_RULES}
    skipped = 0
    for slug in hubs:
        if os.path.exists(os.path.join(lessons_dir, slug + '.html')):
            skipped += 1
            continue
        for key, subs in _EX_TOPIC_RULES:
            if any(s in slug for s in subs):
                counts[key] += 1
                break
        else:
            raise RuntimeError(f'exercises: hub not classified into any topic: {slug}')
    if sum(counts.values()) != len(hubs) - skipped:
        raise RuntimeError(f'exercises: topic counts {sum(counts.values())} != hub total {len(hubs) - skipped}')

    quizzes = len(glob.glob(os.path.join(REPO_ROOT, '*-quiz.html')))

    vals = {
        'TOTAL_EX': f"{manifest['_meta']['exercises']:,}",
        'TOTAL_HUBS': str(manifest['_meta']['hubs']),
        'T_QUIZ': str(quizzes),
        'S_BASICS': str(len(hubs['R-Basics-Exercises'])),
        'S_VECTORS': str(len(hubs['R-Vectors-Exercises'])),
        'S_DPLYR': str(len(hubs['dplyr-filter-select-Exercises'])),
        'S_GGPLOT': str(len(hubs['ggplot2-Exercises'])),
        'S_HYP': str(len(hubs['Hypothesis-Testing-Exercises-in-R'])),
    }
    vals.update({k: str(v) for k, v in counts.items()})
    for k, v in vals.items():
        body = body.replace('{{' + k + '}}', v)
    if '{{' in body:
        import re as _re
        raise RuntimeError('exercises: unfilled placeholders: ' + str(_re.findall(r'\{\{[A-Z_]+\}\}', body)))

    # validate every internal hub/page link target exists on disk (fail loudly)
    import re as _re
    for href in set(_re.findall(r'href="/([A-Za-z0-9._-]+\.html)"', body)):
        if not os.path.exists(os.path.join(REPO_ROOT, href)):
            raise RuntimeError(f'exercises: link target missing on disk: /{href}')

    collection = {'@context': 'https://schema.org', '@type': 'CollectionPage',
                  'name': 'R Exercises, r-statistics.co', 'url': SITE + '/exercises/',
                  'description': f"{manifest['_meta']['exercises']} auto-graded R exercises across {manifest['_meta']['hubs']} practice hubs."}
    breadcrumb = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': SITE + '/'},
        {'@type': 'ListItem', 'position': 2, 'name': 'Exercises', 'item': SITE + '/exercises/'}]}
    render_page(
        'exercises/index.html', SITE + '/exercises/',
        'R Exercises · r-statistics.co',
        '2,904 auto-graded R exercises across 127 hubs: base R, dplyr, ggplot2, statistics, and machine learning. Write real R, get it checked instantly. Free to attempt, no signup.',
        body, page_css=css, sprite=sprite, active='exercises',
        page_js=['/www/exercises-page.js?v=3'], jsonld=[collection, breadcrumb],
        keywords='R exercises, R practice problems, learn R by doing, dplyr exercises, ggplot2 exercises, R coding challenges, auto-graded R, R interview questions')
    print(f"  (exercises: {manifest['_meta']['exercises']} exercises / {len(hubs)} hubs · topics "
          + ', '.join(f"{k}={counts[k]}" for k, _ in _EX_TOPIC_RULES) + f", quizzes={quizzes})")


def build_roadmap():
    import glob
    css, sprite, body = load_fragment('roadmap')
    total = len(glob.glob(os.path.join(REPO_ROOT, '_posts', '*.html')))
    body = body.replace('{{TOTAL}}', f'{total:,}')
    if '{{' in body:
        import re as _re
        raise RuntimeError('roadmap: unfilled placeholders: ' + str(_re.findall(r'\{\{[A-Z_]+\}\}', body)))
    webpage = {'@context': 'https://schema.org', '@type': 'WebPage',
               'name': 'R Learning Roadmap, r-statistics.co', 'url': SITE + '/roadmap/',
               'description': 'Guided routes through the r-statistics.co library, sequenced by where you are headed: new to R, data analyst, machine learning, research, or time series.'}
    breadcrumb = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': SITE + '/'},
        {'@type': 'ListItem', 'position': 2, 'name': 'Roadmap', 'item': SITE + '/roadmap/'}]}
    render_page(
        'roadmap/index.html', SITE + '/roadmap/',
        'R Learning Roadmap · r-statistics.co',
        'A guided route through R, sequenced by your goal: new to R, data analyst, machine learning, researcher, or time series. Each stage earns the next, ending in a verifiable certificate.',
        body, page_css=css, sprite=sprite, active='roadmap',
        page_js=['/www/roadmap-page.js?v=10'], jsonld=[webpage, breadcrumb],
        keywords='R learning roadmap, learn R path, R study plan, data science roadmap, how to learn R, R curriculum, R learning order')
    print(f'  (roadmap: total={total:,})')


def build_statistics():
    """Topic pilot page: /statistics/ (reusable pattern for the other 8 paths later)."""
    css, sprite, body = load_fragment('statistics')
    if '{{' in body:
        import re as _re
        raise RuntimeError('statistics: unfilled placeholders: ' + str(_re.findall(r'\{\{[A-Z_]+\}\}', body)))
    # validate internal links exist on disk (fail loudly)
    import re as _re
    for href in set(_re.findall(r'href="/([A-Za-z0-9._-]+\.html)"', body)):
        if not os.path.exists(os.path.join(REPO_ROOT, href)):
            raise RuntimeError(f'statistics: link target missing on disk: /{href}')
    webpage = {'@context': 'https://schema.org', '@type': 'CollectionPage',
               'name': 'Statistics with R, r-statistics.co', 'url': SITE + '/statistics/',
               'description': 'The statistics learning path in R: probability, inference, regression, ANOVA, categorical analysis, and Bayesian methods, in the order to learn them.'}
    breadcrumb = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': SITE + '/'},
        {'@type': 'ListItem', 'position': 2, 'name': 'Statistics', 'item': SITE + '/statistics/'}]}
    render_page(
        'statistics/index.html', SITE + '/statistics/',
        'Statistics with R · r-statistics.co',
        'Learn statistics in R the right way round: probability, inference, regression, ANOVA, and Bayesian methods, in a sequence that builds. Every concept runs live in the browser.',
        body, page_css=css, sprite=sprite, active='',
        page_js=['/www/statistics-page.js?v=1'], jsonld=[webpage, breadcrumb],
        keywords='statistics in R, learn statistics with R, R hypothesis testing, R regression, ANOVA in R, probability in R, Bayesian statistics R, statistical inference R')
    print('  (statistics topic pilot built)')


def build_verify():
    """Dedicated credential-lookup page: /verify/ (RST id -> /cert/<id>)."""
    css, sprite, body = load_fragment('verify')
    webpage = {'@context': 'https://schema.org', '@type': 'WebPage',
               'name': 'Verify a credential, r-statistics.co', 'url': SITE + '/verify/',
               'description': 'Verify any r-statistics.co certificate by its public credential ID. See the holder, track, score and issue date. No account needed.'}
    breadcrumb = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': SITE + '/'},
        {'@type': 'ListItem', 'position': 2, 'name': 'Verify a credential', 'item': SITE + '/verify/'}]}
    render_page(
        'verify/index.html', SITE + '/verify/',
        'Verify a Credential · r-statistics.co',
        'Verify any r-statistics.co certificate by its public credential ID. See the holder, track, score and issue date, no account needed.',
        body, page_css=css, sprite=sprite, active='',
        page_js=['/www/verify-page.js?v=2'], jsonld=[webpage, breadcrumb],
        keywords='verify R certificate, credential verification, r-statistics.co credential, check certificate ID, verify data science certificate')
    print('  (verify credential page built)')


def build_dashboard():
    """Private signed-in dashboard: /dashboard.html (anon -> redirected to sign-in by JS)."""
    css, sprite, body = load_fragment('dashboard')
    render_page(
        'dashboard.html', SITE + '/dashboard.html',
        'Dashboard · r-statistics.co',
        'Your r-statistics.co dashboard: progress, streak, certificates and saved posts.',
        body, page_css=css, sprite=sprite, active='',
        page_js=['/www/dashboard-page.js?v=3'], robots='noindex, nofollow')
    print('  (dashboard built)')


# Public section pages to register in sitemap.xml (canonical URL -> built file).
# Dashboard is deliberately excluded (private, noindex).
_SITEMAP_PAGES = [
    ('https://r-statistics.co/certifications', 'certifications.html'),
    ('https://r-statistics.co/tutorials/', 'tutorials/index.html'),
    ('https://r-statistics.co/exercises/', 'exercises/index.html'),
    ('https://r-statistics.co/roadmap/', 'roadmap/index.html'),
    ('https://r-statistics.co/statistics/', 'statistics/index.html'),
    ('https://r-statistics.co/verify/', 'verify/index.html'),
]


def register_sitemap():
    """Insert the public section pages into sitemap.xml if absent. Runs after
    build.py has (re)written the sitemap, so it only ever appends new <url>s."""
    import datetime
    path = os.path.join(REPO_ROOT, 'sitemap.xml')
    if not os.path.exists(path):
        return
    xml = open(path, encoding='utf-8').read()
    added = 0
    for url, relfile in _SITEMAP_PAGES:
        if f'<loc>{url}</loc>' in xml:
            continue
        fp = os.path.join(REPO_ROOT, *relfile.split('/'))
        lastmod = (datetime.date.fromtimestamp(os.path.getmtime(fp)).isoformat()
                   if os.path.exists(fp) else datetime.date.today().isoformat())
        block = (f'  <url>\n    <loc>{url}</loc>\n    <changefreq>weekly</changefreq>\n'
                 f'    <lastmod>{lastmod}</lastmod>\n    <priority>0.9</priority>\n  </url>\n')
        xml = xml.replace('</urlset>', block + '</urlset>', 1)
        added += 1
    if added:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(xml)
    print(f'  (sitemap: +{added} section pages)')


def build_all():
    """Build every wired section page. Section builders are added per phase."""
    build_certification()
    build_tools()
    build_tutorials()
    build_exercises()
    # build_roadmap() superseded 2026-06-21 by the hand-authored F2 page
    # (roadmap/index.html + role pages via _build/build_roadmap_f2.js). The v3
    # fragment generator must NOT regenerate roadmap/index.html or it clobbers F2.
    build_statistics()
    build_verify()
    # build_dashboard() superseded 2026-06-21 by the hand-authored F2 dashboard
    # (/dashboard.html + www/dashboard.js). Do NOT regenerate or it clobbers F2.
    register_sitemap()


if __name__ == '__main__':
    import sys
    if '--smoketest' in sys.argv:
        _render_smoketest()
    else:
        build_all()
