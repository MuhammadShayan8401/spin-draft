/* computer opponent: takes its own turns on this device. A scoring rule over fame and position fit. */
let aiTimer=0;
function aiSchedule(){clearTimeout(aiTimer);if(S.online||S.done||$('#game').hidden||!S.players[who()].ai)return;
 $('#spinBtn').hidden=true;$('#pick').hidden=true;aiTimer=setTimeout(aiStep,900)}
/* Main position first. Second position only if nobody left has an open spot as their main one. */
function aiStep(){if(S.online||S.done||$('#game').hidden||!S.players[who()].ai)return;if(S.busy||![SQUADS.club,POS,TRAITS].every(d=>Object.keys(d).length))return aiSchedule();
 const p=S.players[who()],c=S.cur,ready=c&&(!S.posOn||c.pos)&&(!((S.challenges||[]).length>1)||c.ch);
 if(!ready)return $('#spinBtn').onclick();
 const m=aiChoose(p);if(m.respin){$('#aiMsg').textContent=`${p.name} re-spins: ${m.weak?`nobody from ${c.n} is strong enough`:`nobody from ${c.n} suits an open spot and the challenge`}.`;return $('#reroll').onclick()}
 const team=c.n,slot=p.slots[m.slot];S.sel=m.slot;place(m.name);
 $('#gameWhy').hidden=false;$('#aiMsg').textContent=`${p.name} picked ${m.name} (${team}) for ${slot}`+({main:`: main position, fame ${m.cost}.`,second:`: second position, fame ${m.cost}.`,near:': closest role, nobody fitted exactly.',none:': nobody suited the open spots.'}[m.fit]||'.')+(m.note||'')}

$('#spinBtn').onclick=async()=>{
 if(S.online){if(S.done)return leaveRoom();return olSpin()}
 if(S.done){S.done=false;$('#game').hidden=true;$('#setup').hidden=false;return}
 if(S.busy)return;S.busy=true;$('#spinBtn').disabled=true;const p=S.players[who()];
 if(!S.cur){const i=await spin();S.cur={...S.labs[i]};if(S.heldCh){S.cur.ch=S.heldCh;S.heldCh=null}S.last={n:S.cur.n,k:S.cur.k};S.used.push({n:S.cur.n,k:S.cur.k});if(S.posOn&&open(p).length==1)S.cur.pos=open(p)[0]}
 else if(S.posOn&&!S.cur.pos){const o=open(p);setWheel(o.length>1?o:[...o,...o]);const i=await spin();S.cur.pos=W.labels[i]}
 else if((S.challenges||[]).length>1&&!S.cur.ch){const i=Math.floor(Math.random()*S.challenges.length);await chSpin(S.challenges,i);S.cur.ch=S.challenges[i]}
 S.busy=false;render()};

$('#reroll').onclick=()=>{if(S.online)return olReroll();const p=S.players[who()];if(p.rr<1||(!S.rrAny&&S.t%S.players.length))return;p.rr--;S.heldCh=S.cur&&S.cur.ch;S.cur=null;S.sel=null;newLabels();render()};


