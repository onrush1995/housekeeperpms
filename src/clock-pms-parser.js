// Reads the Clock PMS+ housekeeping report PDF (text layer) with pdf.js.
// Same code as the reader built into index.html. Works in the browser and in Node.
// Clock PMS+ housekeeping report parser (pdf.js). Works in the browser and in Node.
// Returns {date, rooms:[...], totals:{rooms:[d,i,e], guests:[[a,c],[a,c],[a,c]]}, check:{...}}
async function parseClockHK(pdfjsLib, data){
  const doc=await pdfjsLib.getDocument({data,isEvalSupported:false,useSystemFonts:false}).promise;
  const words=[];
  for(let p=1;p<=doc.numPages;p++){
    const page=await doc.getPage(p),vp=page.getViewport({scale:1}),tc=await page.getTextContent();
    for(const it of tc.items){
      const s=it.str;if(!s||!s.trim())continue;
      const x=it.transform[4],y=vp.height-it.transform[5],w=it.width||0,n=s.length;
      // split the item into words, estimating each word's x from its share of the item width
      const re=/\S+/g;let m;
      while((m=re.exec(s))){words.push({p,x:x+(n?w*m.index/n:0),y,t:m[0]})}
    }
  }
  // report date
  let date=null;
  for(let i=0;i<words.length-1&&!date;i++)if(words[i].t==='Date:'&&/^\d{4}-\d\d-\d\d$/.test(words[i+1].t))date=words[i+1].t;
  // column bounds from the header row
  const hdr=words.find(w=>w.t==='Departures');
  const hx=t=>{const h=words.find(w=>w.t===t&&hdr&&w.p===hdr.p&&Math.abs(w.y-hdr.y)<3);return h?h.x:null};
  const stX=hx('Housekeeping')??198,dpX=hdr?hdr.x:381,inX=hx('In')??475,exX=hx('Expected')??521;
  const B={name:stX-8,status:dpX-11,dep:(dpX+inX)/2+7,inh:exX-6};
  const hdrY={};words.filter(w=>w.t==='Departures').forEach(w=>{(hdrY[w.p]=hdrY[w.p]||[]).push(w.y)});
  const firstY=hdr?hdr.y:0;
  const body=words.filter(w=>!(w.p===1&&w.y<=firstY+3)&&!(hdrY[w.p]||[]).some(y=>Math.abs(w.y-y)<4));
  // group into rooms
  const rooms=[];let cur=null,foot=null;
  for(let i=0;i<body.length;i++){const w=body[i];
    if(w.t==='Rooms:'||w.t==='Guests:'){cur=null;foot=foot||i;continue}
    if(w.x<50&&/^\d{3,4}$/.test(w.t)){cur={room:+w.t,w:[]};rooms.push(cur);continue}
    if(cur)cur.w.push(w)}
  // footer totals
  const totals={rooms:null,guests:null};
  const line=(lab)=>{const l=body.find(w=>w.t===lab);if(!l)return null;return body.filter(w=>w.p===l.p&&Math.abs(w.y-l.y)<3&&w.x>l.x).sort((a,b)=>a.x-b.x).map(w=>w.t).join(' ')};
  const rl=line('Rooms:'),gl=line('Guests:');
  if(rl){const n=rl.match(/\d+/g);if(n&&n.length>=3)totals.rooms=n.slice(0,3).map(Number)}
  if(gl){const n=[...gl.matchAll(/(\d+)\s*\+\s*(\d+)/g)].map(m=>[+m[1],+m[2]]);if(n.length>=3)totals.guests=n.slice(0,3)}
  const key=w=>w.p*1e5+w.y;
  const MON={Jan:1,Feb:2,Mar:3,Apr:4,May:5,Jun:6,Jul:7,Aug:8,Sep:9,Oct:10,Nov:11,Dec:12};
  const iso=(d,m,y)=>`${y.length===2?'20'+y:y}-${String(MON[m]||0).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  const addDays=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
  const ab=s=>{const m=s.match(/(\d+)\s*\+\s*(\d+)/);return m?[+m[1],+m[2]]:[null,null]};
  const out=[];
  for(const r of rooms){
    const W=r.w,ok=W.find(w=>w.t==='ОК'||w.t==='OK');
    let main=W,com=[];
    if(ok){const cs=W.find(w=>w.x<50&&w!==ok&&key(w)>key(ok)+5);if(cs){main=W.filter(w=>key(w)<key(cs));com=W.filter(w=>key(w)>=key(cs))}}
    const col=(lo,hi)=>main.filter(w=>w!==ok&&w.t!=='ОК'&&((w.x>=lo&&w.x<hi)||(lo===-1&&w.x<hi))).sort((a,b)=>a.p-b.p||Math.round(a.y/3)-Math.round(b.y/3)||a.x-b.x).map(w=>w.t).join(' ');
    let name=col(-1,B.name).replace(/^\/\s*/,'').trim();
    const status=col(B.name,B.status),dep=col(B.status,B.dep),inh=col(B.dep,B.inh),exp=col(B.inh,9999);
    let [type,...noteP]=name.split(' | ');const note=noteP.join(' | ').trim();type=type.trim();
    const hk=/Dirty/.test(status)?'Dirty':'Clean';
    let detail='';if(/Checkout/.test(status))detail='Checkout discrepancy';
    const rc=status.match(/Room changed to:?\s*(?:Dirty|Clean)?\s*(\d{3,4})/);if(rc)detail='Room changed to '+rc[1];
    const [da,dc]=ab(dep),[ia,ic]=ab(inh),[ea,ec]=ab(exp);
    let arr=null,night=null,tot=null,depd=null;
    const im=inh.match(/\((\d{1,2}) (\w{3}) (\d{4}), Night (\d+) \/ (\d+)\)/);
    if(im){arr=iso(im[1],im[2],im[3]);night=+im[4];tot=+im[5];depd=addDays(arr,tot)}
    let c=com.sort((a,b)=>a.p-b.p||a.y-b.y||a.x-b.x).map(w=>w.t).join(' ').replace(/[-​-‍﻿]/g,' ').replace(/\s+/g,' ').replace(/^comment\s*/i,'').trim();
    let instr='',bk='',bfrom='',bto='',guests='',company='',ref='';
    if(c){const parts=c.split(/\s*:\s*Booking\s+/);instr=parts[0].trim();
      if(parts[1]){const m=parts[1].match(/^#(\d+):\s*(\d\d) (\w{3}) (\d\d)\s*-\s*(\d\d) (\w{3}) (\d\d)\s*\((\d+)\),\s*\d{3,4} [^,]+,\s*(.*)$/);
        if(m){bk=m[1];bfrom=iso(m[2],m[3],m[4]);bto=iso(m[5],m[6],m[7]);
          const pr=m[9].split(', ').map(s=>s.trim());let ci=pr.findIndex(s=>/^Checked-?In$|^Confirmed$|^Expected$|^Checked-?Out$/i.test(s));if(ci<0)ci=pr.length;
          ref=pr.slice(ci+1).join(', ');const pre=pr.slice(0,ci);
          let j=pre.findIndex(s=>s==='Booking.com'||/\b(Oy|Ab|Oyj|Ltd|GmbH|Inc)$/.test(s)||/Expedia|Airbnb|Agoda/.test(s));
          if(j<0)j=pre.length-1;company=pre[j]||'';guests=pre.slice(0,j).join(', ').replace(/^FinnOppi "\w+" [\d.\-]+ /,'');
          const grp=pre.slice(j+1).join(', ');if(grp&&grp!==company.replace(/ Oy$/,''))company=company+' – '+grp}
        else instr=c}}
    const occ=[da!=null?'Departure':'',ia!=null?'Stayover':'',ea!=null?'Arrival':''].filter(Boolean);
    const occS=occ.length===0?'Vacant':occ.length===1?occ[0]:occ.includes('Departure')&&occ.includes('Arrival')&&occ.length===2?'Departure + Arrival':occ.join(' + ');
    out.push([r.room,Math.floor(r.room/100),occS,type,hk,detail||null,note||null,guests||null,bk||null,company||null,instr||null,da,dc,ia,ic,arr,night,tot,depd,ea,ec,bfrom||null,bto||null,ref||null]);
  }
  // check against footer
  const cnt=k=>out.filter(r=>r[k]!=null).length,sum=(a,b)=>[out.reduce((s,r)=>s+(r[a]||0),0),out.reduce((s,r)=>s+(r[b]||0),0)];
  const mine={rooms:[cnt(11),cnt(13),cnt(19)],guests:[sum(11,12),sum(13,14),sum(19,20)]};
  const okRooms=!totals.rooms||totals.rooms.every((v,i)=>v===mine.rooms[i]);
  const okGuests=!totals.guests||totals.guests.every((v,i)=>v[0]===mine.guests[i][0]&&v[1]===mine.guests[i][1]);
  return {date,rooms:out,totals,mine,check:{rooms:okRooms,guests:okGuests,hasFooter:!!totals.rooms}};
}
if(typeof module!=='undefined')module.exports={parseClockHK};
