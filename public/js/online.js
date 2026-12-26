/* ---------- online rooms (the server in backend/ is the referee; this is the client) ---------- */
const OL={id:null,token:null,ver:null,timer:null,spinSeen:null,chain:Promise.resolve(),key:'',lastT:-1,phase:null,fails:0};
const SESS='sd_room';
const getSess=()=>{try{return JSON.parse(localStorage.getItem(SESS)||'null')}catch(e){return null}};
const saveSess=()=>{try{localStorage.setItem(SESS,JSON.stringify({id:OL.id,token:OL.token}))}catch(e){}};
const clearSess=()=>{try{localStorage.removeItem(SESS)}catch(e){}};
async function olApi(method,path,body,hdr){
 const c=new AbortController(),t=setTimeout(()=>c.abort(),30000);
 try{const r=await fetch(API+'/api/rooms'+path,{method,signal:c.signal,headers:{...(body?{'Content-Type':'application/json'}:{}),...(hdr||{})},body:body?JSON.stringify(body):undefined});
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok)throw Object.assign(new Error(j.error||'Server error '+r.status),{status:r.status});
  return j}
 catch(e){if(e.status!==undefined)throw e;
  throw Object.assign(new Error(e.name=='AbortError'?'The server took too long to answer.':'Cannot reach the server.'),{status:0})}
 finally{clearTimeout(t)}}
const post=(act,extra)=>olApi('POST','/'+OL.id+'/'+act,{token:OL.token,...extra});
function setConn(msg){const e=$('#conn');e.hidden=!msg;e.textContent=msg||''}
function olErr(e){if(e.status===404||e.status===403)return leaveLocal('This room is closed or you are no longer in it.');setConn(e.message);$('#endMsg').textContent=e.message;$('#msg').textContent=e.message;$('#lobMsg').textContent=e.message;setTimeout(()=>{if($('#conn').textContent==e.message)setConn('')},5000)}

/* entering and leaving */
if(!HAS_API){$('#onBox').hidden=true;$('#onHint').textContent='Online rooms need the game server. Ask whoever hosts this game to connect it.'}
/* offline: the single-device game works from the cached page; online rooms need a connection */
const ON_HINT=$('#onHint').textContent,OFF_HINT='You are offline. Online rooms are not available until you are connected again. The single-device game above still works.';
function netState(){const off=!navigator.onLine;$('#offMsg').hidden=!off;$('#appbar').hidden=$('#offMsg').hidden&&$('#install').hidden;
 if(!HAS_API)return;$('#onCreate').disabled=$('#onJoin').disabled=off;$('#onHint').textContent=off?OFF_HINT:ON_HINT}
addEventListener('online',netState);addEventListener('offline',netState);
try{$('#onName').value=localStorage.getItem('sd_name')||''}catch(e){}
{const q=new URLSearchParams(location.search).get('room');if(q)$('#onCode').value=q.toUpperCase().replace(/[^A-Z0-9]/g,'')}
async function enterRoom(mode){const name=$('#onName').value.trim(),code=$('#onCode').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');const msg=$('#olmsg');msg.textContent='';if(!navigator.onLine){msg.style.color='var(--red)';msg.textContent='You are offline. Online rooms need an internet connection.';return}
 if(mode=='join'&&!code){msg.textContent='Type the room code first.';return}
 try{localStorage.setItem('sd_name',name)}catch(e){}
 $('#onCreate').disabled=$('#onJoin').disabled=true;msg.style.color='var(--mut)';msg.textContent=mode=='create'?'Creating the room...':'Joining...';
 try{const sv=getSess();
  const j=mode=='create'?await olApi('POST','',{name}):await olApi('POST','/'+encodeURIComponent(code)+'/join',{name,token:sv&&sv.id==code?sv.token:undefined});
  OL.id=j.room;OL.token=j.token;saveSess();msg.textContent='';startOnline(j.state);
  if(mode=='create'){const w=wheelOf(PSEL),ch=chValue('ch'),so=$('#squadOn').checked,era=$('#eraSel').value,budget=+$('#budgetSel').value;if(w||ch.length||so||budget||era!='current')post('settings',{options:{...(w&&{wheel:w}),challenges:ch,squadOnly:so,era,budget}}).then(onState).catch(()=>{})}}
 catch(e){msg.style.color='var(--red)';msg.textContent=e.message}
 finally{netState()}}
