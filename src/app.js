'use strict';
const $=id=>document.getElementById(id);
const store=ShotStore, act=ShotActions, modal=$('modal'), detail=$('details'), menu=$('popup');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function icon(key,cls=''){
  return `<svg aria-hidden="true" class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">${glyphs[key]||glyphs.FileText}</svg>`;
}
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i));
const cat={
  events:['Events','CalendarDays','#7655df','Event','CalendarPlus','Add to calendar','Calendar'],
  travel:['Travel','Plane','#307bee','Travel','BellPlus','Set reminder','Trips'],
  shopping:['Shopping','ShoppingBag','#db599a','Shopping','Heart','Add to wishlist','Wishlist'],
  receipts:['Receipts','ReceiptText','#159969','Receipt','Wallet','Log expense','Expenses'],
  places:['Places','MapPin','#ec7548','Place','MapPinPlus','Save place','Saved places'],
  tasks:['Tasks','SquareCheck','#d6911d','Task','ListChecks','Create task','Tasks'],
  jobs:['Jobs','BriefcaseBusiness','#368da7','Job','BriefcaseBusiness','Track application','Applications'],
  notes:['Notes','StickyNote','#7a8296','Note','BookmarkPlus','Save note','Notes']
};
const navs={all:['All screenshots','Images'],starred:['Starred','Star'],upcoming:['Upcoming','CalendarClock'],saved:['Saved actions','Bookmark'],archive:['Archive','Archive']};
const sorts={new:'Newest first',old:'Oldest first',az:'Title A–Z',due:'By date'};
let records=[],view='all',sort='new',mode='grid',selecting=false,chosen=new Set(),persistent=false,filtered=[],savedGroup='',demoTime;
let thumbs=new Map(),prefs={language:'en',reminder:30},noticeId;
const when=()=>new Date().toLocaleDateString('sv-SE');
const timed=c=>['events','travel','tasks','jobs'].includes(c);
const live=r=>r.status!=='archived';
const sample=r=>r.sample!=null;
const find=id=>records.find(r=>r.id===id);
function match(r,v){
  if(v==='archive')return !live(r);
  return live(r)&&(v==='all'||(v==='starred'&&r.starred)||(v==='upcoming'&&r.date>=when()&&timed(r.category)&&!r.completed&&r.stage!=='Closed')||
    (v==='saved'&&r.status==='saved')||v===r.category);
}
function fmtDate(iso){
  if(!iso)return '';
  const d=new Date(iso+'T12:00:00');
  return d.toLocaleDateString('en-GB',{day:'numeric',month:'short',...(d.getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{})});
}
function fmtTime(s){if(!s)return '';const h=Number(s.slice(0,2));return (h%12||12)+s.slice(2)+(h<12?' AM':' PM');}
function price(r){
  if(r.amount==null)return '';
  if(!r.currency)return r.amount.toLocaleString('en-IN')+' · Check currency';
  try{return r.amount.toLocaleString('en-IN',{style:'currency',currency:r.currency,minimumFractionDigits:Number.isInteger(r.amount)?0:2,maximumFractionDigits:2});}
  catch{return r.currency+' '+r.amount;}
}
function ago(ts){
  let m=Math.floor((Date.now()-ts)/60000);
  return m<1?'Just now':m<60?m+'m ago':m<1440?Math.floor(m/60)+'h ago':m<2880?'Yesterday':m<10080?Math.floor(m/1440)+'d ago':new Date(ts).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
}
function description(r){
  let pieces=[];
  if(timed(r.category))pieces=[(r.category==='tasks'&&r.date?'Due ':'')+fmtDate(r.date),fmtTime(r.time),r.category==='events'?r.location?.split(',').pop().trim():r.location];
  if(r.category==='places')pieces=[r.location];
  if(r.category==='shopping'||r.category==='receipts')pieces=[price(r),r.category==='receipts'?fmtDate(r.date):''];
  return pieces.filter(Boolean).join('  ·  ')||r.notes?.split('\n')[0]||r.filename;
}
function notify(text,action='',fn){
  clearTimeout(noticeId);
  const el=$('notice');el.innerHTML=`<span>${esc(text)}</span>${action?'<button>'+esc(action)+'</button>':''}`;
  if(fn)el.querySelector('button').onclick=()=>{el.hidden=true;fn();};
  el.hidden=false;noticeId=setTimeout(()=>el.hidden=true,action?6500:3400);
}
function fail(err){
  const s=err?.name==='QuotaExceededError'?'Browser storage is full. Free some space before trying again.':err?.message||String(err);
  const errbox=document.querySelector('dialog[open] .error');
  if(errbox){errbox.textContent=s;errbox.hidden=false;}
  else notify(s);
}
function dialog(title,body,style=''){
  closePopup();modal.className=style;
  modal.innerHTML=`<div class="between dh"><h2 id="modalHeading">${esc(title)}</h2><button class="sq" data-close aria-label="Close">${icon('X')}</button></div><div class="dcontent">${body}<div class="error" role="alert" hidden></div></div>`;
  if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function actionButtons(label,ico,danger=false){
  return `<div class="dactions flex"><button class="btn outline" type="button" data-close>Cancel</button><button id="confirm" class="btn ${danger?'danger':'primary'}">${icon(ico)}${esc(label)}</button></div>`;
}
for(const box of [modal,detail]){
  box.addEventListener('click',e=>{
    if(e.target.closest('[data-close]'))return box.close();
    if(e.target===box){const r=box.getBoundingClientRect();if(e.clientX<r.x||e.clientY<r.y||e.clientX>r.right||e.clientY>r.bottom)box.close();}
  });
}
function download(content,name,type){
  const b=content instanceof Blob?content:new Blob([content],{type});
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;
  (modal.open?modal:detail.open?detail:document.body).append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
async function copyText(value){
  if(!value)throw Error('There’s no text to copy yet.');
  try{await navigator.clipboard.writeText(value);}
  catch{
    const t=document.createElement('textarea');t.style.cssText='position:fixed;left:-10000px;top:0';
    (modal.open?modal:detail.open?detail:document.body).append(t);t.value=value;t.select();
    const ok=document.execCommand('copy');t.remove();
    if(!ok)throw Error('Clipboard access is blocked. Select and copy the text manually.');
  }
}
function closePopup(){menu.hidden=true;menu.innerHTML='';$('sort').setAttribute('aria-expanded','false');}
function popup(btn,items){
  closePopup();menu.hidden=false;
  menu.innerHTML=items.filter(Boolean).map(([name,title,fn,style])=>`<button class="flex ${style||''}">${icon(name)}${esc(title)}</button>`).join('');
  menu.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{closePopup();Promise.resolve().then(items.filter(Boolean)[i][2]).catch(fail);});
  const b=btn.getBoundingClientRect();
  menu.style.left=Math.max(8,Math.min(innerWidth-menu.offsetWidth-10,b.right-menu.offsetWidth))+'px';
  menu.style.top=Math.max(8,(b.bottom+menu.offsetHeight+12>innerHeight?b.top-menu.offsetHeight-7:b.bottom+7))+'px';
  menu.querySelector('button').focus({preventScroll:true});
}
function filter(){
  const clean=s=>String(s).toLocaleLowerCase().normalize('NFKC').replace(/[,₹$£€#]/g,'').replace(/\s+/g,' ').trim();
  const term=Array.from($('search').value.matchAll(/"([^"]+)"|([^\s"]+)/g),x=>clean(x[1]||x[2])).filter(Boolean);
  filtered=records.filter(r=>{
    if(!match(r,view)||(view==='saved'&&savedGroup&&savedGroup!==r.category))return false;
    if(!term.length)return true;
    const group=cat[r.category];
    const text=clean([r.title,r.location,r.filename,r.notes,r.date,fmtDate(r.date),r.time,price(r),r.currency,r.url,...r.tags,r.text,group[0],group[3],group[6],r.stage].join(' '));
    return term.every(q=>text.includes(q));
  });
  filtered.sort((a,b)=>{
    if(sort==='az')return a.title.localeCompare(b.title);
    if(sort==='old')return a.createdAt-b.createdAt;
    if(sort==='due')return ((a.date||'9999')+a.time).localeCompare((b.date||'9999')+b.time);
    return b.createdAt-a.createdAt;
  });
}
function navigation(){
  const button=([key,[name,ico,color]])=>{
    const count=records.filter(r=>match(r,key)).length;
    return `<button class="nav" data-view="${key}" ${view===key?'aria-current="page"':''}>
      ${color?`<span style="--tone:${color}" class="cat-icon">${icon(ico)}</span>`:icon(ico)}${name}<span class="num">${count||''}</span></button>`;
  };
  $('library').innerHTML=Object.entries(navs).map(button).join('');
  $('categories').innerHTML=Object.entries(cat).map(button).join('');
  $('examples').innerHTML=`<button class="nav" data-cmd="examples">${icon('Shapes')}${records.some(sample)?'Manage samples':'Try sample inbox'}</button>`;
}
function card(r){
  const [name,ico,color,label,ai,action,group]=cat[r.category];
  const picked=chosen.has(r.id),saved=r.status==='saved',arch=!live(r);
  const completed=saved&&(r.completed||r.category==='receipts'||r.category==='shopping'||r.category==='places'||r.category==='notes');
  const labelAction=arch?'Restore':saved?r.completed?'Completed':r.category==='tasks'?'Mark complete':r.category==='jobs'?'Update status':r.category==='shopping'?'In wishlist':r.category==='receipts'?'Expense logged':r.category==='places'?'Place saved':r.category==='events'||r.category==='travel'?'Calendar file':'Note saved':action;
  const aiIcon=arch?'ArchiveRestore':saved?completed?'CircleCheck':r.category==='tasks'?'Check':r.category==='jobs'?'Briefcase':ai:ai;
  const title=esc(r.title),id=esc(r.id),src=thumbs.get(r.id);
  return `<article class="item ${picked?'chosen':''}" data-item="${id}" style="--tone:${color}">
    <button class="preview" data-action="open" aria-label="Open ${title}">${src?`<img src="${src}" class="${sample(r)?'sample':''}" loading="lazy" alt="">`:icon('Image')}</button>
    ${selecting?`<button class="star pick" aria-label="Select ${title}" aria-pressed="${picked}" data-action="open">${icon(picked?'Check':'Square')}</button>`:`<button class="star" aria-label="${r.starred?'Unstar':'Star'} ${title}" title="${r.starred?'Remove star':'Star'}" aria-pressed="${r.starred}" data-action="star">${icon('Star')}</button>`}
    <div class="info">
      <div class="between meta"><span class="chip flex">${icon(ico)}${label}</span><span title="${esc(new Date(r.createdAt).toLocaleString())}">${ago(r.createdAt)}</span></div>
      <h3><button class="title" data-action="open" title="${title}">${title}</button></h3>
      <div class="desc" title="${esc(description(r))}">${esc(description(r))}</div>
    </div>
    <div class="between cardfoot">
      <button class="act flex ${completed?'complete':''}" data-action="primary">${icon(aiIcon)}${labelAction}</button>
      <button class="sq" aria-label="Options for ${title}" data-action="more">${icon('Ellipsis')}</button>
    </div>
  </article>`;
}
function scope(){
  const n=$('scope');n.innerHTML='';
  if(view==='saved'&&records.some(r=>r.status==='saved')){
    const cats=Object.keys(cat).filter(c=>records.some(r=>r.category===c&&r.status==='saved'));
    n.innerHTML=`<div class="groups flex">${['',...cats].map(c=>`<button class="flex ${c===savedGroup?'active':''}" data-group="${c}">${c?cat[c][6]:'All actions'}</button>`).join('')}</div>`;
  }
  const expense=view==='receipts'||(view==='saved'&&savedGroup==='receipts');
  if(expense||view==='upcoming'||view==='saved'){
    let summary=view==='upcoming'?'Upcoming dates from your screenshots. Verify times before importing.':'Review your saved actions and export them anytime.';
    if(expense){
      const totals={};
      for(const r of filtered)if(r.status==='saved'&&r.amount!=null)totals[r.currency]=(totals[r.currency]||0)+r.amount;
      const sum=Object.keys(totals).map(currency=>price({amount:totals[currency],currency})).join(' + ');
      summary=sum?'Logged expenses · '+sum:'Log an expense to include its amount in your total.';
    }
    if(filtered.length)n.insertAdjacentHTML('beforeend',`<div class="summary between"><span>${esc(summary)}</span><button class="link flex" id="exportView">${icon('Download')}${view==='upcoming'?'Calendar':'Export CSV'}</button></div>`);
    if($('exportView'))$('exportView').onclick=()=>view==='upcoming'?downloadCal(filtered):exportCsv(filtered);
  }
}
function render(){
  filter();navigation();scope();
  const name=(navs[view]||cat[view])[0];
  $('heading').textContent=name;
  document.title=name+' · Screenshot OS';
  $('count').textContent=filtered.length;
  $('clear').hidden=!$('search').value;
  $('shortcut').hidden=!!$('search').value;
  $('sort').querySelector('span').textContent=sorts[sort];
  $('grid').setAttribute('aria-pressed',mode==='grid');$('list').setAttribute('aria-pressed',mode==='list');
  $('select').innerHTML=icon(selecting?'X':'SquareCheck')+(selecting?'Done':'Select');
  $('select').disabled=!filtered.length&&!selecting;
  const list=$('gallery');list.className=mode+(selecting?' selecting':'');
  list.innerHTML=filtered.map(card).join('');
  if(!filtered.length){
    const searching=$('search').value.trim();
    const hints={all:'Drop an image here, paste from your clipboard or add a file.',archive:'Screenshots you archive will appear here.',upcoming:'Add screenshots with event dates, deadlines or travel plans.',starred:'Use the star on a screenshot to keep it here.',saved:'Take an action on a screenshot to see it here.'};
    list.innerHTML=`<div class="empty"><div>${icon(searching?'Search':(navs[view]||cat[view])[1])}</div><h2>${searching?'No matching screenshots':view==='all'?'Add your first screenshot':'Nothing here yet'}</h2><p>${searching?'Try another keyword or clear your search.':hints[view]||'Screenshots in this category will appear here.'}</p>
    <button class="btn primary" data-cmd="${searching?'clear':view==='all'||cat[view]?'add':'all'}">${searching?'Clear search':view==='all'||cat[view]?'Add screenshots':'All screenshots'}</button></div>`;
  }
  renderSelection();
}
function renderSelection(){
  $('batch').hidden=!selecting;
  if(!selecting)return;
  const selected=filtered.filter(r=>chosen.has(r.id)),n=selected.length;
  $('batch').innerHTML=`<b>${n} selected</b><button class="link" data-bulk="all">${n&&n===filtered.length?'Clear selection':'Select all'}</button>
    <div class="flex">
    ${selected.some(r=>r.date&&timed(r.category))?`<button class="btn outline" data-bulk="cal">${icon('CalendarPlus')}Calendar</button>`:''}
    <button class="btn outline" data-bulk="csv" ${n?'':'disabled'}>${icon('Download')}Export</button>
    <button class="btn outline" data-bulk="archive" ${n?'':'disabled'}>${icon('Archive')}${view==='archive'?'Restore':'Archive'}</button>
    <button class="btn outline red" data-bulk="delete" aria-label="Delete selected" ${n?'':'disabled'}>${icon('Trash2')}</button></div>`;
}
function resetSelection(){selecting=false;chosen.clear();}
function goto(v){
  view=v;sort=view==='upcoming'?'due':'new';savedGroup='';$('search').value='';
  resetSelection();closeSidebar();render();window.scrollTo(0,0);
}
async function write(r){
  await store.put(r);
  const i=records.findIndex(x=>x.id===r.id);
  if(i>=0)records[i]=r;else records.unshift(r);
}
function setThumb(id,blob){if(thumbs.has(id))URL.revokeObjectURL(thumbs.get(id));if(blob)thumbs.set(id,URL.createObjectURL(blob));else thumbs.delete(id);}
async function star(r){await write({...r,starred:!r.starred});render();}
function exportCsv(list){download(act.csv(list),'ScreenshotOS.csv','text/csv;charset=utf-8');}
function downloadCal(list){download(act.calendar(list),'ScreenshotOS.ics','text/calendar;charset=utf-8');notify('Calendar file created. Open it to import.');}
async function archive(list){
  const restore=list[0].status==='archived';
  for(const item of list)await write({...item,status:restore?item.beforeArchive||'inbox':'archived',beforeArchive:item.status});
  resetSelection();render();
  notify((restore?'Restored ':'Archived ')+list.length+' screenshot'+(list.length===1?'': 's'), 'Undo',async()=>{
    for(const old of list){const r=find(old.id);if(r)await write({...r,status:old.status,beforeArchive:old.beforeArchive});}render();
  });
}
async function erase(list){
  for(const r of list){await store.remove(r.id);setThumb(r.id);}
  const ids=new Set(list.map(i=>i.id));
  records=records.filter(r=>!ids.has(r.id));resetSelection();render();
}
function askErase(list){
  dialog('Delete '+list.length+' screenshot'+(list.length===1?'':'s')+'?',`<p>The image, extracted text and any saved action will be removed from this browser. Files outside the app stay unchanged. This cannot be undone.</p>${actionButtons('Delete','Trash2',true)}`);
  $('confirm').onclick=()=>erase(list).then(()=>{modal.close();notify('Deleted from this device.');}).catch(fail);
}
async function seed(){
  demoTime=Date.now();
  for(const r of Demo.records(demoTime)){
    if(find(r.id))continue;
    const {full,thumb}=await Demo.paint(r);
    await store.put(r,full,thumb);records.push(r);setThumb(r.id,thumb);
  }
  await store.setting('seeded',true);
}
function manageSamples(){
  const data=records.filter(sample);
  dialog('Sample screenshots',`<p>${data.length?'These '+data.length+' fictional examples let you explore actions without uploading private images. Removing them also clears changes you made to the examples.':'Load 10 fictional screenshots with editable text, dates, prices and suggested actions.'} Your own screenshots stay unchanged.</p>
  ${actionButtons(data.length?'Remove samples':'Load samples',data.length?'Trash2':'Images',!!data.length)}`);
  $('confirm').onclick=async()=>{
    $('confirm').disabled=true;
    try{if(data.length)await erase(data);else await seed();modal.close();goto('all');}
    catch(e){fail(e);$('confirm').disabled=false;}
  };
}
function help(){
  dialog('How Screenshot OS works',`<div class="steps">
    <h3>1. Add screenshots</h3><p>Drop images onto the library, paste with Ctrl + V or choose several files. The first ten examples are fictional and can be removed using Manage samples.</p>
    <h3>2. Check the details</h3><p>Local text recognition reads English and Hindi. The app suggests a category and pulls out dates, prices and locations. Open a screenshot to correct details or edit the extracted text.</p>
    <h3>3. Take an action</h3><p>Save a place, log an expense or track a job. For events, download a calendar file and open it to import the reminder. The browser does not send alerts in the background.</p>
    <h3>4. Find it later</h3><p>Search the current view by text, price, tag or date. Use double quotes for an exact phrase. Select multiple screenshots to export a CSV or calendar file.</p></div>
    <div class="noticebox">${icon('ShieldCheck')}<span>Images and text stay in this browser. External links and map searches open only when you choose them.</span></div>`);
}
function reminderOptions(value){
  return [['','No reminder'],[0,'At start time'],[15,'15 minutes before'],[30,'30 minutes before'],[60,'1 hour before'],[1440,'1 day before']].map(([n,txt])=>`<option value="${n}" ${String(n)===String(value??'')?'selected':''}>${txt}</option>`).join('');
}
function settings(){
  dialog('Settings',`<div class="fields"><label>Text recognition<select id="language"><option value="en">English and Hindi</option><option value="hi" ${prefs.language==='hi'?'selected':''}>Hindi first</option></select></label>
    <label>Default calendar reminder<select id="reminder">${reminderOptions(prefs.reminder)}</select></label></div>
    <div class="noticebox">${icon('HardDrive')}<span>${persistent?'Screenshots and details are stored in this browser profile. Clearing browser data or moving the app may make them inaccessible.':'Storage is blocked. Changes will last only until you reload or close this tab.'} Anyone using this profile can access the files.</span></div>
    <button class="link flex" id="csvAll">${icon('FileDown')}Export library details as CSV</button>
    ${actionButtons('Save settings','Check')}`);
  $('csvAll').onclick=()=>exportCsv(records);
  $('confirm').onclick=async()=>{
    const v=$('reminder').value;
    prefs={language:$('language').value,reminder:v===''?null:Number(v)};
    try{await store.setting('prefs',prefs);modal.close();notify('Settings saved.');}catch(e){fail(e);}
  };
}
function closeSidebar(){document.body.classList.remove('drawer');$('scrim').hidden=true;}
$('scrim').onclick=closeSidebar;
const commands={settings,help,examples:manageSamples,all:()=>goto('all'),clear:()=>{$('search').value='';render();},add:()=>openAdd(),
  mobile:()=>{$('scrim').hidden=!document.body.classList.toggle('drawer');}};
