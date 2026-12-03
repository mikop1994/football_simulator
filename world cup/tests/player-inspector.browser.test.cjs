const assert=require('node:assert/strict');
const path=require('node:path'), {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');

(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
  try{
    for(const width of [320,390,1280]){
      const ctx=await browser.newContext({viewport:{width,height:860},hasTouch:width<500});
      const page=await ctx.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
      await page.evaluate(()=>{
        resetGame();Game.hasStarted=true;Game.selectedTeam='FRA';Game.selectedFormation='4-3-3';
        showScreen('screen-draft');startDraft();onFilterClick('ALL');
      });
      const draft=page.locator('#player-grid'), dialog=page.locator('#player-inspector');
      const detail=draft.locator('.player-attributes').first();
      await detail.locator('summary').click();
      assert.equal(await detail.locator('strong').count(),6);
      assert.match(await detail.innerText(),/耐力/);
      assert.equal(await page.evaluate(()=>Game.draftSlots.filter(Boolean).length),0,'inspecting does not select the player');
      await page.locator('#pool-sort').selectOption('physical');
      const rates=await page.locator('#player-grid .player-attributes div span:last-child strong').allTextContents();
      assert.deepEqual(rates.map(Number),rates.map(Number).sort((a,b)=>b-a));
      await page.locator('#recommend-lineup').click();
      await page.locator('.slot-inspect').first().click();
      assert(await dialog.isVisible());
      assert.equal(await dialog.locator('tbody tr').count(),6);
      assert.match(await dialog.innerText(),/基础值.*有效值/s);
      await page.keyboard.press('Escape');
      assert(!(await dialog.isVisible()));
      await page.evaluate(()=>{
        startTournament();
        Game.liveMatch=createFixtureMatch(currentRoundFixtures().find(isUserFixture));
        const match=Game.liveMatch,side=match.sides[match.userSide];
        resumeMatchState(match);
        const keeper=side.lineup[0];side.fitness[keeper.id].stamina=67;
        // Emulate a loaded in-progress save with old PHY-backed data.
        Game.playerDataVersion=2;
        side.squad.find(p=>p.id===keeper.id).physical=99;
        side.lineup[0].baseAttributes.physical=99;
        const saved=JSON.parse(JSON.stringify(Game));
        migratePlayerData(saved);
        const current=saved.liveMatch.sides[match.userSide];
        if(current.lineup[0].physical!==teamById('FRA').players.find(p=>p.id===keeper.id).physical || current.fitness[keeper.id].stamina!==67)throw Error('FC26 stamina save migration changed remaining fitness or preserved old data');
        showScreen('screen-match');renderMatchView();
      });
      await page.locator('#inspect-match-players').click();
      assert(await dialog.isVisible());
      assert.match(await dialog.innerText(),/剩余体力\s*67%/);
      assert.match(await dialog.innerText(),/按当前位置和剩余体力计算/);
      const keeperStamina=await dialog.locator('tbody tr').last().locator('td').allTextContents();
      assert.equal(keeperStamina[0],keeperStamina[1],'live fatigue must not lower endurance rating');
      const benchId=await page.evaluate(()=>Game.liveMatch.sides[Game.liveMatch.userSide].bench[0].id);
      await dialog.locator('#inspector-picker').selectOption(benchId);
      assert.match(await dialog.innerText(),/替补/);
      assert.equal(await dialog.locator('tbody tr').last().locator('td').count(),1);
      const overflow=await page.evaluate(()=>({
        innerWidth, scrollWidth:document.documentElement.scrollWidth,
        out:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(e=>[e.id,e.className,e.getBoundingClientRect().right])
      }));
      const bounds=await dialog.boundingBox();
      assert(bounds.x>=0 && bounds.x+bounds.width<=width && overflow.scrollWidth<=width, JSON.stringify({overflow,bounds}));
      await dialog.getByRole('button',{name:'关闭球员能力'}).click();
      assert(!(await dialog.isVisible()));
      assert.deepEqual(errors,[]);
      console.log('PASS '+width+'px: draft disclosure/ability sort, picked player, live/bench details and save migration');
      await ctx.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
