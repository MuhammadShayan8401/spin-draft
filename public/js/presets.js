/* wheel presets: which clubs and countries can come up. Saved on this device; the host's choice is sent to the room. */
const PRE_KEY='sd_presets';let PRESETS=[],PSEL='all',PEDIT='all',PBACK='setup';
const BUILT=[{id:'all',name:'All teams'}];
const allClubs=()=>[...CLUB_NAMES],allNats=()=>[...NAT_NAMES];
function presetById(id){const b=BUILT.find(x=>x.id==id);if(b)return{id:b.id,name:b.name,built:true,clubs:allClubs(),nations:allNats(),customClubs:[],customNations:[]};return PRESETS.find(p=>p.id==id)||null}
const strs=a=>Array.isArray(a)?a.map(x=>String(x).replace(/[<>]/g,'').replace(/\s+/g,' ').trim().slice(0,24)).filter(Boolean):[];
const CUSTOM_MAX=30;
function loadPresets(){PRESETS=[];try{const a=JSON.parse(localStorage.getItem(PRE_KEY)||'[]');if(Array.isArray(a))PRESETS=a.filter(p=>p&&typeof p.id=='string'&&Array.isArray(p.clubs)&&Array.isArray(p.nations)).slice(0,30).map(p=>({id:p.id,name:String(p.name||'My wheel').slice(0,30),clubs:strs(p.clubs),nations:strs(p.nations),customClubs:strs(p.customClubs).slice(0,CUSTOM_MAX),customNations:strs(p.customNations).slice(0,CUSTOM_MAX)}))}catch(e){}
 try{PSEL=localStorage.getItem('sd_preset')||'all'}catch(e){}if(!presetById(PSEL))PSEL='all'}
const savePresets=()=>{try{localStorage.setItem(PRE_KEY,JSON.stringify(PRESETS));localStorage.setItem('sd_preset',PSEL)}catch(e){}};
/* the wheel a preset makes: null means every team */
function wheelOf(id){if(id=='all')return null;if(id=='__room')return OL.roomWheel||null;const p=presetById(id);if(!p)return null;return{name:p.name,clubs:p.clubs.filter(n=>CLUB_NAMES.includes(n)||(p.customClubs||[]).includes(n)),nations:p.nations.filter(n=>NAT_NAMES.includes(n)||(p.customNations||[]).includes(n))}}
function matchPreset(w){if(!w)return'all';const key=x=>JSON.stringify([[...x.clubs].sort(),[...x.nations].sort()]),k=key(w);
 for(const id of[...BUILT.map(b=>b.id),...PRESETS.map(p=>p.id)]){if(id=='all')continue;const q=wheelOf(id);if(q&&key(q)==k)return id}return null}
/* "What goes on the wheel" picks the kind of team; a preset only picks which teams of that kind */
const plural=(n,one,many)=>`${n} ${n==1?one:many}`;
function teamsIn(w,src){const c=(w?w.clubs:allClubs()).length,t=(w?w.nations:allNats()).length;return{c:src=='nat'?0:c,t:src=='club'?0:t}}
const usable=(w,src)=>{const n=teamsIn(w,src);return n.c+n.t>=2};
function wheelInfo(w,src){const n=teamsIn(w,src),parts=[];if(src!='nat')parts.push(plural(n.c,'club','clubs'));if(src!='club')parts.push(plural(n.t,'country','countries'));return`${w?w.name:'All teams'}: ${parts.join(', ')}`}
function presetOptions(extra,src){const opt=x=>{const off=src&&!usable(wheelOf(x.id),src);return`<option value="${esc(x.id)}"${off?' disabled':''}>${esc(x.name)}${off?(src=='club'?' (needs 2 clubs)':src=='nat'?' (needs 2 countries)':' (needs 2 teams)'):''}</option>`};
 return'<optgroup label="Built in">'+BUILT.map(opt).join('')+'</optgroup>'+(PRESETS.length?'<optgroup label="My presets">'+PRESETS.map(opt).join('')+'</optgroup>':'')+(extra||'')}
