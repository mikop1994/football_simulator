const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const viewport of [{width:1280,height:1000},{width:390,height:844}]){
      const context=await browser.newContext({viewport}),page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(pathToFileURL(path.join(root,'index.html')).href);
      await page.locator('#start-game').click();await page.locator('[data-group="E"]').click();
      await page.locator('[data-team-id="GER"]').click();await page.locator('#confirm-team').click();
      await page.locator('[data-formation-id="4-3-3"]').click();await page.locator('#confirm-formation').click();
      assert.equal(await page.locator('#position-rules').getAttribute('open'),null);
      assert.equal(await page.locator('.slot-empty-text').count(),0);
      await page.locator('#slot-grid .slot-card').nth(1).click();
      for(const role of ['后卫','中场']){
        await page.getByRole('button',{name:new RegExp('^'+role+' ')}).click();
        assert(await page.locator('[data-player-id="GER_06"]').isVisible(),'Kimmich belongs in both role categories');
        const displayed=await page.locator('.player-card').count();
        const expected=await page.evaluate(r=>allTeamPlayers.filter(p=>canPlayRole(p,r)).length,role==='后卫'?'DEF':'MID');
        assert.equal(displayed,expected);
      }
      await page.getByRole('button',{name:/^适配 /}).click();
      const card=page.locator('[data-player-id="GER_06"]');
      assert(await card.isVisible());assert.match(await card.locator('.pc-positions').innerText(),/RB/);
      assert.equal(await card.locator('.pc-fit').innerText(),'');
      assert(!(await page.locator('#screen-draft').innerText()).includes('100%'),'default cards and headings avoid repeated rules');
      await page.screenshot({path:path.join(root,`tmp/screenshots/concise-draft-${viewport.width}.png`),fullPage:true,animations:'disabled'});
      await card.click();
      assert.equal(await page.evaluate(()=>Game.draftSlots[1].id),'GER_06');
      assert.equal(await page.evaluate(()=>Game.draftSlots[1].adaptation),1);
      assert.equal(await page.locator('#slot-grid .slot-card').nth(1).locator('.fit-warning').count(),0);
      await page.locator('#position-rules summary').click();
      for(const percentage of ['100%','90%','70%','40%'])assert((await page.locator('#position-rules').innerText()).includes(percentage));
      await page.locator('#position-rules summary').click();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      assert.deepEqual(errors,[]);
      console.log(`PASS: ${viewport.width}px: Kimmich appears in DEF/MID/RB-fit at 100%; compact cards and one expandable rule panel`);
      await context.close();
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
