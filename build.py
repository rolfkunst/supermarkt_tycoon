import pathlib,sys
src=pathlib.Path(__file__).parent/'src'
css=(src/'style.css').read_text(encoding='utf-8')
body=(src/'body.html').read_text(encoding='utf-8')
import subprocess
subprocess.run(['node', str(pathlib.Path(__file__).parent/'i18n'/'translate.js')], check=True)
en=pathlib.Path(__file__).parent/'i18n'/'out'
js='\n'.join((src/f).read_text(encoding='utf-8') for f in ['01_data.js','02_core.js','03_logic.js','04_render.js','04b_sprites.js','05_ui.js','06_main.js'])
js_en='\n'.join((en/f).read_text(encoding='utf-8') for f in ['01_data.js','02_core.js','03_logic.js','04_render.js','04b_sprites.js','05_ui.js','06_main.js'])
body_en=(en/'body.html').read_text(encoding='utf-8')
for t in (js, js_en, body, body_en): assert '</script' not in t.lower()
html=f'''<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#1b2340">
<title>Supermarkt Tycoon</title>
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23ff9a66'/%3E%3Cstop offset='1' stop-color='%23e2492f'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='15' fill='url(%23g)'/%3E%3Ccircle cx='29' cy='19' r='7' fill='%23ffd84d'/%3E%3Crect x='37' y='10' width='9' height='17' rx='3' fill='%237be0a5'/%3E%3Cpath d='M9 15h8l3 9' fill='none' stroke='%23fff' stroke-width='5' stroke-linecap='round' stroke-linejoin='round'/%3E%3Cpath d='M19 24h36l-6 19H25z' fill='%23fff' stroke='%23fff' stroke-width='4' stroke-linejoin='round'/%3E%3Cpath d='M30 27l2 13M38 27v13M46 27l-2 13' stroke='%23e2492f' stroke-width='2.5' stroke-linecap='round'/%3E%3Ccircle cx='28' cy='52' r='5' fill='%23fff'/%3E%3Ccircle cx='46' cy='52' r='5' fill='%23fff'/%3E%3C/svg%3E">
<style>
{css}
</style>
</head>
<body>
<script type="text/plain" id="b-nl">{body}</script>
<script type="text/plain" id="j-nl">(function(){{
'use strict';
{js}
}})();</script>
<script type="text/plain" id="b-en">{body_en}</script>
<script type="text/plain" id="j-en">(function(){{
'use strict';
{js_en}
}})();</script>
<script>
(function(){{
  var L = null, m = /[?&#]lang=(nl|en)/.exec(location.search + location.hash);
  try {{ L = localStorage.getItem('supermarktTycoon.lang'); }} catch (e) {{}}
  if (m) L = m[1];
  if (L !== 'nl' && L !== 'en') L = /^nl/i.test(navigator.language || '') ? 'nl' : 'en';
  window.__ST_LANG = L; document.documentElement.lang = L;
  document.body.insertAdjacentHTML('afterbegin', document.getElementById('b-' + L).textContent);
  var s = document.createElement('script'); s.textContent = document.getElementById('j-' + L).textContent; document.body.appendChild(s);
}})();
</script>
</body>
</html>
'''
out=pathlib.Path(__file__).parent/(sys.argv[1] if len(sys.argv)>1 else 'supermarkt_tycoon.html')
out.write_text(html,encoding='utf-8')
print('built',out,len(html)//1024,'KB',html.count('\n'),'lines')
