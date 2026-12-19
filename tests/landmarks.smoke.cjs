/*
  Optional developer check (not a site dependency): install Playwright + Chromium,
  then run: node tests/landmarks.smoke.cjs
  Set BASE_URL to test a running site instead of the extracted local index.html.
*/
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const url = process.env.BASE_URL || pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const names = {russia:'Московский Кремль',china:'Зал молитв об урожае',kazakhstan:'Монумент «Байтерек»',uae:'Бурдж-Халифа',serbia:'Храм Святого Саввы'};
const assertVisible = async loc => {await loc.waitFor({state:'visible'});};
const open = (page,id) => page.locator('.country-card[data-country="'+id+'"]').click();
const close = page => page.locator('#country .close').click();
// Read the actual rendered model, not the surrounding focus ring or fractional page scroll.
const probe = page => page.addInitScript(() => {
  const proto = WebGLRenderingContext.prototype, nativeDraw = proto.drawArrays;
  proto.drawArrays = function(...args) {
    nativeDraw.apply(this,args);
    if(this.canvas.id !== 'landmark-canvas')return;
    const w=this.drawingBufferWidth,h=this.drawingBufferHeight,data=new Uint8Array(w*h*4);
    this.readPixels(0,0,w,h,this.RGBA,this.UNSIGNED_BYTE,data);
    let hash=2166136261;
    for(let i=0;i<data.length;i++)hash=Math.imul(hash^data[i],16777619);
    window.__landmarkFrame=hash>>>0;
  };
});
const screenshot = page => page.evaluate(() => window.__landmarkFrame);
const nextFrame = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
(async () => {
  const b = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,
    args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  let failures = [];
  try {
    const page = await b.newPage({viewport:{width:1180,height:900},reducedMotion:'reduce'});
    const landmarkRequests=[];
    page.on('request',req=>{if(/landmarks\/(viewer\.js|\w+\.webp)/.test(req.url()))landmarkRequests.push(req.url());});
    page.on('pageerror',err=>failures.push(err.message));
    await probe(page);await page.goto(url);
    assert.deepEqual(landmarkRequests,[],'no landmark code/images requested on the home page');
    for(const [id,title] of Object.entries(names)) {
      await open(page,id);await assertVisible(page.locator('#landmark-canvas'));
      assert.equal(await page.locator('#landmark-title').innerText(),title);
      const original=await screenshot(page);
      await page.locator('#landmark-right').click();await nextFrame(page);
      assert.notDeepEqual(await screenshot(page),original,id+' angle changes');
      await page.locator('#landmark-reset').click();await nextFrame(page);
      const reset=await screenshot(page);assert.deepEqual(reset,original,id+' home pose restored');
      await close(page); console.log('Checked '+id);
    }
    await open(page,'russia');const canvas=page.locator('#landmark-canvas');await assertVisible(canvas);
    await canvas.focus();await page.keyboard.press('Home');await nextFrame(page);const start=await screenshot(page);await page.keyboard.press('ArrowLeft');await nextFrame(page);
    assert.notDeepEqual(await screenshot(page),start,'keyboard rotates scene');await page.keyboard.press('Home');await nextFrame(page);
    assert.deepEqual(await screenshot(page),start,'keyboard resets scene');
    const box=await canvas.boundingBox();await page.mouse.move(box.x+box.width*.3,box.y+box.height*.55);await page.mouse.down();
    await page.mouse.move(box.x+box.width*.7,box.y+box.height*.51,{steps:5});await page.mouse.up();await nextFrame(page);
    assert.notDeepEqual(await screenshot(page),start,'mouse drag changes scene');
    await page.locator('#show-country-universities').click();
    assert.equal(await page.locator('#country').evaluate(el=>el.open),false);
    assert.equal(await page.locator('#finder select[name="country"], #finder-form select[name="country"], select[name="country"]').first().inputValue(),'russia');

    const mobile=await b.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
    mobile.on('pageerror',err=>failures.push(err.message));
    await probe(mobile);await mobile.goto(url);await open(mobile,'kazakhstan');await assertVisible(mobile.locator('#landmark-canvas'));
    assert.equal(await mobile.locator('#landmark').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
    assert.equal(await mobile.locator('#landmark-canvas').evaluate(el=>getComputedStyle(el).touchAction),'pan-y');
    const shot=await screenshot(mobile),c=await mobile.locator('#landmark-canvas').boundingBox();
    const cdp=await mobile.context().newCDPSession(mobile),tx=c.x+c.width*.3,ty=c.y+c.height*.46;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:tx,y:ty}]});
    for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:tx+13*i,y:ty}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await nextFrame(mobile);
    assert.notDeepEqual(await screenshot(mobile),shot,'phone swipe rotates model');
    await close(mobile);

    const fallback=await b.newPage({viewport:{width:320,height:680}});
    await fallback.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k.startsWith('webgl')?null:original.call(this,k,...args);};});
    await fallback.goto(url);
    for(const id of Object.keys(names)) {
      await open(fallback,id);await assertVisible(fallback.locator('#landmark-poster'));
      await fallback.waitForFunction(()=>document.querySelector('#landmark-poster').naturalWidth>0);
      assert.equal(await fallback.locator('#landmark-controls').isHidden(),true);
      assert.equal(await fallback.locator('#landmark-mode').innerText(),'Миниатюра');
      assert.equal(await fallback.locator('#country').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
      await close(fallback);
    }
    assert.deepEqual(failures,[]);
    console.log('PASS: all five landmark dialogs; lazy homepage; rotate/reset/keyboard/mouse; finder handoff; mobile touch; five offline posters and 320px layout');
  } finally {await b.close();}
})().catch(err=>{console.error(err.message);process.exitCode=1;});
