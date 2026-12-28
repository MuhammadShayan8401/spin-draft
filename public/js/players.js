/* Squad lists (players.json). They only suggest names: typing any other name still works. */
let SQUADS={club:{},country:{}};
let DATA_FAILED=false;
const squadsLoading=()=>!Object.keys(SQUADS.club).length;
const skeleton=n=>'<div class="skGrid" role="status" aria-label="Loading players">'+'<div class="sk sk-row"></div>'.repeat(n)+'</div>';
function dataArrived(){if(S.pl&&!$('#pick').hidden)plist(...S.pl);if(!$('#budgetPage').hidden)bpFill()}
fetch('/players.json').then(r=>r.ok?r.json():Promise.reject()).then(j=>{SQUADS=j;dataArrived()}).catch(()=>{DATA_FAILED=true;dataArrived()});
const plain=RULES.nameKey;
/* positions.json: exact slots per player, [main, second]. */
let POS={};
fetch('/positions.json').then(r=>r.ok?r.json():null).then(j=>{if(!j)return;POS=j;if(S.pl&&!$('#pick').hidden)plist(...S.pl)}).catch(()=>{});
const posOf=n=>Object.hasOwn(POS,plain(n))?POS[plain(n)]:[[],[]];
const fitOf=(n,t)=>posOf(n)[0].includes(t)?'main':posOf(n)[1].includes(t)?'second':'';
/* closest roles, used by the computer only when nobody fits */
const NEAR={GK:[],RB:['CB','LB','RM'],LB:['CB','RB','LM'],CB:['RB','LB','CDM'],CDM:['CM','CB'],CM:['CDM','CAM'],CAM:['CM','LW','RW','ST'],LM:['LW','CM','LB'],RM:['RW','CM','RB'],LW:['LM','RW','ST','CAM'],RW:['RM','LW','ST','CAM'],ST:['LW','RW','CAM']};
let LEGENDS={club:{},country:{}};
fetch('/legends.json').then(r=>r.ok?r.json():null).then(j=>{if(!j)return;LEGENDS=j;if(S.pl&&!$('#pick').hidden)plist(...S.pl)}).catch(()=>{});
function squadOf(c){return RULES.squadList(SQUADS,LEGENDS,S.era||'current',c.k=='club'?'club':'country',c.n)}
/* No spot is chosen in advance: pick the player and he goes to his position. A spot tapped on the pitch wins. */
const tappedSpot=p=>S.sel!=null&&!S.auto?p.slots[S.sel]:null;
const openSpots=p=>p.slots.map((t,i)=>({t,i})).filter(({t,i})=>!p.squad[i]&&(!S.posOn||t==S.cur.pos));
function homeSpot(p,name){const l=openSpots(p),hit=l.find(s=>fitOf(name,s.t)=='main')||l.find(s=>fitOf(name,s.t)=='second');return hit?hit.i:null}
/* choose the spot for a named player, unless the person has tapped one */
function seat(p,name){if(S.sel!=null&&!S.auto)return;S.sel=homeSpot(p,name);S.auto=true;drawPitches()}
function plist(list,p,c){S.pl=[list,p,c];
 if(squadsLoading()&&!DATA_FAILED){$('#plist').innerHTML=skeleton(6);return}const t=tappedSpot(p),all=squadOf(c),where=t?` for your ${t} spot`:'';
 $('#plist').innerHTML=`<p class="hint">${all.length?`Choose a player from ${esc(c.n)}${where}${strictList(c)?'.':', or type another name.'}${t?'':' He goes to his position; tap a spot on the pitch to change it.'}${S.budget?` You can spend up to ${maxSpend(p)}.`:''}`:`Type the name of any ${esc(c.n)} player, then tap a spot on your pitch.`}</p><div id="prev"></div><div id="squad"></div>`;prev()}
function squadList(){const box=$('#squad');if(!box||!S.pl)return;const[,p,c]=S.pl,t=tappedSpot(p),typed=$('#pn').value.trim(),all=squadOf(c);
 const exact=all.some(x=>x[0]==typed),q=exact?'':plain(typed),taken=new Set(S.players.flatMap(s=>s.squad).filter(Boolean).map(plain));
 const found=all.filter(x=>plain(x[0]).includes(q)),types=t?[t]:[...new Set(openSpots(p).map(s=>s.t))];
 const rank=x=>types.some(k=>fitOf(x[0],k)=='main')?0:types.some(k=>fitOf(x[0],k)=='second')?1:2;
 const btn=x=>`<button type="button" class="pl${x[0]==typed?' sel':''}" data-name="${esc(x[0])}"${taken.has(plain(x[0]))||S.budget&&priceOf(x[0])>maxSpend(p)?' disabled':''}><span>${esc(x[0])}</span><em>${esc(posOf(x[0])[0].join('/')||x[1]||'')}${S.budget?' · '+priceOf(x[0]):''}</em></button>`;
 const group=(title,l)=>l.length?`<p class="hint">${title}</p>${l.map(btn).join('')}`:'';
 box.innerHTML=group(t?'Main position':'Fits an open spot',found.filter(x=>rank(x)==0))+group('Can also play there',found.filter(x=>rank(x)==1))+group('Other positions',found.filter(x=>rank(x)==2))}
