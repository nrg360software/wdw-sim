// Crowd calendar fixes (Dec 5, 2026; from the Row 53 rerun on 18 recorded days per park and Touring Plans' data posts):
// 1) crowd levels use Touring Plans' 1–10 wait scale; 2) MK party days lighter, days between parties busier, no Jollywood discount at DHS;
// 3) Christmas week builds day by day; 4) forecast days use the calibration from recorded days once there are enough of them;
// 5) bug: the crowd read's sandbox (prepDay for another date) wiped the notifications list on a live day.
await pg.waitForTimeout(3000);const fail=[],out={};const ck=(c,m)=>{if(!c)fail.push(m)};
// 1) level scale
out.lvl=await pg.evaluate(()=>{const W=WDW,r={};r.trip=[1,2,3,4,5,6,7,8,9,10].every(L=>W.crowdLevel(W.crowdFactor(L))===L);
  r.pts=[0.2,0.6,0.62,1,1.05,1.36,1.87,3].map(f=>W.crowdLevel(f));return r});
ck(out.lvl.trip,'crowdLevel(crowdFactor(L)) != L');ck(JSON.stringify(out.lvl.pts)==='[1,1,2,5,6,8,10,10]','level points '+JSON.stringify(out.lvl.pts));
// 2) party nights + 3) Christmas ramp
out.cal=await pg.evaluate(()=>{const W=WDW,D=(m,d)=>new Date(2026,m-1,d,12);
  return{mkParty:W.partyAdj('MK',D(12,20)),mkBetween:W.partyAdj('MK',D(12,2)),mkPlain:W.partyAdj('MK',new Date(2027,0,20,12)),hsJolly:W.partyAdj('HS',D(12,21)),
    x19:W.holiday(D(12,19))[0],x20:W.holiday(D(12,20))[0],x22:W.holiday(D(12,22))[0],x25:W.holiday(D(12,25))[0],x27:W.holiday(D(12,27))[0],
    hsPf:(W.prepDay('2026-12-21',1,null),W.G.pfFc.HS),hsDay:W.dayFactor('HS',D(12,21)),mkPf:W.G.pfFc.MK,mkDay:W.dayFactor('MK',D(12,21))}});
