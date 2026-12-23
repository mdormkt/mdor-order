# 把 shared/campaign.js 注入 Code.gs、index.html、admin.html，並產生 shop.html
import pathlib, re, subprocess, sys
root = pathlib.Path(__file__).resolve().parent.parent
js = (root / 'shared' / 'campaign.js').read_text(encoding='utf-8').strip()
for f in ['apps-script/Code.gs', 'index.html', 'admin.html']:
    p = root / f; s = p.read_text(encoding='utf-8')
    s2 = re.sub(r'/\* <campaign> \*/.*?/\* </campaign> \*/', lambda m: '/* <campaign> */\n' + js + '\n/* </campaign> */', s, count=1, flags=re.S)
    assert '/* <campaign> */' in s2, f
    p.write_text(s2, encoding='utf-8')
subprocess.run([sys.executable, str(root / 'tools' / 'build_shop.py')], check=True)
print('build ok')
