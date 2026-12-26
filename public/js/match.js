/* Back keeps a single-device match so it can be resumed; Exit throws it away. Online rooms only have Exit. */
function toSetup(keep){$('#game').hidden=true;$('#toss').hidden=true;$('#endModal').hidden=true;$('#editModal').hidden=true;$('#setup').hidden=false;$('#resume').hidden=!keep;scrollTo(0,0)}
$('#gameBack').onclick=()=>{if(!S.busy)toSetup(true)};
$('#gameExit').onclick=()=>{if(!S.busy&&(S.done||confirm('Exit this match? The squads will be lost.'))){dropMatch();toSetup(false)}};
$('#tossBack').onclick=()=>{if(!TS.busy)toSetup(false)};
$('#resume').onclick=()=>{$('#setup').hidden=true;$('#game').hidden=false;render()};

$('#start').onclick=()=>{const paused=!$('#resume').hidden,old=S;S={...S};const keep=msg=>{S=old;$('#setMsg').textContent=msg};
 S.respins=+$('#rrN').value;S.rrAny=$('#rrAnyOn').checked;S.players=[...document.querySelectorAll('#names input')].map((e,i)=>({name:e.value.trim()||'Player '+(i+1),color:PAL[i],squad:Array(11).fill(null),rr:S.respins,...mk(document.querySelectorAll('#names .pf')[i].value)}));
 S.src=$('#src').value;S.posOn=$('#posOn').checked;S.snake=$('#snake').checked;S.used=[];S.last=null;S.noRepeat=$('#noRepOn').checked;S.squadOnly=$('#squadOn').checked;S.era=$('#eraSel').value;S.budget=+$('#budgetSel').value;S.toss=$('#tossOn').checked;$('#aiMsg').textContent='';if($('#aiOn').checked){const q=S.players[S.players.length-1];q.ai=$('#aiLevel').value;q.name='Computer'}S.wheel=wheelOf($('#preset').value);S.challenges=chValue('ch');if($('#chSel').value=='mine'&&!S.challenges.length)return keep('Write at least 2 challenges, one per line.');$('#setMsg').textContent='';if(pool().length<2)return keep('The wheel needs at least 2 teams. Choose a bigger preset or another wheel type.');if(S.noRepeat&&pool().length<3)return keep('"No repeat in a row" needs at least 3 teams on the wheel.');S.t=0;S.heldCh=null;S.cur=null;S.sel=null;S.done=false;S.busy=false;
 if(paused){if(!confirm('Start a new match? The one you paused will be lost.'))return keep('');$('#resume').hidden=true}
 S.order=S.players.map((_,i)=>i);if($('#tossOn').checked)openToss();else begin()};
function begin(){S.resultShown=false;$('#setup').hidden=true;$('#toss').hidden=true;$('#game').hidden=false;newLabels();S.view=who();render()}

function endUI(){if(!S.done){OL.endHide=false;OL.resShown=false;$('#resultPage').hidden=true}
 if(S.online&&S.done&&S.vote&&S.vote.result&&!OL.resShown){OL.resShown=true;OL.endHide=false}/* the result is in: show it once, even if the popup was closed */
 $('#endModal').hidden=!(S.online&&S.done&&!OL.endHide);$('#voteBtn').hidden=!(S.online&&S.done);
 if(!$('#endModal').hidden){$('#endMsg').textContent='';$('#newGame').disabled=false;voteUI()}
 $('#verdict').innerHTML=verdictHTML();
 scoreUI()}