function fillSetupPreset(){const a=$('#preset'),src=$('#src').value;if(!presetById(PSEL)||!usable(wheelOf(PSEL),src))PSEL='all';a.innerHTML=presetOptions('',src);a.value=PSEL;$('#presetInfo').textContent=wheelInfo(wheelOf(PSEL),src)}
function syncLobPreset(w){const b=$('#lobPreset');if(document.activeElement===b)return;const m=matchPreset(w);b.innerHTML=presetOptions(m==null?`<option value="__room">${esc(w.name)} (this room)</option>`:'',$('#lobSrc').value);b.value=m==null?'__room':m}
$('#preset').onchange=()=>{PSEL=$('#preset').value;savePresets();fillSetupPreset()};
$('#src').onchange=()=>{const before=PSEL;fillSetupPreset();if(PSEL!=before){savePresets();$('#presetInfo').textContent+='. Your preset did not have enough teams for this choice.'}};
$('#presetEdit').onclick=()=>showPresets('setup');$('#lobPresetEdit').onclick=()=>showPresets('lobby');

/* the presets page */
function showPresets(from){PBACK=from;const v=from=='lobby'?$('#lobPreset').value:PSEL;PEDIT=presetById(v)?v:'all';$('#setup').hidden=true;$('#lobby').hidden=true;$('#presets').hidden=false;renderPresets();scrollTo(0,0)}
function closePresets(){$('#presets').hidden=true;fillSetupPreset();if(PBACK=='lobby'&&OL.id){syncLobPreset(OL.roomWheel);$('#lobby').hidden=false}else $('#setup').hidden=false;scrollTo(0,0)}
function renderPresets(){const p=presetById(PEDIT),ro=!!p.built;
 $('#pList').innerHTML=presetOptions();$('#pList').value=PEDIT;$('#pName').value=p.name;$('#pName').disabled=ro;
 const row=(k,n,on)=>`<label class="chk"><input type="checkbox" data-k="${k}" value="${esc(n)}"${on?' checked':''}${ro?' disabled':''}> ${esc(n)}</label>`;
 const crow=(k,n,on)=>`<div class="crow"><label class="chk"><input type="checkbox" data-k="${k}" value="${esc(n)}"${on?' checked':''}> ${esc(n)} <i class="tag">added</i></label><button class="alt" type="button" data-rm="${k}" data-name="${esc(n)}" aria-label="Remove ${esc(n)}">×</button></div>`;
 $('#pClubs').innerHTML=allClubs().map(n=>row('c',n,p.clubs.includes(n))).join('')+p.customClubs.map(n=>crow('c',n,p.clubs.includes(n))).join('');
 $('#pNats').innerHTML=allNats().map(n=>row('n',n,p.nations.includes(n))).join('')+p.customNations.map(n=>crow('n',n,p.nations.includes(n))).join('');
 for(const id of['pAddC','pAddCb','pAddN','pAddNb'])$('#'+id).disabled=ro;
 for(const b of document.querySelectorAll('#presets [data-all],#presets [data-none]'))b.disabled=ro;
 $('#pDel').hidden=ro;$('#pRo').hidden=!ro;$('#pDup').textContent=ro?'Duplicate to edit':'Duplicate';pCount()}
const editSrc=()=>$(PBACK=='lobby'?'#lobSrc':'#src').value;
function pCount(){const p=presetById(PEDIT),w=wheelOf(PEDIT),c=w?w.clubs.length:allClubs().length,t=w?w.nations.length:allNats().length;
 $('#pcT').textContent=`Clubs (${c} of ${allClubs().length+p.customClubs.length})`;$('#pnT').textContent=`Countries (${t} of ${allNats().length+p.customNations.length})`;
 const src=editSrc(),bad=!usable(w,src);$('#pClubs').parentElement.hidden=src=='nat';$('#pNats').parentElement.hidden=src=='club';
 $('#pMsg').textContent=bad?`Pick at least 2 ${src=='club'?'clubs':src=='nat'?'countries':'teams'} to use this preset.`:'';$('#pUse').disabled=bad}
