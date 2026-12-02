const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  for(const width of [1280,390]){
   const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.join(root,'index.html')).href);
   await page.evaluate(()=>{
    resetGame();Game.hasStarted=true;Game.selectedTeam='MEX';Game.selectedFormation='4-3-3';
    Game.lineup=generateAILineup(teamById('MEX'),'4-3-3');Game.draftSlots=cloneMatchValue(Game.lineup);Game.bench=generateAIBench(teamById('MEX'),Game.lineup);
    startTournament();openFixture(groupDescriptor(GROUP_MATCHES[0]));
    const m=Game.liveMatch;m.rngState=42;resumeMatchState(m);
    while(m.minute<60){if(m.status!=='playing')resumeMatchState(m);stepMatchState(m);}
    pauseMatchState(m);renderMatchView();saveGame();
   });
   const actual=await page.evaluate(()=>JSON.stringify(Game.liveMatch));
   const originalIds=await page.evaluate(()=>Game.liveMatch.sides.home.lineup.map(p=>p?.id||null));
   await page.locator('#match-formation').selectOption('5-4-1');
   assert.equal(await page.evaluate(()=>JSON.stringify(Game.liveMatch)),actual,'preview must not change the match');
   assert.deepEqual(await page.evaluate(()=>Game.formationDraft.playerIds),originalIds,'formation selection never auto-adapts');
   assert.equal(await page.locator('[data-match-position]').count(),11);
   assert(await page.locator('.tactical-pitch').isVisible());
   const toSwap=originalIds.find((p,i)=>p&&i>7);
   await page.locator('.position-list').evaluate(el=>el.open=true);await page.locator('[data-match-position="1"]').selectOption(toSwap);
   assert.equal(await page.locator('[data-match-position="1"]').inputValue(),toSwap);
   assert.equal(await page.evaluate(()=>JSON.stringify(Game.liveMatch)),actual);
   const draft=await page.evaluate(()=>cloneMatchValue(Game.formationDraft));
   const frozen=await page.evaluate(()=>({fitness:Game.liveMatch.sides.home.fitness,rng:Game.liveMatch.rngState,minute:Game.liveMatch.minute,subs:Game.liveMatch.sides.home.usedSubs}));
   await page.reload();await page.locator('#continue-game').click();
   assert.deepEqual(await page.evaluate(()=>Game.formationDraft.playerIds),draft.playerIds);
   await page.locator('#apply-match-formation').click();
   assert.deepEqual(await page.evaluate(()=>Game.liveMatch.sides.home.lineup.map(p=>p?.id||null)),draft.playerIds);
   assert.deepEqual(await page.evaluate(()=>({fitness:Game.liveMatch.sides.home.fitness,rng:Game.liveMatch.rngState,minute:Game.liveMatch.minute,subs:Game.liveMatch.sides.home.usedSubs})),frozen);
   // Cancel leaves both the chosen shape and manually placed players intact.
   const applied=await page.evaluate(()=>JSON.stringify(Game.liveMatch));
   await page.locator('#match-formation').selectOption('4-4-2');await page.getByRole('button',{name:'还原',exact:true}).click();
   assert.equal(await page.evaluate(()=>JSON.stringify(Game.liveMatch)),applied);
   assert.equal(await page.locator('#match-formation').inputValue(),'5-4-1');
   // A dismissal leaves an editable vacancy; neither bench nor dismissed players
   // can enter through position selection.
   await page.evaluate(()=>{
    const m=Game.liveMatch,side=m.sides.home,p=side.lineup.find((p,i)=>p&&i>0);
    issueLiveCard(m,'home',p.id,true);renderMatchView();saveGame();
   });
   const ten=await page.evaluate(()=>activePlayers(Game.liveMatch.sides.home).length);
   await page.locator('#match-formation').selectOption('4-3-3');
   const vacancy=await page.evaluate(()=>Game.formationDraft.playerIds.indexOf(null));
   const target=vacancy===9?8:9;
   await page.locator('.position-list').evaluate(el=>el.open=true);await page.locator(`[data-match-position="${target}"]`).selectOption('');
   assert.equal(await page.evaluate(i=>Game.formationDraft.playerIds[i],target),null);
   await page.screenshot({path:path.join(root,`tmp/screenshots/manual-formation-${width}.png`),fullPage:true,animations:'disabled'});
   await page.locator('#apply-match-formation').click();
   assert.equal(await page.evaluate(()=>activePlayers(Game.liveMatch.sides.home).length),ten);
   assert.equal(await page.evaluate(i=>Game.liveMatch.sides.home.lineup[i],target),null);
   const text=await page.locator('#screen-match').innerText();
   for(const redundant of ['按适配重新安排','实时更新','体力影响即战力','经理决策','评分与体力说明'])assert(!text.includes(redundant));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.screenshot({path:path.join(root,`tmp/screenshots/concise-match-${width}.png`),fullPage:true,animations:'disabled'});
   assert.deepEqual(errors,[]);console.log('PASS: '+width+'px manual formation preview, swap, cancel, draft refresh, red vacancy, unchanged fitness/clock/subs and concise UI');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
