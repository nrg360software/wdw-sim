// Dec 6 (Nick): plan view crowd card → waits forecast (historical) vs 10 AM read vs now; ⋯ More → Plan vs actual (vertical Gantt).
await pg.waitForTimeout(4000);const fail=[],out={};const ck=(c,m)=>{if(!c)fail.push(m)};const W=ms=>pg.waitForTimeout(ms);

// 1) real-time day in the plan view: crowd card replaces the mood card; before any recorded waits, no 10 AM read
await lib.startDay(pg,'MK','plan','now');
out.card=await pg.evaluate(async()=>{const vis=id=>!!document.getElementById(id).offsetParent;WDW.wcCardUpdate(true);
  const c=document.getElementById('crowdC'),r=c.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
  return{crowd:vis('crowdC'),mood:vis('mood'),hit:e===c||c.contains(e),txt:c.textContent.replace(/\s+/g,' ')}});
ck(out.card.crowd&&!out.card.mood&&out.card.hit,'crowd card not shown in place of mood '+JSON.stringify(out.card));
ck(/Crowd · MK/.test(out.card.txt)&&/\d/.test(out.card.txt)&&/forecast/.test(out.card.txt),'crowd card text '+out.card.txt);
const sheetRead=()=>pg.evaluate(()=>{const s=document.getElementById('sheet');if(s.hidden)return null;const t=s.querySelector('.wct');
  const rows=t?[...t.querySelectorAll('tr')].slice(1).map(tr=>[...tr.children].map(td=>td.textContent.trim())):[];
  return{h2:s.querySelector('h2').textContent,lv:[...s.querySelectorAll('.wcl b')].map(b=>b.textContent.trim()),rows,note:s.textContent.replace(/\s+/g,' ')}});
