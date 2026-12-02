const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');
async function setup(page){await page.evaluate(()=>{
 resetGame();Game.hasStarted=true;Game.selectedTeam='MEX';Game.selectedFormation='4-3-3';
 Game.lineup=generateAILineup(teamById('MEX'),'4-3-3');Game.draftSlots=cloneMatchValue(Game.lineup);Game.bench=generateAIBench(teamById('MEX'),Game.lineup);
 startTournament();showScreen('screen-tournament');
});}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  for(const width of [1280,390]){
   const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.join(root,'index.html')).href);await setup(page);
   await page.locator('#match-MEX-RSA button').click();
   await page.evaluate(()=>{const m=Game.liveMatch;m.rngState=42;resumeMatchState(m);for(let i=0;i<20;i++)stepMatchState(m);pauseMatchState(m);renderMatchView();saveGame();});
   assert.equal(await page.locator('.legacy-substitution,#confirm-substitution,#sub-out').count(),0);
   assert.equal(await page.evaluate(()=>typeof confirmLiveSubstitution),'undefined');
   assert.equal(await page.locator('#apply-match-formation').count(),1);
   assert.equal(await page.locator('.manager-panel button').filter({hasText:/继续|开球/}).count(),0);
   const actual=await page.evaluate(()=>JSON.stringify(Game.liveMatch));
   const ids=await page.evaluate(()=>Game.liveMatch.sides.home.lineup.map(p=>p?.id||null));
   await page.locator('#match-formation').selectOption('3-4-3');
   await page.locator('[data-pitch-slot="1"]').click();await page.locator('[data-pitch-slot="9"]').click();
   assert.equal(await page.evaluate(()=>Game.formationDraft.playerIds[9]),ids[1]);
   await page.locator('.position-list > summary').click();
   const incoming=await page.evaluate(()=>Game.liveMatch.sides.home.bench.find(p=>canPlayRole(p,'FWD')).id);
   await page.locator('[data-match-position="9"]').selectOption(incoming);
   assert.equal(await page.evaluate(()=>JSON.stringify(Game.liveMatch)),actual,'both interfaces must leave the actual lineup untouched until confirmation');
   const planned=await page.evaluate(()=>cloneMatchValue(Game.formationDraft));
   await page.locator('[data-tactic="defense"]').click();
   assert.deepEqual(await page.evaluate(()=>Game.formationDraft.playerIds),planned.playerIds);
   assert.deepEqual(await page.evaluate(()=>Game.formationDraft.replacements),planned.replacements);
   assert.match(await page.locator('#toggle-match').innerText(),/确认并继续/);
   await page.reload();await page.locator('#continue-game').click();
   assert.deepEqual(await page.evaluate(()=>Game.formationDraft.playerIds),planned.playerIds);
   const frozen=await page.evaluate(()=>({minute:Game.liveMatch.minute,rng:Game.liveMatch.rngState,fitness:Game.liveMatch.sides.home.fitness}));
   await page.locator('#apply-match-formation').click();
   assert.equal(await page.evaluate(()=>Game.liveMatch.sides.home.usedSubs),1);
   assert.deepEqual(await page.evaluate(()=>Game.liveMatch.sides.home.lineup.map(p=>p?.id||null)),planned.playerIds);
   assert.deepEqual(await page.evaluate(()=>({minute:Game.liveMatch.minute,rng:Game.liveMatch.rngState,fitness:Game.liveMatch.sides.home.fitness})),frozen);
   assert.equal(await page.evaluate(()=>Game.liveMatch.status),'paused');
   assert(await page.locator('#apply-match-formation').isDisabled());
   assert.match(await page.locator('#toggle-match').innerText(),/继续比赛/);
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.screenshot({path:path.join(root,`tmp/screenshots/unified-panel-${width}.png`),fullPage:true,animations:'disabled'});
   console.log('PASS: '+width+'px single apply action, removed legacy mutation path, mixed pitch/list drafts, tactic change, refresh and atomic confirmation');

   await setup(page);await page.locator('#quick-simulate-others').click();
   await page.waitForFunction(()=>Game.quickSimulation?.complete,null,{timeout:30000});
   assert.equal(await page.locator('#quick-results').getAttribute('open'),'');
   assert.equal(await page.locator('.quick-result-list button').count(),23);
   const history=await page.evaluate(()=>Game.matchHistory.map(m=>m.id));
   await page.evaluate(()=>{const d=currentRoundFixtures().find(isUserFixture),m=createFixtureMatch(d);runMatchToEnd(m);commitFinishedMatch(m);renderTournament();});
   await page.getByRole('button',{name:'小组第2轮',exact:true}).click();
   assert.equal(await page.locator('#quick-results').getAttribute('open'),null);
   assert.match(await page.locator('#quick-results summary').innerText(),/小组第1轮/);
   assert.equal(await page.locator('.quick-result-list').isVisible(),false);
   await page.reload();await page.locator('#continue-game').click();
   assert.equal(await page.locator('#quick-results').getAttribute('open'),null);
   await page.locator('#quick-results > summary').click();
   assert.equal(await page.locator('.quick-result-list').isVisible(),true);
   assert.equal(await page.locator('.quick-result-list button').count(),23);
   await page.locator('.quick-result-list button').first().click();await page.locator('#next-match').click();
   assert.equal(await page.locator('#quick-results').getAttribute('open'),'','manual expansion persists within the same viewed round');
   await page.getByRole('button',{name:'小组第1轮',exact:true}).click();
   assert.equal(await page.locator('#quick-results').getAttribute('open'),null,'switching back also defaults to collapsed');
   const retained=await page.evaluate(()=>Game.matchHistory.map(m=>m.id));assert(history.every(id=>retained.includes(id)));
   await page.evaluate(()=>{
    for(let round=2;round<=3;round++)for(const d of GROUP_MATCHES.filter(d=>d.round===round).map(groupDescriptor)){
     const m=createFixtureMatch(d);runMatchToEnd(m);commitFinishedMatch(m);
    }
    Game.viewedGroupRound=3;renderTournament();saveGame();
   });
   await page.locator('#btn-proceed-knockout').click();
   assert.equal(await page.locator('#quick-results').getAttribute('open'),null);
   assert.equal(await page.evaluate(()=>Game.matchHistory.length),72);
   // Old completed-batch saves have no folding metadata; they still collapse
   // when opened in a different round or the knockout stage.
   await page.evaluate(()=>{delete Game.quickSimulation.resultsView;delete Game.quickSimulation.resultsOpen;renderTournament();saveGame();});
   assert.equal(await page.locator('#quick-results').getAttribute('open'),null);
   await page.reload();await page.locator('#continue-game').click();assert.equal(await page.locator('#quick-results').getAttribute('open'),null);
   await page.evaluate(()=>{Game.formationDraft={stale:true};startTournament();});
   assert.equal(await page.evaluate(()=>Game.quickSimulation),null);
   assert.equal(await page.evaluate(()=>Game.formationDraft),null);
   assert.equal(await page.evaluate(()=>Game.matchHistory.length),0);
   assert.equal(await page.locator('#quick-results').count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS: '+width+'px current-round results open, cross-round/back/knockout results collapsed, manual replay retained, reload/old-save folding and tournament restart reset');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
