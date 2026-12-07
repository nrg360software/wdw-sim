// Dec 7 (Nick): overlapping Lightning Lane windows — after missing the first "head there" alert there was no quick way to say
// "ride that pass first, then the other". The Now tab shows a Ride it now card for each held pass that's open and isn't next.
await pg.waitForTimeout(3000);const fail=[],out={};const ck=(c,m)=>{if(!c)fail.push(m)};
await lib.startDay(pg,'MK','plan',660);
await pg.evaluate(()=>{const b=document.querySelector('#speedSeg [data-s="0"]');if(b)b.click()});
Object.assign(out,await pg.evaluate(async()=>{const G=WDW.G,w=ms=>new Promise(r=>setTimeout(r,ms));
  G.LL.mp='MK';G.node=WDW.NI['MK:front'];const t=Math.round(G.t);
  G.LL.passes.push({id:901,rid:'space',type:'mp',start:t+60,end:t+120,st:'active',pre:true},{id:902,rid:'hm',type:'mp',start:t+75,end:t+135,st:'active',pre:true});
  WDW.openEditPlan();await w(200);document.querySelector('#dpRe').click();await w(500);WDW.closeSheet();
  const cardsBefore=document.querySelectorAll('#pv .llnow').length;
  G.t=t+80;document.querySelector('[data-tab="now"]').click();await w(2500);
  const nx=G.plan.res.steps.find(s=>s.k==='ride'),cards=[...document.querySelectorAll('#pv [data-llnow]')].map(b=>b.dataset.llnow);
  const tg=cards.find(id=>id!==nx.rid);const btn=document.querySelector(`#pv [data-llnow="${tg}"]`);if(!btn)return{cardsBefore,cards,nx:nx.rid,err:'no card'};btn.click();await w(800);
  const q=G.segs&&G.segs.find(s=>s.k==='queue'),rest=G.plan.res.steps.filter(s=>s.k==='ride').map(s=>s.rid+':'+s.how),other=tg==='space'?'hm':'space';
  await w(2500);const cardsAfter=[...document.querySelectorAll('#pv [data-llnow]')].map(b=>b.dataset.llnow);
  const undo=[...document.querySelectorAll('.toast.undo')].map(x=>x.textContent).join('|');
  // the LL panel's Go on an open pass goes straight there too
  G.segs=null;G.seg=0;G.node=WDW.NI['MK:hub']||G.node;WDW.openLL();await w(200);const go=document.querySelector(`#sheet [data-a="go"][data-p="${other==='space'?901:902}"]`);go&&go.click();await w(600);
  const q2=G.segs&&G.segs.find(s=>s.k==='queue');
  return{cardsBefore,cards,nx:nx.rid,tg,q:q&&{r:q.ride.id,ll:q.ll,use:!!q.use},rest,other,cardsAfter,undo,note:G.plan.notes[0].text,q2:q2&&{r:q2.ride.id,ll:q2.ll},sheet:document.getElementById('sheet').hidden?'':document.querySelector('#sheet h2').textContent}}));
ck(!out.err,'setup '+out.err);
ck(out.cardsBefore===0,'card shown before any window opened');
ck(out.cards.length>=1&&!out.cards.includes(out.nx),'open passes should get a card unless they are the next step '+JSON.stringify([out.cards,out.nx]));
ck(out.q&&out.q.r===out.tg&&out.q.ll&&out.q.use,'Ride it now did not head there with the pass '+JSON.stringify(out.q));
ck(out.rest[0]===out.other+':ll'&&!out.rest.some(x=>x.startsWith(out.tg+':')),'replan should put the other pass next '+JSON.stringify(out.rest));
ck(/first with your Lightning Lane/.test(out.note)&&/Undo/.test(out.undo),'replan note / undo '+out.note+' '+out.undo);
ck(!out.cardsAfter.includes(out.tg),'card stays for the ride you are heading to '+JSON.stringify(out.cardsAfter));
ck(out.q2&&out.q2.r===out.other&&out.q2.ll&&!out.sheet,'LL panel Go on an open pass should head straight there '+JSON.stringify(out.q2));
return{...out,fail};
