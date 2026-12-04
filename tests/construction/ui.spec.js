import {test,expect} from '@playwright/test';
import {FORM_CATALOG} from '../../src/construction-data.js';
test('Zhongwen book one lesson five uses the 13 printed new characters in both stroke modes',async({page})=>{
 await page.goto('/?mode=strokes&source=zhongwen&stage=1&lesson=5');
 const expected=[...'风云雨电山石田禾金木水火土'];
 const previous=page.getByRole('button',{name:'← 上一字',exact:true});
 const next=page.getByRole('button',{name:'下一字 →',exact:true});
 for(const mode of ['触屏描写','拖动笔画']){
  await page.getByRole('button',{name:mode,exact:true}).click();
  await expect(previous).toBeDisabled();
  for(const [index,character] of expected.entries()){
   await expect(page.getByRole('heading',{name:'写一写：'+character,exact:true})).toBeVisible();
   await expect(page.locator('.stroke-progress')).toContainText('本课完成 0 / 13 字');
   if(index<expected.length-1)await next.click();
  }
  await expect(next).toBeDisabled();
 }
});
test('site: navigation order, direct links, mode snapshots and unchanged stored bank',async({page})=>{
 await page.goto('/?mode=puzzle');await expect(page.locator('#mode-puzzle')).toHaveAttribute('aria-pressed','true');
 expect(await page.locator('.game-modes button').allTextContents()).toEqual(['识字翻翻乐','打地鼠','汉字迷宫','汉字拼图','笔画很忙','组词小工坊','女巫的毒药','汉字建筑师','汉字数独','句子小火车','情景探索']);
 const stored=await page.evaluate(()=>localStorage.getItem('hanzi-flip.question-bank'));
 await page.locator('.parts-palette button').first().click();await expect(page.locator('.parts-tray button')).toHaveCount(1);
 await page.locator('#mode-strokes').click();await expect(page.locator('.writing-grid')).toBeVisible();await page.locator('#mode-puzzle').click();await expect(page.locator('.parts-tray button')).toHaveCount(1);
 page.once('dialog',dialog=>dialog.dismiss());await page.locator('#restart').click();await expect(page.locator('.parts-tray button')).toHaveCount(1);
 page.once('dialog',dialog=>dialog.accept());await page.locator('#restart').click();await expect(page.locator('.parts-tray button')).toHaveCount(0);
 for(const id of ['building','maze','poison']){await page.locator('#mode-'+id).click();await expect(page.locator('#pinyin')).not.toBeChecked();}
 expect(await page.evaluate(()=>localStorage.getItem('hanzi-flip.question-bank'))).toBe(stored);
 await page.goto('/?mode=strokes');await expect(page.locator('#mode-strokes')).toHaveAttribute('aria-pressed','true');
});
test('fixture: numbered components match only the current pinyin prompt',async({page})=>{
 await page.goto('/tests/construction/fixture.html?mode=puzzle');await expect(page.locator('.parts-palette button').first()).toBeVisible();await expect(page.locator('.puzzle-reveal svg')).toHaveCount(0);
 await expect(page.locator('.puzzle-pinyin')).toHaveText('hǎo');
 const choices=page.locator('.parts-palette');
 const badges=await choices.locator('.puzzle-part-number').allTextContents();
 expect(badges).toEqual([...'一二三四五'.slice(0,badges.length)]);
 expect(badges.length).toBeGreaterThan(2);
 const first=choices.getByRole('button').filter({has:page.locator('.puzzle-part-number',{hasText:'一'})});
 await first.click();
 await expect(page.locator('.parts-tray button')).toHaveCount(1);
 await page.locator('.parts-tray button').click();
 await choices.getByRole('button',{name:'选择女',exact:true}).click();
 await choices.getByRole('button',{name:'选择子',exact:true}).click();
 await page.getByRole('button',{name:'合一合',exact:true}).click();
 await expect(page.locator('.puzzle-reveal strong')).toHaveText('好');
 await page.getByRole('button',{name:'下一字',exact:true}).click();
 await expect(page.locator('.puzzle-pinyin')).toHaveText('míng');
 await expect(page.locator('.puzzle-reveal strong')).toHaveCount(0);
 await page.locator('.parts-palette button').filter({hasText:'日'}).first().click();await page.locator('.parts-palette button').filter({hasText:'月'}).first().click();await page.getByRole('button',{name:'合一合',exact:true}).click();
 await expect(page.locator('.puzzle-round-character-text')).toHaveText(['好','明']);
});
test('fixture: large white-shadow grid, selecting plays real audio but does not write',async({page})=>{
 await page.goto('/tests/construction/fixture.html?mode=strokes');const grid=page.locator('.writing-grid');await expect(grid.locator('.glyph-shadow path').first()).toBeVisible();expect((await grid.boundingBox()).width).toBeGreaterThan(400);
 const name=await page.evaluate(()=>window.state.characters[0].names[0]);await page.locator('.stroke-palette button').filter({hasText:name}).first().click();expect(await page.evaluate(()=>window.state.placed)).toBe(0);
 const samples=await page.evaluate(async(name)=>{const r=await fetch('/audio/stroke-names/'+name+'.wav');const context=new AudioContext();const buffer=await context.decodeAudioData(await r.arrayBuffer());const data=buffer.getChannelData(0);let peak=0;for(const sample of data)peak=Math.max(peak,Math.abs(sample));await context.close();return {duration:buffer.duration,peak};},name);expect(samples.duration).toBeGreaterThan(.2);expect(samples.peak).toBeGreaterThan(.01);
});
test('fixture: pointer dragging places only the next stroke and lesson completion opens review',async({page})=>{
 await page.goto('/tests/construction/fixture.html?mode=strokes');
 const count=await page.evaluate(()=>window.state.characters.length);
 for(let characterIndex=0;characterIndex<count;characterIndex++){
  const record=await page.evaluate(()=>window.state.characters[window.state.index]);
  const geometry=await (await page.request.get('/strokes/'+encodeURIComponent(record.character)+'.json')).json();
  for(let i=0;i<record.names.length;i++){
   const grid=page.locator('.writing-grid');await expect(grid.locator('.glyph-shadow path')).toHaveCount(record.names.length);
   await expect(grid.locator('.stroke-guide.is-current .stroke-guide-number')).toHaveText(String(i+1));
   const palette=page.getByRole('button',{name:'选择'+record.names[i],exact:true});await palette.scrollIntoViewIfNeeded();const source=await palette.boundingBox();
   const median=geometry.medians[i],point=median[Math.floor(median.length/2)];
   const target=await grid.evaluate((svg,p)=>{const q=new DOMPoint(p[0],900-p[1]).matrixTransform(svg.getScreenCTM());return {x:q.x,y:q.y};},point);
   await page.mouse.move(source.x+source.width/2,source.y+source.height/2);await page.mouse.down();await page.mouse.move(target.x,target.y,{steps:8});await page.mouse.up();
   await expect.poll(()=>page.evaluate(()=>window.state.placed)).toBe(i+1);
  }
  if(characterIndex<count-1)await page.getByRole('button',{name:'下一字 →',exact:true}).click();
 }
 await expect(page.locator('.stroke-review')).toBeVisible();await expect(page.locator('.stroke-review-grid button')).toHaveCount(29);
});
test('site: lesson changes replace vocabulary and classroom/mobile layouts stay within width',async({page})=>{
 await page.goto('/?mode=strokes');await page.getByRole('button',{name:'拖动笔画',exact:true}).click();await page.locator('#bank-source').selectOption('zhongwen');await expect(page.locator('.writing-stage h3')).toContainText('一');await page.locator('#lesson').selectOption('2');await expect(page.locator('.writing-stage h3')).toContainText('人');
 for(const viewport of [{width:1280,height:720},{width:1920,height:1080},{width:390,height:844}]){
  await page.setViewportSize(viewport);await expect(page.locator('.writing-grid .glyph-shadow path').first()).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
  const bounds=await page.locator('.writing-grid').boundingBox();expect(bounds.width).toBeGreaterThan(viewport.width<700?240:330);
  await page.screenshot({path:`docs/codex/forms-${viewport.width}.png`,fullPage:true});
 }
});
test('site: late old glyph loads cannot replace a new lesson and real audio stops on mode change',async({page})=>{
 await page.addInitScript(()=>{const Native=window.Audio;window._clips=[];window.Audio=class extends Native{constructor(url){super(url);window._clips.push(this);}};});
 let release,blocked=false;const gate=new Promise(resolve=>release=resolve);
 await page.route('**/strokes/*.json',async route=>{if(decodeURIComponent(route.request().url()).endsWith('/好.json')){blocked=true;await gate;}await route.continue();});
 await page.goto('/?mode=strokes');await page.getByRole('button',{name:'拖动笔画',exact:true}).click();await expect.poll(()=>blocked).toBe(true);await page.locator('#bank-source').selectOption('zhongwen');
 await expect(page.locator('.writing-grid')).toHaveAttribute('aria-label','一的大田字格');release();await expect(page.locator('.writing-grid .glyph-shadow path')).toHaveCount(1);
 await page.getByRole('button',{name:'选择横',exact:true}).click();await expect.poll(()=>page.evaluate(()=>window._clips.some(a=>!a.paused))).toBe(true);
 await page.locator('#mode-flip').click();expect(await page.evaluate(()=>window._clips.every(a=>a.paused))).toBe(true);await expect(page.locator('.stroke-drag-ghost')).toHaveCount(0);
});
test('fixture: a cancelled old audio promise cannot overwrite the next selection hint',async({page})=>{
 await page.addInitScript(()=>{window._pending=[];window.Audio=class{pause(){}play(){return new Promise(resolve=>window._pending.push(resolve));}};});
 await page.goto('/tests/construction/fixture.html?mode=strokes');const b=page.locator('.stroke-palette button').first();await b.click();await b.click();
 await page.evaluate(()=>window._pending[0]());await expect(page.locator('.selected-stroke-label')).not.toContainText('未能播放');
});
test('site: an expanded textbook list stays hidden during discovery and is preserved on return',async({page})=>{
 await page.goto('/?mode=flip');await page.locator('#bank-source').selectOption('zhongwen');await page.locator('#scope').selectOption('lesson');await page.locator('#lesson').selectOption('3');await page.locator('#zhongwen-vocabulary summary').click();
 await expect(page.locator('#zhongwen-vocabulary')).toHaveAttribute('open','');await page.locator('#mode-puzzle').click();await expect(page.locator('#zhongwen-vocabulary')).toBeHidden();await expect(page.locator('.puzzle-reveal svg')).toHaveCount(0);
 await page.locator('#mode-flip').click();await expect(page.locator('#zhongwen-vocabulary')).toBeVisible();await expect(page.locator('#zhongwen-vocabulary')).toHaveAttribute('open','');
});
test('site: a merged puzzle answer is fully visible on a 720p projector',async({page})=>{
 await page.setViewportSize({width:1280,height:720});await page.goto('/?mode=puzzle');await page.getByRole('button',{name:'选择女',exact:true}).click();await page.getByRole('button',{name:'选择子',exact:true}).click();await page.getByRole('button',{name:'合一合',exact:true}).click();
 const card=page.locator('.puzzle-reveal article');await expect(card).toContainText('好');await expect(card.locator('svg path')).toHaveCount(6);const bounds=await card.boundingBox();expect(bounds.y+bounds.height).toBeLessThanOrEqual(720);
});

