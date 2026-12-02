const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),output=path.join(root,'tmp','screenshots');
fs.mkdirSync(output,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const viewport of [{width:1280,height:1000},{width:390,height:844}]){
      const context=await browser.newContext({viewport}),page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(pathToFileURL(path.join(root,'index.html')).href);
      await page.locator('#start-game').click();await page.locator('[data-team-id="MEX"]').click();
      await page.locator('#confirm-team').click();
      assert.equal(await page.locator('.formation-card').count(),10);
      for(const id of ['4-3-1-2','4-3-2-1','5-4-1']){
        await page.locator(`[data-formation-id="${id}"]`).click();await page.locator('#confirm-formation').click();
        await page.locator('#recommend-lineup').click();
        assert.equal(await page.evaluate(()=>new Set(Game.lineup.map(p=>p.id)).size),11);
        await page.locator('#draft-complete button').click();
        assert.equal(await page.locator('.lineup-dot').count(),11);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
        assert(await page.evaluate(()=>{
          const pitch=document.getElementById('lineup-pitch').getBoundingClientRect();
          return [...document.querySelectorAll('.lineup-dot .fit-warning')].every(n=>{
            const r=n.getBoundingClientRect();return r.left>=pitch.left&&r.right<=pitch.right;
          });
        }),'adaptation labels stay inside the pitch');
        const rings=await page.locator('.lineup-dot .dot-ring').evaluateAll(nodes=>nodes.map(n=>{
          const r=n.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom};
        }));
        for(let i=0;i<rings.length;i++)for(let j=i+1;j<rings.length;j++){
          const a=rings[i],b=rings[j];assert(!(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top),'player markers overlap');
        }
        await page.screenshot({path:path.join(output,`formation-${id}-${viewport.width}.png`),fullPage:true,animations:'disabled'});
        await page.locator('#edit-lineup').click();await page.getByRole('button',{name:'更换阵型',exact:true}).click();
      }
      await page.locator('[data-formation-id="4-2-3-1"]').click();await page.locator('#confirm-formation').click();
      for(const [index,code] of [[7,'RW'],[9,'LW']]){
        await page.locator('#slot-grid .slot-card').nth(index).click();
        const id=await page.evaluate(code=>allTeamPlayers.find(p=>p.positions.includes(code)&&!assignedPlayerIds.has(p.id)).id,code);
        assert(await page.locator(`[data-player-id="${id}"]`).isVisible());
        await page.locator(`[data-player-id="${id}"]`).click();
        assert.equal(await page.evaluate(i=>Game.draftSlots[i].adaptation,index),1);
        assert.equal(await page.locator('#slot-grid .slot-card').nth(index).locator('.fit-warning').count(),0,'natural positions need no repeated 100% badge');
      }
      for(const [index,factor] of [[0,.4],[1,.9],[5,.7]]){
        await page.locator('#slot-grid .slot-card').nth(index).click();
        await page.getByRole('button',{name:/^全部 /}).click();
        const id=await page.evaluate(({index,factor})=>allTeamPlayers.find(p=>!assignedPlayerIds.has(p.id)&&positionFactor(p,currentFormation.positions[index])===factor).id,{index,factor});
        await page.locator(`[data-player-id="${id}"]`).click();
        assert.equal(await page.evaluate(i=>Game.draftSlots[i].adaptation,index),factor);
        assert.match(await page.locator('#slot-grid .slot-card').nth(index).innerText(),new RegExp(Math.round(factor*100)+'%'));
      }
      await page.locator('#recommend-lineup').click();
      const saved=await page.evaluate(()=>{
        const d=groupDescriptor(GROUP_MATCHES.find(m=>m.home==='MEX'&&m.away==='RSA'));
        Game.liveMatch=createFixtureMatch(d);Game.liveMatch.minute=23;Game.liveMatch.status='paused';
        const side=Game.liveMatch.sides.home;
        side.slotCodes[7]='CAM';side.slotCodes[9]='CAM';
        for(const i of [7,9]){
          side.lineup[i].adaptation=.6;side.lineup[i].slotPosition='CAM';
          for(const key of ABILITY_ATTRIBUTES)side.lineup[i][key]=side.lineup[i].baseAttributes[key]*.6;
        }
        delete Game.positionRulesVersion;Game.resumeScreen='screen-match';saveGame();
        return {rng:Game.liveMatch.rngState,score:Game.liveMatch.score};
      });
      await page.reload();await page.locator('#continue-game').click();
      assert.equal(await page.evaluate(()=>Game.liveMatch.status),'paused');
      assert.equal(await page.evaluate(()=>Game.liveMatch.minute),23);
      assert.equal(await page.evaluate(()=>Game.liveMatch.rngState),saved.rng);
      assert.deepEqual(await page.evaluate(()=>Game.liveMatch.score),saved.score);
      assert.deepEqual(await page.evaluate(()=>[Game.liveMatch.sides.home.slotCodes[7],Game.liveMatch.sides.home.slotCodes[9]]),['RM','LM']);
      assert(await page.evaluate(()=>Game.liveMatch.sides.home.lineup.every(p=>p.rating===p.baseAttributes.rating*positionFactor(p,p.slotPosition))));
      assert.deepEqual(errors,[]);
      console.log(`PASS: ${viewport.width}px: new formations, unclipped markers, wide wingers at 100%, 90/70/40% UI and legacy save migration`);
      await context.close();
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
