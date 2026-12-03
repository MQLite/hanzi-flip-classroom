import { expect, test } from '@playwright/test';

test('YCT shares the question-bank selector and gives a listening and reading breakdown', async ({page}) => {
  await page.goto('/?source=zhongwen&stage=2&lesson=4');
  await page.getByRole('combobox',{name:'题库来源'}).selectOption('yct',{timeout:2500});
  await expect(page).toHaveURL(/yct\.html/);
  await expect(page.getByRole('heading',{name:'YCT 测试',exact:true})).toBeVisible();
  await expect(page.getByRole('combobox',{name:'题库来源'})).toHaveValue('yct');
  await page.getByRole('button',{name:'开始测试'}).click();
  const sound=page.waitForResponse(response=>response.url().endsWith('/audio/yct/1-1.wav'));
  await page.getByRole('button',{name:'播放听力'}).click();
  expect((await sound).ok()).toBe(true);
  await expect(page.getByText('请听录音，选图片。',{exact:true})).toBeVisible();
  await page.getByRole('radio',{name:'Cat',exact:true}).check();
  await page.getByRole('button',{name:'第 6 题',exact:true}).click();
  await page.getByRole('button',{name:'第 1 题',exact:true}).click();
  await expect(page.getByRole('radio',{name:'Cat',exact:true})).toBeChecked();
  await page.getByRole('button',{name:'交卷'}).click();
  await expect(page.getByRole('heading',{name:'测试结果'})).toBeVisible();
  await expect(page.locator('#yct-score')).toHaveText('1 / 10');
  await expect(page.locator('#yct-section-scores')).toContainText('听力');
  await expect(page.locator('#yct-review')).toContainText('猫');
  await page.getByRole('combobox',{name:'题库来源'}).selectOption('zhongwen');
  await expect(page.getByLabel('选择册数',{exact:true})).toHaveValue('2');
  await expect(page.getByLabel('选择课次',{exact:true})).toHaveValue('4');
});

test('level four supports arranging a sentence and typing a character on a phone', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/yct.html?level=4');
  await page.getByRole('button',{name:'开始测试'}).click();
  await page.getByRole('button',{name:'第 11 题',exact:true}).click();
  for(const word of ['请','把','门','关上'])await page.getByRole('button',{name:word,exact:true}).click();
  await page.getByRole('button',{name:'第 12 题',exact:true}).click();
  await page.getByRole('textbox',{name:'填写一个汉字'}).fill('钟');
  await page.getByRole('button',{name:'交卷'}).click();
  await expect(page.locator('#yct-score')).toHaveText('2 / 12');
  await expect(page.locator('#yct-section-scores')).toContainText('书写');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
