import base64, hashlib, json, pathlib
from PIL import Image

root = pathlib.Path(__file__).parent
dist = root / 'dist'
(dist / 'icons').mkdir(parents=True, exist_ok=True)

# The main visual is embedded byte-for-byte (no resize, no re-encode).
hero = (root / 'hero_src').read_bytes()
css = (root / 'src/app.css').read_text()
js = ('var HERO="data:image/jpeg;base64,' + base64.b64encode(hero).decode() + '";\n'
      + ''.join((root / 'src' / f).read_text() for f in ('data.js', 'i18n.js', 'app.js')))

html = f'''<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Bahasa 単語帳</title>
<meta name="description" content="ことばで、もっと近くなる。日本語とインドネシア語の単語帳">
<meta name="theme-color" content="#FBF7EC">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Bahasa単語帳">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/icon-180-v2.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@500;700;800&display=swap" media="print" onload="this.media='all'">
<style>
{css}</style>
</head>
<body>
<main id="app"></main>
<nav id="nav"></nav>
<section id="study" hidden></section>
<div id="sheet" hidden></div>
<div id="toast" role="status"></div>
<script>
{js}</script>
</body>
</html>
'''
(dist / 'index.html').write_text(html)

# App icon: the user's artwork, only downscaled.
icon = Image.open(root / 'icon_src').convert('RGB')
for size in (180, 192, 512):
    icon.resize((size, size), Image.LANCZOS).save(dist / f'icons/icon-{size}-v2.png')

(dist / 'manifest.webmanifest').write_text(json.dumps({
    'name': 'Bahasa 単語帳', 'short_name': 'Bahasa単語帳', 'start_url': './', 'display': 'standalone',
    'background_color': '#FBF7EC', 'theme_color': '#FBF7EC',
    'icons': [{'src': f'icons/icon-{s}-v2.png', 'sizes': f'{s}x{s}', 'type': 'image/png'} for s in (192, 512)]
}, ensure_ascii=False, indent=2))

ver = hashlib.md5(html.encode()).hexdigest()[:8]
(dist / 'sw.js').write_text(f'''var VERSION='bahasa-{ver}';
self.addEventListener('install',function(e){{e.waitUntil(caches.open(VERSION).then(function(c){{return c.addAll(['./','manifest.webmanifest','icons/icon-192-v2.png']);}}).then(function(){{return self.skipWaiting();}}));}});
self.addEventListener('activate',function(e){{e.waitUntil(caches.keys().then(function(k){{return Promise.all(k.filter(function(n){{return n.indexOf('bahasa-')===0&&n!==VERSION;}}).map(function(n){{return caches.delete(n);}}));}}).then(function(){{return self.clients.claim();}}));}});
self.addEventListener('fetch',function(e){{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(function(r){{if(r.ok){{var c=r.clone();caches.open(VERSION).then(function(k){{k.put(e.request,c);}});}}return r;}}).catch(function(){{return caches.match(e.request,{{ignoreSearch:true}});}}));
}});
''')
assert base64.b64encode(hero).decode() in html
print('built', ver, len(html), 'bytes; hero md5', hashlib.md5(hero).hexdigest())
