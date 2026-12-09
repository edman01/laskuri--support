const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH });
  try {
    await fs.mkdir('page-previews', { recursive: true });
    for (const [width, height] of [[320, 740], [390, 844], [768, 1024], [1440, 900]]) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('response', r => { if (r.url().startsWith(process.env.SITE) && r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
      const response = await page.goto(process.env.SITE + '?build=c55ce3d');
      assert.equal(response.status(), 200);
      await page.getByRole('heading', { name: 'One tap. One more.' }).waitFor();
      await page.locator('.hero-devices img').evaluateAll(imgs => Promise.all(imgs.map(i => i.decode())));
      const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
      assert.ok(await fits(), 'Page exceeds viewport at ' + width);
      const phone = await page.locator('.phone-frame').boundingBox();
      const watch = await page.locator('.watch-frame').boundingBox();
      const hero = await page.locator('.hero').boundingBox();
      for (const box of [phone, watch]) {
        assert.ok(box.x >= 0 && box.x + box.width <= width + 1 && box.y + box.height <= hero.y + hero.height + 1,
          'Hero screenshot clipped at ' + width);
      }
      if (width === 390 || width === 1440) {
        await page.screenshot({path: 'page-previews/home-' + width + '.png', fullPage:true});
      }
      for (const [id, label] of [['iphone','iPhone'],['ipad','iPad'],['watch','Apple Watch']]) {
        const tab = page.getByRole('tab', {name: label, exact: true});
        await tab.click();
        const panel = page.getByRole('tabpanel', {name: label, exact: true});
        assert.ok(await panel.isVisible());
        await panel.locator('img').evaluateAll(imgs => Promise.all(imgs.map(i => i.decode())));
        assert.ok(await fits());
        await panel.locator('.screen-link').first().click();
        const dialog = page.getByRole('dialog');
        assert.ok(await dialog.isVisible());
        await dialog.locator('img').evaluate(i => i.decode());
        await page.keyboard.press('Escape');
        assert.ok(!await dialog.isVisible());
      }
      await page.getByRole('tab', {name:'Apple Watch', exact:true}).focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.getByRole('tab', {name:'iPhone', exact:true}).getAttribute('aria-selected'), 'true');
      for (const [path, title] of [['support.html','Countix support'],['privacy.html','Countix privacy policy']]) {
        const response = await page.goto(new URL(path, process.env.SITE).href);
        assert.equal(response.status(),200);
        await page.getByRole('heading',{name:title,exact:true}).waitFor();
        assert.ok(await fits());
      }
      assert.equal(errors.length,0,errors.join('\n'));
      await page.close();
      console.log(width + ' x ' + height + ': full screenshots, device tabs, keyboard, dialog, support and privacy passed.');
    }
    const links = await browser.newPage();
    await links.goto(process.env.SITE);
    const store = await links.locator('.store-badge').getAttribute('href');
    const listing = await links.request.get(store, { timeout: 30000 });
    assert.equal(listing.status(), 200, 'App Store listing returned ' + listing.status());
    assert.match(await listing.text(), /Countix/i);
    console.log('The App Store badge resolves to the Countix product page. HTTP ' + listing.status() + ' at ' + listing.url());
    const share = await links.locator('meta[property="og:image"]').getAttribute('content');
    const social = await links.request.get(share);
    assert.equal(social.status(), 200);
    assert.match(social.headers()['content-type'], /image\/jpeg/);
    console.log('Social preview is a public JPEG at ' + share);
    await links.close();
    const fallback = await browser.newPage({javaScriptEnabled:false, viewport:{width:390,height:844}});
    await fallback.goto(process.env.SITE);
    for (const id of ['iphone','ipad','watch']) assert.ok(await fallback.locator('#' + id).isVisible());
    assert.ok(!(await fallback.locator('.device-tabs').isVisible()));
    await fallback.close();
    console.log('All three device sections remain visible without JavaScript.');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
