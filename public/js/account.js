/* ---------- accounts, friends and room invites (server: /api/account/...) ---------- */
let GUEST=false;try{GUEST=localStorage.getItem('sd_guest')=='1'}catch(e){}
const AUTH='sd_auth',AC={tok:null,me:null,timer:null,busy:false,sent:new Set(),lobKey:'',mode:'login',seenInv:null,seenReq:null};
try{AC.tok=localStorage.getItem(AUTH)}catch(e){}
async function acApi(method,path,body){
 try{const r=await fetch(API+'/api/account'+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(AC.tok?{Authorization:'Bearer '+AC.tok}:{})},body:body?JSON.stringify(body):undefined});
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok)throw Object.assign(new Error(j.error||'Server error '+r.status),{status:r.status});return j}
 catch(e){if(e.status!==undefined)throw e;throw Object.assign(new Error('Cannot reach the server.'),{status:0})}}
/* small message bubble; optional action button (used for invites) */
let toastT=null;
function toast(msg,bad,ms,label,fn){const t=$('#toast');t.className=bad?'bad':'';t.innerHTML='<span></span>';t.firstChild.textContent=msg;
 if(label){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{t.hidden=true;fn()};t.appendChild(b)}
 t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true},ms||(bad?6000:3500))}
const hue=n=>[...n].reduce((h,c)=>(h*31+c.charCodeAt(0))%360,7);
const avatar=n=>`<span class="av" style="background:hsl(${hue(n)} 42% 30%)" aria-hidden="true">${esc(n.slice(0,2).toUpperCase())}</span>`;
const row=(n,sub,btns,hot)=>`<div class="lp${hot?' hot':''}">${avatar(n)}<div class="who"><b>${esc(n)}</b>${sub?`<small>${sub}</small>`:''}</div>${btns}</div>`;
function setMode(m){AC.mode=m;const reg=m=='reg';$('#tabLogin').setAttribute('aria-selected',!reg);$('#tabReg').setAttribute('aria-selected',reg);
 $('#acSubmit').textContent=reg?'Create account':'Log in';$('#acPass').autocomplete=reg?'new-password':'current-password';
 $('#acUH').textContent=reg?'3 to 20 characters: letters, numbers or _ (saved in lowercase)':'';$('#acPH').textContent=reg?'At least 8 characters':'';$('#acUH').className=$('#acPH').className='fh'}
function acSet(tok,me){AC.tok=tok;try{tok?localStorage.setItem(AUTH,tok):localStorage.removeItem(AUTH)}catch(e){}
 AC.me=me||null;AC.sent.clear();AC.lobKey='';AC.seenInv=AC.seenReq=null;$('#acOut').hidden=!!me;$('#acIn').hidden=!me;
 clearInterval(AC.timer);AC.timer=null;document.title='Spin Draft XI';
 if(me){acRender(me);AC.timer=setInterval(acPoll,6000)}else lobFriends(null);gate()}
async function acPoll(){if(!AC.tok||AC.busy||document.hidden||!navigator.onLine)return;AC.busy=true;
 try{const j=await acApi('GET','/me');AC.me=j.me;acRender(j.me)}catch(e){if(e.status===401){acSet(null,null);toast('You were logged out. Please log in again.',1)}}finally{AC.busy=false}}
async function joinInvite(i){$('#onCode').value=i.room;if(!$('#onName').value.trim())$('#onName').value=AC.me.username;scrollTo({top:0,behavior:'smooth'});
 await enterRoom('join');if(OL.id===i.room)acDo('/invite-dismiss',{id:i.id});else toast($('#olmsg').textContent||'Could not join that room.',1)}
/* tell the player when something new arrives while they are on the home screen */
function acNotify(me){const inv=new Set(me.invites.map(i=>i.id)),req=new Set(me.incoming);
 if(AC.seenInv){const n=me.invites.find(i=>!AC.seenInv.has(i.id));if(n&&!OL.id)toast(n.from+' invited you to a room',0,15000,'Join',()=>joinInvite(n));
  else{const r=me.incoming.find(u=>!AC.seenReq.has(u));if(r)toast(r+' sent you a friend request')}}
 AC.seenInv=inv;AC.seenReq=req}
function acRender(me){acNotify(me);
 const pend=me.invites.length+me.incoming.length;{const b=$('#tabFrBadge');b.hidden=!me.incoming.length;b.textContent=me.incoming.length}document.title=(pend?'('+pend+') ':'')+'Spin Draft XI';
 $('#acMe').textContent=me.username;$('#acAv').innerHTML=avatar(me.username);
 $('#acInv').innerHTML=me.invites.map(i=>row(i.from,'invited you to room <b style="display:inline">'+esc(i.room)+'</b>',`<button type="button" data-ij="${esc(i.id)}">Join</button><button class="alt" type="button" data-di="${esc(i.id)}" aria-label="Dismiss invite from ${esc(i.from)}">Not now</button>`,1)).join('');
 $('#acReq').innerHTML=me.incoming.map(u=>row(u,'wants to be your friend',`<button type="button" data-ac="${esc(u)}">Accept</button><button class="alt" type="button" data-dc="${esc(u)}">Decline</button>`,1)).join('')
  +me.outgoing.map(u=>row(u,'waiting for them to accept',`<button class="alt" type="button" data-dc="${esc(u)}">Cancel</button>`)).join('');
 $('#acCount').hidden=!me.friends.length;$('#acCount').textContent=me.friends.length;
 $('#acFr').innerHTML=me.friends.length?me.friends.map(u=>row(u,'',`<button class="alt" type="button" data-rm="${esc(u)}" aria-label="Remove ${esc(u)}">Remove</button>`)).join(''):'<div class="empty">No friends yet.<br>Type a username above and send a request.</div>';
 lobFriends(me)}
