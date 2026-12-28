/* money counter for every player */
function wallets(){const box=$('#wallets');box.hidden=!S.budget;if(!S.budget)return;
 box.innerHTML=S.players.map((p,i)=>{const left=Math.max(0,moneyLeft(p)),spots=p.squad.filter(v=>!v).length;
  return`<div class="wal${!S.done&&i==who()?' on':''}"><span>${esc(p.name)}</span><b>${left}</b><small>spent ${S.budget-left} of ${S.budget}</small><i style="width:${Math.min(100,100*left/S.budget)}%"></i><small>${spots?`${spots} spots · next pick up to ${maxSpend(p)}`:'squad full'}</small></div>`}).join('')}
/* a single-device match is kept in this browser, so a refresh or closed tab does not lose it */
const SAVE='sd_match';
function saveMatch(){if(S.online||!S.players)return;try{if(S.done)localStorage.removeItem(SAVE);else localStorage.setItem(SAVE,JSON.stringify({...S,pl:null,busy:false}))}catch(e){}}
function dropMatch(){try{localStorage.removeItem(SAVE)}catch(e){}}
function restoreMatch(){let m=null;try{m=JSON.parse(localStorage.getItem(SAVE))}catch(e){}
 if(!m||!Array.isArray(m.players)||!m.players.every(q=>Array.isArray(q.squad)&&Array.isArray(q.slots))||!Array.isArray(m.order)||!Array.isArray(m.labs))return false;
 S=m;$('#resume').hidden=false;return true}
