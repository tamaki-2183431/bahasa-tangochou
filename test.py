import json, sys, functools, threading, http.server
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8765), functools.partial(Q, directory='dist'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765/'
fails = []
def ok(c, m):
    print(('PASS ' if c else 'FAIL ') + m)
    if not c: fails.append(m)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 780}, device_scale_factor=2, locale='ja-JP', has_touch=True, is_mobile=True, accept_downloads=True)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    cdp = ctx.new_cdp_session(pg)
    pg.goto(URL); pg.wait_for_timeout(1500)
    db = lambda: json.loads(pg.evaluate("localStorage.getItem('bahasa-tangochou-v1')"))
    shot = lambda n: pg.screenshot(path=f'shots/{n}.png')
    no_x = lambda n: ok(pg.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'no horizontal overflow: ' + n)
    ok(pg.locator('.deck-row').count() == 5, '5 starter decks')
    ok(all(len(d['cards']) >= 8 for d in db()['decks']), 'each deck has 8+ cards')
    nat = pg.evaluate("[document.querySelector('.hero img').naturalWidth,document.querySelector('.hero img').naturalHeight]")
    ok(nat == [1774, 887], 'hero original size')
    shot('01-home'); no_x('home')

    def swipe(dx, hold=None):
        bx = pg.locator('#fc').bounding_box()
        x, y = bx['x'] + bx['width']/2, bx['y'] + bx['height']*0.7
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        for i in range(1, 9):
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x+dx*i/8, 'y': y}]})
        pg.wait_for_timeout(180)
        if hold: shot(hold)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        pg.wait_for_timeout(450)

    pg.click('[data-act=setup][data-v="*"].big'); pg.wait_for_timeout(400); shot('02-setup')
    pg.click('#sheet .x') if pg.locator('#sheet .x').count() else pg.mouse.click(10, 10)
    pg.click('.deck-row[data-v=greet]'); pg.click('[data-s=go]'); pg.wait_for_timeout(500)
    shot('03-front')
    pg.tap('#fc', position={'x': 60, 'y': 200}); pg.wait_for_timeout(500)
    ok('flipped' in pg.get_attribute('#fc', 'class'), 'tap flips'); shot('04-back')
    pg.tap('#fc', position={'x': 30, 'y': 30}); pg.wait_for_timeout(400)
    ok('flipped' not in pg.get_attribute('#fc', 'class'), 'tap flips back')
    swipe(40); ok(db()['progress']['id'] == {}, 'short swipe returns')
    swipe(170, '05-swipe-right'); ok(db()['progress']['id']['greet-0']['m'] is True, 'right = got it')
    swipe(-170, '06-swipe-left'); ok(db()['progress']['id']['greet-1']['m'] is False, 'left = later')
    s = db()['sessions']['id']['greet']
    ok(s['queue'][3] == 'greet-1', 'later card requeued 3 cards later')
    pg.click('[data-st=undo]'); pg.wait_for_timeout(300)
    ok('greet-1' not in db()['progress']['id'] and db()['sessions']['id']['greet']['queue'][0] == 'greet-1', 'undo')
    pg.click('.judge .later'); pg.wait_for_timeout(450)
    pg.click('[data-st=close]'); pg.wait_for_timeout(500)
    ok(pg.locator('[data-act=resume]').count() == 1, 'resume button')
    pg.reload(); pg.wait_for_timeout(1000)
    pg.click('[data-act=resume]'); pg.wait_for_timeout(400)
    ok(pg.inner_text('.st-head span') == '1 / 10', 'resumes after reload')
    for _ in range(12):
        if not pg.locator('.judge .keep').count(): break
        pg.click('.judge .keep'); pg.wait_for_timeout(380)
    ok(pg.locator('.finish').count() == 1, 'finish screen'); shot('07-finish')
    ok(pg.locator('[data-st=again]').count() == 1, 'retry later cards offered')
    pg.click('.finish [data-st=close]'); pg.wait_for_timeout(500)
    ok(db()['progress']['ja'] == {}, 'other direction untouched')
    pg.click('.langs [data-v=ja]'); pg.wait_for_timeout(200)
    ok(pg.inner_text('.ring strong').replace('\n', '') == '0%', 'ja progress separate')
    pg.click('.langs [data-v=id]')
    pg.click('#nav [data-v=records]'); shot('08-records'); no_x('records')
    pg.click('#nav [data-v=settings]'); shot('09-settings'); no_x('settings')
    for lang, f in (('id', '10-home-id'), ('en', '11-home-en')):
        pg.click(f'[data-act=ui][data-v={lang}]'); pg.click('#nav [data-v=home]'); pg.wait_for_timeout(200)
        shot(f); no_x(lang); pg.click('#nav [data-v=settings]')
    pg.click('[data-act=ui][data-v=ja]')
    # deck/card CRUD
    pg.click('#nav [data-v=decks]'); pg.click('[data-act=newDeck]'); pg.fill('[name=name]', '<b>テスト</b>'); pg.click('[data-s=ok]')
    ok(pg.inner_text('h1') == '📘 <b>テスト</b>', 'create deck, html escaped')
    pg.click('[data-act=addCard]'); pg.fill('[name=ja]', '会議'); pg.fill('[name=id_]', 'rapat'); pg.click('[data-s=ok]')
    ok(pg.locator('.word-row').count() == 1, 'add card')
    pg.click('.word-row'); pg.fill('[name=ja]', '打ち合わせ'); pg.click('[data-s=ok]')
    ok('打ち合わせ' in pg.inner_text('.word-row'), 'edit card'); shot('12-deck')
    with pg.expect_download() as dl:
        pg.evaluate("navigator.canShare=undefined"); pg.click('[data-act=export]')
    exported = open(dl.value.path()).read()
    pg.click('.word-row'); pg.click('[data-s=del]'); pg.click('[data-s=ok]')
    ok(pg.locator('.word-row').count() == 0, 'delete card')
    pg.click('[data-act=delDeck]'); pg.click('[data-s=ok]')
    ok(len(db()['decks']) == 5, 'delete deck')
    pg.click('[data-act=import]'); pg.fill('#sheet textarea', '```json\n' + exported + '\n```'); pg.click('[data-s=ok]')
    ok(len(db()['decks']) == 6 and db()['decks'][-1]['cards'][0]['id_'] == 'rapat', 'export -> import round trip')
    pg.click('[data-act=import]'); pg.fill('#sheet textarea', '{"decks":[{"name":"x","cards":[{"ja":"a"}]}]}'); pg.click('[data-s=ok]')
    ok(len(db()['decks']) == 6, 'bad import rejected'); pg.mouse.click(10, 10)
    pg.click('#nav [data-v=settings]')
    with pg.expect_download() as dl: pg.click('[data-act=backup]')
    backup = open(dl.value.path()).read(); before = db()
    pg.click('[data-act=reset]'); pg.click('[data-s=both]'); pg.click('[data-s=ok]')
    ok(db()['progress'] == {'ja': {}, 'id': {}}, 'reset')
    pg.click('[data-act=restore]'); pg.fill('#sheet textarea', backup); pg.click('#sheet [data-s=ok]'); pg.click('#sheet [data-s=ok]')
    ok(db()['progress'] == before['progress'], 'restore backup')
    pg.click('[data-act=guide]'); shot('13-guide'); pg.mouse.click(10, 10)
    # small phone
    pg.set_viewport_size({'width': 320, 'height': 568}); pg.click('#nav [data-v=home]'); shot('14-small-home'); no_x('320 home')
    pg.click('.deck-row[data-v=work]'); pg.click('[data-s=go]'); pg.wait_for_timeout(400); shot('15-small-front')
    pg.tap('#fc', position={'x': 30, 'y': 30}); pg.wait_for_timeout(500); shot('16-small-back'); no_x('320 study')
    pg.set_viewport_size({'width': 390, 'height': 780}); pg.wait_for_timeout(300)
    n = len(db()['progress']['id']); q = db()['sessions']['id']['work']['queue'][0]
    swipe(-170); ok(db()['sessions']['id']['work']['queue'][0] != q, 'swipe works on flipped (back) side')
    pg.tap('#fc', position={'x': 30, 'y': 30}); pg.wait_for_timeout(500)
    pg.tap('#fc .back [data-st=say] >> nth=0'); pg.wait_for_timeout(300)
    ok('flipped' in pg.get_attribute('#fc', 'class'), 'play button tap does not flip')
    pg.click('[data-st=close]'); pg.wait_for_timeout(500)
    ctx.set_offline(True); pg.reload(); pg.wait_for_timeout(1000)
    ok(pg.locator('.deck-row').count() >= 5, 'works offline')
    ok(not errs, 'no console errors ' + str(errs[:4]))
    b.close()
print('FAILS', len(fails))
