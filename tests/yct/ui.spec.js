import { expect, test } from '@playwright/test';

test('the YCT question bank opens the three existing listening practice games', async ({page}) => {
  await page.goto('/?source=zhongwen&stage=2&lesson=4');
  await page.getByRole('combobox',{name:'题库来源'}).selectOption('yct');
  await expect(page.getByRole('heading',{name:'YCT 一级 · 听力词语'})).toBeVisible();
  await expect(page.getByRole('button',{name:'开始测试'})).toHaveCount(0);
  await page.getByRole('link',{name:'打地鼠'}).click();

  const english = page.locator('#reading-pinyin-dock').getByLabel('英语词义');
  const lesson = page.getByRole('combobox',{name:'选择听力分组'});
  const moleTerm = page.locator('.mole-slot').filter({hasText:'头发'});
  await expect(moleTerm).toBeVisible();
  await expect(moleTerm.getByText('hair',{exact:true})).toBeHidden();
  await english.check();
  await expect(moleTerm.getByText('hair',{exact:true})).toBeVisible();
  await moleTerm.click();
  await expect(page.locator('#mole-status')).toContainText('已读对 1');
  await english.uncheck();
  await expect(page.locator('#mole-status')).toContainText('已读对 1');

  await page.getByRole('button',{name:'汉字迷宫',exact:true}).click();
  await expect(lesson).toHaveValue('1');
  await page.getByRole('button',{name:'观察好了，开始迷宫'}).click();
  await page.locator('[data-maze-cell]:enabled').first().click();
  await expect(page.locator('#maze-read-word')).toBeVisible();
  await english.check();
  await expect(page.locator('.maze-read-prompt .game-word-english')).toBeVisible();
  await expect(page.locator('#maze-confirm')).toBeEnabled();

  await page.getByRole('button',{name:'女巫的毒药',exact:true}).click();
  await expect(page.locator('.poison-choices').getByText('头发')).toBeVisible();
  await english.check();
  await page.locator('#poison-start').click();
  await page.locator('#poison-begin-hide').click();
  await expect(page.locator('.poison-card').getByText('hair',{exact:true})).toBeVisible();
  await page.locator('.poison-card').first().click();
  await page.locator('#poison-seal').click();
  await page.locator('#poison-read').click();
  await expect(page.locator('.poison-card').getByText('hair',{exact:true})).toBeVisible();
  await page.getByRole('link',{name:'YCT 听力词语'}).click();
  await page.getByRole('combobox',{name:'题库来源'}).selectOption('zhongwen');
  await expect(page.getByLabel('选择册数',{exact:true})).toHaveValue('2');
  await expect(page.getByLabel('选择课次',{exact:true})).toHaveValue('4');
});

test('a different listening group stays selected across YCT games on mobile', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/yct.html');
  await page.getByRole('combobox',{name:'选择听力分组'}).selectOption('2');
  await page.getByRole('link',{name:'汉字迷宫'}).click();
  await expect(page.locator('.maze-word-chips').getByText('中国人',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'打地鼠',exact:true}).click();
  await expect(page.locator('.mole-word').getByText('中国人',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole('combobox',{name:'题库来源'}).selectOption('paradise');
  await page.getByRole('button',{name:'汉字迷宫',exact:true}).click();
  await expect(page.getByRole('combobox',{name:'题库来源'})).toHaveValue('paradise');
  await expect(page.getByLabel('英语词义')).toBeHidden();
});
