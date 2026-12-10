"""Add one article to the site.

Usage:  python3 tools/add_article.py path/to/article.json

The JSON holds: slug, title, h1, desc, label, intro, video (YouTube ID or ""),
video_title, cat (metabolic|heart|infection|organ|blood|firstaid|body|medicines),
tags (space-separated: lab / concept / public), link_text, body (HTML using
<h2>, <p>, <ul>, <ol>, <table>, <div class="note">), refs [[org, title, url]],
related [[file.html, label]] (files must exist in articles/).
It writes articles/<slug>.html, adds the link to the homepage list, updates the
article counts and the sitemap. Run it from anywhere.
"""
import os, re, sys, json, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'https://meetj3028-lang.github.io/MedEduWithDrMeet/'
tpl = open(f'{ROOT}/articles/hba1c-explained.html').read()

style = tpl[tpl.index('<style>'):tpl.index('</style>')+8]
style = style.replace('</style>', '.short-embed{display:grid;grid-template-columns:minmax(0,240px) 1fr;gap:20px;align-items:center;background:#f1faf8;border:1px solid #d8eee9;border-radius:14px;padding:16px;margin:0 0 26px}.short-embed .frame{position:relative;aspect-ratio:9/16;border-radius:10px;overflow:hidden;background:#0b1b30}.short-embed iframe{position:absolute;inset:0;width:100%;height:100%;border:0}.short-embed p{margin:0 0 8px}.short-embed a{color:#087f78;font-weight:700;text-decoration:none}.article ol li{color:#425168}@media(max-width:650px){.short-embed{grid-template-columns:1fr}.short-embed .frame{max-width:260px}}</style>')
tracker = tpl[tpl.index('<script>function loadScript'):tpl.index('</head>')]
toc_script = tpl[tpl.index('<script>(function(){const art'):tpl.index('</body>')]

def esc(s): return html.escape(s, quote=True)

def article_page(a):
    refs = ''.join(f'<li>{esc(o)}. <a href="{u}" target="_blank" rel="noopener">{esc(t)}</a>.</li>' for o,t,u in a['refs'])
    rel = ''.join(f'<a href="{h}">{esc(t)} →</a>' for h,t in a['related'])
    embed = (f'<div class="short-embed"><div class="frame"><iframe src="https://www.youtube.com/embed/{a["video"]}" title="{esc(a["video_title"])}" loading="lazy" '
             'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>'
             f'<div><p><strong>Watch the Short</strong></p><p>This article expands on the YouTube Short “{esc(a["video_title"])}”.</p>'
             f'<a href="https://youtube.com/shorts/{a["video"]}" target="_blank" rel="noopener">Watch on YouTube ↗</a></div></div>')
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#10233f">
<meta name="description" content="{esc(a['desc'])}">
<link rel="canonical" href="{BASE}articles/{a['slug']}.html">
<meta property="og:type" content="article"><meta property="og:title" content="{esc(a['title'])}"><meta property="og:description" content="{esc(a['desc'])}"><meta property="og:url" content="{BASE}articles/{a['slug']}.html"><meta property="og:image" content="https://i.ytimg.com/vi/{a['video']}/maxresdefault.jpg">
<link rel="icon" type="image/svg+xml" href="../favicon.svg"><title>{esc(a['title'])} | MedEduWithDrMeet</title>
{style}
{tracker}</head>
<body><div class="reading-progress"><span id="readingProgress"></span></div>
<header><div class="wrap nav"><a class="brand" href="../">MedEdu<span>WithDrMeet</span></a><a href="../#resources">All resources ←</a></div></header>
<section class="hero"><div class="wrap"><small>{esc(a['label'])}</small><h1>{esc(a['h1'])}</h1><p>{esc(a['intro'])}</p><div class="meta">By Dr Meet Joshi · MedEduWithDrMeet</div></div></section>
<main><div class="wrap"><div class="article-tools"><nav class="article-toc"><details open><summary>On this page</summary><ol id="articleContents"></ol></details></nav><div class="article-toc"><h2>Reading guide</h2><p>Jump directly to a section using the contents list. Free study PDFs are in the <a href="../library.html">PDF library</a>.</p><a href="../#resources">← Back to all articles</a></div></div>{embed}<article class="article">
{a['body'].strip()}
<p class="disclaimer"><strong>Medical education disclaimer:</strong> This article is for general education and awareness only. It is not a diagnosis or personal treatment plan. In an emergency, call your local emergency number. Discuss your health concerns with a qualified healthcare professional.</p>
<h2>References</h2>
<ol>{refs}</ol>
<div class="note"><strong>Continue learning:</strong> <a href="https://www.youtube.com/@MedEduWithDrMeet" target="_blank" rel="noopener">Visit MedEduWithDrMeet on YouTube</a> · <a href="../library.html">Download free study PDFs</a>.</div>
<section class="related-reading"><h2>Continue learning</h2><div class="related-links">{rel}</div></section></article></div></main><footer class="footer"><div class="wrap">© 2026 MedEduWithDrMeet · Dr Meet Joshi</div></footer>
{toc_script}</body></html>
'''


def no_video_page(a):
    page = article_page(dict(a, video="__NOVIDEO__"))
    return re.sub(r'<div class="short-embed">.*?</div></div>', '', page, count=1, flags=re.S).replace(
        '<meta property="og:image" content="https://i.ytimg.com/vi/__NOVIDEO__/maxresdefault.jpg">', '')

def main(path):
    a = json.load(open(path))
    a['refs'] = [tuple(r) for r in a['refs']]; a['related'] = [tuple(r) for r in a['related']]
    out = f"{ROOT}/articles/{a['slug']}.html"
    if os.path.exists(out): sys.exit(f"exists: {out}")
    for h, _ in a['related']:
        if not os.path.exists(f"{ROOT}/articles/{h}"): sys.exit(f"related link missing: {h}")
    open(out, 'w').write(article_page(a) if a.get('video') else no_video_page(a))
    f = f"{ROOT}/index.html"; s = open(f).read()
    n = s.count('<li data-tags'); new = n + 1
    for x, y in [(f'Browse {n} practical', f'Browse {new} practical'), (f'Showing {n} articles', f'Showing {new} articles'), (f"' of {n} articles'", f"' of {new} articles'")]:
        if x not in s: sys.exit(f"count text not found: {x}")
        s = s.replace(x, y)
    m = re.search(r'(<article class="topic-group"[^>]*data-category="' + a['cat'] + r'"[^>]*>.*?)(\s*</ul></article>)', s, re.S)
    if not m: sys.exit(f"category not found: {a['cat']}")
    li = f'<li data-tags="{a["tags"]}"><a href="articles/{a["slug"]}.html">{html.escape(a["link_text"])}</a></li>'
    s = s[:m.end(1)] + li + s[m.end(1):]
    open(f, 'w').write(s)
    sm = open(f"{ROOT}/sitemap.xml").read()
    sm = sm.replace('</urlset>', f'  <url><loc>{BASE}articles/{a["slug"]}.html</loc></url>\n</urlset>')
    open(f"{ROOT}/sitemap.xml", 'w').write(sm)
    print(f"added {a['slug']} ({new} articles)")

if __name__ == '__main__':
    main(sys.argv[1])
