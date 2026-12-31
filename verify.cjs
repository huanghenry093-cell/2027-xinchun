/* Mobile verification for the self-contained H5. Run: node verify.cjs */
const { chromium } = require('/Users/huanghaiqing/.local/lib/node_modules/rea-agents/node_modules/playwright-core');
const path = require('path');
const fs = require('fs');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL = 'file://' + path.resolve(__dirname, 'index.html');
const SHOTS = path.resolve(__dirname, 'src', 'shots');
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const VIEWPORTS = [
  { name: '390x844', width: 390, height: 844 },
  { name: '360x640', width: 360, height: 640 },
  { name: '375x667', width: 375, height: 667 },
  { name: '320x568', width: 320, height: 568 },
  { name: '430x932', width: 430, height: 932 },
];

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: CHROME });
  const report = {};
  let failed = 0;
  const check = (cond, label) => { if (!cond) { failed++; console.log('  FAIL ' + label); } };

  for (const vp of VIEWPORTS) {
    console.log('\n== ' + vp.name + ' ==');
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA,
      locale: 'zh-CN', permissions: ['clipboard-read', 'clipboard-write'],
    });
    const page = await context.newPage();
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    await page.goto(URL, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SHOTS, `${vp.name}-1-intro.png`) });

    const intro = await page.evaluate(() => {
      const r = el => { const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1), right: +b.right.toFixed(1), bottom: +b.bottom.toFixed(1) }; };
      const q = s => document.querySelector(s);
      return {
        fonts: {
          ma: document.fonts.check('40px "Ma Shan Zheng"', '山河无恙'),
          noto: document.fonts.check('16px "Noto Serif SC"', '岁岁长安'),
          corm: document.fonts.check('40px "Cormorant Garamond"', '2027'),
        },
        fontStatus: [...document.fonts].map(f => f.family + ':' + f.status),
        enter: r(q('#enterBtn')), introTitle: r(q('.intro-title')), introSeal: r(q('.intro-seal')),
        stage: r(q('#stage')), sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight,
        iw: innerWidth, ih: innerHeight,
      };
    });
    console.log('intro', JSON.stringify(intro));
    check(intro.fonts.ma && intro.fonts.noto && intro.fonts.corm, 'fonts loaded');
    check(intro.sw <= intro.iw && intro.sh <= intro.ih, 'intro no scroll');
    check(intro.enter.w >= 44 && intro.enter.h >= 44, 'enter button touch target');

    await page.tap('#enterBtn');
    await page.waitForTimeout(650);
    await page.screenshot({ path: path.join(SHOTS, `${vp.name}-2-reveal.png`) });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(SHOTS, `${vp.name}-3-main.png`) });

    const main = await page.evaluate(() => {
      const r = el => { const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1), right: +b.right.toFixed(1), bottom: +b.bottom.toFixed(1) }; };
      const q = s => document.querySelector(s);
      const overlap = (a, b) => !(a.right <= b.x || b.right <= a.x || a.bottom <= b.y || b.bottom <= a.y);
      const topbar = r(q('.topbar')), hero = r(q('.hero')), bottom = r(q('.bottom'));
      const overline = r(q('.overline')), sun = r(q('.sun'));
      const wish = r(q('#wishBtn')), share = r(q('#shareBtn')), wishText = r(q('#wishText'));
      const lines = [...document.querySelectorAll('.couplet .line')].map(el => ({ text: el.textContent.trim(), ...r(el) }));
      const texts = [...document.querySelectorAll('.overline,.brand,.wish-label,.wish-text,.wish-hint,.share-btn,.seal-main')].filter(el => el.offsetParent !== null).map(el => ({ cls: el.className, text: el.textContent.trim().slice(0, 16), ...r(el), sw: el.scrollWidth, cw: el.clientWidth }));
      const overflow = texts.filter(t => t.x < -0.5 || t.right > innerWidth + 0.5 || t.sw > t.cw + 1);
      const outOfView = texts.filter(t => t.y < -0.5 || t.bottom > innerHeight + 0.5);
      return {
        stageState: q('#stage').dataset.state, introHidden: q('#intro').hidden,
        overline, sun, overlapOverlineSun: overlap(overline, sun),
        sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight,
        topbar, hero, bottom, wish, share, wishText, lines, texts, overflow, outOfView,
        overlapTopHero: overlap(topbar, hero), overlapHeroBottom: overlap(hero, bottom), overlapBottom: overlap(bottom, bottom),
        wishInsideBottom: wish.y >= bottom.y - 1 && wish.bottom <= bottom.bottom + 1,
        shareInsideBottom: share.y >= bottom.y - 1 && share.bottom <= bottom.bottom + 1,
        soundPressed: q('#soundBtn').getAttribute('aria-pressed'), soundHidden: q('#soundBtn').hidden,
        wishText: q('#wishText').textContent.trim(),
      };
    });
    console.log('main', JSON.stringify({ ...main, texts: undefined }));
    check(main.stageState === 'entered' && main.introHidden, 'entered state');
    check(main.sw <= main.iw && main.sh <= main.ih, 'main no scroll');
    check(!main.overlapTopHero, 'topbar/hero no overlap');
    check(!main.overlapOverlineSun, 'overline clear of sun');
    check(!main.overlapHeroBottom, 'hero/bottom no overlap');
    check(main.wishInsideBottom && main.shareInsideBottom, 'bottom controls inside bottom bar');
    check(main.overflow.length === 0, 'no text overflow: ' + JSON.stringify(main.overflow));
    check(main.outOfView.length === 0, 'all text in viewport: ' + JSON.stringify(main.outOfView));
    check(main.wish.w >= 44 && main.wish.h >= 44, 'wish touch target');
    check(main.share.w >= 44 && main.share.h >= 44, 'share touch target');
    check(!main.soundHidden && main.soundPressed === 'true', 'audio on after enter');
    for (const l of main.lines) console.log('line', l.text, JSON.stringify(l));

    // wish switch
    const wishBefore = main.wishText;
    await page.tap('#wishBtn');
    await page.waitForTimeout(700);
    const wishAfter = await page.locator('#wishText').textContent();
    await page.screenshot({ path: path.join(SHOTS, `${vp.name}-4-wish.png`) });
    console.log('wish', wishBefore, '->', wishAfter);
    check(wishBefore !== wishAfter, 'wish changes on tap');

    // share sheet
    await page.tap('#shareBtn');
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOTS, `${vp.name}-5-share.png`) });
    const sheet = await page.evaluate(() => {
      const q = s => document.querySelector(s);
      const r = el => { const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1), right: +b.right.toFixed(1), bottom: +b.bottom.toFixed(1) }; };
      return {
        hidden: q('#shareSheet').hidden, open: q('#shareSheet').classList.contains('open'),
        url: q('#shareUrlInput').value, copy: r(q('#copyBtn')), nativeVisible: !q('#nativeShareBtn').hidden,
        close: r(q('#sheetClose')), sheet: r(q('#shareSheet')),
        activeEl: document.activeElement.id,
      };
    });
    console.log('sheet', JSON.stringify(sheet));
    check(!sheet.hidden && sheet.open, 'sheet open');
    check(sheet.url === 'https://huanghenry093-cell.github.io/2027-xinchun/', 'share url correct');
    check(sheet.copy.h >= 40 && sheet.close.h >= 32, 'sheet buttons usable');

    await page.tap('#copyBtn');
    await page.waitForTimeout(500);
    const copy = await page.evaluate(() => ({ btn: document.querySelector('#copyBtn').textContent.trim(), toast: document.querySelector('#toast').textContent.trim(), toastShown: document.querySelector('#toast').classList.contains('show'), clip: navigator.clipboard ? 'api' : 'none' }));
    let clipText = null;
    try { clipText = await page.evaluate(() => navigator.clipboard.readText()); } catch (e) { clipText = 'ERR ' + e.message; }
    console.log('copy', JSON.stringify(copy), 'clipboard=', clipText);
    check(copy.toastShown, 'copy toast shown');

    await page.tap('#sheetClose');
    await page.waitForTimeout(500);
    const closed = await page.evaluate(() => ({ hidden: document.querySelector('#shareSheet').hidden, open: document.querySelector('#shareSheet').classList.contains('open') }));
    check(closed.hidden && !closed.open, 'sheet closes');

    // audio toggle
    await page.tap('#soundBtn');
    await page.waitForTimeout(200);
    const off = await page.getAttribute('#soundBtn', 'aria-pressed');
    await page.tap('#soundBtn');
    await page.waitForTimeout(200);
    const on = await page.getAttribute('#soundBtn', 'aria-pressed');
    console.log('audio toggle', off, '->', on);
    check(off === 'false' && on === 'true', 'audio toggles');

    console.log('console errors:', JSON.stringify(errors));
    check(errors.length === 0, 'no console errors');
    report[vp.name] = { intro, main, sheet, wishBefore, wishAfter, copy, clipText, errors };
    await context.close();
  }

  // reduced motion run
  {
    console.log('\n== reduced motion 390x844 ==');
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL, { waitUntil: 'load' });
    await page.tap('#enterBtn');
    await page.waitForTimeout(300);
    const st = await page.evaluate(() => ({ state: document.querySelector('#stage').dataset.state, introHidden: document.querySelector('#intro').hidden, sw: document.documentElement.scrollWidth, iw: innerWidth }));
    console.log(JSON.stringify(st), 'errors', JSON.stringify(errors));
    check(st.state === 'entered' && st.introHidden, 'reduced motion enters');
    check(errors.length === 0, 'reduced motion no errors');
    await page.screenshot({ path: path.join(SHOTS, '390x844-reduced-motion.png') });
    await context.close();
  }

  // landscape hint
  {
    const context = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto(URL, { waitUntil: 'load' });
    await page.waitForTimeout(400);
    const rot = await page.evaluate(() => { const el = document.querySelector('.rotate-hint'); const cs = getComputedStyle(el); return { display: cs.display, visible: el.offsetParent !== null || cs.position === 'fixed' && cs.display !== 'none' }; });
    console.log('\nlandscape hint', JSON.stringify(rot));
    check(rot.display !== 'none', 'landscape hint shown');
    await page.screenshot({ path: path.join(SHOTS, '844x390-landscape.png') });
    await context.close();
  }

  await browser.close();
  fs.writeFileSync(path.join(SHOTS, 'report.json'), JSON.stringify(report, null, 2));
  console.log('\nFAILED CHECKS:', failed);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