const C=out.cal;
ck(C.mkParty===0.75&&C.mkBetween===1.12&&C.mkPlain===1&&C.hsJolly===1,'party adjustments '+JSON.stringify(C));
ck(C.x19===1&&C.x20===1.05&&C.x22===1.15&&C.x25===1.3&&C.x27===1.4,'Christmas ramp '+JSON.stringify(C));
ck(Math.abs(C.hsPf-C.hsDay)<1e-9,'DHS still discounted on a Jollywood night '+JSON.stringify(C));
ck(Math.abs(C.mkPf-Math.min(1.7,C.mkDay*1.12))<1e-9,'MK Dec 21 (between parties) not raised '+JSON.stringify(C));
// 4) calibration on forecast days: 18 recorded AK days at 0.6× the plain curve → a Dec 18 forecast comes out lower and the hour/ride terms apply
out.fc=await pg.evaluate(async()=>{const W=WDW;window.setOrl('2026-12-05T15:00:00Z');const days=[];
  for(let d=17;d<=34;d++){const dt=new Date(2026,10,d,12),date=dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0');days.push(date)}
  for(const date of days){const c=W.rfSandbox(date,()=>{const P=W.PARKS.AK,rides={};for(const r of W.RIDES){if(r.pk!=='AK'||r.kind==='show'||r.avg<10)continue;const a=[];
      for(let m=Math.ceil(P.open*60/15)*15;m<P.close*60;m+=15)a.push(m,Math.max(5,Math.round(0.6*W.curveAt(r,m+7))));rides[r.id]=a}return{pk:'AK',date,rides,n:100}});W.rfStore(c)}
  const fcAK=()=>{W.RF.cal={};W.prepDay('2026-12-18',1,null);return{pf:W.G.pf.AK,fc:W.G.pfFc.AK,act:!!W.RF.act.AK,mk:W.RF.act.MK}};
  W.FC_SRC='built';const a=fcAK();W.RF.tpm={};W.FC_SRC='tp';const bt=W.rfBacktest('AK'),tpm=W.tpMap('AK',W.orlandoNow().date),tpCut=bt.map(r=>r.cuts[1]).filter(c=>c&&c.tp!=null);
  const tpRow=bt.find(r=>r.date==='2026-11-23');W.FC_SRC='built';const r26=bt.find(r=>r.date==='2026-11-26'),r02=bt.find(r=>r.date==='2026-12-02');
  W.RF.bt={AK:bt};W.openRF();const apLine=(document.getElementById('rfAP_AK')||{}).textContent||'';W.RF.bt=null;
  const ap={line:apLine,n:W.rfAmPm(bt).n,hol26:r26.hol,hol02:r02.hol,ap02:r02.ap};const fsee=W.RIDES.find(r=>r.pk==='AK'&&r.kind!=='show'&&r.avg>=20);const wCal=W.curveAt(fsee,12*60);
  W.RF.fcOff=true;const off=fcAK();const wPlain=W.curveAt(fsee,12*60);W.RF.fcOff=false;
  for(const date of days.slice(0,days.length-W.RF_FC_MIN+1))localStorage.removeItem('wdwsim.hist.v1.AK.'+date);const few=fcAK();
  for(const date of days)localStorage.removeItem('wdwsim.hist.v1.AK.'+date);W.RF.cal={};window.setOrl('2026-11-22T18:05:00Z');
  W.FC_SRC='tp';return{ap,a,off,few,ratio:a.pf/a.fc,wCal,wPlain,tpm:{fit:tpm.fit,n:tpm.n,b:tpm.b},tpN:tpCut.length,tpRow:tpRow&&{tpL:tpRow.tpL,tpObs:tpRow.tpObs,tp:tpRow.cuts[1].tp}}});
const F=out.fc;
ck(F.a.act&&F.ratio>0.55&&F.ratio<0.75,'forecast day not calibrated '+JSON.stringify(F));
ck(F.wCal<F.wPlain*0.8,'calibrated waits not lower '+JSON.stringify(F));
ck(!F.off.act&&Math.abs(F.off.pf-F.off.fc)<1e-9,'calibration not switchable '+JSON.stringify(F.off));
ck(!F.few.act&&Math.abs(F.few.pf-F.few.fc)<1e-9,'calibrated with too few days '+JSON.stringify(F.few));
ck(!F.a.mk,'MK calibrated without MK days');
ck(F.tpm.fit&&F.tpm.n>=17&&F.tpN>=17&&F.tpRow&&F.tpRow.tpL===8&&F.tpRow.tpObs===7&&F.tpRow.tp>0,'Touring Plans backtest column / map fit '+JSON.stringify({tpm:F.tpm,n:F.tpN,row:F.tpRow}));
// 7) morning vs afternoon correlation: per-day windows on recorded days, holiday split, Pearson r
ck(/Morning vs afternoon/.test(F.ap.line)&&F.ap.n>=17&&F.ap.hol26===true&&F.ap.hol02===false&&F.ap.ap02&&F.ap.ap02.wAM>0&&F.ap.ap02.wPM>0,'morning/afternoon per-day windows '+JSON.stringify(F.ap));
out.corr=await pg.evaluate(()=>{const W=WDW,mk=(a,b,ra,rb,hol)=>({hol,ap:{wAM:a,wPM:b,rAM:ra,rPM:rb}});
  const D=[mk(10,12,0,0.1,false),mk(20,22,0.2,0.3,false),mk(30,35,0.1,0.2,false),mk(40,41,0.4,0.2,false),mk(50,70,0.5,0.6,true),mk(60,20,0,-0.2,true)];
  return{perfect:W.rfCorr([1,2,3,4],[2,4,6,8]),neg:W.rfCorr([1,2,3,4],[8,6,4,2]),few:W.rfCorr([1,2,3],[1,2,3]),flat:W.rfCorr([1,1,1,1],[1,2,3,4]),A:W.rfAmPm(D)}});
const R=out.corr;
ck(Math.abs(R.perfect-1)<1e-9&&Math.abs(R.neg+1)<1e-9&&R.few===null&&R.flat===null,'rfCorr '+JSON.stringify(R));
ck(R.A.n===6&&R.A.nOrd===4&&R.A.waitsOrd>0.99&&R.A.waits<R.A.waitsOrd&&R.A.vsFcOrd!=null,'rfAmPm '+JSON.stringify(R.A));
// 6) Touring Plans forecast: stored data, per-park anchor, used by prepDay when chosen and available, built-in otherwise
out.tp=await pg.evaluate(()=>{const W=WDW,r={};r.nPred=Object.keys(W.TP_DATA.pred).length;r.nObs=Object.keys(W.TP_DATA.obs).length;
  r.ak18=W.tpLevel('pred','AK','2026-12-18');r.mk23=W.tpLevel('obs','MK','2026-11-23');r.l5=W.crowdLevel(1.29,'MK');r.l1=W.crowdLevel(1,'MK');r.lak=W.crowdLevel(1,'AK');
  W.RF.tpm={};W.FC_SRC='tp';W.prepDay('2026-12-18',1,null);r.tpPf=W.G.pf.AK;r.src=W.RF.src.AK;r.exp=Math.exp(W.TP_MAP0.AK.a+W.TP_MAP0.AK.b*Math.log(1));
  W.FC_SRC='built';W.prepDay('2026-12-18',1,null);r.bPf=W.G.pf.AK;r.bFc=W.G.pfFc.AK;r.bSrc=W.RF.src.AK;
  W.FC_SRC='tp';W.prepDay('2027-01-20',1,null);r.noTp=W.G.pf.AK===W.G.pfFc.AK;return r});
const T=out.tp;
ck(T.nPred===42&&T.nObs===24&&T.ak18===5&&T.mk23===9,'Touring Plans data '+JSON.stringify(T));
ck(T.l5===5&&T.l1===2&&T.lak===5,'per-park level anchor '+JSON.stringify(T));
ck(T.src==='tp'&&Math.abs(T.tpPf-T.exp)<1e-6,'Touring Plans forecast not used '+JSON.stringify(T));
ck(!T.bSrc&&Math.abs(T.bPf-T.bFc)<1e-9&&T.noTp,'built-in / no-data fallback '+JSON.stringify(T));
// 5) the sandbox keeps notifications (fails without the fix: prepDay clears NTF)
out.ntf=await pg.evaluate(()=>{const W=WDW;W.NTF.list.unshift({text:'Keep me',at:Date.now()});W.NTF.n++;const n=W.NTF.list.length,top=W.NTF.list[0]&&W.NTF.list[0].text;W.rfSandbox('2026-11-20',()=>1);
  return{n,after:W.NTF.list.length,top,topAfter:W.NTF.list[0]&&W.NTF.list[0].text}});
ck(out.ntf.n>0&&out.ntf.after===out.ntf.n&&out.ntf.topAfter===out.ntf.top,'sandbox wiped notifications '+JSON.stringify(out.ntf));
return{fail,out};