await pg.evaluate(()=>document.getElementById('crowdC').click());await W(300);
let sh=await sheetRead();out.s0={h2:sh&&sh.h2,lv:sh&&sh.lv,n:sh&&sh.rows.length};
ck(sh&&/Crowd & waits · MK/.test(sh.h2),'crowd card did not open the sheet');
ck(sh&&sh.lv.length===3&&/^\d+$/.test(sh.lv[0])&&sh.lv[1]==='–','levels before a read '+JSON.stringify(sh&&sh.lv));
ck(sh&&sh.rows.length>=8&&sh.rows.some(r=>r.length===4&&/^\d+m/.test(r[1])&&r[2]==='–'&&/^\d+m/.test(r[3])),'table before a read '+JSON.stringify(sh&&sh.rows.slice(0,3)));
ck(sh&&/Waiting for today's recorded waits/.test(sh.note),'no reason given for the empty 10 AM column');
await pg.evaluate(()=>WDW.closeSheet());await W(150);
// clock card opens it too (plan view)
await pg.evaluate(()=>document.getElementById('clock').click());await W(250);sh=await sheetRead();ck(sh&&/Crowd & waits/.test(sh.h2),'clock card did not open the sheet');
// park buttons switch park
await pg.evaluate(()=>document.querySelector('#sheet [data-wcpk="EP"]').click());await W(250);sh=await sheetRead();ck(sh&&/· EPCOT/.test(sh.h2),'park switch '+(sh&&sh.h2));
await pg.evaluate(()=>WDW.closeSheet());await W(150);

// 2) inject today's recorded waits: at the forecast before 10 AM, double after → the 10 AM read stays near the forecast, the read now goes up
out.read=await pg.evaluate(()=>{const G=WDW.G,today=WDW.orlandoNow().date,m=WDW.wcModes('MK'),rides={};
  const now=WDW.orlandoNow().min,open=WDW.PARKS.MK.open*60;
  for(const r of WDW.RIDES.filter(r=>r.pk==='MK'&&r.kind!=='show'&&r.avg>=10)){const a=[];for(let t=open;t<Math.min(now,open+300);t+=15){const sv={pf:G.pf.MK};G.pf.MK=m.fc.f;const cv=WDW.curveAt(r,t+7);G.pf.MK=sv.pf;a.push(t,Math.round(cv*(t<600?1:2)))}rides[r.id]=a}
  const c={pk:'MK',date:today,rides,n:40};WDW.rfUpdateToday('MK',c);WDW.rfAfterUpdate('MK');const m2=WDW.wcModes('MK');
  return{fc:m2.fc.lvl,r10:m2.r10&&m2.r10.lvl,r10to:m2.r10&&m2.r10.to,read:m2.read&&m2.read.lvl,units:m2.r10&&m2.r10.units}});
ck(out.read.r10!=null&&out.read.read!=null,'no 10 AM / now read '+JSON.stringify(out.read));
ck(out.read.read>out.read.r10&&Math.abs(out.read.r10-out.read.fc)<=1,'10 AM read should stay near the forecast and the read now go up '+JSON.stringify(out.read));
ck(out.read.r10to<=600,'10 AM read used waits after 10 AM '+JSON.stringify(out.read));
await pg.evaluate(()=>{WDW.wcCardUpdate(true);document.getElementById('crowdC').click()});await W(300);sh=await sheetRead();out.s1={lv:sh&&sh.lv,r:sh&&sh.rows.slice(0,3)};
ck(sh&&sh.lv[1]===String(out.read.r10)&&sh.lv[2].startsWith(String(out.read.read)),'level tiles after the read '+JSON.stringify(sh&&sh.lv));
{const rr=(sh?sh.rows:[]).filter(r=>r.length===4&&/^\d+m/.test(r[1]));const num=s=>parseInt(s,10);
  ck(rr.length>=6&&rr.every(r=>/^\d+m/.test(r[2])),'10 AM column empty after the read');
  ck(rr.filter(r=>num(r[3])>num(r[2])).length>=rr.length/2,'Now (read-adjusted model) should mostly exceed the 10 AM read here '+JSON.stringify(rr.slice(0,4)))}
out.cardTxt=await pg.evaluate(()=>document.getElementById('crowdC').textContent.replace(/\s+/g,' '));
ck(/busier/.test(out.cardTxt),'crowd card should say busier '+out.cardTxt);
await pg.evaluate(()=>WDW.closeSheet());await W(150);

// 3) Plan vs actual: sim day at 11 AM; first ride on time with a shorter wait, second late with a longer wait, third dropped, fourth on a Lightning Lane
await lib.startDay(pg,'MK','plan',660);
await pg.evaluate(()=>{const b=document.querySelector('#speedSeg [data-s="0"]');if(b)b.click()});
out.pva=await pg.evaluate(async()=>{const G=WDW.G,w=ms=>new Promise(r=>setTimeout(r,ms));const tl=(G.planFirst&&G.planFirst.tl)||[],rs=tl.filter(x=>x.k==='r');
  if(rs.length<4)return{err:'first plan has '+rs.length+' rides'};const [a,b,c,d]=rs,R=WDW.RIDE_BY;
  const ent=(it,dq,dw)=>{const q0=it.t0+dq,wt=Math.max(0,it.wait+dw),on=q0+wt;return{rid:it.rid,pk:'MK',q0,how:'standby',sb:it.wait,est:it.wait,on,end:on+R[it.rid].dur,wait:wt,done:true,pl:{q0:it.t0,wait:it.wait,how:it.how,leave:it.t0-5}}};
  const e1=ent(a,-3,-5),e2=ent(b,20,15);G.log=[e1,e2];G.ridden.push(a.rid,b.rid);G.t=e2.end+5;
  G.plan.res.steps=G.plan.res.steps.filter(s=>!(s.k==='ride'&&s.rid===c.rid));const sd=G.plan.res.steps.find(s=>s.k==='ride'&&s.rid===d.rid);sd.how='ll';
  // Nick, Dec 7: a pavilion stop and a meal reservation done before a replan (no longer in the current plan) showed as dropped, and the meal as "Lunch"
  const bt=e2.end+2;G.planFirst.tl.push({k:'b',id:'tJap',name:'Japan Pavilion',t0:e1.end+5,t1:e1.end+25,at:null,walk:4,meal:false,user:false},{k:'b',id:'tBier',name:'Biergarten Restaurant',t0:bt-10,t1:bt+50,at:bt-10,walk:3,meal:true,user:false});
  G.plan.blkDone={tJap:e1.end+1,tBier:bt};G.plan.lunchAt=bt;G.t=bt+70;
  document.getElementById('bMore').click();await w(250);const mb=document.querySelector('#sheet [data-moreo="pva"]');if(!mb)return{err:'no Plan vs actual in More'};mb.click();await w(300);
  const s=document.getElementById('sheet'),blk=col=>[...s.querySelectorAll('.pvac.'+col+' .pvab')].map(x=>({n:x.querySelector('span').textContent,c:(x.className.match(/s-(\w+)/)||[])[1],proj:x.classList.contains('add'),top:parseInt(x.style.top)}));
  const nm=id=>R[id].short;const P=blk('pl'),A=blk('ac');const f=(L,id)=>L.filter(x=>x.n===nm(id)).map(x=>x.c+(x.proj?'*':''));const fn=(L,re)=>L.filter(x=>re.test(x.n)).map(x=>x.c+(x.proj?'*':''));const AD=A.filter(x=>!x.proj);
  const gl=[...s.querySelectorAll('.pvg')].map(x=>x.className.split(' ')[1]+':'+x.textContent.replace(/\s+/g,' ').trim());
  const now=s.querySelector('.pvanow'),first=s.querySelector('.pvac.ac .pvab');first.click();await w(100);const info=s.querySelector('#pvaInfo').textContent;const sb=s.querySelector('#pvaSb'),sc0=sb.scrollTop;s.querySelector('[data-pvanow]').click();await w(100);const jump=sb.scrollTop>sc0;
  return{names:[a,b,c,d].map(x=>nm(x.rid)),pA:f(P,a.rid),pB:f(P,b.rid),pC:f(P,c.rid),pD:f(P,d.rid),aA:f(A,a.rid),aB:f(A,b.rid),aC:f(A,c.rid),aD:f(A,d.rid),pJ:fn(P,/Japan/),pBier:fn(P,/Biergarten/),aJ:fn(A,/Japan/),aBier:fn(A,/Biergarten/),aLunch:fn(A,/Lunch/),
    others:P.filter(x=>![a,b,c,d].some(y=>nm(y.rid)===x.n)&&!/Japan|Biergarten|Lunch/.test(x.n)).map(x=>x.c),aFut:A.filter(x=>x.proj).map(x=>x.c),aFutTop:Math.min(...A.filter(x=>x.proj).map(x=>x.top)),aDoneTop:Math.max(...AD.map(x=>x.top)),
    gl,info,jump,nowTop:now&&parseInt(now.style.top),h2:s.querySelector('h2').textContent,ordered:AD.length>=2&&AD[0].top<AD[1].top}});
ck(!out.pva.err,'pva setup '+out.pva.err);
if(!out.pva.err){const p=out.pva;
  ck(p.h2==='Plan vs actual','More → Plan vs actual did not open');
  ck(p.pA.join()==='ok'&&p.pB.join()==='late'&&p.pC.join()==='drop'&&p.pD.join()==='res','planned column colours '+JSON.stringify([p.pA,p.pB,p.pC,p.pD]));
  ck(p.others.length&&p.others.every(c=>c==='next'||c==='res'||c==='hop'),'other future steps '+JSON.stringify(p.others));
  ck(p.aA.join()==='ok'&&p.aB.join()==='long'&&p.ordered,'actual column colours '+JSON.stringify([p.aA,p.aB]));
  // the rest of the day as currently planned goes in the Actual column (dashed), not the Planned one (Nick, Dec 7); a dropped step isn't there
  ck(p.aD.join()==='res*'&&p.aC.length===0&&p.aFut.length>=3&&p.aFut.every(c=>c==='next'||c==='res'||c==='hop')&&p.aFutTop>=p.aDoneTop,'future steps in the Actual column '+JSON.stringify([p.aD,p.aC,p.aFut]));
  ck(p.pJ.join()==='ok'&&p.aJ.join()==='meal','a stop done before a replan shows as dropped '+JSON.stringify([p.pJ,p.aJ]));
  ck(/^(ok|late)$/.test(p.pBier.join())&&p.aBier.join()==='meal'&&p.aLunch.length===0,'meal reservation done shows as Lunch / dropped '+JSON.stringify([p.pBier,p.aBier,p.aLunch]));
  ck(p.gl.some(x=>/^r:Dropped/.test(x)&&x.includes(p.names[2])&&!/Japan|Biergarten/.test(x))&&p.gl.some(x=>/^y:Schedule.*behind/.test(x))&&p.gl.some(x=>/^y:Waits so far/.test(x)),'at-a-glance tiles '+JSON.stringify(p.gl));
  ck(/waited \d+m vs \d+m planned/.test(p.info),'tap a block: details '+p.info);ck(p.nowTop>0,'no now line');ck(p.jump,'↓ now did not scroll to the now line')}
// 4) the first plan's times survive save → reload → resume; older saves (no times) fall back to each ride's plan at line-up
out.resume=await pg.evaluate(()=>{WDW.runSave();return(WDW.G.planFirst.tl||[]).length});
await lib.reload(pg);await pg.evaluate(()=>document.getElementById('bResume').click());await pg.waitForFunction(()=>WDW.G.started,null,{timeout:60000});await W(1500);
out.resume2=await pg.evaluate(()=>{const G=WDW.G;const n=(G.planFirst&&G.planFirst.tl||[]).length;const D1=WDW.pvaData();delete G.planFirst.tl;const D2=WDW.pvaData();
  const R=WDW.RIDE_BY,cl=(D,id)=>D.plan.filter(x=>x.name===R[id].short).map(x=>x.s).join();const [e1,e2]=G.log;
  return{n,keep:[cl(D1,e1.rid),cl(D1,e2.rid)],fb:D2.fb,old:[cl(D2,e1.rid),cl(D2,e2.rid)],drop:D2.plan.some(x=>x.s==='drop')}});
ck(out.resume2.n===out.resume&&out.resume>0&&out.resume2.keep.join()==='ok,late','first plan lost on resume '+JSON.stringify([out.resume,out.resume2]));
ck(out.resume2.fb&&out.resume2.old.join()==='ok,late'&&!out.resume2.drop,'fallback for older saves '+JSON.stringify(out.resume2));
await pg.evaluate(()=>{WDW.closeSheet();WDW.setView('map')});await W(200);
out.map=await pg.evaluate(()=>({crowd:!!document.getElementById('crowdC').offsetParent,mood:!!document.getElementById('mood').offsetParent}));
ck(!out.map.crowd&&out.map.mood,'map view should keep the mood card '+JSON.stringify(out.map));
return{...out,fail};