/* End verdict: each pick scores its fame (the Budget price) times position fit; highest total wins. */
function strength(p){let total=0;p.squad.forEach((n,i)=>{if(!n||n=='Skipped')return;const f=fitOf(n,p.slots[i]);total+=priceOf(n)*(f=='main'?1:f=='second'?.8:.5)});return Math.round(total)}
/* results screen */
const factor=f=>f=='main'?1:f=='second'?.8:.5;
function showResults(){const P=S.players,score=P.map(strength),best=Math.max(...score),win=winners();
 const rows=p=>p.slots.map((t,i)=>{const n=p.squad[i],ok=n&&n!='Skipped',f=ok?fitOf(n,t):'';return{t,n:ok?n:'—',ok,f,v:ok?priceOf(n):0}});
 const info=p=>{const l=rows(p).filter(r=>r.ok),top=[...l].sort((a,b)=>b.v*factor(b.f)-a.v*factor(a.f))[0];return{top,main:l.filter(r=>r.f=='main').length,out:l.filter(r=>!r.f).length}};
 $('#rsT').textContent=P.length<2?'Draft complete':win.length>1?'Draw: '+joinNames(win.map(x=>x.name)):win[0].name+' wins';
 const w=info(win[0]);$('#rsWhy').textContent=w.top?`${win.length>1?win[0].name+': ':''}${w.main} players in their main position, and the best pick was ${w.top.n} (value ${w.top.v}).`:'';
 if(score.filter(v=>v==best).length>1&&win.length==1)$('#rsWhy').textContent=`Ratings were level, so club links decided it: ${links(win[0])} pairs of team-mates.`;
 $('#rsTeams').innerHTML=[...P.keys()].sort((a,b)=>score[b]-score[a]).map(i=>{const p=P[i],x=info(p);return`<div class="rsTeam${score[i]==best?' top':''}"><h3>${esc(p.name)} <b>${score[i]}</b></h3><p class="hint">${x.main} main position, ${x.out} out of position${S.budget?` · spent ${S.budget-Math.max(0,moneyLeft(p))} of ${S.budget}`:''}</p><ul>${rows(p).map(r=>`<li><em>${r.t}</em><span>${esc(r.n)}</span><i>${!r.ok?'':r.f=='main'?'✓':r.f?'~':'✗'}</i><b>${r.ok?r.v:''}</b></li>`).join('')}</ul></div>`}).join('');
 $('#rsAgain').hidden=!!S.online;$('#rsHome').textContent=S.online?'Back to match':'Home';
 $('#endModal').hidden=true;if(S.online)OL.endHide=true;$('#game').hidden=true;$('#resultPage').hidden=false;scrollTo(0,0)}
function rematch(){$('#resultPage').hidden=true;$('#game').hidden=true;
 for(const p of S.players){p.squad=Array(11).fill(null);p.rr=S.respins}
 S.used=[];S.last=null;S.t=0;S.cur=null;S.sel=null;S.heldCh=null;S.done=false;S.busy=false;S.order=S.players.map((_,i)=>i);$('#aiMsg').textContent='';
 if(S.toss)openToss();else begin()}
$('#rsAgain').onclick=rematch;
$('#rsHome').onclick=()=>{$('#resultPage').hidden=true;if(S.online){$('#game').hidden=false;render()}else toSetup(false)};
$('#res').addEventListener('click',e=>{if(e.target.closest('.seeRes'))showResults()});
const links=p=>{const n={};for(const v of p.squad)if(v&&v!='Skipped')for(const c of tr(v).c||[])n[c]=(n[c]||0)+1;return Object.values(n).reduce((s,k)=>s+k*(k-1)/2,0)};
/* equal ratings are settled by how many pairs of picks shared a wheel club */
function winners(){const s=S.players.map(strength),best=Math.max(...s),tied=S.players.filter((_,i)=>s[i]==best),l=Math.max(...tied.map(links));return tied.filter(p=>links(p)==l)}
function verdictHTML(){const P=S.players;if(!S.done||P.length<2)return'';const s=P.map(strength),w=winners();
 return`<h3>${w.length>1?'Draw: '+esc(joinNames(w.map(x=>x.name))):esc(w[0].name)+' wins'}</h3><p>${[...P.keys()].sort((a,b)=>s[b]-s[a]).map(i=>esc(P[i].name)+' '+s[i]).join(' · ')}</p><p class="hint">Team rating: player value × position fit.</p><button type="button" class="seeRes">Match results</button>`}
