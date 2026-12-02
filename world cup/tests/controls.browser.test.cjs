const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),output=path.join(root,'tmp','screenshots');
fs.mkdirSync(output,{recursive:true});

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
      const context=await browser.newContext({viewport,hasTouch:viewport.width<500}),page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(pathToFileURL(path.join(root,'index.html')).href);
      await page.locator('#start-game').click();
      const abbreviations=await page.locator('.team-card .team-flag').allTextContents();
      assert.equal(abbreviations.length,48);
      assert(abbreviations.every(text=>/^[A-Z]{3}$/.test(text)),'all teams must use three uppercase letters');
      assert.deepEqual(abbreviations,await page.evaluate(()=>TEAMS_DATA.map(t=>t.id)),'selection codes match simulation team IDs');
      for(const [group,id] of [['C','SCO'],['L','ENG']]){
        await page.locator(`[data-group="${group}"]`).click();
        const flag=page.locator(`[data-team-id="${id}"] .team-flag`);
        await flag.waitFor({state:'visible'});
        assert.equal(await flag.innerText(),id);
        assert.equal(await flag.locator('img').count(),0);
        const layout=await page.locator(`#group-${group} .team-card`).evaluateAll(cards=>cards.map(card=>{
          const cardBox=card.getBoundingClientRect(),flag=card.querySelector('.team-flag').getBoundingClientRect();
          const style=getComputedStyle(card.querySelector('.team-flag'));
          return {iconHeight:flag.height,fontSize:style.fontSize,fontWeight:style.fontWeight,fontFamily:style.fontFamily,nameOffset:card.querySelector('.team-name').getBoundingClientRect().top-cardBox.top};
        }));
        assert(layout.every(p=>Math.abs(p.iconHeight-layout[0].iconHeight)<.1));
        assert(layout.every(p=>Math.abs(p.nameOffset-layout[0].nameOffset)<.1));
        assert(layout.every(p=>p.fontSize===layout[0].fontSize&&p.fontWeight===layout[0].fontWeight&&p.fontFamily===layout[0].fontFamily));
        await page.screenshot({path:path.join(output,`team-${id.toLowerCase()}-${viewport.width}.png`),fullPage:true,animations:'disabled'});
      }
      console.log(`PASS: abbreviations ${viewport.width}px: ENG/SCO use matching text size and aligned icon/name rows`);
      await page.evaluate(()=>{
        Game.selectedTeam='ENG';Game.selectedFormation='4-3-3';
        Game.lineup=generateAILineup(teamById('ENG'),'4-3-3');
        Game.bench=generateAIBench(teamById('ENG'),Game.lineup);
        startTournament();
        const d={kind:'group',home:'ENG',away:'SCO',round:1,group:'L'};
        Game.liveMatch=createFixtureMatch(d);
        for(const [side,team] of [['home','ENG'],['away','SCO']]){
          const p=Game.liveMatch.sides[side].lineup[1];
          liveEvent(Game.liveMatch,'yellow',{side,team,player_id:p.id,player_name:p.name});
        }
        showScreen('screen-match');renderMatchView();
      });
      for(const id of ['ENG','SCO']){
        const flag=page.locator(`#match-scoreboard [data-team-flag="${id}"]`);
        assert.equal(await flag.getAttribute('role'),'img');
        assert.equal(await flag.locator('img').count(),1);
        assert.equal(await flag.innerText(),'','the match icon must contain a flag, not letters');
        assert.equal(await page.locator(`.event-team [data-team-flag="${id}"] img`).count(),1);
        const box=await flag.boundingBox();assert(box.width>0&&box.height>0);
      }
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
      assert.equal(overflow,false,'flags must not overflow the mobile match page');
      await page.screenshot({path:path.join(output,`match-eng-sco-${viewport.width}.png`),fullPage:true,animations:'disabled'});
      await page.evaluate(()=>{
        runMatchToEnd(Game.liveMatch);
        const report=matchStateResult(Game.liveMatch);
        Game.liveMatch=null;Game.matchReport=report;renderMatchView();
      });
      assert.equal(await page.locator('#match-scoreboard .team-flag-icon img').count(),2,'replays also retain both flags');
      await page.evaluate(()=>{Game.liveMatch=null;Game.matchReport=null;});
      console.log(`PASS: match flags ${viewport.width}px: ENG/SCO render local SVGs in the scoreboard, event timeline and replay`);
      await page.evaluate(()=>{
        Game.selectedTeam='MEX';Game.selectedFormation='4-3-3';
        Game.lineup=generateAILineup(teamById('MEX'),'4-3-3');
        Game.bench=generateAIBench(teamById('MEX'),Game.lineup);
        startTournament();simulateGroupMatch('MEX','RSA');
        Game.liveMatch.rngState=42;
      });
      async function clickAcrossTick(){
        const button=page.locator('#toggle-match');
        const box=await button.boundingBox();
        await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
        await page.mouse.down();
        await page.evaluate(()=>tickLiveMatch());
        await page.mouse.up();
      }
      for(const speed of ['1200','600','200']){
        await page.locator('#match-speed').selectOption(speed);
        await page.locator('#toggle-match').click();
        // Make the tick land exactly between pointer-down and pointer-up.
        await page.evaluate(()=>{stopMatchClock();window.originalPauseButton=document.getElementById('toggle-match');});
        await clickAcrossTick();
        assert.equal(await page.evaluate(()=>Game.liveMatch.status),'paused','one click interrupted by a clock tick must pause');
        assert(await page.evaluate(()=>window.originalPauseButton===document.getElementById('toggle-match')));
        const frozen=await page.evaluate(()=>JSON.stringify({minute:Game.liveMatch.minute,score:Game.liveMatch.score,rng:Game.liveMatch.rngState}));
        await page.waitForTimeout(250);
        assert.equal(await page.evaluate(()=>JSON.stringify({minute:Game.liveMatch.minute,score:Game.liveMatch.score,rng:Game.liveMatch.rngState})),frozen);
      }
      // Keyboard focus and the speed dropdown must also survive clock updates.
      await page.locator('#toggle-match').click();
      await page.evaluate(()=>{stopMatchClock();document.getElementById('toggle-match').focus();tickLiveMatch();tickLiveMatch();});
      assert.equal(await page.evaluate(()=>document.activeElement.id),'toggle-match');
      await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>Game.liveMatch.status),'paused');
      // A pause click at half-time must not accidentally restart the second half.
      await page.evaluate(()=>{Game.liveMatch.minute=44;Game.liveMatch.status='playing';stopMatchClock();renderMatchView();});
      await clickAcrossTick();
      assert.equal(await page.evaluate(()=>Game.liveMatch.status),'break');
      assert.equal(await page.evaluate(()=>Game.liveMatch.breakType),'halftime');
      assert.equal(await page.evaluate(()=>Game.liveMatch.minute),45);
      await page.locator('#toggle-match').click();assert.equal(await page.evaluate(()=>Game.liveMatch.status),'playing');
      await page.locator('#toggle-match').click();assert.equal(await page.evaluate(()=>Game.liveMatch.status),'paused');
      if(viewport.width<500){
        for(const status of ['playing','paused']){
          const box=await page.locator('#toggle-match').boundingBox();
          await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
          assert.equal(await page.evaluate(()=>Game.liveMatch.status),status,'one touch must toggle the match clock');
        }
      }
      assert.deepEqual(errors,[]);
      console.log(`PASS: pause ${viewport.width}px: single press across ticks at all three speeds, keyboard focus and half-time intent`);
      await context.close();
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