/* phones show one pitch at a time: bring the player on turn into view when the turn changes */
let shownTurn='';
function showPitch(){const box=$('#pitch'),el=S.done?null:box.children[who()],key=`${S.t}|${who()}`;
 if(!el||key==shownTurn||box.scrollWidth<=box.clientWidth)return;shownTurn=key;
 box.scrollTo({left:el.offsetLeft-box.offsetLeft-(box.clientWidth-el.clientWidth)/2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
function render(){renderGame();showPitch();wallets();saveMatch();$('#gameWhy').hidden=!!S.online||!S.players.some(q=>q.ai)||!$('#aiMsg').textContent;aiSchedule();
 if(!$('#resultPage').hidden){if(S.done)$('#game').hidden=true;else $('#resultPage').hidden=true}
 else if(S.done&&!S.online&&!S.resultShown&&!$('#game').hidden){S.resultShown=true;showResults()}}

/* budget mode page */
/* each mode shows only its own settings, and switches the others off */
let GMODE='classic';
function pickMode(m){GMODE=m;const ai=m=='ai',set=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new Event('change'))};
 for(const b of $('#modes').children)b.setAttribute('aria-pressed',b.dataset.mode==m);
 $('#mAi').hidden=!ai;$('#mBudget').hidden=!(m=='budget'||ai);$('#mCh').hidden=!(m=='challenge'||ai);
 $('#aiOn').checked=ai;$('#budgetSel').options[0].hidden=m=='budget';
 set('#budgetSel',m=='budget'?($('#budgetSel').value!='0'?$('#budgetSel').value:'100'):'0');
 set('#chSel',m=='challenge'?($('#chSel').value!='off'?$('#chSel').value:'classic'):'off');
 $('#tabOnline').hidden=ai;$('#tabFriends').hidden=ai||!HAS_API;if(ai)$('#tabLocal').click()}
for(const b of document.querySelectorAll('#modes button'))b.onclick=()=>pickMode(b.dataset.mode);
function bpFill(){const teams=[...new Set([...Object.keys(SQUADS.club),...CLUB_NAMES])].map(t=>['club',t]).concat(NAT_NAMES.map(t=>['country',t]));
 $('#bpTeam').innerHTML=teams.map(([k,t])=>`<option value="${k}|${esc(t)}">${esc(t)}${k=='country'?' (country)':''}</option>`).join('');bpShow()}
function bpShow(){if(squadsLoading()){$('#bpList').innerHTML=DATA_FAILED?'<li>Player lists could not load. Check your connection and reload.</li>':'<li>'+skeleton(5)+'</li>';return}
 const[k,n]=$('#bpTeam').value.split('|'),q=plain($('#bpFind').value.trim()),seen=new Set();
 const l=[SQUADS,LEGENDS].flatMap(g=>(g[k]||{})[n]||[]).map(x=>x[0]).filter(x=>!seen.has(plain(x))&&seen.add(plain(x))&&plain(x).includes(q)).sort((a,b)=>priceOf(b)-priceOf(a)||a.localeCompare(b));
 $('#bpList').innerHTML=l.map(x=>`<li><span>${esc(x)}</span><em>${esc(posOf(x)[0].join('/'))}</em><b>${priceOf(x)}</b></li>`).join('')||'<li>No players found.</li>'}
function bpOpen(){$('#setup').hidden=true;$('#budgetPage').hidden=false;bpFill();scrollTo(0,0)}
function bpClose(tab){$('#budgetPage').hidden=true;$('#setup').hidden=false;if(tab){pickMode('budget');$('#budgetSel').value=$('#bpBudget').value;$(tab).click()}scrollTo(0,0)}
$('#openBudget').onclick=bpOpen;$('#bpBack').onclick=()=>bpClose();$('#bpLocal').onclick=()=>bpClose('#tabLocal');$('#bpOnline').onclick=()=>bpClose('#tabOnline');
function cpShow(){const v=$('#cpSel').value,t=$('#cpText');t.hidden=v!='mine';if(v=='mine'&&!t.value)t.value=$('#chText').value||CHALLENGES.classic.join('\n');$('#cpList').innerHTML=v=='mine'?'':CHALLENGES[v].map(x=>`<li>${esc(x)}</li>`).join('');$('#cpMsg').textContent=''}
function cpClose(tab){if(tab){const v=$('#cpSel').value;if(v=='mine'){if(!lines($('#cpText').value).length){$('#cpMsg').textContent='Write at least 2 challenges, one per line.';return}$('#chText').value=$('#cpText').value;try{localStorage.setItem('sd_ch',$('#chText').value)}catch(e){}}
  pickMode('challenge');$('#chSel').value=v;$('#chSel').dispatchEvent(new Event('change'))}
 $('#challengePage').hidden=true;$('#setup').hidden=false;if(tab)$(tab).click();scrollTo(0,0)}
$('#openChallenge').onclick=()=>{$('#setup').hidden=true;$('#challengePage').hidden=false;cpShow();scrollTo(0,0)};
$('#cpSel').onchange=cpShow;$('#cpBack').onclick=()=>cpClose();$('#cpLocal').onclick=()=>cpClose('#tabLocal');$('#cpOnline').onclick=()=>cpClose('#tabOnline');
$('#bpTeam').onchange=bpShow;$('#bpFind').oninput=bpShow;
function renderGame(){const n=S.players.length;
 if(S.t>=11*n){S.done=true}
 endUI();
 if(!S.done&&S.posOn&&S.cur&&S.cur.pos&&S.sel==null){const q=S.players[who()],j=q.squad.findIndex((v,i)=>!v&&q.slots[i]==S.cur.pos);S.sel=j<0?null:j}
 const p=S.players[S.done?S.view:who()];
 drawPitches();
 if(S.done){$('#bar').innerHTML='Draft complete<small>Final squads are shown side by side.</small>';$('#res').innerHTML=verdictHTML();$('#pick').hidden=true;
  $('#spinBtn').textContent=S.online?'Leave room':'New draft';$('#spinBtn').disabled=false;$('#spinBtn').hidden=false;autoUI(null,false);
  if(S.online){const b=$('#autoBtn');b.hidden=false;b.textContent='New game';b.disabled=S.busy}return}
 const r=Math.floor(S.t/n)+1,c=S.cur,chOn=(S.challenges||[]).length>1,ready0=c&&(!S.posOn||c.pos)&&(!chOn||c.ch),mine=!S.online||who()===S.me,ready=ready0&&mine;
 $('#bar').innerHTML=`<span style="color:${p.color}">${esc(p.name)}</span>${S.online&&mine?' (you)':''} is on the clock<small>Round ${r} of 11. Pick ${S.t%n+1} of ${n} from this spin.${S.online?' Room '+esc(OL.id)+'.'+(S.t==0&&S.toss?' '+esc(S.players[S.order[0]].name)+' won the toss.':''):''}</small>`;
 if(!c){setWheel(S.labs.map(x=>x.n),S.labs.map(x=>x.k));showTile('')}else if($('#reelArt').textContent!==c.pos){showTile(c.n,true,c.k);$('#reelName').textContent=''}
 $('#res').innerHTML=c?`<b>${esc(c.n)}</b><span>${c.k=='club'?'Club':'Country'}${c.pos?(mine?'. You need a ':'. '+esc(p.name)+' needs a ')+c.pos+'.':''}</span>`:`<span>${mine?'Spin to find out which club or country you draft from.':'Waiting for '+esc(p.name)+' to spin the wheel.'}</span>`;
 $('#chArea').hidden=!chOn||!c||(S.posOn&&!c.pos);if(chOn)chDraw(S.challenges,c&&c.ch?S.challenges.indexOf(c.ch):-1);
 if(c&&c.ch)$('#res').insertAdjacentHTML('beforeend',`<span><b>Challenge: ${esc(c.ch)}</b></span>`);
 $('#spinBtn').hidden=!!ready0||!mine;$('#spinBtn').disabled=S.busy;
 $('#spinBtn').textContent=!c?'Spin the club or country wheel':S.posOn&&!c.pos?'Spin the position wheel':'Spin the challenge wheel';
 autoUI(p,mine);
 $('#pick').hidden=!ready;
 if(ready){const list=[];
  const types=S.posOn?[c.pos]:open(p);$('#slot').innerHTML=types.map(t=>`<option>${t}</option>`).join('');
  $('#pn').value='';$('#msg').textContent='';plist(list,p,c);
  const rrOk=S.rrAny||S.t%n==0;$('#reroll').hidden=!(S.respins>0);$('#reroll').textContent=p.rr<1?'No re-spins left':!rrOk?'Re-spin (first pick of a round only)':`Re-spin (${p.rr} left)`;$('#reroll').disabled=p.rr<1||!rrOk}}

