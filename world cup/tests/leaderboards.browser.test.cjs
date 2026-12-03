const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
  const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_BINARY?{executablePath:process.env.CHROMIUM_BINARY}:{channel:'chrome'})});
  try {
    for(const width of [390,1280]){
      const context=await browser.newContext({viewport:{width,height:900}});
      const page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(pathToFileURL(path.resolve(__dirname,'..','index.html')).href);
      const aiName=await page.evaluate(()=>{
        resetGame();Game.hasStarted=true;Game.selectedTeam='MEX';Game.selectedFormation='4-3-3';
        Game.lineup=generateAILineup(teamById('MEX'),'4-3-3');Game.draftSlots=cloneMatchValue(Game.lineup);
        Game.bench=generateAIBench(teamById('MEX'),Game.lineup); startTournament();
        const ai=createFixtureMatch(groupDescriptor(GROUP_MATCHES.find(r=>r.home!=='MEX'&&r.away!=='MEX')));
        runMatchToEnd(ai);commitFinishedMatch(ai);
        const own=groupDescriptor(GROUP_MATCHES.find(r=>r.home==='MEX'));
        openFixture(own);return teamById(ai.home).name;
      });
      const board=page.locator('#match-leaderboards .player-board');
      assert.equal(await board.count(),0);
      await page.evaluate(()=>{runMatchToEnd(Game.liveMatch);commitFinishedMatch(Game.liveMatch);renderMatchView();});
      assert.equal(await board.count(),1);
      assert.equal(await board.locator('[data-board-scope]').inputValue(),'match');
      const metric=board.locator('[data-board-metric]');
      assert.equal(await metric.locator('option').count(),5);
      for(const key of ['goals','assists','reds','yellows','rating']) {
        await metric.selectOption(key);
        assert.match(await board.locator('[data-board-content]').innerText(),/已统计 1 场/);
      }
      assert(await board.locator('tbody tr').count()>=11);
      await board.locator('[data-board-scope]').selectOption('world');
      assert((await board.locator('tbody tr').count())>=44);
      assert((await board.locator('tbody').innerText()).includes(aiName));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      await page.reload();await page.locator('#continue-game').click();
      assert.equal(await board.count(),1);
      await page.evaluate(()=>showFinalResult(false));
      assert.equal(await page.locator('#result-container .player-board [data-board-scope]').inputValue(),'team');
      await page.locator('#result-container button').filter({hasText:'返回赛程'}).click();
      const tournament=page.locator('#tournament-container .player-board');
      await tournament.locator('summary').click();
      await tournament.locator('[data-board-metric]').selectOption('rating');
      assert.equal(await tournament.locator('[data-board-scope]').inputValue(),'world');
      assert((await tournament.locator('tbody').innerText()).includes(aiName));
      assert.deepEqual(errors,[]);
      await context.close();
      console.log(`PASS: ${width}px match view, all scopes and metrics, AI players, reload and tournament recap`);
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