document.addEventListener('click',e=>{
  const el=e.target.closest('button');
  if(!menu.contains(e.target)&&!el?.matches('#sort,[data-action="more"]'))closePopup();
  if(el?.dataset.cmd){if(el.dataset.cmd!=='mobile')closeSidebar();commands[el.dataset.cmd]();}
  if(el?.dataset.view)goto(el.dataset.view);
  if(el?.hasAttribute('data-group')){savedGroup=el.dataset.group;resetSelection();render();}
});
document.addEventListener('keydown',e=>{
  if(modal.open||detail.open)return;
  if(e.key==='Escape'){closePopup();closeSidebar();resetSelection();$('search').value='';render();}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('search').focus();$('search').select();}
});
window.addEventListener('resize',()=>{closePopup();if(innerWidth>920)closeSidebar();});
window.addEventListener('scroll',closePopup);
$('search').oninput=()=>{resetSelection();render();};
$('clear').onclick=()=>{commands.clear();$('search').focus();};
$('sort').onclick=()=>{
  if(!menu.hidden)return closePopup();
  popup($('sort'),Object.entries(sorts).map(([k,l])=>[sort===k?'Check':'ArrowUpDown',l,()=>{sort=k;render();}]));
  $('sort').setAttribute('aria-expanded','true');
};
for(const m of ['grid','list'])$(m).onclick=()=>{mode=m;render();store.setting('mode',m).catch(fail);};
$('select').onclick=()=>{selecting=!selecting;chosen.clear();render();};
$('batch').onclick=async e=>{
  const key=e.target.closest('[data-bulk]')?.dataset.bulk;if(!key)return;
  const items=filtered.filter(r=>chosen.has(r.id));
  try{
    if(key==='all'){if(chosen.size===filtered.length)chosen.clear();else filtered.forEach(r=>chosen.add(r.id));render();}
    if(key==='archive')await archive(items);
    if(key==='csv')exportCsv(items);
    if(key==='cal')downloadCal(items.filter(r=>r.date&&timed(r.category)));
    if(key==='delete')askErase(items);
  }catch(err){fail(err);}
};
$('gallery').onclick=async e=>{
  const item=e.target.closest('[data-item]');if(!item)return;
  const r=find(item.dataset.item);if(!r)return;
  const b=e.target.closest('button'),cmd=b?.dataset.action||'open';
  if(selecting){chosen.has(r.id)?chosen.delete(r.id):chosen.add(r.id);render();return;}
  try{
    if(cmd==='star'){await star(r);return;}
    if(cmd==='more'){
      popup(b,[['Pencil','Review details',()=>openDetail(r)],['Copy','Copy text',async()=>{await copyText(r.text||act.summary(r));notify('Text copied.');}],
        ['Download','Download image',async()=>download(await store.image(r.id),r.filename)],
        [live(r)?'Archive':'ArchiveRestore',live(r)?'Archive':'Restore',()=>archive([r])],['Trash2','Delete',()=>askErase([r]),'red']]);return;
    }
    if(cmd==='primary'&&!live(r)){await archive([r]);return;}
    if(cmd==='primary'&&r.status==='saved'&&r.category==='tasks'){
      await write({...r,completed:!r.completed});render();notify(r.completed?'Task reopened.':'Task completed.');return;
    }
    openDetail(r,cmd==='primary');
  }catch(err){fail(err);}
};
async function start(){
  persistent=await store.open();
  if(!persistent)$('privacy').textContent='Storage unavailable. Screenshots are temporary in this tab.';
  prefs={...prefs,...await store.setting('prefs')};
  mode=await store.setting('mode')==='list'?'list':'grid';
  records=await store.list();
  await Promise.all(records.map(async r=>setThumb(r.id,await store.image(r.id,true))));
  if(!await store.setting('seeded'))await seed();
  render();
}
const ready=start().catch(e=>{$('gallery').innerHTML='<p>Could not open the library. Reload to try again.</p>';fail(e);});
