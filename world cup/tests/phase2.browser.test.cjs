const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),output=path.join(root,'tmp/screenshots');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 try{
  for(const width of [1280,390]){
   const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(pathToFileURL(path.join(root,'index.html')).href);
   await page.evaluate(()=>{
    resetGame();Game.hasStarted=true;Game.selectedTeam='MEX';Game.selectedFormation='4-3-3';
    Game.lineup=generateAILineup(teamById('MEX'),'4-3-3');Game.draftSlots=cloneMatchValue(Game.lineup);Game.bench=generateAIBench(teamById('MEX'),Game.lineup);
    startTournament();showScreen('screen-tournament');
    currentRoundFixtures().forEach((d,i)=>Game.fixtureSeeds[fixtureId(d)]=1000+i);
    window.phase2Initial=cloneMatchValue(Game);
   });
   // Every flag loads offline, including ENG/SCO/CUR and FIFA/ISO differences.
   const flags=await page.evaluate(async()=>{
    const rows=await Promise.all(TEAMS_DATA.map(t=>new Promise(resolve=>{
     const img=new Image();img.onload=()=>resolve([t.id,img.naturalWidth>0]);img.onerror=()=>resolve([t.id,false]);img.src='assets/flags/'+t.id+'.svg';
    })));return rows;
   });assert(flags.every(([,loaded])=>loaded));assert.equal(flags.length,48);
   assert.equal(await page.locator('#queue-all').count(),1);assert.equal(await page.locator('#queue-others').count(),1);
   await page.locator('#quick-simulate-others').click();
   await page.waitForFunction(()=>Game.quickSimulation?.complete,{timeout:30000});
   assert.equal(await page.evaluate(()=>Game.matchHistory.length),23);
   assert.equal(await page.evaluate(()=>Game.matchHistory.some(m=>m.home==='MEX'||m.away==='MEX')),false);
   assert.equal(await page.locator('.quick-result-list button').count(),23);
   await page.screenshot({path:path.join(output,'phase2-quick-'+width+'.png'),fullPage:true,animations:'disabled'});
   const expected=await page.evaluate(()=>JSON.stringify(Game.matchHistory));
   await page.evaluate(()=>{
    const initial=window.phase2Initial;Object.assign(Game,cloneMatchValue(initial));
    const items=currentRoundFixtures().filter(d=>!isUserFixture(d));
    for(const d of items){const m=createFixtureMatch(d);runMatchToEnd(m);commitFinishedMatch(m);}
   });
   assert.equal(await page.evaluate(()=>JSON.stringify(Game.matchHistory)),expected,'fast mode uses the same seeds, engine and settlement');
   await page.evaluate(async()=>{
    Object.assign(Game,cloneMatchValue(window.phase2Initial));
    const own=currentRoundFixtures().find(isUserFixture),m=createFixtureMatch(own);runMatchToEnd(m);commitFinishedMatch(m);
    await quickSimulateRound();
   });
   assert.equal(await page.evaluate(()=>Game.matchHistory.length),24);
   assert.equal(await page.evaluate(()=>Game.groupRound),2);
   assert.equal(await page.evaluate(()=>Game.matchHistory.every(m=>m.round===1)),true,'finishing a round must not simulate the newly unlocked round');
   // A saved interrupted batch resumes without replaying the first three games.
   await page.evaluate(()=>{
    Object.assign(Game,cloneMatchValue(window.phase2Initial));
    const items=currentRoundFixtures().filter(d=>!isUserFixture(d));
    Game.quickSimulation={items,completed:[],complete:false};
    for(const d of items.slice(0,3)){const m=createFixtureMatch(d);runMatchToEnd(m);commitFinishedMatch(m);Game.quickSimulation.completed.push(m.id);}
    renderTournament();saveGame();
   });
   await page.reload();await page.locator('#continue-game').click();
   assert.equal(await page.evaluate(()=>Game.matchHistory.length),3);
   await page.locator('#quick-simulate-others').click();await page.waitForFunction(()=>Game.quickSimulation?.complete,null,{timeout:30000});
   assert.equal(await page.evaluate(()=>Game.matchHistory.length),23);
   assert.equal(await page.evaluate(()=>new Set(Game.matchHistory.map(m=>m.id)).size),23);
   assert.equal(await page.evaluate(()=>Game.groupRound),1);
   await page.locator('.quick-result-list button').first().click();assert.equal(await page.locator('#screen-match').isVisible(),true);
   await page.locator('#next-match').click();
   await page.locator('#match-MEX-RSA button').click();
   await page.evaluate(()=>{
    const m=Game.liveMatch,side=m.sides[m.userSide];resumeMatchState(m);for(let i=0;i<15;i++)stepMatchState(m);pauseMatchState(m);
    side.fitness[side.lineup[5].id].stamina=0;renderMatchView();saveGame();
    window.savedFitness=cloneMatchValue(side.fitness);
   });
   await page.locator('#match-formation').selectOption('5-4-1');await page.locator('#apply-match-formation').click();
   const before=await page.evaluate(()=>({rng:Game.liveMatch.rngState,fitness:Game.liveMatch.sides.home.fitness,formation:Game.liveMatch.sides.home.formationId}));
   await page.reload();await page.locator('#continue-game').click();
   assert.deepEqual(await page.evaluate(()=>({rng:Game.liveMatch.rngState,fitness:Game.liveMatch.sides.home.fitness,formation:Game.liveMatch.sides.home.formationId})),before);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(overflow,false);
   await page.screenshot({path:path.join(output,'phase2-match-'+width+'.png'),fullPage:true,animations:'disabled'});
   // Attribute disclosure remains separate from the choose-player button.
   await page.evaluate(()=>{Game.liveMatch=null;showScreen('screen-draft');startDraft({preserve:true});});
   const detail=page.locator('#player-grid .player-attributes').first();await detail.locator('summary').click();
   assert.equal(await detail.locator('strong').count(),6);assert.match(await detail.innerText(),/速度.*射门.*传球.*盘带.*防守.*耐力/s);
   await page.screenshot({path:path.join(output,'phase2-attributes-'+width+'.png'),fullPage:true,animations:'disabled'});
   assert.deepEqual(errors,[]);console.log('PASS: '+width+'px 48 offline flags, quick/step equivalence, interrupted batch resume, user fixture protection, fatigue/formation restore and six-attribute disclosure');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
