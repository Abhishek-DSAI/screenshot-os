// Compile the standalone app with all assets. No downloads or build dependencies.
const fs=require('node:fs'), path=require('node:path');
process.chdir(__dirname);
const read=file=>fs.readFileSync(file,'utf8');
const data=(file,mime)=>'data:'+mime+';base64,'+fs.readFileSync(file,'base64');
fs.writeFileSync('assets/collection.js','const sampleCollection='+JSON.stringify(data('assets/collection.png','image/png'))+';\n');
const css=read('src/ui.css').replace('../assets/dm-sans-latin-wght-normal.woff2',data('assets/dm-sans-latin-wght-normal.woff2','font/woff2'));
const notices=['assets/dm-sans-LICENSE.txt','assets/lucide-LICENSE.txt','ocr/NOTICE.md','ocr/Apache-2.0.txt'].map(f=>f+'\n'+read(f)).join('\n\n');
const scripts=[];
const html=read('index.html')
  .replaceAll('assets/mark.svg',data('assets/mark.svg','image/svg+xml'))
  .replace('<link rel="stylesheet" href="src/ui.css">',()=>'<style>'+css+'</style>')
  .replace(/<script defer src="([^"]+)"><\/script>/g,(_,file)=>{
    if(file==='ocr/client.js')scripts.push(read('ocr/vendor.js'));
    scripts.push(read(file));return '';
  })
  .replace('</body>',()=>'<script type="text/plain" id="notices">'+notices.replaceAll('</script','<\\/script')+'</script>\n'+
    scripts.map(s=>'<script>\n'+s.replaceAll('</script','<\\/script')+'\n</script>').join('\n')+'\n</body>');
fs.writeFileSync('ScreenshotOS.html',html);
console.log('Built ScreenshotOS.html ('+(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB)');
