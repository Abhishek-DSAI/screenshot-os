const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { calendar, csv, maps, link, summary } = require('../src/actions.js');

const event = {
  id: 'show-5', title: 'Sunset Sessions', category: 'events', date: '2028-02-29',
  time: '18:05', location: 'Pune, India', reminder: 30, notes: 'Stage 2',
  url: 'https://show.example/tickets', tags: ['weekend', 'jazz'], filename: 'screenshot.png'
};
const unfold = data => data.replace(/\r\n /g, '');

test('loads as a standalone browser script without requiring Node or a DOM', () => {
  const context = vm.createContext({ URL });
  vm.runInContext(readFileSync(join(__dirname, '../src/actions.js'), 'utf8'), context);
  assert.equal(context.ShotActions.summary(event), summary(event));
  assert.equal(context.ShotActions.maps(event), maps(event));
});

test('calendar exports single timed appointments at floating local time with an optional alarm', () => {
  const result = calendar(event);
  assert.match(result, /^BEGIN:VCALENDAR\r\nVERSION:2\.0/);
  assert.match(result, /DTSTAMP:\d{8}T\d{6}Z\r\n/);
  assert.ok(result.includes('DTSTART:20280229T180500\r\n'));
  assert.ok(result.includes('UID:show-5@screenshot-os.local\r\n'));
  assert.ok(result.includes('DESCRIPTION:Stage 2\r\n'));
  assert.ok(result.includes('URL:https://show.example/tickets\r\n'));
  assert.ok(result.includes('BEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:-PT30M\r\n'));
  assert.ok(result.endsWith('END:VEVENT\r\nEND:VCALENDAR\r\n'));
  assert.doesNotMatch(result, /(?<!\r)\n/);
});

test('multiple records include an all-day deadline and a trip with an at-start alert', () => {
  const output = calendar([
    { ...event, category: 'jobs', time: '', reminder: null },
    { ...event, category: 'travel', id: 'flight-1', time: '00:00', reminder: 0 }
  ]);
  assert.equal(output.match(/BEGIN:VEVENT/g).length, 2);
  assert.equal(output.match(/BEGIN:VALARM/g).length, 1);
  assert.ok(output.includes('DTSTART;VALUE=DATE:20280229\r\nDURATION:P1D'));
  assert.ok(output.includes('DTSTART:20280229T000000\r\n'));
  assert.ok(output.includes('TRIGGER:PT0M\r\n'));
});

test('event text cannot introduce properties and folds long Unicode lines at 75 octets', () => {
  const title = 'मेरा कार्यक्रम 🎉 '.repeat(12).trim();
  const str = calendar({
    ...event, title, location: 'Park; Pune, India\\2', url: 'javascript:alert(1)',
    notes: 'First\r\nORGANIZER:mailto:x@example.com\nline 3', id: 'x\r\nATTENDEE:mailto:test'
  });
  assert.ok(str.includes('\r\n '));
  assert.ok(str.split('\r\n').every(s => Buffer.byteLength(s) <= 75));
  const restored = unfold(str);
  assert.ok(restored.includes('SUMMARY:' + title + '\r\n'));
  assert.ok(restored.includes('LOCATION:Park\\; Pune\\, India\\\\2\r\n'));
  assert.ok(restored.includes('First\\nORGANIZER:mailto:x@example.com\\nline 3'));
  assert.doesNotMatch(restored, /\r\n(?:URL|ORGANIZER|ATTENDEE):/);
});

test('invalid calendar input cannot silently change date, time or reminder', () => {
  for (const value of [undefined, [], {}, { date: '2027-02-29' }, { date: '2027-04-31' },
    { ...event, time: '24:00' }, { ...event, time: '10:60' }, { ...event, reminder: -1 },
    { ...event, reminder: 1.5 }, [event, { date: '' }]]) {
    assert.throws(() => calendar(value), RangeError);
  }
});

test('maps always points to Google Maps and keeps the place in the query parameter', () => {
  const data = { location: 'मोहन & Co #2, Goa?x=2&api=attack' };
  const target = new URL(maps(data));
  assert.equal(target.origin + target.pathname, 'https://www.google.com/maps/search/');
  assert.equal(target.searchParams.get('api'), '1');
  assert.equal(target.searchParams.get('query'), data.location);
  assert.equal(new URL(maps({ title: 'Cafe' })).searchParams.get('query'), 'Cafe');
  assert.equal(maps({}), '');
});

test('web links are explicit, credential-free HTTP(S) addresses', () => {
  assert.equal(link('  HTTPS://EXAMPLE.COM/hello?q=test#photo '), 'https://example.com/hello?q=test#photo');
  assert.equal(link('http://example.com'), 'http://example.com/');
  for (const bad of ['data:text/html,test', 'file:///a.jpg', 'javascript:alert(1)', '//relative/path',
    'shop.example', 'https:shop.example', 'https:///shop.example', 'https://example.com\\@evil.example',
    'https://shop.example@evil.example', 'https://user:pass@shop.example', 'https://a.example/\u202e',
    'http://ab\nc.com', 'http://abc.com/a%0d%0a', 'https://', null, {}]) {
    assert.equal(link(bad), '');
  }
});

test('CSV includes source and money fields while neutralizing spreadsheet formulas', () => {
  const out = csv([{ ...event, title: '"food", lunch', amount: -149.5, currency: 'INR', createdAt: 0,
    notes: 'line one\nline two', filename: '=BAD(1).png', starred: true }]);
  assert.ok(out.startsWith('\uFEFF"Title"'));
  assert.ok(out.includes('"""food"", lunch"'));
  assert.ok(out.includes(',-149.5,"INR",'));
  assert.ok(out.includes('"line one\r\nline two"'));
  assert.ok(out.includes('"\u0027=BAD(1).png"'));
  assert.ok(out.includes('"weekend, jazz"'));
  assert.ok(out.includes('"1970-01-01T00:00:00.000Z"'));
  assert.ok(out.includes('"Yes",30,'));
  for (const title of ['=1+2', '+CMD', '   -2+3', '\t@bad', '\u200b =1', '＝NOW()', '@test']) {
    const row = csv([{ title }]).split('\r\n')[1];
    assert.ok(row.startsWith('"\u0027'), title);
  }
  assert.equal(csv([]).trim().split('\r\n').length, 1);
});

test('copied text is compact, readable and does not fabricate dates, links or amounts', () => {
  assert.equal(summary(event), 'Sunset Sessions\n29 Feb 2028 · 18:05\nPune, India\nStage 2\nhttps://show.example/tickets');
  assert.equal(summary({ title: 'Order', amount: 0, currency: 'INR' }), 'Order\n₹0');
  assert.equal(summary({ title: 'Dinner', amount: 125000.75, currency: 'INR' }), 'Dinner\n₹1,25,000.75');
  assert.equal(summary({ filename: 'pic.jpg', notes: 'pic.jpg', url: 'file:///x' }), 'pic.jpg');
  assert.equal(summary({ title: 'Reading', amount: null, currency: 'INR' }), 'Reading');
});
