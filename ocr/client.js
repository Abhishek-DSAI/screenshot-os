(() => {
  'use strict';
  const vendorURL = new URL('vendor.js', document.currentScript?.src || new URL('ocr/client.js', document.baseURI));
  let loading;
  async function loadEngine() {
    if (globalThis.ProofAdOCRSource) return;
    if (!loading) {
      loading = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = vendorURL.href;
        script.onload = () => globalThis.ProofAdOCRSource ? resolve() : script.onerror();
        script.onerror = () => {
          loading = null;
          reject(Error('The local OCR model is missing. Keep ocr/vendor.js with this app or paste the text.'));
        };
        document.head.append(script);
      });
    }
    return loading;
  }

  async function prepare(file) {
    if (!(file instanceof Blob) || !/^image\/(png|jpe?g|webp)$/i.test(file.type)) {
      throw Error('Choose a PNG, JPG or WebP screenshot.');
    }
    if (file.size > 12 * 1024 * 1024) throw Error('Choose an image of 12 MB or less.');
    const image = await createImageBitmap(file).catch(() => {
      throw Error('Could not open this image. Try a different PNG, JPG or WebP.');
    });
    try {
      const scale = Math.min(2, 2200 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw Error('Could not process this image. Try a smaller crop.');
      return blob.arrayBuffer();
    } finally {
      image.close();
    }
  }

  async function read(file, onProgress = () => {}, lang = 'en') {
    onProgress(0);
    const png = await prepare(file);
    onProgress(0.05);
    await loadEngine();
    const src = URL.createObjectURL(new Blob([globalThis.ProofAdOCRSource], {type: 'text/javascript'}));
    let worker, timer;
    try {
      worker = new Worker(src);
      let last = 0.05;
      return await new Promise((resolve, reject) => {
        timer = setTimeout(() => reject(Error('Reading took too long. Try a smaller crop.')), 60000);
        worker.onerror = () => reject(Error('Local OCR could not start. Try a recent browser or enter the text.'));
        worker.onmessage = ({data}) => {
          if (data.error) return reject(Error(data.error));
          if (typeof data.text === 'string') {
            if (!data.text) return reject(Error('No text found. Try a closer crop or enter the text.'));
            onProgress(1);
            resolve(data.text);
          } else if (data.progress > last) {
            last = Math.min(0.99, data.progress);
            onProgress(last);
          }
        };
        worker.postMessage({png, lang}, [png]);
      });
    } finally {
      clearTimeout(timer);
      worker?.terminate();
      URL.revokeObjectURL(src);
    }
  }
  globalThis.ScreenOCR = Object.freeze({read});
})();

