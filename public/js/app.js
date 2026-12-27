/* ---------- home screen: play on this device / online ---------- */
function homeTab(t){if(t=='friends'&&!HAS_API)t='online';const M={online:['#onSec','#tabOnline'],friends:['#frBox','#tabFriends'],local:['#locBox','#tabLocal']};
 for(const k in M){const on=k==t;$(M[k][0]).hidden=!on;$(M[k][1]).setAttribute('aria-selected',on)}
 try{localStorage.setItem('sd_tab',t)}catch(e){}}
$('#tabOnline').onclick=()=>homeTab('online');$('#tabFriends').onclick=()=>homeTab('friends');$('#tabLocal').onclick=()=>homeTab('local');
$('#tabFriends').hidden=!HAS_API;
{let t=HAS_API&&AC.tok?'online':'local';try{t=localStorage.getItem('sd_tab')||t}catch(e){}if(new URLSearchParams(location.search).get('room'))t='online';homeTab(t)}
$('#onName').addEventListener('change',()=>{try{localStorage.setItem('sd_name',$('#onName').value.trim())}catch(e){}});

/* ---------- screen flow: sign in (or guest) -> lobby hub -> room -> game ---------- */
const SCREENS=['setup','lobby','toss','game','presets','budgetPage','challengePage','resultPage','labPage'];
function gate(){const need=HAS_API&&!AC.tok&&!GUEST&&!OL.id,me=AC.me;
 $('#auth').hidden=!need;
 if(need){for(const x of SCREENS)$('#'+x).hidden=true;$('#endModal').hidden=true;$('#editModal').hidden=true}
 else if(SCREENS.every(x=>$('#'+x).hidden))$('#setup').hidden=false;
 $('#acLogout').hidden=!me;$('#guestLogin').hidden=!!me||!!AC.tok||!HAS_API;$('#acIn').hidden=!me;$('#acGuest').hidden=!!me||!!AC.tok;
 if(me)$('#acSub').textContent='Signed in';
 else{$('#acMe').textContent=AC.tok?'Signing in...':'Guest';$('#acAv').innerHTML=avatar(AC.tok?'..':'Guest');$('#acSub').textContent=AC.tok?'':'Playing as a guest'}
 if(need)scrollTo(0,0)}
$('#guestBtn').onclick=()=>{GUEST=true;try{localStorage.setItem('sd_guest','1')}catch(e){}gate()};
for(const b of document.querySelectorAll('.goLogin'))b.onclick=()=>{GUEST=false;try{localStorage.removeItem('sd_guest')}catch(e){}$('#acMore').open=true;gate()};
{const q=new URLSearchParams(location.search).get('room');if(q){const el=$('#authInvite');el.textContent='You were invited to room '+q.toUpperCase().replace(/[^A-Z0-9]/g,'')+'. Sign in or continue as a guest to join.';el.hidden=false}}
gate();

/* live preview of the chosen formation in the room */
function formPrev(){const el=$('#formPrev'),rows=FORM[$('#lobForm').value];el.innerHTML=rows?rows.map(r=>'<div class="r">'+r.map(t=>'<i>'+t+'</i>').join('')+'</div>').join(''):''}
$('#lobForm').addEventListener('change',formPrev);
{const rl=renderLobby;renderLobby=function(st){rl(st);formPrev()}}
$('#lobLink').textContent=navigator.share&&matchMedia('(pointer:coarse)').matches?'Share invite':'Copy invite link';

/* come back after a refresh */
/* opening or revisiting the game always starts at the dashboard: a room never survives leaving, so there is nothing to rejoin */
clearSess();

/* installable app + offline support */
let DEF=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();DEF=e;$('#install').hidden=false;netState()});
$('#install').onclick=async()=>{if(!DEF)return;DEF.prompt();try{await DEF.userChoice}catch(e){}DEF=null;$('#install').hidden=true;netState()};
addEventListener('appinstalled',()=>{DEF=null;$('#install').hidden=true;netState()});
netState();
if('serviceWorker' in navigator&&HAS_API)addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
if(!new URLSearchParams(location.search).get('room')&&restoreMatch())homeTab('local');