$('#onCreate').onclick=()=>enterRoom('create');$('#onJoin').onclick=()=>enterRoom('join');
$('#onCode').addEventListener('keydown',e=>{if(e.key=='Enter')enterRoom('join')});
function startOnline(st){$('#resume').hidden=true;$('#gameBack').hidden=$('#gameExit').hidden=true;OL.ver=null;OL.spinSeen=null;OL.phase=null;OL.key='';OL.lastT=-1;OL.chain=Promise.resolve();S.online=true;S.busy=false;S.sel=null;S.cur=null;
 $('#setup').hidden=true;$('#toss').hidden=true;onState(st);olPoll()}
function leaveLocal(note,keep){$('#resultPage').hidden=true;$('#gameBack').hidden=$('#gameExit').hidden=false;$('#editModal').hidden=true;$('#presets').hidden=true;OL.roomWheel=null;fillSetupPreset();$('#endModal').hidden=true;OL.endHide=false;clearTimeout(OL.timer);const id=OL.id;OL.id=null;if(!keep)clearSess();S.online=false;S.done=false;S.busy=false;OL.phase=null;
 $('#game').hidden=true;$('#lobby').hidden=true;$('#toss').hidden=true;$('#setup').hidden=false;$('#spinBtn').hidden=false;$('#autoBtn').hidden=true;$('#gameLeave').hidden=true;setConn('');
 if(keep&&id)$('#onCode').value=id;const m=$('#olmsg');m.style.color='var(--red)';m.textContent=note||'';gate();if(restoreMatch())homeTab('local')}
async function leaveRoom(){const id=OL.id;try{await post('leave')}catch(e){}leaveLocal();if(id)$('#onCode').value=id}
/* closing the tab/app or navigating away leaves the room, which closes it for everyone.
   keepalive lets the request finish while the page is going away. A page restored from the back/forward cache
   (persisted) is not leaving, so it is ignored. If the app is killed with no chance to send this, the server
   closes the room itself after 60 s of silence. */
function leaveOnExit(e){if(e&&e.persisted)return;if(!OL.id||!OL.token)return;const id=OL.id,tok=OL.token;
 try{fetch(API+'/api/rooms/'+id+'/leave',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({token:tok})})}catch(x){}
 clearSess()}
addEventListener('pagehide',leaveOnExit);
$('#lobLeave').onclick=leaveRoom;
$('#gameLeave').onclick=()=>{if(confirm('Leave the room? The room closes when every player has left.'))leaveRoom()};

/* polling: cheap, one small request a second; the server answers {unchanged:true} when nothing happened */
function olPoll(){clearTimeout(OL.timer);if(!OL.id)return;const id=OL.id;
 olApi('GET','/'+id+(OL.ver!=null?'?since='+OL.ver:''),null,{'X-Room-Token':OL.token}).then(st=>{if(OL.id!=id)return;OL.fails=0;if(!st.unchanged)onState(st);else if($('#conn').textContent=='Reconnecting...')setConn('')})
  .catch(e=>{if(OL.id!=id)return;if(e.status===404||e.status===403)return leaveLocal('This room is closed or you are no longer in it.');OL.fails++;setConn('Reconnecting...')})
  .finally(()=>{if(OL.id==id)OL.timer=setTimeout(olPoll,document.hidden?3000:1000)})}

/* state arrives from polls and from our own actions; apply in order, newest only */
function onState(st){if(OL.ver!=null&&st.version<=OL.ver)return OL.chain;OL.ver=st.version;
 OL.chain=OL.chain.then(()=>showState(st)).catch(e=>console.error(e));return OL.chain}
