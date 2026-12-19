'use strict';
let imageURI='',activeId='';
function openDetail(r,action=false){
  if(!r)return;
  activeId=r.id;
  closePopup();
  detail.innerHTML=`
    <div class="dh between">
      <div class="flex"><h2 id="detailHeading">Screenshot details</h2>${sample(r)?'<span class="demo">Sample</span>':''}</div>
      <div class="flex"><button class="sq" aria-label="Previous screenshot" id="prev">${icon('ChevronLeft')}</button>
      <button class="sq" aria-label="Next screenshot" id="next">${icon('ChevronRight')}</button>
      <button class="sq" data-close aria-label="Close details">${icon('X')}</button></div>
    </div>
    <form id="edit">
      <div class="bodySplit">
        <section class="original">
          <div id="imageBox"><img alt="Original screenshot" id="full"></div>
          <div class="imageTools between">
            <button id="zoom" type="button" class="link flex">${icon('ZoomIn')}Zoom in</button>
            <button id="downloadOriginal" type="button" class="link flex">${icon('Download')}Download image</button>
          </div>
          <p class="filename">${esc(r.filename)} · ${r.width} × ${r.height}</p>
        </section>
        <div id="editor">
          <div class="between tabbar">
            <button type="button" id="detailsTab" aria-pressed="true">${icon('Sparkles')}Details</button>
            <button type="button" id="textTab" aria-pressed="false">${icon('ScanText')}Extracted text</button>
          </div>
          <div id="editFields">
            <div class="fields">
              <label class="dc">Title<input id="title" required maxlength="200" value="${esc(r.title)}"></label>
              <label class="dc">Category<select id="category">${Object.entries(cat).map(([key,info])=>`<option value="${key}" ${r.category===key?'selected':''}>${info[0]}</option>`).join('')}</select></label>
              <label id="dateLabel"><span>Date</span><input type="date" id="date" value="${esc(r.date)}"></label>
              <label id="timeLabel">Time<input type="time" id="time" value="${esc(r.time)}"></label>
              <label id="amountLabel">Amount<input type="number" min="0" step="0.01" id="amount" placeholder="Enter amount" value="${esc(r.amount)}"></label>
              <label id="currencyLabel">Currency<select id="currency"><option value="">Choose</option>${['INR','USD','EUR','GBP','AED','CAD','AUD','JPY','SGD'].map(x=>`<option ${x===r.currency?'selected':''}>${x}</option>`).join('')}</select></label>
              <label id="where" class="dc">Location<input id="location" value="${esc(r.location)}" placeholder="Venue or address"></label>
              <label class="dc" id="reminderRow">Reminder<select id="alarm">${reminderOptions(r.reminder)}</select></label>
              <label class="dc" id="stageRow">Application stage<select id="stage">${['Interested','Applied','Interview','Offer','Closed'].map(x=>`<option ${x===r.stage?'selected':''}>${x}</option>`).join('')}</select></label>
              <label id="doneRow" class="dc flex checkrow"><input type="checkbox" id="done" ${r.completed?'checked':''}>Task completed</label>
              <label class="dc">Notes<textarea id="notes" placeholder="Add notes" rows="2">${esc(r.notes)}</textarea></label>
              <label class="dc" id="linkRow">Link<input id="url" placeholder="https://" value="${esc(r.url)}"></label>
              <label class="dc">Tags<input id="tags" placeholder="Separate tags with commas" value="${esc(r.tags.join(', '))}"></label>
            </div>
            <div class="extra flex">
              <button type="button" class="link flex" id="map">${icon('MapPin')}Open Maps${icon('ArrowUpRight')}</button>
              <button type="button" class="link flex" id="visit">${icon('ExternalLink')}Open link</button>
              <button type="button" class="link flex" id="makeCal">${icon('CalendarPlus')}Calendar file</button>
              ${r.status==='saved'?'<button type="button" id="unsave" class="link flex">Remove saved action</button>':''}
            </div>
          </div>
          <div id="ocrPane" hidden>
            <p class="small">Check the text against the image. Reanalyzing replaces the proposed details with a new suggestion.</p>
            <label class="sr" for="textContent">Recognized text</label>
            <textarea id="textContent" maxlength="30000" rows="12" placeholder="Type or paste the text here">${esc(r.text)}</textarea>
            <div class="between"><button type="button" class="link flex" id="copyText">${icon('Copy')}Copy text</button>
            <button type="button" class="link flex" id="retry">${icon('ScanText')}Read image again</button></div>
            <button type="button" class="btn outline" id="extract">${icon('RefreshCw')}Reanalyze text</button>
          </div>
          <div class="error" role="alert" hidden></div>
        </div>
      </div>
      <div class="detailFooter">
        <div class="hint flex">${icon('Info')}<span id="explain"></span></div>
        <div class="dactions flex">
          <button id="save" class="btn outline" type="submit">Save changes</button>
          <button id="primary" class="btn primary" type="submit"></button>
        </div>
      </div>
    </form>`;
  if(!detail.open)detail.showModal();
  detail.scrollTop=0;
  const error=detail.querySelector('.error');
  const warn=msg=>{error.textContent=msg;error.hidden=false;error.scrollIntoView({block:'nearest'});};
  const pos=filtered.findIndex(x=>x.id===r.id);
  $('prev').disabled=pos<=0;$('next').disabled=pos<0||pos>=filtered.length-1;
  $('prev').onclick=()=>openDetail(filtered[pos-1]);
  $('next').onclick=()=>openDetail(filtered[pos+1]);
  if(imageURI)URL.revokeObjectURL(imageURI);
  const imagePromise=store.image(r.id);
  const shot=$('full');
  imagePromise.then(blob=>{
    if(!blob||shot!==$('full')||!detail.open)return;
    imageURI=URL.createObjectURL(blob);shot.src=imageURI;
  }).catch(e=>warn(e.message));
  $('downloadOriginal').onclick=async()=>{const blob=await imagePromise;if(blob)download(blob,r.filename);};
  $('zoom').onclick=()=>{
    const active=$('imageBox').classList.toggle('zoom');
    $('zoom').innerHTML=icon(active?'ZoomOut':'ZoomIn')+(active?'Fit image':'Zoom in');
  };
  shot.onclick=()=>$('zoom').click();
  let draftEvidence=r.evidence;
  function tab(t){
    $('ocrPane').hidden=!t;$('editFields').hidden=t;
    $('detailsTab').setAttribute('aria-pressed',!t);$('textTab').setAttribute('aria-pressed',t);
    $('editor').scrollTop=0;error.hidden=true;
  }
  $('detailsTab').onclick=()=>tab(false);$('textTab').onclick=()=>tab(true);
  function configure(){
    const key=$('category').value,isDate=timed(key),money=['receipts','shopping'].includes(key),isCal=['events','travel'].includes(key);
    const saved=r.status==='saved'&&key===r.category;
    $('amountLabel').hidden=$('currencyLabel').hidden=!money;
    $('where').hidden=key==='notes'||key==='shopping'||key==='receipts';
    $('dateLabel').hidden=$('timeLabel').hidden=!isDate&&key!=='receipts';
    $('dateLabel').querySelector('span').textContent=['jobs','tasks'].includes(key)?'Deadline':'Date';
    $('stageRow').hidden=key!=='jobs';$('doneRow').hidden=key!=='tasks';
    $('reminderRow').hidden=!isDate;
    $('map').hidden=$('where').hidden||!($('location').value||key==='places');
    $('visit').hidden=!act.link($('url').value);
    $('makeCal').hidden=!isDate||isCal;
    const labels={events:'Download calendar',travel:'Download reminder',receipts:'Update expense',shopping:'Update wishlist',tasks:'Save task',places:'Update place',jobs:'Save application',notes:'Update note'};
    $('primary').innerHTML=icon(cat[key][4])+(isCal||saved?labels[key]:cat[key][5]);
    $('primary').hidden=!live(r);
    const hint=isCal?'Open the downloaded .ics file in your calendar. Times are local.':
      key==='tasks'||key==='jobs'?'Save locally. For alerts, import a calendar file.':
      key==='places'?'Save locally. Opening Maps sends the place to Google.':
      key==='receipts'?'Check the amount before adding it to expenses.':'Review the suggested details before saving.';
    $('explain').textContent=!live(r)?'Restore the screenshot to use its suggested action.':hint;
  }
  $('category').onchange=configure;$('location').oninput=configure;$('url').oninput=configure;configure();
  if((r.confidence==='low'||r.evidence?.includes('inferred'))&&r.evidence)$('explain').textContent=r.evidence;
  if(action&&innerWidth<=720)$('editor').scrollIntoView({block:'start'});
  function read(){
    const value=id=>$(id).value.trim();
    const key=value('category');
    const categoryChanged=key!==r.category;
    if(!value('title'))throw Error('Enter a title for the screenshot.');
    if(value('url')&&!act.link(value('url')))throw Error('Enter a full HTTP or HTTPS link, or leave it blank.');
    const result={...r,category:key,title:value('title'),text:value('textContent'),notes:value('notes'),tags:value('tags').split(',').map(x=>x.trim()).filter(Boolean),url:act.link(value('url')),evidence:draftEvidence,
      location:$('where').hidden?'':value('location'),date:$('dateLabel').hidden?'':value('date'),time:$('timeLabel').hidden?'':value('time'),
      amount:!$('amountLabel').hidden&&value('amount')!==''?Number(value('amount')):null,currency:value('currency'),
      reminder:value('alarm')===''?null:Number(value('alarm')),stage:key==='jobs'?value('stage'):'',completed:key==='tasks'&&$('done').checked};
    if(categoryChanged&&live(r))result.status='inbox';
    if(categoryChanged&&!live(r))result.beforeArchive='inbox';
    return result;
  }
  $('map').onclick=()=>{const url=act.maps({title:$('title').value,location:$('location').value});if(url)window.open(url,'_blank','noopener,noreferrer');};
  $('visit').onclick=()=>{const url=act.link($('url').value);if(url)window.open(url,'_blank','noopener,noreferrer');};
  $('makeCal').onclick=()=>{try{downloadCal(read());$('explain').textContent='Open the calendar file to import your reminder.';}catch(e){warn(e.message);}};
  $('copyText').onclick=async()=>{try{await copyText($('textContent').value);$('copyText').innerHTML=icon('Check')+'Copied';}catch(e){warn(e.message);}};
  $('retry').onclick=async()=>{
    const button=$('retry');button.disabled=true;
    try{
      const recognized=await ScreenOCR.read(await imagePromise,v=>button.textContent='Reading '+Math.round(v*100)+'%',prefs.language);
      if(button===$('retry'))$('textContent').value=recognized;
    }catch(e){if(button===$('retry'))warn(e.message);}
    finally{button.innerHTML=icon('ScanText')+'Read image again';button.disabled=false;}
  };
  $('extract').onclick=()=>{
    const parsed=ShotExtract.analyze($('textContent').value,{filename:r.filename,now:new Date(r.createdAt)});
    for(const k of ['title','category','amount','date','time','location','url','notes'])$(k).value=parsed[k]??'';
    $('tags').value=parsed.tags.join(', ');$('currency').value=parsed.currency;
    draftEvidence=parsed.evidence;
    tab(false);configure();$('explain').textContent=draftEvidence;
  };
  if($('unsave'))$('unsave').onclick=async()=>{
    try{await write({...r,status:'inbox',completed:false});detail.close();render();notify('Removed from Saved actions.');}catch(e){warn(e.message);}
  };
  $('edit').addEventListener('invalid',()=>tab(false),true);
  $('edit').onsubmit=async e=>{
    e.preventDefault();
    const primary=e.submitter?.id==='primary';
    try{
      tab(false);
      const updated=read(),key=updated.category;
      const calendar=primary&&['events','travel'].includes(key);
      if(primary||(updated.status==='saved'&&key==='receipts')){
        if(key==='receipts'&&!(updated.amount>0))throw Error('Enter the amount paid before logging an expense.');
        if((key==='receipts'||key==='shopping')&&updated.amount!=null&&!updated.currency)throw Error('Check the currency against the image and choose it before saving.');
        if(key==='places'&&!updated.location)throw Error('Enter an address or a place name.');
        if(calendar&&!updated.date)throw Error('Choose a date before creating a reminder.');
        updated.status='saved';
      }
      const file=calendar?act.calendar(updated):null;
      $('save').disabled=$('primary').disabled=true;
      await write(updated);
      if(file)download(file,'ScreenshotOS.ics','text/calendar;charset=utf-8');
      detail.close();render();
      if(primary)notify(calendar?'Calendar file created. Open it to import.':'Saved to '+cat[key][6]+'.','View',()=>{goto('saved');savedGroup=key;render();});
      else notify('Changes saved.');
    }catch(e){$('save').disabled=$('primary').disabled=false;warn(e.message);}
  };
}
detail.addEventListener('close',()=>{
  if(imageURI)URL.revokeObjectURL(imageURI);imageURI='';activeId='';detail.innerHTML='';
});
