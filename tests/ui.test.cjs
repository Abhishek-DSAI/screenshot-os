// Set PORTABLE=1 to exercise the single-file build with the same offline flows.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
let browser, chromium;
try { ({ chromium } = require('playwright')); }
catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
const file = process.env.PORTABLE === '1' ? 'ScreenshotOS.html' : 'index.html';
const home = pathToFileURL(join(__dirname, '..', file)).href;
before(async () => { if (chromium) browser = await chromium.launch({ channel: 'chrome', headless: true }); });
after(async () => { await browser?.close(); });

const gallery = '#gallery .item';
const sample = n => `#gallery [data-item="example-${n}"]`;
const button = (n, action) => sample(n) + ` [data-action="${action}"]`;
const view = (page, key) => page.locator(`[data-view="${key}"]:visible`).first().click();
const count = (page, n, timeout = 15000) => page.waitForFunction(
  ([selector, expected]) => document.querySelectorAll(selector).length === expected,
  [gallery, n], { timeout }
);

function flow(title, run) {
  test(title, { skip: chromium ? false : 'Requires Playwright and Chrome' }, async t => {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 950 }, offline: true, acceptDownloads: true
    });
    const errors = [];
    page.setDefaultTimeout(15000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', req => { if (/^https?:/i.test(req.url())) errors.push(req.url()); });
    try {
      await page.goto(home, { timeout: 45000 });
      await count(page, 10, 45000);
      await run(page);
      assert.deepEqual(errors, [], 'Unexpected network access or uncaught error');
    } catch (error) {
      const visible = await page.locator('body').innerText({ timeout: 3000 }).catch(() => '');
      t.diagnostic([...errors, visible.slice(0, 1600)].join('\n'));
      throw error;
    } finally {
      await page.close();
    }
  });
}

flow('search, category filters and list/grid layouts use the same screenshots', async page => {
  await page.fill('#search', 'echoes');
  await count(page, 1);
  assert.match(await page.innerText(gallery), /Echoes Music Festival/i);
  await page.fill('#search', 'no-such-festival-914');
  await count(page, 0);
  await page.fill('#search', '');
  await count(page, 10);
  await view(page, 'events');
  await count(page, 1);
  assert.equal(await page.locator(sample(0)).count(), 1);
  await view(page, 'all');
  await count(page, 10);
  for (const [toggle, grid] of [['#list', false], ['#grid', true]]) {
    await page.click(toggle);
    await page.waitForFunction(([selector, grid]) => {
      const [first, second] = document.querySelectorAll(selector);
      return first && second && (Math.abs(first.getBoundingClientRect().x -
        second.getBoundingClientRect().x) > 30) === grid;
    }, [gallery, grid]);
    assert.equal(await page.locator(gallery).count(), 10);
  }
});


flow('star changes and edited details persist across reloads', async page => {
  await view(page, 'starred');
  await count(page, 2);
  await page.click(button(0, 'star'));
  await count(page, 1);
  assert.equal(await page.locator(sample(0)).count(), 0);
  await view(page, 'all');
  await count(page, 10);
  await page.click(button(2, 'open'));
  await page.fill('#details #title', 'Silver headphones for the train');
  await page.click('#details #save');
  await page.waitForSelector('#details[open]', { state: 'hidden' });
  await page.reload({ timeout: 45000 });
  await view(page, 'all');
  await page.click(button(2, 'open'));
  assert.equal(await page.inputValue('#details #title'), 'Silver headphones for the train');
  await page.locator('#details [data-close]:visible').first().click();
  await view(page, 'starred');
  await count(page, 1);
  assert.equal(await page.locator(sample(0)).count(), 0);
});

flow('confirming a festival generates one calendar file and saves its card', async page => {
  const files = [];
  page.on('download', value => files.push(value.suggestedFilename()));
  await page.click(button(0, 'primary'));
  await page.waitForSelector('#details[open]');
  assert.deepEqual(files, []);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('#details #primary')
  ]);
  assert.equal(await download.failure(), null);
  assert.match(download.suggestedFilename(), /\.ics$/i);
  const ics = (await readFile(await download.path(), 'utf8')).replace(/\r\n /g, '');
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /SUMMARY:Echoes Music Festival/i);
  assert.match(ics, /DTSTART:\d{8}T190000/);
  assert.match(ics, /END:VCALENDAR/);
  await page.waitForSelector('#details[open]', { state: 'hidden' });
  await view(page, 'saved');
  await count(page, 1);
  assert.equal(await page.locator(sample(0)).count(), 1);
  assert.equal(files.length, 1);
});

