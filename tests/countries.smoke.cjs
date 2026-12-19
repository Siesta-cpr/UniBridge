/*
  Optional developer test: npm install --no-save playwright && npx playwright install chromium
  node tests/countries.smoke.cjs  (or set BASE_URL and/or CHROMIUM_PATH)
*/
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const url = process.env.BASE_URL || pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const names = {russia:'Россия', china:'Китай', kazakhstan:'Казахстан', uae:'ОАЭ', serbia:'Сербия'};
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined, args:['--no-sandbox']});
  try {
    for (const width of [1440,390,320]) {
      const page = await browser.newPage({viewport:{width,height:900}, deviceScaleFactor:width === 1440 ? 1 : 2, reducedMotion:'reduce'});
      const failures = [];
      page.on('pageerror', err => failures.push(err.message));
      page.on('requestfailed', req => failures.push(req.url()+' '+req.failure()?.errorText));
      await page.goto(url);
      assert.equal(await page.locator('#featured .country-card').count(),5);
      assert.equal(await page.locator('#country-photo-credits li').count(),5);
      for (const [id,name] of Object.entries(names)) {
        const card = page.locator('#featured .country-card[data-country="'+id+'"]');
        await card.scrollIntoViewIfNeeded();
        await card.locator('img').evaluate(img=>img.decode());
        await card.click();
        await page.locator('#country-photo').evaluate(img=>img.decode());
        assert.equal(await page.locator('#country-title').innerText(), name);
        const info = await page.locator('#country-photo').evaluate(img => ({
          natural:img.naturalWidth, displayed:img.clientWidth, alt:img.alt,
          overflow:img.closest('dialog').scrollWidth - img.closest('dialog').clientWidth
        }));
        assert.ok(info.natural >= 1600 && info.natural >= info.displayed,'scalable photo for '+id);
        assert.ok(info.alt && info.overflow <= 1);
        assert.match(await page.locator('#country-stats').innerText(),/7 вузов · [0-9]+ программ/);
        assert.equal(await page.locator('#country canvas').count(),0);
        await page.locator('#country .close').click();
      }
      await page.locator('#countries [data-open="catalog"]').click();
      await page.locator('#country-search').fill('Москва');
      assert.equal(await page.locator('#catalog-results .country-card').count(),1);
      await page.locator('#catalog-results .country-card').click();
      await page.locator('#save-country').click();
      assert.equal(await page.locator('#save-status').innerText(),'Направление сохранено.');
      await page.locator('#show-country-universities').click();
      assert.equal(await page.locator('#finder select[name="country"]').inputValue(),'russia');
      assert.equal(await page.locator('#university-results .campus-postcard').count(),7);
      await page.locator('#university-results .postcard-open').first().click();
      await page.locator('#university-photo').evaluate(img=>img.decode());
      await page.locator('#university-programs button').first().click();
      assert.ok(await page.locator('#program-title').innerText());
      await page.keyboard.press('Escape');
      if(await page.locator('#university').evaluate(dialog=>dialog.open)) await page.locator('#university .close').click();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
      assert.deepEqual(failures,[]);
      console.log(width+'px: all five destinations, photo sizes, search, saves, 7 universities and program tiles passed');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
