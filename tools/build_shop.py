# 產生消費者購物頁 shop.html（內容與 index.html 相同，只換標題與分享預覽文字）
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent
s = (root / 'index.html').read_text(encoding='utf-8')
rep = [
    ('<title>MDOR 夥伴專屬｜訂貨系統</title>', '<title>MDOR 美迪兒｜線上購物</title>'),
    ('<meta name="description" content="MDOR 美迪兒加盟經銷專屬訂貨系統">', '<meta name="description" content="MDOR 美迪兒官方線上購物，LINE 登入即可選購">'),
    ('<meta property="og:title" content="MDOR 夥伴專屬｜訂貨系統">', '<meta property="og:title" content="MDOR 美迪兒｜線上購物">'),
    ('<meta property="og:description" content="MDOR 美迪兒加盟經銷專屬訂貨系統">', '<meta property="og:description" content="MDOR 美迪兒官方線上購物，LINE 登入即可選購">'),
    ('<body>', '<body class="shop">'),
    ('assets/og.jpg?v=3', 'assets/og-shop.jpg?v=1'),
    ('<img class="logo" src="assets/logo-white.webp"', '<img class="logo" src="assets/logo-gold.webp"'),
    ('<span class="sys"><span>MDOR 夥伴專屬</span><i>｜</i><span>訂貨系統</span></span>', '<span class="sys"><span>MDOR 美迪兒</span><i>｜</i><span>線上購物</span></span>'),
]
for a, b in rep:
    assert a in s, a
    s = s.replace(a, b)
i = s.index('\n') + 1
s = s[:i] + '<!-- 此檔由 tools/build_shop.py 從 index.html 產生，請勿直接修改 -->\n' + s[i:]
(root / 'shop.html').write_text(s, encoding='utf-8')
print('shop.html built')
