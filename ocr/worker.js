// Bundled after the Tesseract WebAssembly core and compressed language data.
async function unpack(base64) {
  let bytes;
  if (Uint8Array.fromBase64) {
    bytes = Uint8Array.fromBase64(base64);
  } else {
    const raw = atob(base64);
    bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  }
  const data = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(data).arrayBuffer());
}

self.onmessage = async ({data: {png, lang}}) => {
  try {
    const core = await TesseractCore({
      TesseractProgress: percent => postMessage({progress: 0.45 + 0.53 * percent / 100})
    });
    postMessage({progress: 0.2});
    for (const code of ['eng', 'hin']) {
      core.FS.writeFile('/' + code + '.traineddata', await unpack(models[code]));
    }
    postMessage({progress: 0.33});
    const api = new core.TessBaseAPI();
    // OEM 1 runs LSTM. PSM 11 finds separated headlines and captions.
    if (api.Init(null, lang === 'hi' ? 'hin+eng' : 'eng+hin', 1) !== 0) throw Error();
    api.SetVariable('tessedit_pageseg_mode', '11');
    api.SetVariable('user_defined_dpi', '300');
    core.FS.writeFile('/input', new Uint8Array(png));
    if (api.SetImageFile(1, 0) === 1) throw Error();
    postMessage({progress: 0.45});
    api.Recognize(null);
    let text = api.GetUTF8Text().trim();
    if (!text) {
      api.SetVariable('tessedit_pageseg_mode', '6');
      api.SetImageFile(1, 0);
      api.Recognize(null);
      text = api.GetUTF8Text().trim();
    }
    api.End();
    postMessage({text: text.replace(/\n{2,}/g, '\n')});
  } catch {
    postMessage({error: 'Could not recognize this image. Try a clearer crop or enter the text manually.'});
  }
};