const joinNames=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
/* vote for the best XI, and the scoreboard (kept across New games while the room stays open) */
function voteUI(){const v=S.vote,P=S.players;if(!v){$('#voteBox').innerHTML='';$('#board').innerHTML='';return}
 let h='';
 if(v.result){const w=v.result.winners.map(i=>P[i]);h=`<h3>${w.length>1?'It is a tie: '+esc(joinNames(w.map(x=>x.name))):'Best XI: '+esc(w[0].name)} 🏆</h3><p>${P.map((q,i)=>esc(q.name)+' '+v.result.counts[i]).join(' · ')}</p>`}
 else{h=`<h3>Vote for the best XI</h3>`+P.map((q,i)=>`<button type="button" class="alt vb${v.mine===i?' on':''}" data-v="${i}" style="border-left:6px solid ${q.color}">${esc(q.name)}${i==S.me?' (you)':''}</button>`).join('')+`<p>${v.cast} of ${v.of} voted${v.mine==null?'':'. You can change your vote until everyone has voted.'}</p>`+(S.host===S.me&&v.cast>0&&v.cast<v.of?'<button type="button" class="alt" id="endVote">Close voting now</button>':'')}
 $('#voteBox').innerHTML=h;
 const rows=[...P.keys()].sort((a,b)=>P[b].wins-P[a].wins||a-b);
 $('#board').innerHTML=P.some(q=>q.wins>0)?`<h3>Scoreboard</h3><table class="board">${rows.map(i=>`<tr><td style="border-left:6px solid ${P[i].color}">${esc(P[i].name)}</td><td>${P[i].wins}</td></tr>`).join('')}</table>`:''}
function scoreUI(){const e=$('#score'),P=S.players;if(!S.online||!P.some(q=>q.wins>0)){e.hidden=true;return}e.hidden=false;e.textContent='Scoreboard: '+P.map(q=>q.name+' '+q.wins).join(' · ')}
$('#voteBox').addEventListener('click',async e=>{const b=e.target.closest('[data-v]'),end=e.target.closest('#endVote');if(!b&&!end)return;
 try{await onState(await post(b?'vote':'endvote',b?{seat:+b.dataset.v}:{}))}catch(err){olErr(err);$('#endMsg').textContent=err.message}});
$('#voteBtn').onclick=()=>{OL.endHide=false;endUI()};
/* fix a typo in a pick */
let ED=null;
function openEdit(pi,i){if(S.squadOnly||S.budget)return;const q=S.players[pi];if(!q||!q.squad[i])return;ED={pi,i};$('#edName').value=q.squad[i];$('#edMsg').textContent='';$('#editModal').hidden=false;$('#edName').focus();$('#edName').select()}
function closeEdit(){$('#editModal').hidden=true;ED=null}
async function saveEdit(){if(!ED)return;const nm=$('#edName').value.replace(/\s+/g,' ').trim(),q=S.players[ED.pi],old=q.squad[ED.i];
 if(!nm){$('#edMsg').textContent='Type the name first.';return}
 if(S.online){try{await onState(await post('rename',{slot:ED.i,name:nm}));closeEdit()}catch(e){if(e.status===404||e.status===403)return olErr(e);$('#edMsg').textContent=e.message}return}
 if(plain(nm)!=plain(old)&&S.players.some(x=>x.squad.some(v=>v&&plain(v)==plain(nm)))){$('#edMsg').textContent=nm+' is already drafted. Pick someone else.';return}
 q.squad[ED.i]=nm;closeEdit();drawPitches()}
$('#edSave').onclick=saveEdit;$('#edCancel').onclick=closeEdit;
$('#edName').addEventListener('keydown',e=>{if(e.key=='Enter'){e.preventDefault();saveEdit()}else if(e.key=='Escape')closeEdit()});
$('#editModal').addEventListener('click',e=>{if(e.target.id=='editModal')closeEdit()});
