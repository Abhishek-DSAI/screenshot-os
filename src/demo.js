/* Original, fictional examples. The generated artwork contains the same
 * values as the editable sample records. Imported images use the OCR worker. */
const Demo = (() => {
  function date(now, offset) {
    const d=new Date(now);
    d.setDate(d.getDate()+offset);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  const pretty=iso=>new Date(iso+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  function records(now=Date.now()){
    const details=[
      ['events','Echoes Music Festival', 3,'19:00',null,'Jawaharlal Nehru Stadium, New Delhi','Live sets at sunset. Gates open at 5 PM. Entry through Gate 2.','music,concert',12],
      ['travel','Delhi to Mumbai', 6,'08:30',null,'Terminal 3, Delhi Airport','Flight SK 204 · DEL to BOM. Boarding at 7:50 AM. Gate 18, seat 12A.','flight,boarding pass',36],
      ['shopping','Sony WH-1000XM5', null,'',24990,'','Wireless noise-cancelling headphones in silver. Compare with other colours before buying.','headphones,audio',85],
      ['receipts','Payment to Aarav', 0,'',1250,'','UPI payment successful. Dinner split with Aarav Mehta.','dinner,upi',151],
      ['places','The Green Room Café',null,'',null,'12th Main, Indiranagar, Bengaluru','Specialty coffee, all-day brunch and outdoor seating. Open daily from 8 AM to 9 PM.','café,brunch',230],
      ['tasks','Design systems assignment', 2,'23:59',null,'','Submit a component library, typography scale and colour tokens. Include your project link.','design,assignment',298],
      ['travel','Himachal weekend trip',15,'06:30',null,'Manali, Himachal Pradesh','Meet at the bus stand. Two nights in the mountains. Pack a warm jacket.','travel,mountains',1501],
      ['jobs','Product Design Intern',5,'17:00',null,'Bengaluru, India','Studio Form is hiring. Apply with a portfolio, a brief introduction and your availability.','internship,design',1620],
      ['notes','Reading list',null,'',null,'','The Design of Everyday Things\nSteal Like an Artist\nThe Creative Act\nThe Art of Noticing','books,inspiration',2420],
      ['receipts','Fresh Basket',-2,'',684,'','Payment received. Grocery order and home delivery. Paid by card.','grocery,shopping',2990],
    ];
    return details.map(([category,title,days,time,amount,location,notes,tags,mins],index)=>{
      const iso=days===null?'':date(now,days);
      const text=[title,iso?pretty(iso)+' '+time:'',amount?'₹'+amount.toLocaleString('en-IN'):'',location,notes].filter(Boolean).join('\n');
      return {id:'example-'+index,category,title,date:iso,time,amount,currency:'INR',location,notes,tags:tags.split(','),text,
        url:'',confidence:'high',evidence:'Fictional example with matching sample text.',sample:index,hash:'example-'+index,
        createdAt:now-mins*60000,filename:'Sample '+String(index+1).padStart(2,'0')+'.png',status:'inbox',starred:index===0||index===4,reminder:['travel','jobs','tasks'].includes(category)?60:30,width:960,height:990};
    });
  }
  let assets;
  function load(){
    if(!assets){
      const img=new Image();
      img.src=sampleCollection;
      assets=Promise.all([img.decode(),document.fonts.load('700 36px "DM Sans"')]).then(()=>img);
    }return assets;
  }
  async function paint(item){
    const atlas=await load();
    const can=document.createElement('canvas'),c=can.getContext('2d',{alpha:false});
    const W=960,H=460;
    can.width=W;can.height=990;
    const shape=(x,y,w,h,r,fill)=>{c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();};
    const disk=(x,y,r,fill)=>{c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
    const txt=(t,x,y,s,w,color='#181924',align='left',maxWidth=W-72)=>{
      c.fillStyle=color;c.textAlign=align;c.font=w+' '+s+'px "DM Sans","Segoe UI",sans-serif';c.fillText(t,x,y,maxWidth);
    };
    function photo(tile){
      const w=atlas.naturalWidth/2,h=atlas.naturalHeight/2;
      const sx=tile%2*w+3,sy=Math.floor(tile/2)*h+3;
      if(tile===1){
        c.drawImage(atlas,sx,sy,10,h-6,0,0,W/2,H);
        c.drawImage(atlas,sx+w-15,sy,8,h-6,W/2,0,W/2,H);
        const iw=Math.round(H*(w-6)/(h-6));
        c.drawImage(atlas,sx,sy,w-6,h-6,(W-iw)/2,0,iw,H);
      }else{
        const height=(w-6)*H/W;
        c.drawImage(atlas,sx,sy+(h-6-height)*(tile===0?.83:.5),w-6,height,0,0,W,H);
      }
    }
    const grad=(a,b)=>{const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,a);g.addColorStop(1,b);return g;};
    const ink='#122747',gray='#627186',blue='#1462ce',white='#fff';
    const i=item.sample;
    shape(0,0,W,990,0,'#fff');
    c.save();c.beginPath();c.rect(0,0,W,H);c.clip();
    if(i===0){
      photo(0);shape(0,0,W,H,0,'#21000829');
      c.fillStyle=white;c.textAlign='center';c.save();
      c.translate(476,259);c.transform(1,0,-.12,1,0,0);
      c.font='1000 177px "DM Sans"';c.letterSpacing='-12px';c.fillText('ECHOES',0,0,805);c.restore();
      c.letterSpacing='9px';txt('MUSIC FESTIVAL',480,313,29,820,white,'center');c.letterSpacing='0px';
      txt(pretty(item.date).toUpperCase()+'    /    NEW DELHI',480,396,21,680,white,'center');
    }else if(i===1){
      shape(0,0,W,H,0,grad('#c0e2fc','#8abdee'));
      c.shadowColor='#15417836';c.shadowBlur=34;c.shadowOffsetY=18;
      shape(94,38,772,396,25,'white');c.shadowColor='transparent';
      shape(94,38,772,79,[25,25,0,0],'#1955ba');
      txt('Skyline',140,91,41,820,white);txt('BOARDING PASS',805,88,21,680,'#fff','right');
      txt('DEL',140,219,78,800,ink);txt('BOM',812,219,78,800,ink,'right');
      txt('New Delhi',145,255,24,550,gray);txt('Mumbai',811,255,24,550,gray,'right');
      c.strokeStyle='#8bacc6';c.lineWidth=3;c.setLineDash([8,7]);
      c.beginPath();c.moveTo(334,198);c.lineTo(618,198);c.stroke();
      disk(476,198,46,'white');
      c.fillStyle=blue;c.save();c.translate(476,198);c.scale(3.1,3.1);
      c.fill(new Path2D('M12 0 C12 -1 10 -2 8 -2 L3 -2 -3 -11 -6 -11 -3 -2 -9 -1.5 -11 -4 -12 -4 -11 0 -12 4 -11 4 -9 1.5 -3 2 -6 11 -3 11 3 2 8 2 C10 2 12 1 12 0'));c.restore();
      c.beginPath();c.moveTo(111,298);c.lineTo(848,298);c.stroke();
      disk(94,298,15,'#b5dbf9');disk(866,298,15,'#95c6f1');
      ['FLIGHT','DATE','DEPARTURE','SEAT'].forEach((l,k)=>{const x=[144,311,535,751][k];txt(l,x,349,18,600,gray);txt(['SK 204',pretty(item.date).slice(0,-5),'08:30', '12A'][k],x,391,30,750,ink);});
    }else if(i===2)photo(1);
    else if(i===3||i===9){
      shape(0,0,W,H,0,grad(i===3?'#c0f1dd':'#ffdfb3',i===3?'#dcf8ef':'#fff0d5'));
      c.shadowColor='#30836833';c.shadowBlur=32;
      shape(139,32,682,465,36,white);c.shadowColor='transparent';
      disk(480,127,55,'#10aa71');c.lineWidth=11;c.strokeStyle='white';c.lineCap='round';
      c.beginPath();c.moveTo(454,128);c.lineTo(473,146);c.lineTo(507,109);c.stroke();
      txt('Payment successful',480,241,35,630,'#273838','center');
      txt('₹'+item.amount.toLocaleString('en-IN'),480,344,88,800,'#111b24','center');
      txt('Paid to '+(i===3?'Aarav Mehta':'Fresh Basket'),480,403,30,530,'#748282','center');
    }else if(i===4)photo(2);
    else if(i===5){
      shape(0,0,W,H,0,grad('#282652','#11102b'));
      for(let n=14;n>=0;n--){
        const x=676+8*n,y=141+11*n;
        c.fillStyle='hsl('+(234+n*3)+' 87% '+(75-n*2)+'%)';c.strokeStyle='#b0aaff';c.lineWidth=1.6;
        c.beginPath();c.moveTo(x,y-123);c.lineTo(x+157,y-24);c.lineTo(x,y+87);c.lineTo(x-157,y-24);c.closePath();c.fill();c.stroke();
      }
      txt('MODULE   /   06',64,91,23,720,'#c6b8ff');
      txt('Design',59,210,94,720,white);txt('Systems',59,304,94,720,white);
      txt('Assignment brief',65,392,34,510,'#dfd4ff');
    }else if(i===6)photo(3);
    else if(i===7){
      shape(0,0,W,H,0,'#ffda80');
      txt('STUDIO FORM   /   CAREERS',60,104,26,770);
      txt('We’re hiring.',55,247,106,850);
      txt('Product Design Intern',60,348,46,680);
      c.translate(808,302);c.strokeStyle='#f56441';c.lineWidth=17;
      for(let j=0;j<11;j++){c.rotate(Math.PI/11);c.beginPath();c.moveTo(-124,0);c.lineTo(124,0);c.stroke();}
    }else{
      shape(0,0,W,H,0,'#fff9dc');
      txt('Reading list',80,125,78,750);
      item.notes.split('\n').forEach((s,j)=>{const y=206+63*j;c.lineWidth=4;c.strokeStyle='#dba544';c.beginPath();c.arc(100,y-10,16,0,Math.PI*2);c.stroke();txt(s,144,y,34,520);});
    }
    c.restore();
    txt(item.title,58,561,54,750);
    const copy=[item.date?pretty(item.date)+(item.time?'   ·   '+item.time:''):'',item.amount?'₹'+item.amount.toLocaleString('en-IN'):'',item.location,...item.notes.split('\n')].filter(Boolean);
    let y=649;
    c.font='520 33px "DM Sans","Segoe UI"';
    copy.forEach(line=>{
      let l='';
      for(const w of line.split(' ')){
        if(c.measureText(l+w).width>822){txt(l,58,y,33,520,gray);y+=52;l='';}
        l+=w+' ';
      }
      txt(l,58,y,33,520,gray);y+=53;
    });
    txt('SCREENSHOT OS     /     DEMO',58,938,20,650,'#8b92a5');
    const blob=()=>new Promise(r=>can.toBlob(r,'image/png'));
    const full=await blob();
    const thumb=await new Promise(resolve=>{
      const crop=document.createElement('canvas');crop.width=W;crop.height=H;
      crop.getContext('2d').drawImage(can,0,0);crop.toBlob(resolve,'image/jpeg',.94);
    });
    return {full,thumb};
  }
  return {records,paint};
})();