test('puzzle: a lesson with one puzzle still offers other reviewed forms from that lesson', async ({page}) => {
  await page.goto('/?mode=puzzle&source=zhongwen&stage=1&lesson=4');
  await expect(page.locator('.puzzle-pinyin')).toHaveText('dì');
  const parts=page.locator('.parts-palette');
  await expect(parts.locator('.puzzle-part-number')).toHaveCount(5);
  for (const card of await parts.locator('.part-card').all()) {
    await expect(card.locator('svg path').first()).toBeVisible();
  }
  for (const part of FORM_CATALOG.characters['地'].parts) {
    await parts.getByRole('button',{name:`选择${FORM_CATALOG.components[part.id].name}`,exact:true}).click();
  }
  await page.getByRole('button',{name:'合一合',exact:true}).click();
  await expect(page.locator('.puzzle-round-character-text')).toHaveText(['地']);
});

test('puzzle: the component wall spans the page and a selected tile pops into the tray below', async ({page}, testInfo) => {
  await page.setViewportSize({width:1280,height:720});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/?mode=puzzle');
  const workspace = page.locator('.puzzle-workspace');
  const wall = workspace.locator('.puzzle-choices');
  const tray = workspace.locator('.parts-tray');
  const tile = wall.getByRole('button',{name:'选择女',exact:true});
  await expect(tile.locator('svg path')).toHaveCount(3);
  const workspaceBounds = await workspace.boundingBox();
  const wallBounds = await wall.boundingBox();
  const trayBounds = await tray.boundingBox();
  expect(wallBounds.width).toBeGreaterThan(workspaceBounds.width * .95);
  expect(trayBounds.y).toBeGreaterThanOrEqual(wallBounds.y + wallBounds.height);
  await tile.click();
  const flight = page.locator('.component-puzzle .puzzle-part-flight');
  await expect(flight).toBeVisible();
  const keyframes = await flight.evaluate(card => card.getAnimations()[0].effect.getKeyframes());
  expect(keyframes[1].transform).toContain('scale(1.25)');
  expect(keyframes.at(-1).transform).toMatch(/scale\(0\./);
  const selected = tray.getByRole('button',{name:'移除第1个女',exact:true});
  await expect(selected).toHaveClass(/is-landing/);
  await flight.evaluate(card => {
    const animation = card.getAnimations()[0];
    animation.pause();
    animation.currentTime = 185;
  });
  await page.screenshot({path:testInfo.outputPath('component-pop.png')});
  await flight.evaluate(card => card.getAnimations()[0].play());
  await expect(flight).toHaveCount(0);
  await expect(selected).not.toHaveClass(/is-landing/);
  await expect(selected).toBeInViewport();
  await expect(tile).toBeFocused();
  await page.screenshot({path:testInfo.outputPath('component-wall.png')});
  await page.emulateMedia({reducedMotion:'reduce'});
  await tile.click();
  await expect(tray.getByRole('button',{name:'移除第2个女',exact:true})).toBeVisible();
  await expect(flight).toHaveCount(0);
});

test('puzzle: each round shows all its characters for a read-aloud before the manual handoff', async ({page}) => {
  await page.setViewportSize({width:1280,height:720});
  await page.goto('/?mode=puzzle&source=paradise&stage=2A&lesson=1');
  const wall = page.locator('.puzzle-choices');
  const collected = page.locator('.puzzle-collected span');
  const reading = page.getByRole('region', {name:'一起读一读'});
  const next = page.getByRole('button', {name:'下一轮', exact:true});
  const rounds = ['哪国美澳', '利加拿英', '法'];
  for (const [index, characters] of rounds.entries()) {
    await expect(wall).toContainText(`第 ${index + 1} / 3 轮`);
    await expect(page.locator('.puzzle-collection-label')).toHaveText(`本轮拼出 0 / ${characters.length}`);
    await expect(reading).toHaveCount(0);
    await expect(next).toHaveCount(0);
    const solveOrder = [...characters];
    for (const [position, character] of solveOrder.entries()) {
      for (const part of FORM_CATALOG.characters[character].parts) {
        const name = FORM_CATALOG.components[part.id].name;
        await wall.getByRole('button', {name:`选择${name}`, exact:true}).click();
      }
      await page.getByRole('button', {name:'合一合', exact:true}).click();
      if (position < solveOrder.length - 1) {
        await expect(page.locator('.puzzle-reveal strong')).toHaveText(character);
        await expect(reading).toHaveCount(0);
        await page.getByRole('button',{name:'下一字',exact:true}).click();
        await expect(page.locator('.puzzle-pinyin')).toBeFocused();
      }
    }
    const heading = reading.getByRole('heading', {name:'一起读一读'});
    await expect(heading).toBeFocused();
    await expect(reading.locator('.puzzle-round-character > span')).toHaveText([...characters]);
    for (const card of await reading.locator('.puzzle-round-character').all()) {
      await expect(card).toBeInViewport({ratio:.95});
      expect((await card.boundingBox()).width).toBeGreaterThan(100);
      await expect(card.locator('svg path').first()).toBeVisible();
    }
    if (index === 0) {
      await page.locator('#mode-strokes').click();
      await page.locator('#mode-puzzle').click();
      await expect(reading.locator('.puzzle-round-character > span')).toHaveText([...characters]);
    }
    if (index < rounds.length - 1) {
      await expect(page.getByText('本课拼图全部完成', {exact:false})).toHaveCount(0);
      await expect(next).toBeInViewport();
      await next.click();
      await expect(reading).toHaveCount(0);
      await expect(page.locator('.puzzle-reveal strong')).toHaveCount(0);
      await expect(wall.getByRole('button').first()).toBeFocused();
      if (index === 0) await page.setViewportSize({width:390,height:844});
    }
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await expect(page.getByText('本课拼图全部完成', {exact:false})).toBeVisible();
  await expect(next).toHaveCount(0);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', {name:'重玩本课', exact:false}).click();
  await expect(wall).toContainText('第 1 / 3 轮');
  await expect(collected).toHaveCount(0);
});