async function showState(st){if(!OL.id)return;
 if(st.phase=='lobby'){$('#endModal').hidden=true;$('#editModal').hidden=true;if(OL.phase!='lobby'){$('#game').hidden=true;$('#lobby').hidden=false;OL.phase='lobby';OL.key=''}renderLobby(st);return}
 if(OL.phase!='game'){$('#lobby').hidden=true;$('#game').hidden=false;OL.phase='game';$('#gameLeave').hidden=false}
 const sp=st.spin;
 if(sp){if(OL.spinSeen===null)OL.spinSeen=sp.id;else if(sp.id>OL.spinSeen){OL.spinSeen=sp.id;await animateSpin(sp)}}else if(OL.spinSeen===null)OL.spinSeen=0;
 if(!OL.id)return;syncS(st);
 const key=JSON.stringify([st.phase,st.t,st.cur&&[st.cur.n,st.cur.pos,st.cur.ch],st.players.map(p=>[p.name,p.formation,p.rr,p.squad,p.wins,p.voted,p.left]),st.order,st.options,st.labs,st.vote]);
 if(key!==OL.key){OL.key=key;render()}
 else if(!S.done)autoUI(S.players[who()],who()===S.me);/* presence changed: only the skip button can differ */
 const away=st.players.filter(p=>p.seat!=st.me&&!p.connected&&!p.left).map(p=>p.name),gone=st.players.filter(p=>p.seat!=st.me&&p.left).map(p=>p.name);
 if(!$('#conn').textContent||/^Away:|^Left:|^$/.test($('#conn').textContent))setConn([away.length?'Away: '+away.join(', '):'',gone.length?'Left: '+gone.join(', '):''].filter(Boolean).join('. '))}
function syncS(st){const o=st.options;S.online=true;S.me=st.me;S.host=st.host;S.src=o.src;S.posOn=o.posOn;S.snake=o.snake;S.toss=o.toss;S.noRepeat=!!o.noRepeat;S.squadOnly=!!o.squadOnly;S.era=o.era||'current';S.budget=o.budget||0;$('#aiMsg').textContent='';S.respins=Number.isInteger(o.respins)?o.respins:1;S.rrAny=!!o.rrAny;S.wheel=o.wheel||null;S.challenges=o.challenges||[];S.vote=st.vote||null;
 S.players=st.players.map(p=>({name:p.name,color:p.color,squad:p.squad,rr:p.rr,f:p.formation,slots:p.slots,rows:mk(p.formation).rows,conn:p.connected,wins:p.wins||0,voted:!!p.voted}));
 S.order=st.order;S.t=st.t;S.done=st.phase=='done';S.cur=st.cur;S.labs=(st.labs||[]).map(n=>({n}));S.busy=false;S.view=0;
 if(S.t!==OL.lastT){S.sel=null;OL.lastT=S.t}}
function animateSpin(sp){if(sp.kind=='ch')return chSpin(sp.labels,sp.index);setWheel(sp.labels,sp.kinds);return shuffleTo(sp.index)}

/* actions in the game */
function autoUI(p,mine){const b=$('#autoBtn');/* only the host, only for a player who is away: skip their turn so the draft can go on */
 if(!S.online||S.done||!p||mine||S.host!==S.me||p.conn){b.hidden=true;return}
 b.hidden=false;b.textContent='Skip '+p.name+"'s turn (away)";b.disabled=S.busy}
async function olAct(act,extra,btn){if(S.busy)return;S.busy=true;if(btn)btn.disabled=true;
 try{await onState(await post(act,extra));if(btn&&btn.id=='add')btn.disabled=false}catch(e){S.busy=false;if(btn)btn.disabled=false;olErr(e)}}
const olSpin=()=>olAct('spin',{},$('#spinBtn')),olReroll=()=>olAct('reroll',{},$('#reroll')),olPick=nm=>olAct('pick',{slot:S.sel,name:nm},$('#add'));
$('#autoBtn').onclick=()=>S.done?olNewGame():olAct('skip',{},$('#autoBtn'));
const olNewGame=()=>olAct('rematch',{},$('#newGame'));
$('#newGame').onclick=olNewGame;$('#endClose').onclick=()=>{OL.endHide=true;$('#endModal').hidden=true};

