const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');
const output=path.join(root,'tmp/screenshots');fs.mkdirSync(output,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const width of [1280,820,390]){
      const context=await browser.newContext({viewport:{width,height:1000}});
      const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(pathToFileURL(path.join(root,'index.html')).href);
      await page.evaluate(()=>{
        resetGame();Game.hasStarted=true;Game.selectedTeam='MEX';Game.selectedFormation='4-3-3';
        Game.lineup=generateAILineup(teamById('MEX'),'4-3-3');Game.draftSlots=cloneMatchValue(Game.lineup);
        Game.bench=generateAIBench(teamById('MEX'),Game.lineup);startTournament();
        openFixture(groupDescriptor(GROUP_MATCHES.find(m=>m.home==='MEX'&&m.away==='RSA')));
      });
      assert.equal(await page.locator('[data-monitor-player]').count(),11);
      await page.locator('#match-speed').selectOption('200');await page.locator('#toggle-match').click();
      await page.waitForFunction(()=>Game.liveMatch.minute>=2);await page.locator('#toggle-match').click();
      assert.equal(await page.evaluate(()=>Game.liveMatch.status),'paused');
      const focus=await page.evaluate(()=>{
        const m=Game.liveMatch;resumeMatchState(m);
        while(m.minute<68&&m.status!=='finished'){if(m.status!=='playing')resumeMatchState(m);stepMatchState(m);}
        pauseMatchState(m);const side=m.sides.home;
        const scorer=activePlayers(side)[1],assist=activePlayers(side)[2];m.score.home++;
        liveEvent(m,'goal',{side:'home',team:m.home,player_id:scorer.id,player_name:scorer.name,assist_id:assist.id,assist_name:assist.name,score:{...m.score}});
        const ban=activePlayers(side).find(p=>p.id!==scorer.id&&p.id!==assist.id&&p.slotPosition!=='GK');
        issueLiveCard(m,'home',ban.id);issueLiveCard(m,'home',ban.id);
        window.testBannedId=ban.id;renderMatchView();saveGame();
        return {scorer:scorer.id,assist:assist.id,banned:ban.id,count:activePlayers(side).length};
      });
      const scorerRow=page.locator(`[data-monitor-player="${focus.scorer}"]`);
      assert(Number(await scorerRow.locator('td').nth(2).innerText())>=1);
      assert(Number(await page.locator(`[data-monitor-player="${focus.assist}"] td`).nth(3).innerText())>=1);
      assert.match(await page.locator('.dismissed-players').innerText(),/🟥/);
      assert(await page.locator('.stamina-track').evaluateAll(bars=>bars.some(bar=>Number(bar.getAttribute('aria-valuenow'))<90)));
      const before=await page.evaluate(()=>({fitness:Game.liveMatch.sides.home.fitness,subs:Game.liveMatch.sides.home.usedSubs,minute:Game.liveMatch.minute,rng:Game.liveMatch.rngState,default:Game.selectedFormation}));
      await page.locator('#match-formation').selectOption('5-4-1');await page.locator('#apply-match-formation').click();
      const after=await page.evaluate(()=>({fitness:Game.liveMatch.sides.home.fitness,subs:Game.liveMatch.sides.home.usedSubs,minute:Game.liveMatch.minute,rng:Game.liveMatch.rngState,default:Game.selectedFormation}));
      assert.deepEqual(after,before);assert.equal(await page.locator('[data-monitor-player]').count(),focus.count);
      const overflow=await page.evaluate(()=>[...document.querySelectorAll('.screen.active *')].filter(el=>{
        const r=el.getBoundingClientRect();return r.width>0&&(r.left<-.5||r.right>innerWidth+.5);
      }).map(el=>el.id||el.className));assert.deepEqual(overflow,[]);
      await page.screenshot({path:path.join(output,`manager-upgrade-${width}.png`),fullPage:true});
      const snapshot=await page.evaluate(()=>JSON.stringify(Game.liveMatch));
      await page.reload();await page.locator('#continue-game').click();
      assert.equal(await page.evaluate(()=>JSON.stringify(Game.liveMatch)),snapshot);
      assert.equal(await page.locator('#match-formation').inputValue(),'5-4-1');
      await page.locator('#match-formation').selectOption('4-3-3');await page.locator('#apply-match-formation').click();
      await page.evaluate(()=>{runMatchToEnd(Game.liveMatch);commitFinishedMatch(Game.liveMatch);renderMatchView();});
      assert.equal(await page.evaluate(id=>isPlayerAvailable('MEX',id),focus.banned),false);
      await page.locator('#next-match').click();
      await page.evaluate(()=>{
        for(const d of GROUP_MATCHES.filter(d=>d.round===1).map(groupDescriptor)){
          if(playedFixture(d))continue;const m=createFixtureMatch(d);runMatchToEnd(m);commitFinishedMatch(m);
        }
        Game.viewedGroupRound=2;renderTournament();saveGame();
      });
      assert.equal(await page.evaluate(id=>isPlayerAvailable('MEX',id),focus.banned),false);
      const nextId=await page.evaluate(()=>{
        const d=GROUP_MATCHES.find(d=>d.round===2&&(d.home==='MEX'||d.away==='MEX'));return 'match-'+d.home+'-'+d.away;
      });
      await page.locator(`#${nextId} button`).click();
      assert.match(await page.locator('.manager-panel .discipline-notice').innerText(),/本场禁赛/);
      assert.equal(await page.evaluate(id=>{
        const side=Game.liveMatch.sides[Game.liveMatch.userSide];return [...side.lineup,...side.bench].some(p=>p.id===id);
      },focus.banned),false);
      await page.evaluate(()=>{runMatchToEnd(Game.liveMatch);commitFinishedMatch(Game.liveMatch);renderMatchView();});
      assert.equal(await page.evaluate(id=>isPlayerAvailable('MEX',id),focus.banned),true);
      await page.locator('#next-match').click();
      await page.evaluate(()=>{
        const own=Game.matchHistory.find(m=>m.id==='group-MEX-RSA');openHistoryMatch(own.id);
      });
      assert.equal(await page.locator('.player-monitor').count(),1);
      assert.deepEqual(errors,[]);
      console.log('PASS: '+width+'px real-time monitor, assists/cards, formation after red, unchanged clock/subs/fitness, refresh, next-game ban and historical report');
      await context.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
