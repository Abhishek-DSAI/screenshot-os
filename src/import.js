'use strict';
const waiting=[];
let importing=false,dropping=0,inBatch=0;
function openAdd(){
  dialog('Add screenshots',`<p>Choose one or more images. Screenshot OS reads the text and suggests actions on this device.</p>
    <div class="dropbox" id="dropbox">${icon('ImagePlus')}<strong>Drop screenshots here</strong><span>PNG, JPG or WebP · Up to 12 MB each</span>
      <button type="button" class="btn primary" id="browse">${icon('FolderOpen')}Browse files</button></div>
    <div class="paste flex">${icon('ClipboardPaste')}<span>You can also paste an image with <kbd>Ctrl</kbd> + <kbd>V</kbd>.</span></div>
    <div class="noticebox">${icon('LockKeyhole')}<span>Stored in this browser. You can delete any screenshot and its extracted details from the library.</span></div>`,'addbox');
  $('browse').onclick=()=>$('files').click();
  const zone=$('dropbox');
  zone.ondragover=e=>{e.preventDefault();zone.classList.add('over');};
  zone.ondragleave=()=>zone.classList.remove('over');
}
$('add').onclick=openAdd;
$('files').onchange=e=>{const files=[...e.target.files];e.target.value='';addFiles(files);};
document.addEventListener('paste',e=>{
  const files=[...(e.clipboardData?.files||[])];
  if(!files.length||detail.open||(modal.open&&!$('browse')))return;
  e.preventDefault();addFiles(files);
});
function canDrop(e){return !detail.open&&(!modal.open||$('browse'))&&e.dataTransfer?.types.includes('Files');}
window.addEventListener('dragenter',e=>{
  if(!canDrop(e))return;
  dropping++;if(!modal.open)$('drop').hidden=false;
});
window.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault();});
window.addEventListener('dragleave',()=>{dropping=Math.max(0,dropping-1);if(!dropping)$('drop').hidden=true;});
window.addEventListener('drop',e=>{
  if(!e.dataTransfer?.types.includes('Files'))return;
  e.preventDefault();$('drop').hidden=true;dropping=0;
  if(canDrop(e))addFiles([...e.dataTransfer.files]);
});
function progress(label,n,name,value){
  const area=$('uploadProgress');area.hidden=false;
  area.innerHTML=`<div class="flex">${icon('ScanText')}<div><b>${esc(label)} · ${n} of ${inBatch}</b><small>${esc(name)}</small></div>
    <span>${Math.floor(100*value)}%</span></div><progress max="1" value="${value}"></progress>`;
}
async function addFiles(files){
  if(!files.length)return;
  if(modal.open&&$('browse'))modal.close();
  waiting.push(...files);inBatch+=files.length;
  if(importing)return;
  importing=true;
  await ready;
  goto('all');
  let imported=[],duplicate=0,problems=[],manual=0;
  while(waiting.length){
    const n=inBatch-waiting.length+1,file=waiting.shift();
    const filename=file.name||'Pasted screenshot.png';
    try{
      progress('Preparing',n,filename,0);
      const {hash,thumb,width,height}=await store.prepare(file);
      if(records.some(r=>r.hash===hash)){duplicate++;continue;}
      let text='',recognitionError='';
      try{
        text=await ScreenOCR.read(file,p=>progress('Reading screenshot',n,filename,p),prefs.language);
      }catch(e){recognitionError=e.message;manual++;}
      const data=ShotExtract.analyze(text,{filename});
      const record={...data,id:crypto.randomUUID?.()||'snap-'+Date.now()+'-'+Math.random().toString(32).slice(2),
        hash,filename,width,height,text,createdAt:Date.now(),status:'inbox',starred:false,reminder:prefs.reminder};
      if(recognitionError){record.evidence=recognitionError;record.confidence='low';}
      await store.put(record,file,thumb);setThumb(record.id,thumb);
      records.unshift(record);imported.push(record);render();
    }catch(e){problems.push({filename,error:e.message});}
  }
  inBatch=0;importing=false;$('uploadProgress').hidden=true;
  const summary=[imported.length?imported.length+' added':'',duplicate?duplicate+' duplicate'+(duplicate===1?'':'s')+' skipped':'',
    manual?manual+' need manual review':'',problems.length?problems.length+' failed':''].filter(Boolean).join(' · ');
  if(problems.length){
    const show=()=>dialog('Import results',`<p>${esc(summary)}</p>${problems.map(p=>`<p class="problem"><b>${esc(p.filename)}</b><br>${esc(p.error)}</p>`).join('')}<div class="dactions flex"><button class="btn primary" data-close>Done</button></div>`);
    if(!modal.open&&!detail.open)show();else notify(summary,'Details',show);
  }else if(imported.length)notify(summary,'Review',()=>{const target=find(imported[0].id);if(target)openDetail(target);});
  else notify(summary||'No images added.');
}
