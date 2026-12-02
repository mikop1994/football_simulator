const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');
const output=path.join(root,'tmp','screenshots');fs.mkdirSync(output,{recursive:true});
const url=pathToFileURL(path.join(root,'index.html')).href;
async function snapshot(page,label,width){
  const duplicates=await page.evaluate(()=>{
    const ids=[...document.querySelectorAll('.screen.active [id]')].map(e=>e.id);
    return ids.filter((id,i)=>ids.indexOf(id)!==i);
  });
  assert.deepEqual(duplicates,[],`${label} has duplicate control IDs`);
  const overflow=await page.evaluate(()=>{
    const bad=[];document.querySelectorAll('.screen.active *').forEach(el=>{
      const r=el.getBoundingClientRect(),scrollBox=el.closest('.table-scroll,.player-grid,.event-timeline,.match-bench-tray');
      if(!scrollBox&&r.width>0&&(r.left<-.5||r.right>innerWidth+.5))bad.push(el.id||el.className);
    });return bad;
  });
  assert.deepEqual(overflow,[],`${label} overflows at ${width}px`);
  await page.screenshot({path:path.join(output,`${label}-${width}.png`),fullPage:true,animations:'disabled'});
}
async function planReplacement(page,index,incomingId=null){
  const id=incomingId||await page.evaluate(i=>{
    const side=Game.liveMatch.sides[Game.liveMatch.userSide],slot=side.slotCodes[i];
    return [...side.bench].sort((a,b)=>matchPlayerRating(side,b,slot)-matchPlayerRating(side,a,slot))[0].id;
  },index);
  await page.locator('.position-list').evaluate(el=>el.open=true);
  await page.locator(`[data-match-position="${index}"]`).selectOption(id);
}
async function replacePlayer(page,index){await planReplacement(page,index);await page.locator('#apply-match-formation').click();}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const viewport of [{width:1280,height:1000},{width:390,height:844}]){
      const context=await browser.newContext({viewport});const page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url);await page.locator('#start-game').click();
      assert.equal(await page.locator('#home').isVisible(),false);
      await page.locator('[data-team-id="MEX"]').click();await page.locator('#confirm-team').click();
      await page.locator('[data-formation-id="4-3-3"]').click();await page.locator('#confirm-formation').click();
      assert.match(await page.locator('#pool-current-slot').innerText(),/门将/);
      assert(await page.locator('.player-card').count()>=3);
      await page.getByRole('button',{name:/^全部 /}).click();
      const striker=await page.evaluate(()=>allTeamPlayers.find(p=>p.positions.includes('ST')).id);
      await page.locator(`[data-player-id="${striker}"]`).click();
      assert.match(await page.locator('#slot-grid .slot-card').first().innerText(),/40%/);
      assert.equal(await page.evaluate(()=>selectedSlotIndex),1);
      await page.locator('#slot-grid .slot-card').first().click();
      await page.locator('.player-card:not(:disabled)').first().click();
      await page.locator('#recommend-lineup').click();assert.equal(await page.evaluate(()=>Game.lineup.length),11);
      assert.equal(await page.evaluate(()=>Game.bench.length),15);
      await page.locator('#undo-recommend').click();assert.equal(await page.evaluate(()=>Game.draftSlots.filter(Boolean).length),1);
      await page.locator('#recommend-lineup').click();
      await snapshot(page,'draft',viewport.width);
      await page.getByRole('button',{name:'保存并返回首页'}).click();await page.reload();
      await page.locator('#continue-game').click();assert.equal(await page.evaluate(()=>Game.lineup.length),11);
      assert.equal(await page.locator('#screen-draft').isVisible(),true);
      await page.locator('#draft-complete button').click();await page.locator('#edit-lineup').click();
      assert.equal(await page.evaluate(()=>Game.lineup.length),11);
      await page.locator('#draft-complete button').click();await page.locator('#start-tournament').click();
      await snapshot(page,'schedule',viewport.width);
      await page.locator('#queue-others').click();assert.equal(await page.evaluate(()=>Game.matchHistory.length),1);
      assert.equal(await page.evaluate(()=>Game.matchQueue.items.length),23);
      await page.locator('#next-match').click();assert.equal(await page.evaluate(()=>Game.matchHistory.length),2);
      await page.getByRole('button',{name:'保存并返回首页'}).click();await page.reload();await page.locator('#continue-game').click();
      assert.equal(await page.evaluate(()=>Game.matchQueue.index),1);assert.equal(await page.evaluate(()=>Game.matchHistory.length),2);
      await page.getByRole('button',{name:'结束逐场查看'}).click();
      assert.equal(await page.evaluate(()=>Game.matchHistory.some(m=>m.home==='MEX'||m.away==='MEX')),false);
      await page.locator('#match-MEX-RSA button').click();
      assert.equal(await page.locator('.tactic-option').count(),5);assert.equal(await page.locator('.live-stat').count(),3);
      assert.equal(await page.locator('#screen-match canvas,#screen-match .lineup-pitch').count(),0);
      await page.locator('[data-tactic="all-attack"]').click();
      const wrong=await page.evaluate(()=>Game.liveMatch.sides.home.bench.find(p=>p.positions.includes('ST')).id);
      await planReplacement(page,1,wrong);assert.match(await page.locator('[data-pitch-slot="1"] .pitch-role').innerText(),/70%/);
      await page.locator('#apply-match-formation').click();assert.equal(await page.evaluate(()=>Game.liveMatch.sides.home.usedSubs),0);
      await page.locator('#match-speed').selectOption('200');await page.locator('#toggle-match').click();
      await page.waitForFunction(()=>Game.liveMatch.minute>=2);await page.locator('#toggle-match').click();
      const paused=await page.evaluate(()=>({minute:Game.liveMatch.minute,rng:Game.liveMatch.rngState,score:Game.liveMatch.score}));
      await page.waitForTimeout(550);assert.deepEqual(await page.evaluate(()=>({minute:Game.liveMatch.minute,rng:Game.liveMatch.rngState,score:Game.liveMatch.score})),paused);
      await page.locator('[data-tactic="defense"]').click();await replacePlayer(page,1);
      assert.equal(await page.evaluate(()=>Game.liveMatch.sides.home.usedSubs),1);
      assert.equal(await page.evaluate(()=>Game.liveMatch.sides.home.substitutions[0].minute),paused.minute);
      await snapshot(page,'live-paused',viewport.width);
      await page.getByRole('button',{name:'保存并返回首页'}).click();await page.reload();await page.locator('#continue-game').click();
      assert.equal(await page.evaluate(()=>Game.liveMatch.status),'paused');assert.equal(await page.evaluate(()=>Game.liveMatch.minute),paused.minute);
      assert.equal(await page.evaluate(()=>Game.liveMatch.sides.home.usedSubs),1);assert.equal(await page.evaluate(()=>Game.liveMatch.sides.home.tactic),'defense');
      // Exercise reloading a running match: it restores paused and does not reroll.
      await page.locator('#toggle-match').click();await page.waitForFunction(minute=>Game.liveMatch.minute>minute,paused.minute);
      await page.reload();await page.locator('#continue-game').click();assert.equal(await page.evaluate(()=>Game.liveMatch.status),'paused');
      await page.evaluate(()=>{stopMatchClock();resumeMatchState(Game.liveMatch);while(Game.liveMatch.minute<45&&Game.liveMatch.status==='playing')stepMatchState(Game.liveMatch);renderMatchView();saveGame();});
      assert.match(await page.locator('#match-clock').innerText(),/中场/);
      for(let n=1;n<5;n++)await replacePlayer(page,1);
      assert.equal(await page.evaluate(()=>Game.liveMatch.sides.home.usedSubs),5);
      await planReplacement(page,1);await page.locator('#apply-match-formation').click();
      assert.equal(await page.evaluate(()=>Game.liveMatch.sides.home.usedSubs),5);
      assert.match(await page.locator('.manager-message').innerText(),/只剩0个换人名额/);
      await page.getByRole('button',{name:'还原',exact:true}).click();
      // Pick a naturally simulated draw from this half-time state to test the ET UI.
      await page.evaluate(()=>{
        const template=cloneMatchValue(Game.liveMatch);template.knockout=true;
        // A controlled round-of-32 fixture uses these same two teams. Normal
        // progression from all 72 group games is covered by the logic tests.
        const entrants=[teamById('MEX'),...TEAMS_DATA.filter(t=>!['MEX','RSA'].includes(t.id)).slice(0,30),teamById('RSA')];
        // Controlled UI-only bracket; the official 495 allocations and full
        // tournament progression are covered by the logic tests.
        Game.knockoutBracket={rounds:KNOCKOUT_NAMES.map((name,ri)=>({name,matches:ri===0?Array.from({length:16},(_,i)=>({home:{team:entrants[i]},away:{team:entrants[31-i]},result:null})):[]})),currentRound:0,userEliminated:false};
        template.descriptor=koDescriptor(0,0);template.id=fixtureId(template.descriptor);
        if(template.descriptor.home!==template.home||template.descriptor.away!==template.away)throw new Error('Controlled bracket mismatch');
        let chosen=null;
        for(let seed=1;seed<=1000&&!chosen;seed++){
          const candidate=cloneMatchValue(template);candidate.rngState=seed;resumeMatchState(candidate);
          while(candidate.minute<90&&candidate.status==='playing')stepMatchState(candidate);
          if(candidate.breakType==='extra')chosen=candidate;
        }
        if(!chosen)throw new Error('No controlled extra-time fixture');
        Game.liveMatch=chosen;renderMatchView();saveGame();
      });
      assert.match(await page.locator('#match-clock').innerText(),/加时/);
      await replacePlayer(page,1);assert.equal(await page.evaluate(()=>Game.liveMatch.sides.home.usedSubs),6);
      await snapshot(page,'extra-time',viewport.width);
      // Use valid minute-by-minute continuations to reach a penalty shootout.
      await page.evaluate(()=>{
        const template=cloneMatchValue(Game.liveMatch);let chosen=null;
        for(let seed=1;seed<=1000&&!chosen;seed++){
          const candidate=cloneMatchValue(template);candidate.rngState=seed;
          while(candidate.minute<120&&candidate.status!=='finished'){
            if(candidate.status!=='playing')resumeMatchState(candidate);stepMatchState(candidate);
          }
          if(candidate.breakType==='penalties')chosen=candidate;
        }
        if(!chosen)throw new Error('No controlled shootout fixture');
        Game.liveMatch=chosen;renderMatchView();saveGame();
      });
      await page.locator('#toggle-match').click();await page.waitForFunction(()=>Game.liveMatch.penalties?.log.length>=1);
      await page.locator('#toggle-match').click();assert.equal(await page.locator('[data-match-position]').count(),0);
      await snapshot(page,'penalties',viewport.width);
      await page.locator('#toggle-match').click();await page.waitForFunction(()=>Game.liveMatch.status==='finished',null,{timeout:20000});
      const count=await page.evaluate(()=>Game.matchHistory.length);assert.equal(count,3);
      await snapshot(page,'match-report',viewport.width);
      await page.reload();await page.locator('#continue-game').click();assert.equal(await page.evaluate(()=>Game.matchHistory.length),count);
      await page.locator('#next-match').click();assert.equal(await page.locator('#screen-tournament').isVisible(),true);
      await page.locator('#match-MEX-RSA button').click();assert.equal(await page.locator('.tactic-option').count(),0);
      assert.equal(await page.locator('.live-stat').count(),3);
      assert.deepEqual(errors,[]);console.log('PASS: '+viewport.width+'px draft/edit/undo, round queue, live pause/tactics/subs, refresh restore, half-time, extra sixth substitution, shootout and report');
      await context.close();
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