function prev(){const n=$('#pn').value.trim(),e=$('#prev');if(e)e.innerHTML=n?`<div class="pv">${av(n)}<b>${esc(n)}</b></div>`:'';squadList()}
$('#pn').addEventListener('input',prev);
$('#plist').addEventListener('click',e=>{const b=e.target.closest('.pl');if(!b||b.disabled)return;const top=$('#squad').scrollTop;$('#pn').value=b.dataset.name;$('#msg').textContent='';seat(S.players[who()],b.dataset.name);if(S.sel==null)$('#msg').textContent='Tap a spot on the pitch for him.';prev();$('#squad').scrollTop=top});
let PRICES={};
fetch('/prices.json').then(r=>r.ok?r.json():null).then(j=>{if(!j)return;PRICES=j;if(S.pl&&!$('#pick').hidden)plist(...S.pl)}).catch(()=>{});
const priceOf=n=>RULES.priceOf(PRICES,n);
const moneyLeft=p=>RULES.moneyLeft(PRICES,S.budget,p.squad);
const maxSpend=p=>RULES.maxSpend(PRICES,S.budget,p.squad);
/* "squad players only": the listed spelling, or null. Teams with no usable list accept any name. */
const strictList=c=>{if(!S.squadOnly&&!S.budget)return null;const l=squadOf(c),taken=new Set(S.players.flatMap(q=>q.squad).filter(Boolean).map(plain));return RULES.listBinds(l,taken,x=>!S.budget||priceOf(x)<=maxSpend(S.players[who()]))?l:null};
function place(nm){const p=S.players[who()];nm=nm.trim().replace(/\s+/g,' ');
 if(!nm){$('#msg').textContent='Choose a player or type a name.';return}
 seat(p,nm);
 if(S.sel==null){$('#msg').textContent='Tap a spot on the pitch for him.';return}
 if(S.online)return olPick(nm);
 const strict=strictList(S.cur);if(strict){const hit=strict.find(x=>plain(x[0])==plain(nm));if(!hit){$('#msg').textContent=`Choose a name from the ${S.cur.n} list.`;return}nm=hit[0]}
 if(S.players.some(q=>q.squad.some(v=>v&&plain(v)==plain(nm)))){$('#msg').textContent=nm+' is already drafted. Pick someone else.';return}
 if(S.budget&&priceOf(nm)>maxSpend(p)){$('#msg').textContent=`${nm} costs ${priceOf(nm)}. You can spend ${maxSpend(p)} on this pick.`;return}
 if(!p.ai&&!S.online&&typeof aiLearn=='function')aiLearn(p,S.sel,nm);
 p.squad[S.sel]=nm;S.t++;S.cur=S.t%S.players.length?{n:S.cur.n,k:S.cur.k}:null;S.sel=null;newLabels();S.view=S.t>=11*S.players.length?0:who();render()}
$('#add').onclick=()=>place($('#pn').value);
$('#pitch').addEventListener('click',e=>{const ed=e.target.closest('.ed');if(ed){openEdit(+ed.dataset.p,+ed.dataset.i);return}const b=e.target.closest('.sl.open');if(b){const typed=$('#pn').value;S.sel=+b.dataset.i;S.auto=false;render();$('#pn').value=typed;prev()}});
function drawPitches(){const n=S.players.length;$('#pitch').style.setProperty('--n',n<=3?n:Math.ceil(n/2));$('#pitch').innerHTML=S.players.map(q=>pitch(q)).join('')}
function slot(p,i){const SLOTS=p.slots,v=p.squad[i];const act=!v&&!S.done&&S.cur&&(!S.posOn||S.cur.pos)&&p===S.players[who()]&&(!S.online||who()===S.me)&&(!S.posOn||SLOTS[i]==S.cur.pos);if(act)return `<button type="button" class="sl open${S.sel==i?' on':''}" data-i="${i}" aria-label="Fill ${SLOTS[i]}"><div class="dot">${SLOTS[i]}</div><span>${S.sel==i?'Selected':'Tap'}</span></button>`;const ed=''; /* picked names cannot be edited during a draft */return `<div class="sl"><div class="dot ${v?'f':''}" style="${v?'background:'+p.color:''}">${SLOTS[i]}</div><span>${v?esc(v):''}</span>${ed}</div>`}
function pitch(p){const row=a=>`<div class="row">${a.map(i=>slot(p,i)).join('')}</div>`;
 const on=!S.done&&p===S.players[who()];return `<div class="pcol${on?' turn':''}"><div class="phd" style="--c:${p.color}"><b>${esc(p.name)}</b><span>${p.f} (${p.squad.filter(Boolean).length}/11)</span></div><div class="pitch" role="group" aria-label="${esc(p.name)} squad">${p.rows.map(row).join('')}</div></div>`}

const API=String(window.SPIN_API||'').replace(/\/+$/,'');/* empty = same site (Vercel serves the game and /api together) */
const HAS_API=/^https?:$/.test(location.protocol)||!!API;/* false only when the file is opened straight from disk */

