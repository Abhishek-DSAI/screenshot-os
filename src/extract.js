/* Screenshot OS local reader. All fields are suggestions for review.
   Each cue counts at most once, so repeated navigation labels do not outvote
   strong evidence such as a boarding pass, UPI reference or submission date. */
(function (root) {
  'use strict';

  const cues = {
    travel: [
      [10, /\b(?:boarding pass|e[ -]?ticket|itinerary|flight no\.?|train no\.?|pnr|hotel reservation|railway ticket|bus ticket|travel confirmation|irctc|departure terminal)\b|बोर्डिंग पास|पीएनआर|यात्रा विवरण/i],
      [5, /\b(?:flight|airlines?|airways|airport|railways?|railroad|platform no|baggage|departure|boarding|hotel booking|bus booking|travel ticket|check[ -]in|check[ -]out time|(?:weekend|road|business) trip|bus stand)\b|विमान|रेलवे|उड़ान|प्रस्थान/i],
      [2, /\b(?:passenger|arrival|departs?|arrives?|terminal|from station|train|seat no\.?|gate [a-z]?\d+|coach|hotel|indigo|air india|spicejet|akasa)\b|यात्री|हवाई अड्डा/i],
      [3, /\b[A-Z]{3}\s*(?:[→➜➝⟶⇄]|--?>?|\bTO\b)\s*[A-Z]{3}\b/],
      [2, /\b(?:6E|AI|SG|IX|QP|UK|LH|BA|EK)[ -]?\d{2,4}\b/]
    ],
    receipts: [
      [10, /\b(?:payment (?:was )?(?:successful(?:ly)?|completed|confirmed|received|sent)|paid (?:to|via|successfully)|transaction (?:successful|id|ref(?:erence)?|details)|money (?:sent|received|transferred)|amount (?:paid|debited)|debited (?:by|from)|upi (?:ref|transaction|txn)|tax invoice|payment receipt|receipt no|paid in full)\b|\b(?:paid|sent)\s*(?:₹|rs\.?|inr|\$)\s*\d|भुगतान सफल|भुगतान किया|रुपये भेजे|लेनदेन संख्या/i],
      [6, /\b(?:receipt|invoice|txn id|payment sent|amount received|paid by|upi id|utr|amount charged|debited|credited|payment complete)\b|रसीद|चालान|भुगतान प्राप्त/i],
      [3, /\b(?:grand total|subtotal|bill total|bill no|total paid|google pay|phonepe|paytm|upi|gpay|gstin|total due)\b|कुल राशि|लेनदेन/i],
      [2, /\b(?:paid|successful|cashier|credited to|payment mode|tax amount|cgst|sgst|paid on|total|merchant)\b|कुल|भुगतान/i]
    ],
    jobs: [
      [10, /\b(?:we(?:'re| are) hiring|now hiring|job opening|job description|job application|easy apply|vacanc(?:y|ies)|hiring for|join our team|we are recruiting|apply for this (?:job|role)|job title|job posting|salary range)\b|भर्ती|नौकरी|रिक्ति/i],
      [6, /\b(?:internship|interns?|hiring|full[ -]time|part[ -]time|job alert|open position|apply now|applicants?|resume|curriculum vitae|work from home|lpa|ctc)\b|आवेदन करें|इंटर्नशिप|वेतन/i],
      [3, /\b(?:designer|developer|engineer|analyst|manager|consultant|associate|copywriter|recruiter|marketer|linkedin|employer|salary|stipend|experience required)\b|इंजीनियर/i],
      [2, /\b(?:remote|hybrid|on[ -]?site|careers|experience|apply by|responsibilities|qualifications)\b|अंतिम तिथि|अनुभव/i]
    ],
    tasks: [
      [9, /\b(?:assignment|homework|problem set|to[ -]?do list|classroom|submission deadline|submit (?:by|before|your|the)|due (?:date|tomorrow|today|by|on)|turn in|your work|mark (?:as )?done)\b|असाइनमेंट|गृहकार्य|जमा कर|जमा करने/i],
      [6, /\b(?:task|to[ -]?do|remind me|reminder|deliverable|project deadline|due\s+\d+|action items?|don't forget|please (?:send|finish|submit|complete|share|prepare|review))\b|याद दिला|करना है/i],
      [3, /\b(?:deadline|complete by|due|pending submission|submit|submission|quiz|exam|finish|syllabus|rubric|marks|points possible|lab report|presentation due)\b|समय सीमा|परीक्षा|अंतिम तारीख/i],
      [1, /\b(?:tomorrow|by friday|tonight|tonight by|today|before|homework|slides|project)\b|कल|आज/i]
    ],
    shopping: [
      [10, /\b(?:add to (?:cart|bag|basket|wishlist)|buy now|limited time deal|choose size|add to wish list|product details|shopping cart|shop now|select size|add to trolley|free returns|save for later)\b|कार्ट में|अभी खरीदें|खरीदें/i],
      [5, /\b(?:wishlist|in stock|out of stock|only \d+ left|mrp|free delivery|size chart|inclusive of all taxes|amazon|flipkart|myntra|ajio|free shipping|order now|deal price|sale price|your cart)\b|एमआरपी|कीमत|डिलीवरी/i],
      [3, /\b(?:ratings?|coupon|discount|sale|delivery by|offers?|emi|shipping|price|product|colour|color|add to list)\b|\d+\s*%\s*off|छूट|ऑफर/i],
      [2, /\b(?:shoes|sneakers?|headphones|earbuds|smartphone|watch|t[ -]?shirt|camera|wireless|laptop|backpack)\b/i]
    ],
    places: [
      [9, /\b(?:directions|explore nearby|open in (?:google|apple) maps|google maps|reserve a table|book a table|get directions|opening hours)\b|दिशा-निर्देश|रास्ता|बुक करें/i],
      [6, /\bcaf[eé]\b|\b(?:restaurant|coffee shop|bistro|pizz(?:a|eria)|bakery|eatery|diner|kitchen|roastery|food court|brewery|steakhouse|museum|art gallery|viewpoint)\b|café|रेस्तरां|कैफे|रेस्टोरेंट|ढाबा/i],
      [3, /\b(?:dine[ -]in|takeaway|opens?|closes?)\s+(?:at|now|\d+|today|daily)|\b(?:menu|zomato|swiggy|dine[ -]in|takeaway|brunch|coffee|must visit|recommended places|foodie|near me|per person)\b|खुला|मेन्यू/i],
      [2, /\b(?:reviews?|address|road|street|lane|neighbourhood|landmark|location|nagar|marg|locality|district)\b|पता|सड़क/i]
    ],
    events: [
      [10, /\b(?:concert|festival|music fest|live (?:music|show|concert|in concert|performance)|stand[ -]?up comedy|open mic|book tickets?|eventbrite|bookmyshow|ticketmaster|doors open|rsvp|event details|event date|save the date|art exhibition|hackathon|buildathon|webinar|seminar|conference|meetup|workshop)\b|संगीत समारोह|कॉन्सर्ट|कार्यशाला|उत्सव|सम्मेलन/i],
      [5, /\b(?:events?|register (?:now|here|for)|admit one|entry fee|fest|tickets?|live in|join us|kick[ -]?off|keynote|registration open|shows?|gig|comedy night|tour dates|you're invited|invitation)\b|कार्यक्रम|समारोह|निमंत्रण|प्रवेश शुल्क/i],
      [3, /\b(?:venue|stadium|arena|auditorium|amphitheat(?:er|re)|convention cent(?:er|re)|theat(?:er|re)|club night|town hall|live|presents|lineup|ticketed)\b|स्थान|स्टेडियम|लाइव/i],
      [2, /\b(?:onwards|tickets? available|limited seats|music|dj|band|headliner|saturday night|the tour)\b/i]
    ]
  };
  const monthNames = [
    'jan(?:uary)?|जनवरी', 'feb(?:ruary)?|फ़?रवरी', 'mar(?:ch)?|मार्च', 'apr(?:il)?|अप्रैल',
    'may|मई','jun(?:e)?|जून','jul(?:y)?|जुलाई','aug(?:ust)?|अगस्त','sep(?:t(?:ember)?)?|सितंबर|सितम्बर',
    'oct(?:ober)?|अक्टूबर','nov(?:ember)?|नवंबर|नवम्बर','dec(?:ember)?|दिसंबर|दिसम्बर'
  ];
  const dayNames = ['sun(?:day)?|रविवार','mon(?:day)?|सोमवार','tue(?:s(?:day)?)?|मंगलवार',
    'wed(?:nesday)?|बुधवार','thu(?:rs(?:day)?)?|गुरुवार','fri(?:day)?|शुक्रवार','sat(?:urday)?|शनिवार'];
  const month = '(' + monthNames.join('|') + ')';
  const ordinal = '(?:st|nd|rd|th)?';
  const year = '(?:(?:[ ,./-]+)((?:19|20)\\d{2}|\\d{2}(?!\\s*[:.]|\\s*[ap]\\.?m\\b)))?';
  const dmy = new RegExp('(?<![\\p{L}\\d])([0-3]?\\d)'+ordinal+'[ \\-/]*'+month+'\\.?'+year+'(?![\\p{L}\\d])','giu');
  const mdy = new RegExp('(?<![\\p{L}\\d])'+month+'\\.?[ \\-/]*([0-3]?\\d)'+ordinal+year+'(?![\\p{L}\\d])','giu');
  const weekday = new RegExp('(?<![\\p{L}\\d])(next |this |अगले )?('+dayNames.join('|')+')(?![\\p{L}\\d])','giu');
  const findNumber = (patterns,name) => patterns.findIndex(p => new RegExp('^(?:'+p+')$','i').test(name));
  const pad = n => String(n).padStart(2,'0');
  const localISO = d => [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
  const dateContext = /\b(?:due|deadline|submission|departure|departs?|boarding|event date|flight date|last date|apply by|apply before|closes|appointment|interview|submit by|check[- ]in|scheduled for|report by|date of journey|travel date|ends on)\b|तारीख|प्रस्थान|अंतिम तिथि|जमा करें/i;
  const oldContext = /\b(?:posted|uploaded|published|updated|booking date|booked on|issued on|assigned|created|ordered on|paid on|invoice date)\b/i;
  function dateIn(line, kind, now, stackedContext) {
    const result=[];
    const current=now.getFullYear();
    const today=new Date(current,now.getMonth(),now.getDate(),12);
    const seen=[];
    function add(match,day,mon,yr,score,guessed) {
      if (seen.some(([from,to])=>match.index>=from && match.index<to)) return;
      seen.push([match.index,match.index+match[0].length]);
      const start=line.slice(0,match.index).split(/[|;]/).pop().slice(-42);
      const context=dateContext.test(start)||(!start.trim()&&stackedContext);
      const old=oldContext.test(start);
      const past=kind==='receipts'||old;
      let y=yr?Number(yr):current;
      if (y<100) y+=2000;
      const dt=new Date(y,mon-1,day,12);
      if (!yr && (past ? dt>today : dt<today)) dt.setFullYear(y+(past?-1:1),mon-1,day);
      if (dt.getDate()!==day || dt.getMonth()!==mon-1 || y<1900 || y>2099) return;
      result.push({date:localISO(dt),index:match.index,end:match.index+match[0].length,
        score:score+(context?12:0)-(old&&kind!=='receipts'?8:0),guessed:guessed || !yr});
    }
    for (const m of line.matchAll(/(?<!\d)((?:19|20)\d{2})[.\/-](\d{1,2})[.\/-](\d{1,2})(?!\d)/g))
      add(m,+m[3],+m[2],m[1],8);
    for (const m of line.matchAll(/(?<![\d./-])(\d{1,2})([.\/-])(\d{1,2})\2((?:19|20)\d\d|\d{2})(?![\d:])/g)) {
      const flip=+m[3]>12 && +m[1]<=12;
      add(m,+m[flip?3:1],+m[flip?1:3],m[4],8,+m[1]<=12 && +m[3]<=12 && m[1]!==m[3]);
    }
    for (const m of line.matchAll(dmy)) add(m,+m[1],findNumber(monthNames,m[2])+1,m[3],8);
    for (const m of line.matchAll(mdy)) add(m,+m[2],findNumber(monthNames,m[1])+1,m[3],8);
    function relative(m,offset,score) {
      const d=new Date(today);
      d.setDate(d.getDate()+offset);
      add(m,d.getDate(),d.getMonth()+1,d.getFullYear(),score,true);
    }
    for(const m of line.matchAll(/(?<![\p{L}\d])(day after tomorrow|today|tonight|tomorrow|yesterday|आज|कल|परसों)(?![\p{L}\d])/giu)){
      const when=m[0].toLowerCase();
      relative(m,when==='कल'?(kind==='receipts'?-1:1):when==='yesterday'?-1:when==='tomorrow'?1:
        /परसों|day after/.test(when)?2:0,5);
    }
    if(!seen.length){
      for(const m of line.matchAll(weekday)){
        if(!m[1]&&!dateContext.test(line)&&!stackedContext&&!/\d\s*(?:am|pm|:)/i.test(line))continue;
        let offset=(findNumber(dayNames,m[2])-today.getDay()+7)%7;
        if (!offset && m[1] && !/^this/i.test(m[1]))offset=7;
        relative(m,offset,3);
      }
    }
    return result;
  }
  function timing(lines,kind,now) {
    const dates=lines.flatMap((s,line)=>dateIn(s,kind,now,line>0 && dateContext.test(lines[line-1])).map(d=>({...d,line})));
    const best=dates.sort((a,b)=>b.score-a.score || Number(a.guessed)-Number(b.guessed))[0];
    const times=[];
    const pattern=/(?<![\d:])([01]?\d|2[0-3])(?:\s*([:.])\s*([0-5]\d))?\s*(a\.?\s*m\.?|p\.?\s*m\.?|hrs?\b|बजे)?(?![a-zA-Z\d])/gi;
    lines.forEach((line,i)=>{
      for(const m of line.matchAll(pattern)){
        let h=+m[1];
        if(!m[4] && m[2]!==':')continue;
        if(m[2]==='.' && !m[4]) continue;
        if(!m[4] && i===0 && lines.length>1 && /^\s*\d+:\d\d(?:\s+[\d%| ]+)?\s*$/.test(line))continue;
        if(dates.some(d=>d.line===i && m.index>=d.index && m.index<d.end))continue;
        const before=line.slice(0,m.index).slice(-36);
        if (/(\$|₹|\.|\d:)\s*$/.test(before))continue;
        if(m[4]&&/^[ap]/i.test(m[4])){
          if(h>12 || h===0)continue;
          h=h%12+(/^p/i.test(m[4])?12:0);
        }else if (h<12 && /evening|शाम|दोपहर|रात/i.test(before)) h+=12;
        const onDate=best && dates.some(d=>d.date===best.date && d.line===i);
        const score=(onDate?9:0)+(dateContext.test(before)||/\b(?:at|time|starts?)\b/i.test(before)?5:0)
          +(m[4]?2:0)+(best && dates.some(d=>d.date===best.date && d.line===i-1)?5:0)-(i===0&&!onDate?1:0)
          -(/arriv(?:es?|al)|ends?(?: time)?|posted|landing|doors open|gates? open|boarding/i.test(before)?4:0);
        times.push({time:pad(h)+':'+(m[3]||'00'),score});
      }
    });
    const top=times.sort((a,b)=>b.score-a.score)[0];
    return {date:best?.date||'',time:top?.time||'',guessed:best?.guessed||false};
  }

  const moneyPattern=/(₹|\b(?:inr|rs\.?|usd|eur|gbp|cad|aud|aed)|\$|€|£|रुपये?|रु\.?)\s*(?:[:=-]\s*)?(\d+(?:,\d{2,3})*(?:\.\d{1,2})?)(?![\d%])|(?<![\d.])(\d+(?:,\d{2,3})*(?:\.\d{1,2})?)\s*(rupees?\b|inr\b|usd\b|eur\b|gbp\b|रुपये?|रुपए)|(?:^|\s)(?:grand total|amount paid|total(?: paid)?|price|amount|fee|कुल राशि|कुल)\s*[:=]?\s*(\d+(?:,\d{2,3})*(?:\.\d{1,2})?)(?![\d%])/gi;
  function price(lines,kind){
    const candidates=[];
    lines.forEach((s,i)=>{
      for(const m of s.matchAll(moneyPattern)){
        const v=(m[2]||m[3]||m[5]).replace(/[ ,]/g,'');
        if(!v || v.length>12 || Number(v)>1e10)continue;
        const unit=(m[1]||m[4]||'').toUpperCase();
        const currency=/^\$|USD/.test(unit)?'USD':/^€|EUR/.test(unit)?'EUR':
          /^£|GBP/.test(unit)?'GBP':/^(?:AUD|CAD|AED)$/.test(unit)?unit:'INR';
        const limit=m.index+m[0].length;
        const before=s.slice(Math.max(0,m.index-32),m.index);
        const prior=before.trim()?before:(lines[i-1]||'').slice(-25);
        const after=s.slice(limit,limit+16);
        if (/^(?:\s*%|[a-zA-Z][\dOoIl]|[.,]\d)/.test(after))continue;
        let score=unit?4:2;
        const label=m[5]?m[0]:prior;
        if (/\b(?:grand total|amount paid|paid|total paid|total amount|bill amount|total due|debited|amount debited|sale price|deal price|now|your price|paid to|balance due|final price)\b|कुल राशि|भुगतान/i.test(label))score+=9;
        else if (/\b(?:amount|total|price|paid|entry|fee|amount sent|cost)\b|कुल|कीमत|प्रवेश/i.test(label))score+=5;
        if (/\b(?:cashback|mrp|discount|saved?|save up to|tax|fee|shipping|balance|sub.?total|gst|delivery|tip|change|processing|coupon|gstin|was|emi)\b|छूट/i.test(prior) &&
            !/entry|registration/i.test(prior))score-=9;
        if (/^\s*(?:off\b|discount|cashback|emi|\/month|monthly|saved|छूट)/i.test(after))score-=9;
        if (kind==='receipts' && /\bpaid\b|sent (?:to|via)|payment/i.test(s))score+=3;
        if (kind==='shopping' && /^(?:mrp|mrp:)/i.test(before.trim()))score-=5;
        if (kind==='jobs' && /^\s*(?:lpa|lakh|k\b|cr\b)/i.test(after))continue;
        candidates.push({amount:Number(v),currency,score});
      }
    });
    const chosen=candidates.sort((a,b)=>b.score-a.score || Number(a.guessed)-Number(b.guessed))[0];
    if(chosen && chosen.score>0)return {amount:chosen.amount,currency:chosen.currency};
    // A missing currency symbol is common in image OCR. Only recover unambiguous,
    // grouped figures or fixed two-place amounts on their own line for review.
    if(kind==='shopping'||kind==='receipts'){
      const figures=lines.filter(s=>/^(?:\d{1,3}(?:,\d{2,3})+|\d{1,7}\.\d\d)$/.test(s));
      if(figures.length===1)return {amount:Number(figures[0].replaceAll(',','')),currency:''};
    }
    return {amount:null,currency:''};
  }

  function firstLink(text){
    for(const m of text.matchAll(/(?<![\p{L}\d:])https?:\/\/[^\s<>"'\u0000-\u001f]+/giu)){
      const raw=m[0].replace(/[.,!?;:)।\]}]+$/,'');
      if(raw.length>2048 || /[\\\u200B-\u200F\u202A-\u202E\u2066-\u2069]/.test(raw)) continue;
      try{
        const u=new URL(raw);
        if(u.username || u.password || !/^https?:\/\/[^/@\s\\]+/i.test(raw) || /%0[ad]|[\p{Cf}\p{Cc}]/iu.test(raw))continue;
        if(!/^(?:[a-z\d][a-z\d-]{0,62}\.)+[a-z]{2,63}$/i.test(u.hostname))continue;
        if(/\.(?:local|localhost|internal|lan|onion|home)$/.test(u.hostname))continue;
        return u.href;
      }catch{} // Ignore OCR fragments that are not valid links.
    }
    return '';
  }

  const routePattern=/\b([A-Z]{3})\s*(?:→|➜|➝|⟶|⇄|—|–|--?>?|[Tt][Oo]|to)\s*([A-Z]{3})\b/;
  const addressPattern=/\b(?:road|rd\.?|street|avenue|lane|square|sector \d+|colony|marg|nagar|park|stadium|amphitheat(?:re|er)|auditorium|arena|mall|grounds?|hall|convention cent(?:er|re)|university|campus|bungalow|plaza)\b|रोड|नगर|मार्ग|मैदान|स्टेडियम/i;
  const shopType=/\b(?:coffee|bakery|caf[eé]|restaurant|kitchen|eatery|diner|bistro|roastery|museum|gallery)\b|café|कैफे|रेस्तरां/i;
  const trim=s=>s.replace(/^[\s|•·📍💸🔔:–—-]+|[\s•|:–—-]+$/gu,'').trim();
  function labeled(lines,regex) {
    for(let i=0;i<lines.length;i++){
      const m=regex.exec(lines[i]);
      if(!m)continue;
      const text=trim(lines[i].slice(m.index+m[0].length)) || trim(lines[i+1]||'');
      const clean=text.split(/\s*(?:\||•|·|https?:\/\/)\s*|\s+(?:date|time|gate|city|salary|department|upi|txn|status|ref|at \d+|apply|by \d+|price|amount)\s*[:-]?\s+/i)[0];
      if (clean && !/^\d+:\d\d/.test(clean))return clean.trim().slice(0,115);
    }
    return '';
  }
  function location(lines,kind) {
    if(kind==='travel'){
      for(let i=0;i<lines.length;i++){
        const route=lines[i].match(routePattern);
        if(route && route[1]!==route[2])return route[1]+' → '+route[2];
      }
      const from=labeled(lines,/^(?:from|origin|leaving from|departure city)\s*[:–-]\s*/i);
      const to=labeled(lines,/^(?:to|destination|arriving at|arrival city)\s*[:–-]\s*/i);
      if(from && to)return from+' → '+to;
      const city=lines.find(s=>/^[\p{L} ()]{2,28}\s+(?:→|➜|⟶|–|—|to)\s+[\p{L} ()]{2,30}$/iu.test(s));
      if(city)return city.replace(/^(?:(?:flight|trip|train|bus) )?from /i,'').replace(/\s+(?:→|➜|⟶|–|—|to)\s+/i,' → ');
      const codes=lines.filter(s=>/^[A-Z]{3}(?:\s[A-Z]{3})?$/.test(s)).flatMap(s=>s.split(' ')).filter(s=>!['PNR','DELIVERY','TAX','INR','USD','AIR','GST','IST','GMT','SUN','MON','TUE','WED','THU','FRI','SAT'].includes(s) && findNumber(monthNames,s)<0);
      if(codes.length===2)return codes.join(' → ');
    }
    const loc=labeled(lines,/(?:^|[ |·])(?:(?:event )?(?:venue|location|address|where|office location|स्थान|पता|जगह)\s*(?:[:–-]\s*|$)|📍\s*)/iu);
    if(loc)return loc;
    if(['places','events','jobs','travel'].includes(kind)){
      const found=lines.find(s=>addressPattern.test(s) && !/http|apply now|sale|offer/i.test(s));
      if(found)return trim(found.split('|').find(s=>addressPattern.test(s))||found).slice(0,115);
      if(kind==='jobs' && /\bremote\b/i.test(lines.join(' ')))return 'Remote';
      const cities=/\b(?:mumbai|bengaluru|bangalore|hyderabad|chennai|kolkata|pune|jaipur|(?:new )?delhi|noida|gurugram|gurgaon|faridabad|delhi ncr|ahmedabad|surat|lucknow|chandigarh|goa|kochi|indore|nagpur|london|new york|dubai)\b/i;
      const place=lines.find(s=>cities.test(s));
      if(place)return kind==='places' && /,/.test(place) ? place.slice(0,100):place.match(cities)[0];
    }
    return '';
  }
  const prefixes={
    tasks:/^(?:assignment(?:\s*\d+)?|task|homework|reminder|project|गृहकार्य|असाइनमेंट)\s*[:–—-]\s*/i,
    events:/^(?:event(?: name)?|concert|festival|कार्यक्रम)\s*[:–—-]\s*/i,
    jobs:/^(?:job title|position|job opening|role|we(?:'re| are) hiring|hiring for|opening for|vacancy)\s*[:–—-]?\s*/i,
    travel:/^(?:hotel|property|flight|train|bus|train name)\s*[:–—-]\s*/i,
    places:/^(?:place|restaurant|cafe)\s*(?:name)?\s*[:–—-]\s*/i,
    shopping:/^(?:product|item|product name|item name|name)\s*[:–—-]\s*/i,
    receipts:/^(?:(?:(?:you )?(?:paid|sent)(?:\s+(?:₹|rs\.?|inr|\$)\s*[\d,.]+)? to|transferred to|you paid|merchant(?: name)?|billed by|recipient|payee|beneficiary|payment to|received from)\b|प्राप्तकर्ता)\s*[:–—-]?\s*/i
  };
  const defaults={
    events:'Event',travel:'Travel booking',shopping:'Wishlist item',receipts:'Payment receipt',
    tasks:'Task',places:'Saved place',jobs:'Job opening',notes:'Untitled screenshot'
  };
  const metadata=/^(?:date|time|boarding time|venue|location|where|address|phone|details|email|price|merchant|amount|city|deadline|posted|total|due|departure|arrival|subtotal|grand total|status|boarding|terminal|gate|seat|booking|booking id|ticket id|pnr|txn|upi|transaction|payment|salary|order|invoice|paid|reference|ends|starts|flight|apply|last date|gstin|transport|uploaded|ref(?:erence)?|date of journey|at|from|to|work mode|experience|rating|share|views|depart|arrive|apply by|last day|issued|मूल्य|राशि|पता|दिनांक|समय|स्थान|कीमत)\s*(?=[:–-]|\d|$)/i;
  const ui=/^(?:[0-9:, %]+|[a-z0-9_]+\.[a-z0-9_.]+|instagram|stories|account|new message|screenshot|screenshot os|follow(?:ing)?|explore|search|home|close|save|ad|sponsored|see more|view (?:all|details)|more|done|details|photos?|images?|add to cart|add to bag|buy now|apply now|apply|easy apply|submit|turn in|classwork|your work|google classroom|open|copy|map|directions|reviews|menu|share|book now|book tickets?|register now|official|upcoming events?|payment (?:successful|received|complete)|successful|thank you(?: for your (?:payment|purchase))?|paid|transfer successful|upi|phonepe|paytm|google pay|paid to|payment details|boarding pass|flight details|flight ticket|travel details|e-?ticket|assignment|assignments?|job description|job details|we are hiring|now hiring|hiring|jobs?|linkedin|product details|wishlist|google maps|cash receipt|invoice|receipt|tax invoice|bill|order details|बुक करें|भुगतान सफल)[.!]*$/i;
  function title(lines,kind,file,loc){
    if(kind==='travel' && loc.includes(' → ')){
      const number=lines.join(' ').match(/\b(?:6E|AI|SG|IX|QP|UK|LH|BA|EK|SK)[ -]?\d{2,4}\b/i);
      return (number?number[0].toUpperCase()+' · ':'')+loc;
    }
    const prefix=prefixes[kind];
    if(prefix){
      const found=labeled(lines,prefix);
      if(found && /\p{L}/u.test(found) && !ui.test(found) && !metadata.test(found) && !/^(?:₹|INR|RS\.?|\$|\d+:\d\d)/i.test(found))return kind==='receipts'?found.replace(/\s+on\s+\d.+$/i,''):found;
    }
    const choices=[];
    for(const [idx,row] of lines.slice(0,55).entries()){
      let s=trim(row).replace(/^\d\d?:\d\d\s+(?:[ap]m\s+)?/i,'');
      if(!s || !/\p{L}/u.test(s) || s.length<2 || ui.test(s)||metadata.test(s)||
         /https?:|^[#@]|@[\w.-]+|^[\d,. ]*[%₹$€£]|^(\d+([.,]\d+)?\s*)?(?:[\d,.]+ reviews?|ratings?|likes|comments?|min ago|days? ago|hours? ago)|^\d+\s*\/\s*\d+|^\d{1,2}:\d\d|^(?:mon|tue|wed|thu|fri|sat|sun)\b/i.test(s))continue;
      if(/^(?:up next|events|assignment brief|due|amount|price|(?:booking|flight|boarding|departure) (?:date|time|ref|id)|paid on|apply by|salary|transaction|upi|upi id|ref(?:erence)?|starts? at|total|balance|account|gst|register|date|day|time|from|on|sent from|pay by|posted|submit by|opens?|closes?|mrp|rs\.?|inr)\b/i.test(s))continue;
      if(/(?:[|]|\s[-–—]\s)/.test(s))s=trim(s.split('|')[0]);
      s=trim(s.replace(/\s+(?:₹|\$|[0-9]+\s*% off\b|\d(?:\.\d)?\s*★|(?:due|deadline|apply by)\s*[:\-]).*$/i,''));
      if(s===loc || !s || !/\p{L}/u.test(s) || ui.test(s))continue;
      let score=8-Math.min(4,idx*.65);
      // Decorative backgrounds can produce a run of short OCR fragments.
      if((s.match(/\p{L}/gu)||[]).length<3 || /[\[<>±¢~«{}]/.test(s))score-=7;
      if(s.length>39 && /\s/.test(s))score-=3;
      if(kind==='travel' && /\b(?:trip|booking|travel plan|ticket|itinerary)\b/i.test(s))score+=7;
      if(kind==='shopping' && /\b(?=[A-Z0-9-]*\d)(?=[A-Z0-9-]*[A-Z])[A-Z0-9-]{5,}\b/i.test(s))score+=6;
      if(s.length>64)score-=7;
      if(s.length<3 || /^\d/i.test(s))score-=4;
      if((kind!=='shopping' && /\d{3,}/.test(s)) || /\b\d\d?\s*(?:pm|am)\b/i.test(s))score-=4;
      if(addressPattern.test(s))score-=3;
      if(kind==='jobs' && /\b(?:designer|manager|analyst|intern|developer|engineer|operations|marketing|sales|recruiter|consultant|lead|writer)\b/i.test(s))score+=12;
      if(kind==='shopping' && /\b(?:headphones?|sneakers?|phone|wireless|speaker|shoes?|watch|backpack|earbuds?|laptop|sunglasses|chair|cotton|jeans|camera)\b/i.test(s))score+=7;
      if(kind==='places' && shopType.test(s))score+=8;
      if(kind==='events' && /\b(?:concert|tour|fest(?:ival)?|live|conference|hackathon|meetup|night|workshop)\b/i.test(s))score+=4;
      if(kind==='events' && /^(?:live |annual )?(?:music |comedy )?(?:festival|concert|show|night|tour)\b[!. ]*$/i.test(s))score-=6;
      if(kind==='tasks' && /\b(?:assignment|project|report|quiz|finish|submit|exercise|chapter|prepare|draft|review|update|presentation|homework|read)\b/i.test(s))score+=6;
      if(/\b(?:tomorrow|deadline|tickets available|full time|ratings?|total|opens|expires|apply now|hiring|submit by)\b/i.test(s))score-=5;
      if(/^(?:\d{1,2}\s+)?(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*\s+\d/i.test(s))continue;
      choices.push({s,score});
    }
    const best=choices.sort((a,b)=>b.score-a.score)[0];
    if(best && best.score>0)return best.s;
    const base=String(file||'').split(/[\\/]/).pop().replace(/\.[a-z0-9]{1,8}$/i,'').replace(/[_-]+/g,' ').trim();
    if(base && !/^(screenshot|screen shot|img|image|photo|capture|pasted|untitled|clipboard|\d{4,})\b/i.test(base))return base;
    return defaults[kind];
  }

  function analyze(text,{filename='',now=new Date()}={}){
    if(!(now instanceof Date)||isNaN(+now))now=new Date();
    const raw=String(text??'').normalize('NFKC').slice(0,24000)
      .replace(/[०-९]/g,d=>String(d.charCodeAt(0)-0x966))
      .replace(/[’‘]/g,"'").replace(/[\u0000-\u0008\u000b-\u001f]/g,c=>c==='\r'?'\n':' ');
    const lines=raw.split('\n').map(s=>s.replace(/[ \t]+/g,' ').trim()).filter(Boolean).slice(0,250);
    const joined=lines.join('\n');
    const phrase=lines.join(' ');
    const dateCue=/\d{1,2}:\d{2}|\d\s*(?:am|pm)\b|today|tomorrow|\d{2}\/\d{2}/i.test(phrase);
    const prices=/₹|\b(?:rs\.?|inr|usd)|\$|€|£|रुपये/i.test(phrase);
    const barePrice=lines.some(line=>/^(?:\d{1,3}(?:,\d{2,3})+|\d{1,7}\.\d\d)$/.test(line));
    const scores=Object.entries(cues).map(([category,group])=>{
      let score=0,hit='',max=0;
      for(const [weight,pattern] of group){
        const m=pattern.exec(phrase);
        if(m){score+=weight;if(weight>max){hit=m[0];max=weight;}}
      }
      if(score && dateCue && ['tasks','events','travel'].includes(category))score+=1;
      if(score && (prices||barePrice) && ['shopping','receipts'].includes(category))score+=2;
      if(category==='tasks' && /\b(?:application|registration) deadline\b/i.test(phrase))score-=3;
      if(category==='jobs' && /\b(?:concert|festival|event|hackathon)\b/i.test(phrase) && !/\b(?:jobs?|intern|industry|hiring)\b/i.test(phrase))score-=4;
      if(category==='receipts' && /\b(?:payment failed|unsuccessful|payment pending|not paid|payment declined)\b/i.test(phrase))score=0;
      if(category==='travel' && routePattern.test(phrase) && /\b(?:pnr|flight|train|terminal|airlines|boarding)\b/i.test(phrase))score+=5;
      return {category,score,hit};
    }).sort((a,b)=>b.score-a.score);
    const [winner,next]=scores;
    const kind=winner.score>=4 ? winner.category:'notes';
    const ambiguous=kind!=='notes' && winner.score-next.score<=2;
    const noise=/[�]|(?<!\w)\d+[OoIl]\d+\b|(?:₹|\b(?:rs|inr)\.?)\s*[\d,]*[OoIl](?:[OoIl\d.,\s]|$)/i.test(joined);
    const when=timing(lines,kind,now);
    const amount=price(lines,kind);
    const loc=location(lines,kind);
    const url=firstLink(joined);
    const name=title(lines,kind,filename,loc);
    const cleanTitle=name.length>72?name.slice(0,69).trimEnd()+'…':name;
    const uncertainCurrency=amount.amount!==null && (!amount.currency ||
      (amount.currency!=='INR' && (/\b(?:upi|gpay|phonepe|paytm)\b/i.test(phrase) ||
        lines.some(s=>/^\d{3,6}$/.test(s) && s.endsWith(String(amount.amount))))));
    const low=kind==='notes'||!joined||noise||ambiguous||uncertainCurrency;
    const confidence=low?'low':winner.score>=8&&!when.guessed?'high':'medium';
    const tags=new Set();
    const tagsByKind={tasks:'task',travel:'travel',jobs:'job',shopping:'shopping',receipts:'receipt',places:'place',events:'event',notes:'note'};
    tags.add(tagsByKind[kind]);
    for(const m of joined.matchAll(/#([\p{L}\p{M}\d_]{2,30})/gu))if(tags.size<4)tags.add(m[1].toLowerCase());
    if(when.date)tags.add('dated');
    if(url)tags.add('link');
    const notes=lines.filter(s=>s!==name && !ui.test(s) && !/^\d{1,2}:\d\d$/.test(s)).join('\n').slice(0,500);
    const evidence=!joined?'No readable text. Review manually.':
      noise?'Some characters are unclear. Check the numbers.':
      uncertainCurrency?'Check the currency and amount against the image.':
      kind==='notes'?'No clear category. Saved for review.':
      ambiguous?'Several categories match. Check the suggestion.':
      when.guessed?'Date inferred from the screenshot. Check the year and day.':
      'Recognized “'+winner.hit.slice(0,42)+'”.';
    return {category:kind,title:cleanTitle,date:when.date,time:when.time,...amount,location:loc,url,notes,
      tags:[...tags],confidence,evidence};
  }

  const api=Object.freeze({analyze});
  root.ShotExtract=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);