const editable=()=>PRESETS.find(x=>x.id==PEDIT);
function addPreset(name,base){if(PRESETS.length>=30){$('#pMsg').textContent='You can keep up to 30 presets. Delete one first.';return}
 const p={id:'p'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36),name:name.slice(0,30),clubs:[...base.clubs],nations:[...base.nations],customClubs:[...base.customClubs],customNations:[...base.customNations]};PRESETS.push(p);PEDIT=p.id;savePresets();renderPresets();$('#pName').focus();$('#pName').select()}
$('#pList').onchange=()=>{PEDIT=$('#pList').value;renderPresets()};
$('#pNew').onclick=()=>addPreset('My wheel '+(PRESETS.length+1),presetById('all'));
$('#pDup').onclick=()=>{const b=presetById(PEDIT);addPreset(b.name+' copy',b)};
$('#pDel').onclick=()=>{const p=editable();if(!p||!confirm('Delete "'+p.name+'"?'))return;PRESETS=PRESETS.filter(x=>x.id!=p.id);if(PSEL==p.id)PSEL='all';PEDIT=PSEL;savePresets();renderPresets()};
$('#pName').oninput=()=>{const p=editable();if(!p)return;p.name=$('#pName').value.slice(0,30);savePresets();const o=[...$('#pList').options].find(x=>x.value==p.id);if(o)o.textContent=p.name||'My wheel'};
$('#pName').onchange=()=>{const p=editable();if(p&&!p.name.trim()){p.name='My wheel';savePresets();renderPresets()}};
$('#pClubs').onchange=$('#pNats').onchange=e=>{const i=e.target.closest('input[data-k]'),p=editable();if(!i||!p)return;const k=i.dataset.k=='c'?'clubs':'nations',st=new Set(p[k]);i.checked?st.add(i.value):st.delete(i.value);p[k]=[...st];savePresets();pCount()};
$('#presets').addEventListener('click',e=>{const p=editable(),rm=e.target.closest('[data-rm]');
 if(rm&&p){const c=rm.dataset.rm=='c',nm=rm.dataset.name,ck=c?'customClubs':'customNations',sk=c?'clubs':'nations';p[ck]=p[ck].filter(x=>x!=nm);p[sk]=p[sk].filter(x=>x!=nm);savePresets();renderPresets();return}
 const b=e.target.closest('[data-all],[data-none]');if(!b||b.disabled||!p)return;const c=(b.dataset.all||b.dataset.none)=='c',k=c?'clubs':'nations';p[k]=b.dataset.all?[...(c?allClubs():allNats()),...(c?p.customClubs:p.customNations)]:[];savePresets();renderPresets()});
/* add any club or country: no player list is needed, whoever lands on it types the player's name */
function addTeam(c){const p=editable();if(!p)return;const inp=$(c?'#pAddC':'#pAddN'),nm=inp.value.replace(/[<>]/g,'').replace(/\s+/g,' ').trim().slice(0,24);if(!nm)return;
 const sk=c?'clubs':'nations',ck=c?'customClubs':'customNations',known=c?allClubs():allNats(),low=nm.toLowerCase(),hit=known.find(x=>x.toLowerCase()==low)||p[ck].find(x=>x.toLowerCase()==low);
 if(hit){if(!p[sk].includes(hit))p[sk].push(hit);savePresets();inp.value='';renderPresets();$('#pMsg').textContent=hit+' is already in the list, so it is ticked.';return}
 if(p[ck].length>=CUSTOM_MAX){$('#pMsg').textContent='You can add up to '+CUSTOM_MAX+' '+(c?'clubs':'countries')+' to a preset.';return}
 p[ck].push(nm);p[sk].push(nm);savePresets();inp.value='';renderPresets();inp.focus()}
$('#pAddCb').onclick=()=>addTeam(true);$('#pAddNb').onclick=()=>addTeam(false);
$('#pAddC').addEventListener('keydown',e=>{if(e.key=='Enter'){e.preventDefault();addTeam(true)}});$('#pAddN').addEventListener('keydown',e=>{if(e.key=='Enter'){e.preventDefault();addTeam(false)}});
$('#pUse').onclick=()=>{if($('#pUse').disabled)return;PSEL=PEDIT;savePresets();closePresets();if(PBACK=='lobby'&&OL.id)setOpt({options:lobOpts(wheelOf(PSEL))})};
$('#pBack').onclick=closePresets;
loadPresets();fillSetupPreset();

