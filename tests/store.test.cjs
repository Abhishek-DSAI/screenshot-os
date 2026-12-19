// Browser integration tests. No workspace database, server or network needed.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
let chromium, browser;
try { ({ chromium } = require('playwright')); }
catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
const source = join(__dirname, '..', 'src', 'store.js');
before(async () => { if (chromium) browser = await chromium.launch({ channel: 'chrome', headless: true }); });
after(async () => { await browser?.close(); });

function offline(name, check) {
  test(name, { skip: chromium ? false : 'Requires Playwright and Chrome' }, async t => {
    const page = await browser.newPage({ offline: true });
    t.after(() => page.close());
    const network = [];
    page.on('request', r => { if (/^https?:/.test(r.url())) network.push(r.url()); });
    // Open the JS source as a local text document, preserving file:// origin.
    async function load() {
      await page.goto(pathToFileURL(source).href);
      await page.addScriptTag({ path: source });
    }
    await load();
    await check(page, load);
    assert.deepEqual(network, []);
  });
}

offline('file storage persists metadata, both images and settings independently', async (page, load) => {
  assert.equal(await page.evaluate(() => ShotStore.open()), true);
  await page.evaluate(async () => {
    await ShotStore.setting('layout', { mode: 'grid' });
    const x = { id: 'a', title: 'One', createdAt: 1, hash: 'f1', tags: ['travel'] };
    await ShotStore.put(x, new File(['full'], 'capture.png'), new Blob(['thumb']));
    x.title = 'Edited';
    await ShotStore.put(x);
    await ShotStore.put({ id: 'b', title: 'Two', createdAt: 2, hash: 'f2' });
    x.tags.push('changed');
  });
  await load();
  const data = await page.evaluate(async () => ({
    rows: await ShotStore.list(),
    full: await (await ShotStore.image('a')).text(),
    small: await (await ShotStore.image('a', true)).text(),
    setting: await ShotStore.setting('layout'),
    missing: await ShotStore.image('b')
  }));
  assert.deepEqual(data, {
    rows: [{ id: 'b', title: 'Two', createdAt: 2, hash: 'f2' },
      { id: 'a', title: 'Edited', createdAt: 1, hash: 'f1', tags: ['travel'] }],
    full: 'full', small: 'thumb', setting: { mode: 'grid' }, missing: null
  });
  await page.evaluate(() => ShotStore.remove('a'));
  await load();
  assert.deepEqual(await page.evaluate(async () => [await ShotStore.image('a'), await ShotStore.image('a', true),
    (await ShotStore.list()).map(r => r.id)]), [null, null, ['b']]);
});

offline('memory fallback returns isolated snapshots when storage is blocked', async page => {
  const data = await page.evaluate(async () => {
    Object.defineProperty(window, 'indexedDB', { get() { throw new Error('Blocked'); } });
    const mode = await ShotStore.open();
    await ShotStore.setting('mode', 'list');
    await ShotStore.put({ id: 'x', tags: ['work'] }, new Blob(['a']), new Blob(['b']));
    (await ShotStore.list())[0].tags.push('mutated');
    const first = (await ShotStore.list())[0];
    await ShotStore.put({ ...first, title: 'Changed' });
    const photo = await (await ShotStore.image('x', true)).text();
    await ShotStore.remove('x');
    return [mode, first.tags, photo, await ShotStore.list(), await ShotStore.setting('mode')];
  });
  assert.deepEqual(data, [false, ['work'], 'b', [], 'list']);
});

offline('previews preserve aspect ratio and hashes identify only identical bytes', async page => {
  const results = await page.evaluate(async () => {
    const results = [];
    for (const [type, w, h] of [['png', 500, 1000], ['jpeg', 1000, 500], ['webp', 64, 48]]) {
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').fillRect(2, 3, 30, 5);
      const original = await new Promise(resolve => canvas.toBlob(resolve, 'image/' + type));
      const file = new File([original], 'one.' + type, { type: original.type });
      const { width, height, thumb, hash } = await ShotStore.prepare(file);
      const other = await ShotStore.prepare(new File([file], 'two.' + type, { type: file.type }));
      const preview = await createImageBitmap(thumb);
      results.push({ width, height, hash, preview: [preview.width, preview.height], same: hash === other.hash });
      preview.close();
    }
    return results;
  });
  assert.deepEqual(results.map(x => [x.width, x.height, ...x.preview]),
    [[500, 1000, 370, 740], [1000, 500, 740, 370], [64, 48, 64, 48]]);
  assert.ok(results.every(x => x.same && x.hash.length > 0));
  assert.equal(new Set(results.map(x => x.hash)).size, 3);
});

offline('invalid or oversized uploads cannot create a record', async page => {
  await assert.rejects(() => page.evaluate(() => ShotStore.prepare(new Blob(['x'], { type: 'text/plain' }))), /PNG/);
  await assert.rejects(() => page.evaluate(() => ShotStore.prepare(new Blob(['x'], { type: 'image/png' }))), /valid/);
  await assert.rejects(() => page.evaluate(() => ShotStore.prepare(new Blob([], { type: 'image/png' }))), /empty/);
  await assert.rejects(() => page.evaluate(() => ShotStore.prepare(
    new Blob([new Uint8Array(12582913)], { type: 'image/webp' }))), /12 MB/);
  await assert.rejects(() => page.evaluate(() => ShotStore.put({ id: 'x' }, 'broken')), /image data/);
  assert.deepEqual(await page.evaluate(() => ShotStore.list()), []);
});
