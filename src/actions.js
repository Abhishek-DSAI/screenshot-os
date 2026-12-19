// Data only. The UI asks the user before opening a link or downloading a file.
(function (root) {
  'use strict';

  function clean(value) {
    const text = String(value ?? '').replace(/\r\n?|\u2028|\u2029/g, '\n')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, '');
    return text.toWellFormed ? text.toWellFormed() : text;
  }

  const singleLine = value => clean(value).replace(/\s+/g, ' ').trim();
  const titleOf = item => singleLine(item.title) || singleLine(item.filename) || 'Screenshot';
  const tagsOf = item => Array.isArray(item.tags) ? item.tags.map(singleLine).filter(Boolean) : [];

  function link(value) {
    if (typeof value !== 'string') return '';
    const raw = value.trim();
    // Browsers can repair malformed schemes, missing hosts and backslashes.
    // Require a real authority before parsing, and reject embedded credentials.
    const authority = /^https?:\/\/([^/?#]+)/i.exec(raw);
    if (!authority || authority[1].includes('@') || /[\s\\\p{Cc}\p{Cf}]|%0[ad]/iu.test(raw)) return '';
    try {
      const parsed = new URL(raw);
      return parsed.hostname && !parsed.username && !parsed.password ? parsed.href : '';
    } catch {
      return '';
    }
  }

  function maps(item) {
    const place = singleLine(item.location) || singleLine(item.title);
    if (!place) return '';
    const url = new URL('https://www.google.com/maps/search/');
    url.searchParams.set('api', '1');
    url.searchParams.set('query', place);
    return url.href;
  }

  function dateOnly(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return null;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
  }

  function summary(item) {
    const date = dateOnly(item.date);
    const day = date ? date.toLocaleDateString('en-GB', {
      year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC'
    }) : singleLine(item.date);
    const when = [day, singleLine(item.time)].filter(Boolean).join(' · ');
    let price = '';
    if (Number.isFinite(item.amount)) {
      const currency = singleLine(item.currency).toUpperCase();
      if (/^[A-Z]{3}$/.test(currency)) {
        price = item.amount.toLocaleString(currency === 'INR' ? 'en-IN' : 'en-US', {
          style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 4
        });
      } else {
        price = [currency, item.amount].filter(v => v !== '').join(' ');
      }
    }
    const lines = [titleOf(item), when, singleLine(item.location), price, clean(item.notes).trim(), link(item.url)];
    return [...new Set(lines.filter(Boolean))].join('\n');
  }

  const escapeEvent = value => clean(value).replace(/([\\,;])/g, '\\$1').replace(/\n/g, '\\n');

  // RFC 5545 limits content lines to 75 octets. The space on a continuation
  // line takes one octet. Iterate code points to keep multibyte text intact.
  function fold(line) {
    let out = '', bytes = 0;
    for (const ch of line) {
      const cp = ch.codePointAt(0);
      const size = cp < 128 ? 1 : cp < 2048 ? 2 : cp < 65536 ? 3 : 4;
      if (bytes + size > 75) {
        out += '\r\n ';
        bytes = 1;
      }
      out += ch;
      bytes += size;
    }
    return out;
  }

  function calendar(input) {
    const records = Array.isArray(input) ? input : [input];
    if (!records.length) throw new RangeError('Choose at least one dated screenshot.');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Screenshot OS//Calendar//EN', 'CALSCALE:GREGORIAN'];
    for (const item of records) {
      const time = item?.time ?? '';
      if (!dateOnly(item?.date)) throw new RangeError('Enter a valid date before adding to the calendar.');
      if (time !== '' && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
        throw new RangeError('Enter a time in 24-hour HH:MM format or leave it blank.');
      }
      const day = item.date.replace(/-/g, '');
      const title = titleOf(item);
      const uid = clean(item.id) || [day, time, title].join('-');
      const url = link(item.url);
      lines.push('BEGIN:VEVENT', 'UID:' + encodeURIComponent(uid) + '@screenshot-os.local', 'DTSTAMP:' + stamp);
      // The screenshot supplies no timezone or end time. Keep local wall time.
      if (time) lines.push('DTSTART:' + day + 'T' + time.replace(':', '') + '00');
      else lines.push('DTSTART;VALUE=DATE:' + day, 'DURATION:P1D');
      lines.push('SUMMARY:' + escapeEvent(title));
      if (singleLine(item.location)) lines.push('LOCATION:' + escapeEvent(singleLine(item.location)));
      if (clean(item.notes).trim()) lines.push('DESCRIPTION:' + escapeEvent(clean(item.notes).trim()));
      if (url) lines.push('URL:' + url);
      if (item.reminder != null && item.reminder !== '') {
        const mins = Number(item.reminder);
        if (!Number.isSafeInteger(mins) || mins < 0) throw new RangeError('Choose a reminder in whole minutes before the start.');
        lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:' + (mins ? '-' : '') + 'PT' + mins + 'M',
          'DESCRIPTION:' + escapeEvent(title), 'END:VALARM');
      }
      lines.push('END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  }

  function csvField(value) {
    if (Number.isFinite(value)) return String(value);
    let text = clean(value);
    // CSV quoting alone cannot prevent a spreadsheet from running a formula.
    // Inspect an NFKC copy, preserving the user's actual spelling in the export.
    if (/^[\s\p{Cf}]*[=+@-]|^[\t\n]/u.test(text.normalize('NFKC'))) text = "'" + text;
    return '"' + text.replace(/"/g, '""').replace(/\n/g, '\r\n') + '"';
  }

  function csv(records) {
    const rows = [['Title', 'Category', 'Date', 'Time', 'Amount', 'Currency', 'Location', 'URL',
      'Notes', 'Tags', 'Source file', 'Added (UTC)', 'Status', 'Starred', 'Reminder (minutes)', 'ID']];
    for (const item of records) {
      const added = Number.isFinite(item.createdAt) ? new Date(item.createdAt) : null;
      rows.push([item.title, item.category, item.date, item.time, Number.isFinite(item.amount) ? item.amount : '',
        item.currency, item.location, link(item.url), item.notes, tagsOf(item).join(', '), item.filename,
        added && Number.isFinite(added.getTime()) ? added.toISOString() : '', item.status,
        item.starred ? 'Yes' : 'No', item.reminder, item.id]);
    }
    return '\uFEFF' + rows.map(row => row.map(csvField).join(',')).join('\r\n') + '\r\n';
  }

  const api = Object.freeze({ calendar, csv, maps, link, summary });
  root.ShotActions = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(globalThis);