/* lobby */
function renderLobby(st){const me=st.players[st.me],host=st.host===st.me;
 $('#lobCode').textContent=st.id;
 lobFriends(AC.me);$('#lobPlayers').innerHTML=st.players.map(p=>`<div class="lp"><i style="background:${p.color}"></i><b>${esc(p.name)}</b><small>${p.seat==st.host?'host':''}${p.seat==st.me?' you':''}</small><small>${p.formation}</small><i class="${p.connected?'on':'off'}" title="${p.connected?'here':'away'}"></i>${host&&p.seat!=st.me?`<button class="alt" data-k="${p.seat}">Remove</button>`:''}</div>`).join('');
 const F=$('#lobForm');if(!F.options.length)F.innerHTML=st.forms.map(f=>`<option>${f}</option>`).join('');
 const sync=(el,v,chk)=>{if(document.activeElement!==el){if(chk)el.checked=v;else el.value=v}};
 sync($('#lobName'),me.name);sync(F,me.formation);
 $('#lobHostNote').hidden=host;const o=st.options;
 sync($('#lobSrc'),o.src);sync($('#lobPos'),o.posOn,1);sync($('#lobToss'),o.toss,1);sync($('#lobSnake'),o.snake,1);sync($('#lobNoRep'),o.noRepeat,1);sync($('#lobSquad'),!!o.squadOnly,1);sync($('#lobEra'),o.era||'current');sync($('#lobBudget'),String(o.budget||0));sync($('#lobRR'),String(Number.isInteger(o.respins)?o.respins:1));sync($('#lobRRAny'),!!o.rrAny,1);OL.roomWheel=o.wheel||null;if(document.activeElement!==$('#lobChText')&&!($('#lobChSel').value=='mine'&&!chValue('lobCh').length))chShow('lobCh',o.challenges);syncLobPreset(OL.roomWheel);$('#lobWheel').textContent='Wheel: '+wheelInfo(OL.roomWheel,o.src);
 for(const id of['lobSrc','lobPreset','lobPresetEdit','lobPos','lobToss','lobSnake','lobNoRep','lobSquad','lobEra','lobBudget','lobRR','lobRRAny','lobChSel','lobChText'])$('#'+id).disabled=!host;
 const b=$('#lobStart');b.hidden=false;b.disabled=!host||st.players.length<2;
 b.textContent=!host?'Waiting for the host to start...':st.players.length<2?'Waiting for another player...':'Start the draft ('+st.players.length+' players)'}
$('#lobPlayers').onclick=async e=>{const k=e.target.closest('button[data-k]');if(k)try{await onState(await post('kick',{seat:+k.dataset.k}))}catch(x){olErr(x)}};
const setOpt=async b=>{try{await onState(await post('settings',b))}catch(e){olErr(e);$('#lobPreset').blur();syncLobPreset(OL.roomWheel)}};
$('#lobName').onchange=()=>setOpt({name:$('#lobName').value});$('#lobForm').onchange=()=>setOpt({formation:$('#lobForm').value});
const fit=w=>usable(w,$('#lobSrc').value)?w:null;
const lobOpts=w=>({src:$('#lobSrc').value,posOn:$('#lobPos').checked,toss:$('#lobToss').checked,snake:$('#lobSnake').checked,noRepeat:$('#lobNoRep').checked,squadOnly:$('#lobSquad').checked,era:$('#lobEra').value,budget:+$('#lobBudget').value,respins:+$('#lobRR').value,rrAny:$('#lobRRAny').checked,challenges:chValue('lobCh'),wheel:fit(w===undefined?wheelOf($('#lobPreset').value):w)});
for(const id of['lobSrc','lobPreset','lobPos','lobToss','lobSnake','lobNoRep','lobSquad','lobEra','lobBudget','lobRR','lobRRAny','lobChText'])$('#'+id).onchange=()=>setOpt({options:lobOpts()});
$('#lobChSel').addEventListener('change',()=>setOpt({options:lobOpts()}));
$('#lobStart').onclick=async()=>{$('#lobMsg').textContent='';try{await onState(await post('start'))}catch(e){olErr(e)}};
async function copy(t,ok){let done=false;
 try{await navigator.clipboard.writeText(t);done=true}
 catch(e){try{const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;top:0;opacity:0';document.body.appendChild(a);a.select();done=document.execCommand('copy');a.remove()}catch(x){}}
 toast(done?ok:'Could not copy. Select the code above and copy it by hand.',!done)}
$('#lobCopy').onclick=()=>copy(OL.id,'Code copied: '+OL.id);
const CAN_SHARE=!!navigator.share&&matchMedia('(pointer:coarse)').matches;
$('#lobLink').onclick=async()=>{const url=location.origin+location.pathname+'?room='+OL.id;
 if(CAN_SHARE){try{await navigator.share({title:'Spin Draft XI',text:'Join my Spin Draft XI room '+OL.id,url});return}catch(e){if(e.name=='AbortError')return}}
 copy(url,'Invite link copied. Send it to your friends.')};