flow('an imported PNG is read offline, categorized and deduplicated by content', async page => {
  const encoded = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1220;
    canvas.height = 330;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#141820';
    ctx.font = 'bold 72px Arial';
    ctx.fillText('Live Music Festival', 56, 125);
    ctx.font = '54px Arial';
    ctx.fillText('Tickets · 27 July 2031 at 7 PM', 56, 241);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  const file = { name: 'one.png', mimeType: 'image/png', buffer: Buffer.from(encoded, 'base64') };
  await page.setInputFiles('#files', file);
  await count(page, 11, 80000);
  await page.waitForFunction(async () => (await ShotStore.list()).some(item =>
    !item.id.startsWith('example-') && item.category === 'events' && /music festival/i.test(item.text)
  ), undefined, { timeout: 80000, polling: 250 });
  // Watch for the duplicate notification even if it clears quickly.
  await page.evaluate(() => {
    window.sawDuplicate = false;
    const observer = new MutationObserver(() => {
      if (/duplicate|already (?:added|exists|imported|saved|in|uploaded)|skipped/i.test(document.body.innerText)) {
        window.sawDuplicate = true;
        observer.disconnect();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  await page.setInputFiles('#files', { ...file, name: 'renamed.png' });
  await page.waitForFunction(() => window.sawDuplicate);
  assert.equal(await page.locator(gallery).count(), 11);
  await page.reload({ timeout: 45000 });
  await count(page, 11);
  // The fictional Echoes card also contains the three words separately.
  await page.fill('#search', 'Live Music Festival');
  await count(page, 2);
  await page.fill('#search', '"Live Music Festival"');
  await count(page, 1);
});

flow('the inbox and details dialog fit narrow phones without horizontal scrolling', async page => {
  const fits = async () => {
    const sizes = await page.evaluate(() => {
      const dialog = document.querySelector('#details[open]');
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        inner: dialog ? dialog.scrollWidth - dialog.clientWidth : 0
      };
    });
    assert.ok(sizes.overflow <= 1 && sizes.inner <= 1, JSON.stringify(sizes));
  };
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await fits();
    await page.click(button(2, 'open'));
    await page.waitForSelector('#details[open]');
    await fits();
    await page.locator('#details [data-close]:visible').first().click();
    await page.waitForSelector('#details[open]', { state: 'hidden' });
  }
});

flow('wishlist, expense, task, location and job actions can be reviewed and saved', async page=>{
  for (const i of [2,3,4,5,7]){
    await page.click(button(i,'primary'));
    if(i===3){
      await page.fill('#amount','');
      await page.click('#primary');
      assert.match(await page.innerText('#details .error'),/amount paid/);
      await page.fill('#amount','799.50');
    }
    if(i===7)await page.selectOption('#stage','Applied');
    await page.click('#primary');
    await page.waitForSelector('#details[open]',{state:'hidden'});
  }
  await view(page,'saved');
  await count(page,5);
  await page.click('[data-group=receipts]');
  assert.match(await page.innerText('#scope'),/799.50/);
  await page.click('[data-group=tasks]');
  await page.click(button(5,'primary'));
  await page.waitForFunction(()=>document.querySelector('#gallery .act').textContent.includes('Completed'));
  await view(page,'upcoming');
  assert.equal(await page.locator(sample(5)).count(),0);
  await view(page,'jobs');
  await page.click(button(7,'open'));
  assert.equal(await page.inputValue('#stage'),'Applied');
});

flow('edited screenshot text, bulk archive, restore and removal of demo items',async page=>{
  await page.click(button(8,'open'));
  await page.click('#textTab');
  await page.fill('#textContent','UX Design Internship\nApply by 22 June 2030\nHiring designers in Mumbai');
  await page.click('#extract');
  assert.equal(await page.inputValue('#category'),'jobs');
  assert.equal(await page.inputValue('#date'),'2030-06-22');
  await page.click('#save');
  await page.waitForSelector('#details[open]',{state:'hidden'});
  await view(page,'jobs');
  await count(page,2);
  await page.click('#select');
  await page.click('[data-bulk=all]');
  await page.click('[data-bulk=archive]');
  await count(page,0);
  await view(page,'archive');
  await count(page,2);
  await page.click(button(8,'primary'));
  await count(page,1);
  await page.click('[data-cmd=examples]');
  await page.click('#confirm');
  await count(page,0);
  await page.reload({timeout:45000});
  await page.waitForSelector('.empty');
  await count(page,0);
});