/* friends you can invite, shown in the lobby of the room you are in */
function lobFriends(me){const el=$('#lobInv');if(!el)return;
 const key=OL.id+'|'+(me?me.friends.join(','):'-')+'|'+[...AC.sent].join(',');if(key===AC.lobKey)return;AC.lobKey=key;
 if(!me||!OL.id){el.innerHTML='';return}
 el.innerHTML='<div class="sec">Invite a friend</div>'+(me.friends.length?me.friends.map(u=>{const d=AC.sent.has(OL.id+'|'+u);return row(u,d?'invite sent':'',`<button class="${d?'alt':''}" type="button" data-iv="${esc(u)}"${d?' disabled':''}>${d?'Invited':'Invite'}</button>`)}).join(''):'<div class="empty">Add friends on the home screen to invite them here.</div>')}
async function acDo(path,body){try{const j=await acApi('POST',path,body);if(j.me){AC.me=j.me;acRender(j.me)}return j}catch(e){toast(e.message,1);if(e.status===401)acSet(null,null)}}
/* log in / create account */
function fieldErr(id,hid,msg){$(hid).textContent=msg;$(hid).className='fh bad';$(id).focus()}
async function acAuth(){const username=$('#acUser').value.trim().toLowerCase(),password=$('#acPass').value,reg=AC.mode=='reg';
 $('#acUH').className=$('#acPH').className='fh';
 if(!navigator.onLine)return toast('You are offline.',1);
 if(!username)return fieldErr('#acUser','#acUH','Type your username.');
 if(reg&&!/^[a-z0-9_]{3,20}$/.test(username))return fieldErr('#acUser','#acUH','3 to 20 characters: letters, numbers or _ only.');
 if(!password)return fieldErr('#acPass','#acPH','Type your password.');
 if(reg&&password.length<8)return fieldErr('#acPass','#acPH','Use at least 8 characters.');
 const b=$('#acSubmit');b.disabled=true;b.textContent='Please wait...';
 try{const j=await acApi('POST',reg?'/register':'/login',{username,password});
  $('#acPass').value='';acSet(j.token,j.me);try{localStorage.setItem('sd_name',j.me.username)}catch(e){}$('#onName').value=j.me.username;
  toast(reg?'Welcome, '+j.me.username+'! Your account is ready.':'Welcome back, '+j.me.username+'.')}
 catch(e){e.status===401?fieldErr('#acPass','#acPH',e.message):e.status===409?fieldErr('#acUser','#acUH',e.message):toast(e.message,1)}
 finally{b.disabled=false;b.textContent=reg?'Create account':'Log in'}}
$('#tabLogin').onclick=()=>setMode('login');$('#tabReg').onclick=()=>setMode('reg');
$('#acSubmit').onclick=acAuth;
$('#acUser').addEventListener('keydown',e=>{if(e.key=='Enter'){e.preventDefault();$('#acPass').focus()}});
$('#acPass').addEventListener('keydown',e=>{if(e.key=='Enter')acAuth()});
$('#acEye').onclick=()=>{const p=$('#acPass'),show=p.type=='password';p.type=show?'text':'password';$('#acEye').textContent=show?'Hide':'Show';$('#acEye').setAttribute('aria-pressed',show)};
$('#acLogout').onclick=()=>{GUEST=false;try{localStorage.removeItem('sd_guest')}catch(e){}acApi('POST','/logout',{}).catch(()=>{});acSet(null,null);toast('Logged out.')};
$('#acAddB').onclick=async()=>{const u=$('#acAdd').value.trim().toLowerCase();if(!u)return $('#acAdd').focus();const b=$('#acAddB');b.disabled=true;
 const j=await acDo('/friend-request',{username:u});b.disabled=false;
 if(j){$('#acAdd').value='';toast(j.status=='friends'?'You and '+u+' are now friends.':'Request sent to '+u+'.')}};
$('#acAdd').addEventListener('keydown',e=>{if(e.key=='Enter')$('#acAddB').click()});
document.addEventListener('click',e=>{const b=e.target.closest('button[data-ac],button[data-dc],button[data-rm],button[data-ij],button[data-di]');if(!b)return;const d=b.dataset;
 if(d.ac!==undefined)acDo('/friend-accept',{username:d.ac}).then(j=>j&&toast('You and '+d.ac+' are now friends.'));
 else if(d.dc!==undefined)acDo('/friend-decline',{username:d.dc});
 else if(d.rm!==undefined){if(confirm('Remove '+d.rm+' from your friends?'))acDo('/friend-remove',{username:d.rm})}
 else if(d.di!==undefined)acDo('/invite-dismiss',{id:d.di});
 else if(d.ij!==undefined){const i=AC.me.invites.find(x=>x.id===d.ij);if(i)joinInvite(i)}});
$('#lobInv').addEventListener('click',async e=>{const b=e.target.closest('button[data-iv]');if(!b)return;b.disabled=true;b.textContent='Sending...';
 try{await acApi('POST','/invite-send',{username:b.dataset.iv,room:OL.id,roomToken:OL.token});AC.sent.add(OL.id+'|'+b.dataset.iv);AC.lobKey='';lobFriends(AC.me);toast('Invite sent to '+b.dataset.iv+'.')}
 catch(x){b.disabled=false;b.textContent='Invite';toast(x.message,1);if(x.status===401)acSet(null,null)}});
document.addEventListener('visibilitychange',acPoll);
$('#acct').hidden=!HAS_API;setMode('login');
if(AC.tok&&HAS_API)acApi('GET','/me').then(j=>acSet(AC.tok,j.me)).catch(e=>{if(e.status===401)acSet(null,null)});

