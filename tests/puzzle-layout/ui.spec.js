import {test, expect} from '@playwright/test';

test('classroom entry uses a component wall over the answer and assembly',async({page})=>{
  await page.setViewportSize({width:1280,height:720});await page.goto('/?mode=puzzle');
  await expect(page.locator('#hanzi-construction .puzzle-workspace')).toBeVisible();
  const left=await page.locator('.puzzle-choices').boundingBox(),middle=await page.locator('.puzzle-assembly').boundingBox(),right=await page.locator('.puzzle-answers').boundingBox(),intro=await page.locator('.component-introductions').boundingBox();
  expect(left.y+left.height).toBeLessThanOrEqual(middle.y);expect(middle.x+middle.width).toBeLessThanOrEqual(right.x);expect(intro.y).toBeGreaterThanOrEqual(Math.max(middle.y+middle.height,right.y+right.height));
  await page.getByRole('button',{name:'选择女',exact:true}).click();await page.getByRole('button',{name:'选择子',exact:true}).click();await page.getByRole('button',{name:'合一合',exact:true}).click();await expect(page.locator('.puzzle-reveal')).toContainText('好');const answer=await page.locator('.puzzle-reveal article').boundingBox();expect(answer.y+answer.height).toBeLessThanOrEqual(720);
});

async function choose(page, name) {
  await page.getByRole('button', {name: `选择${name}`, exact: true}).click();
}

for (const viewport of [{width:1280, height:720}, {width:1920, height:1080}]) {
  test(`prompt, numbered choices and answer fit a ${viewport.width}-pixel projection`, async ({page}, testInfo) => {
    await page.setViewportSize(viewport);
    await page.goto('/tests/puzzle-layout/fixture.html');
    await expect(page.locator('.parts-palette button')).toHaveCount(5);
    await expect(page.locator('.parts-palette .puzzle-part-number')).toHaveText([... '一二三四五']);
    await expect(page.locator('.puzzle-pinyin')).toHaveText('hǎo');
    await choose(page, '女');
    await choose(page, '子');
    await page.getByRole('button', {name:'合一合', exact:true}).click();
    await expect(page.locator('.puzzle-reveal article')).toContainText('好');
    await expect(page.locator('.puzzle-reveal svg path')).toHaveCount(6);
    const palette = await page.locator('.parts-palette').boundingBox();
    const tray = await page.locator('.parts-tray').boundingBox();
    const answer = await page.locator('.puzzle-reveal article').boundingBox();
    const intros = await page.locator('.component-introductions').boundingBox();
    expect(palette.y + palette.height).toBeLessThanOrEqual(tray.y);
    expect(tray.x + tray.width).toBeLessThanOrEqual(answer.x);
    expect(Math.abs(tray.y - answer.y)).toBeLessThan(60);
    expect(answer.y + answer.height).toBeLessThanOrEqual(viewport.height);
    expect(intros.y).toBeGreaterThanOrEqual(Math.max(palette.y + palette.height, tray.y + tray.height, answer.y + answer.height));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    await page.screenshot({path:testInfo.outputPath(`puzzle-${viewport.width}.png`), fullPage:true});
  });
}

