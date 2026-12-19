/* The inbox reads only metadata. Originals and previews stay in separate stores. */
(function (root) {
  'use strict';
  const stores = ['records', 'originals', 'thumbs', 'settings'];
  const memory = Object.fromEntries(stores.map(name => [name, new Map()]));
  let opening;

  function connect() {
    if (opening) return opening;
    opening = new Promise(resolve => {
      let request, unavailable = false;
      function fallback() {
        unavailable = true;
        resolve(null);
      }
      try {
        request = root.indexedDB.open('screenshot-os', 1);
      } catch {
        fallback();
        return;
      }
      request.onupgradeneeded = () => {
        const db = request.result;
        for (const name of stores) {
          if (!db.objectStoreNames.contains(name)) db.createObjectStore(name);
        }
      };
      request.onerror = request.onblocked = fallback;
      request.onsuccess = () => {
        const db = request.result;
        if (unavailable) return db.close();
        db.onversionchange = () => { db.close(); opening = null; };
        db.onclose = () => { opening = null; };
        resolve(db);
      };
    });
    return opening;
  }

  // Each write is atomic across metadata and any accompanying images.
  // Once IndexedDB opens successfully, surface write failures to the caller.
  async function execute(...commands) {
    const db = await connect();
    if (!db) {
      // Snapshot writes just like IndexedDB, even if the caller mutates its data.
      for (const [name, action, value, key] of structuredClone(commands)) {
        const entries = memory[name];
        if (action === 'get') return structuredClone(entries.get(value));
        if (action === 'getAll') return structuredClone([...entries.values()]);
        if (action === 'put') entries.set(key, value);
        if (action === 'delete') entries.delete(value);
      }
      return;
    }
    const write = commands.some(([, action]) => action === 'put' || action === 'delete');
    return new Promise((resolve, reject) => {
      const tx = db.transaction(commands.map(([name]) => name), write ? 'readwrite' : 'readonly');
      let result;
      tx.oncomplete = () => resolve(write ? undefined : result.result);
      tx.onabort = () => reject(tx.error || new Error('The local save was interrupted.'));
      try {
        for (const [name, action, ...args] of commands) {
          result = tx.objectStore(name)[action](...args);
        }
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
  }

  async function list() {
    const records = await execute(['records', 'getAll']);
    return records.sort((a, b) => b.createdAt - a.createdAt);
  }

  async function put(record, original, thumb) {
    if (typeof record?.id !== 'string' || !record.id) throw new Error('A screenshot needs an ID.');
    const metadata = Object.fromEntries(Object.entries(record).filter(([, v]) => !(v instanceof Blob)));
    const commands = [['records', 'put', metadata, record.id]];
    for (const [name, blob] of [['originals', original], ['thumbs', thumb]]) {
      if (blob == null) continue;
      if (!(blob instanceof Blob)) throw new TypeError('Expected image data.');
      commands.push([name, 'put', blob, record.id]);
    }
    await execute(...commands);
  }

  function remove(id) {
    return execute(['records', 'delete', id], ['originals', 'delete', id], ['thumbs', 'delete', id]);
  }

  async function image(id, thumb = false) {
    return (await execute([thumb ? 'thumbs' : 'originals', 'get', id])) ?? null;
  }

  function setting(key, value) {
    return arguments.length === 1
      ? execute(['settings', 'get', key])
      : execute(['settings', 'put', value, key]);
  }

  async function fingerprint(bytes) {
    if (root.crypto?.subtle) {
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
    }
    // Duplicate detection only, for browsers without a secure context.
    let a = 2166136261, b = 5381;
    for (const byte of new Uint8Array(bytes)) {
      a = Math.imul(a ^ byte, 16777619);
      b = Math.imul(b, 33) ^ byte;
    }
    return [bytes.byteLength, a >>> 0, b >>> 0].join('-');
  }

  async function prepare(file) {
    if (!(file instanceof Blob) || !/^image\/(png|jpeg|webp)$/i.test(file.type)) {
      throw new Error('Choose a PNG, JPG or WebP screenshot.');
    }
    if (!file.size) throw new Error('This image is empty.');
    if (file.size > 12 * 1024 * 1024) throw new Error('Choose an image of 12 MB or less.');
    const bytes = await file.arrayBuffer();
    const header = new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 12));
    const sig = String.fromCharCode(...header);
    if (!(sig.startsWith('\x89PNG\r\n\x1a\n') || sig.startsWith('\xff\xd8\xff') ||
          (sig.startsWith('RIFF') && sig.slice(8) === 'WEBP'))) {
      throw new Error('This file is not a valid PNG, JPG or WebP image.');
    }
    const hash = await fingerprint(bytes);
    const bitmap = await createImageBitmap(file).catch(() => {
      throw new Error('Could not read this image. Try a different screenshot.');
    });
    try {
      const { width, height } = bitmap;
      const scale = Math.min(1, 740 / Math.max(width, height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const thumb = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .9));
      if (!thumb) throw new Error('Could not create a preview for this screenshot.');
      return { hash, thumb, width, height };
    } finally {
      bitmap.close();
    }
  }

  root.ShotStore = Object.freeze({ open: async () => !!(await connect()), list, put, remove, image, setting, prepare });
})(globalThis);
