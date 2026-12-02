const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');
async function drag(page,source,target,touch){
 await source.scrollIntoViewIfNeeded();
 const a=await source.boundingBox(),b=await target.boundingBox();assert(a&&b);
 const start={x:a.x+a.width/2,y:a.y+a.height/2};let end={x:b.x+b.width/2,y:b.y+b.height/2};
 const viewport=page.viewportSize(),offscreen=end.y<110||end.y>viewport.height-25;
 if(touch){
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...start,id:1}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x+10,y:start.y,id:1}]});
  if(offscreen){
   const edge=end.y<110?25:viewport.height-20;
   for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x,y:start.y+(edge-start.y)*i/8,id:1}]});
   const slot=await target.getAttribute('data-pitch-slot');
   try{await page.waitForFunction(i=>{const r=document.querySelector('[data-pitch-slot="'+i+'"]').getBoundingClientRect();return r.top>110&&r.bottom<innerHeight-25;},slot,{timeout:6000});}
   catch(e){console.log('DRAG FAILURE',JSON.stringify({start,end,slot,state:await page.evaluate(()=>({scroll:scrollY,height:innerHeight,drag:matchDrag?{x:matchDrag.clientX,y:matchDrag.clientY,ghost:!!matchDrag.ghost}:null,rect:[...document.querySelectorAll('[data-pitch-slot]')].map(e=>({slot:e.dataset.pitchSlot,y:e.getBoundingClientRect().top})),bar:document.getElementById('match-controls').getBoundingClientRect().bottom}))}));throw e;}
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x,y:viewport.height/2,id:1}]});
   const box=await target.boundingBox();end={x:box.x+box.width/2,y:box.y+box.height/2};
  }
  for(let i=1;i<=12;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x+(end.x-start.x)*i/12,y:offscreen?end.y:start.y+(end.y-start.y)*i/12,id:1}]});
  const finalBox=await target.boundingBox();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:finalBox.x+finalBox.width/2,y:finalBox.y+finalBox.height/2,id:1}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
 }else{await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(end.x,end.y,{steps:12});await page.mouse.up();}
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  for(const width of [1280,390]){
   const touch=width===390,context=await browser.newContext({viewport:{width,height:touch?844:1300},hasTouch:touch,isMobile:touch});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(pathToFileURL(path.join(root,'index.html')).href);
   await page.evaluate(()=>{
    resetGame();Game.hasStarted=true;Game.selectedTeam='MEX';Game.selectedFormation='4-3-3';
    Game.lineup=generateAILineup(teamById('MEX'),'4-3-3');Game.draftSlots=cloneMatchValue(Game.lineup);Game.bench=generateAIBench(teamById('MEX'),Game.lineup);
    startTournament();openFixture(groupDescriptor(GROUP_MATCHES[0]));
    const m=Game.liveMatch;m.rngState=42;resumeMatchState(m);
    while(m.minute<60){if(m.status!=='playing')resumeMatchState(m);stepMatchState(m);}pauseMatchState(m);renderMatchView();saveGame();
   });
   assert.equal(await page.locator('[data-pitch-slot]').count(),11);assert(await page.locator('.tactical-pitch').isVisible());
   assert.equal(await page.locator('.legacy-substitution,#confirm-substitution').count(),0);
   const actual=await page.evaluate(()=>JSON.stringify(Game.liveMatch));
   const original=await page.evaluate(()=>Game.liveMatch.sides.home.lineup.map(p=>p?.id||null));
   await page.locator('#match-formation').selectOption('3-4-3');
   assert.deepEqual(await page.evaluate(()=>Game.formationDraft.playerIds),original);
   await drag(page,page.locator('[data-pitch-slot="1"]'),page.locator('[data-pitch-slot="9"]'),touch);
   assert.equal(await page.evaluate(()=>Game.formationDraft.playerIds[9]),original[1]);
   const forward=await page.evaluate(()=>{
    const p=Game.liveMatch.sides.home.bench.find(p=>canPlayRole(p,'FWD'));
    const el=document.querySelector('[data-bench-player="'+p.id+'"]');el.scrollIntoView({block:'nearest',inline:'nearest'});window.scrollTo(0,0);return p.id;
   });
   await drag(page,page.locator(`[data-bench-player="${forward}"]`),page.locator('[data-pitch-slot="9"]'),touch);
   assert.equal(await page.evaluate(()=>Game.formationDraft.playerIds[9]),forward);
   assert.equal(await page.evaluate(()=>JSON.stringify(Game.liveMatch)),actual,'dragging creates a plan without committing');
   assert.match(await page.locator('.position-editor-heading').innerText(),/待换 1 人/);
   const plan=await page.evaluate(()=>cloneMatchValue(Game.formationDraft)),frozen=await page.evaluate(()=>({fitness:Game.liveMatch.sides.home.fitness,rng:Game.liveMatch.rngState,minute:Game.liveMatch.minute}));
   await page.reload();await page.locator('#continue-game').click();
   assert.deepEqual(await page.evaluate(()=>Game.formationDraft.playerIds),plan.playerIds);
   await page.locator('#apply-match-formation').click();
   assert.equal(await page.evaluate(()=>Game.liveMatch.sides.home.usedSubs),1);
   assert.equal(await page.evaluate(()=>Game.liveMatch.sides.home.lineup[9].id),forward);
   assert.deepEqual(await page.evaluate(()=>({fitness:Game.liveMatch.sides.home.fitness,rng:Game.liveMatch.rngState,minute:Game.liveMatch.minute})),frozen);
   assert.equal(await page.evaluate(()=>Game.liveMatch.sides.home.substitutions[0].out.id),original[1]);
   // Tap/click swaps are the mobile alternative to dragging.
   const beforeIds=await page.evaluate(()=>Game.liveMatch.sides.home.lineup.map(p=>p?.id||null));
   if(touch){await page.locator('[data-pitch-slot="2"]').tap();await page.locator('[data-pitch-slot="3"]').tap();}
   else{await page.locator('[data-pitch-slot="2"]').click();await page.locator('[data-pitch-slot="3"]').click();}
   assert.equal(await page.evaluate(()=>Game.formationDraft.playerIds[3]),beforeIds[2]);
   await page.locator('#match-speed').selectOption('200');await page.locator('#toggle-match').click();
   assert.equal(await page.evaluate(()=>Game.liveMatch.sides.home.lineup[3].id),beforeIds[2],'continue confirms pending changes');
   await page.waitForFunction(()=>Game.liveMatch.minute>=61);await page.locator('#toggle-match').click();
   const minute=await page.evaluate(()=>Game.liveMatch.minute);await page.locator('#step-match').click();
   assert.equal(await page.evaluate(()=>Game.liveMatch.minute),minute+1);assert.equal(await page.evaluate(()=>Game.liveMatch.status),'paused');
   await page.locator('body').click({position:{x:3,y:3}});await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>Game.liveMatch.status),'playing');
   await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>Game.liveMatch.status),'paused');
   await page.evaluate(()=>{
    const m=Game.liveMatch,side=m.sides.home;issueLiveCard(m,'home',side.lineup[2].id,true);renderMatchView();saveGame();
   });
   const count=await page.evaluate(()=>activePlayers(Game.liveMatch.sides.home).length);
   const vacancy=await page.evaluate(()=>Game.formationDraft.playerIds.indexOf(null));
   const another=vacancy===3?4:3;
   await drag(page,page.locator(`[data-pitch-slot="${another}"]`),page.locator(`[data-pitch-slot="${vacancy}"]`),touch);
   assert.equal(await page.evaluate(i=>Game.formationDraft.playerIds[i],another),null);
   await page.locator('#apply-match-formation').click();assert.equal(await page.evaluate(()=>activePlayers(Game.liveMatch.sides.home).length),count);
   assert.equal(await page.locator('.match-drag-ghost').count(),0);
   await page.evaluate(()=>window.scrollTo(0,0));
   const overflow=await page.evaluate(()=>[...document.querySelectorAll('.screen.active *')].filter(el=>{
    if(el.closest('.match-bench-tray,.table-scroll,.event-timeline,.monitor-scroll'))return false;
    const r=el.getBoundingClientRect();return r.width>0&&(r.left<-.5||r.right>innerWidth+.5);
   }).map(el=>el.id||el.className));assert.deepEqual(overflow,[]);
   await page.screenshot({path:path.join(root,`tmp/screenshots/pitch-controls-${width}.png`),fullPage:true,animations:'disabled'});
   assert.deepEqual(errors,[]);console.log('PASS: '+width+'px '+(touch?'touch':'mouse')+' drag, defender-to-forward replacement, draft refresh, tap swap, auto-confirm continue, space shortcut, minute step and red vacancy');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