test('questions keep repeated parts and disambiguate the same parts across prompts', async ({page}) => {
  await page.goto('/tests/puzzle-layout/fixture.html?scenario=multiset');
  await expect(page.locator('.puzzle-reveal article')).toHaveCount(0);
  await expect(page.getByRole('button', {name:'合一合', exact:true})).toBeDisabled();
  await choose(page, '木');
  await page.getByRole('button', {name:'合一合', exact:true}).click();
  await expect(page.locator('.puzzle-reveal article')).toHaveCount(0);
  await choose(page, '木');
  await expect(page.locator('.parts-tray button')).toHaveCount(2);
  await page.getByRole('button', {name:'合一合', exact:true}).click();
  await expect(page.locator('.puzzle-reveal article')).toContainText('林');
  await expect(page.locator('.puzzle-reveal svg path')).toHaveCount(8);
  await expect(page.locator('.puzzle-collected span')).toHaveText(['林']);
  for (const [reading,character] of [['yè','叶'],['gǔ','古']]) {
    await page.getByRole('button', {name:'下一字', exact:true}).click();
    await expect(page.locator('.puzzle-pinyin')).toHaveText(reading);
    await expect(page.locator('.puzzle-reveal article')).toHaveCount(0);
    await choose(page, '口');
    await choose(page, '十');
    await page.getByRole('button', {name:'合一合', exact:true}).click();
    await expect(page.locator('.puzzle-reveal strong')).toHaveText(character);
  }
  await expect(page.locator('.puzzle-collected span')).toHaveText(['林', '叶', '古']);
  await page.getByRole('button', {name:'下一字', exact:true}).click();
  await choose(page, '女');
  await choose(page, '子');
  await page.getByRole('button', {name:'移除第1个女', exact:true}).click();
  await expect(page.locator('.parts-tray button')).toHaveCount(1);
  await choose(page, '女');
  await page.getByRole('button', {name:'合一合', exact:true}).click();
  await expect(page.locator('.construction-celebrate')).toBeVisible();
  expect(await page.evaluate(() => window.fixture.unchanged())).toBe(true);
});

test('English introductions stay below the row while coverage and references remain available', async ({page}) => {
  await page.goto('/tests/puzzle-layout/fixture.html?scenario=multiset');
  await expect(page.locator('.construction-coverage')).toContainText('中');
  await expect(page.locator('.construction-coverage')).toContainText('老');
  await expect(page.locator('.construction-coverage')).toContainText('龘');
  await page.locator('.component-introductions summary').click();
  await expect(page.locator('.component-intro-list article')).toHaveCount(5);
  await expect(page.locator('.component-intro-list p').first()).toHaveText(/[A-Za-z]/);
  await page.locator('.construction-references summary').click();
  await expect(page.locator('.construction-references p')).toContainText('笔顺');
});

test('the numbered palette scrolls locally on narrow screens without shrinking the glyphs', async ({page}) => {
  await page.setViewportSize({width:320, height:500});
  await page.goto('/tests/puzzle-layout/fixture.html?scenario=long');
  const palette = page.locator('.parts-palette');
  await expect(palette.locator('button').first()).toBeVisible();
  const dimensions = await palette.evaluate(el => ({height:el.clientHeight, scrollHeight:el.scrollHeight, overflow:getComputedStyle(el).overflowY}));
  expect(dimensions.scrollHeight).toBeGreaterThan(dimensions.height);
  expect(['auto', 'scroll']).toContain(dimensions.overflow);
  const glyph = await palette.locator('.part-shape').first().boundingBox();
  expect(glyph.width).toBeGreaterThanOrEqual(55);
  expect(glyph.height).toBeGreaterThanOrEqual(55);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('mobile stacks choice, assembly and answer in that order without overflow', async ({page}) => {
  await page.setViewportSize({width:390, height:844});
  await page.goto('/tests/puzzle-layout/fixture.html');
  await choose(page, '女');
  await choose(page, '子');
  await page.getByRole('button', {name:'合一合', exact:true}).click();
  const palette = await page.locator('.parts-palette').boundingBox();
  const tray = await page.locator('.parts-tray').boundingBox();
  const answer = await page.locator('.puzzle-reveal article').boundingBox();
  const intros = await page.locator('.component-introductions').boundingBox();
  expect(palette.y + palette.height).toBeLessThanOrEqual(tray.y);
  expect(tray.y + tray.height).toBeLessThanOrEqual(answer.y);
  expect(answer.y + answer.height).toBeLessThanOrEqual(intros.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('a protected-only lesson keeps its honest empty state and teaching guidance', async ({page}) => {
  await page.goto('/tests/puzzle-layout/fixture.html?scenario=empty');
  await expect(page.locator('.construction-empty')).toContainText('笔画');
  await expect(page.locator('.parts-palette button')).toHaveCount(0);
  await expect(page.locator('.construction-coverage')).toContainText('中');
  await expect(page.locator('.construction-coverage')).toContainText('龘');
});
