/* challenge wheel: numbered slices, spun after the team (and position). Players judge it themselves. */
const CHALLENGES={classic:['Left-footed player','Right-footed player','Still playing today','Retired player','Born in the 1990s','Has played in England','Has played in Spain','Free pick'],
 hard:['Left-footed player','Born in 2000 or later','Born before 1990','Known by a single name','Played for 2 or more wheel clubs','Has played in Italy','Name starts with A to F','Free pick']};
/* how the computer checks each built-in challenge (traits.json); an unknown fact counts as "no" */
const LEAGUE={England:['Man City','Liverpool','Arsenal','Chelsea','Man United'],Spain:['Real Madrid','Barcelona','Atlético'],Italy:['Inter','Juventus','AC Milan']};
let TRAITS={};
fetch('/traits.json').then(r=>r.ok?r.json():null).then(j=>{if(j)TRAITS=j}).catch(()=>{});
const tr=n=>Object.hasOwn(TRAITS,plain(n))?TRAITS[plain(n)]:{};
const playedIn=(n,country)=>(tr(n).c||[]).some(c=>LEAGUE[country].includes(c));
const CHECKS={'Left-footed player':n=>tr(n).f=='L','Right-footed player':n=>tr(n).f=='R','Still playing today':n=>!!tr(n).a,'Retired player':n=>!tr(n).a&&priceOf(n)>3,
 'Born in the 1990s':n=>tr(n).y>=1990&&tr(n).y<2000,'Born in 2000 or later':n=>tr(n).y>=2000,'Born before 1990':n=>tr(n).y<1990,
 'Has played in England':n=>playedIn(n,'England'),'Has played in Spain':n=>playedIn(n,'Spain'),'Has played in Italy':n=>playedIn(n,'Italy'),
 'Known by a single name':n=>!n.trim().includes(' '),'Played for 2 or more wheel clubs':n=>(tr(n).c||[]).length>1,'Name starts with A to F':n=>/^[a-f]/.test(plain(n)),'Free pick':()=>true};
const lines=t=>{const a=[...new Set(t.split('\n').map(x=>x.replace(/[<>]/g,'').replace(/\s+/g,' ').trim().slice(0,40)).filter(Boolean))].slice(0,12);return a.length>1?a:[]};
const chValue=p=>{const v=$('#'+p+'Sel').value;return v=='off'?[]:v=='mine'?lines($('#'+p+'Text').value):CHALLENGES[v]};
function chShow(p,list){const s=JSON.stringify(list||[]),v=!list||!list.length?'off':Object.keys(CHALLENGES).find(k=>JSON.stringify(CHALLENGES[k])==s)||'mine';$('#'+p+'Sel').value=v;$('#'+p+'Box').hidden=v!='mine';if(v=='mine')$('#'+p+'Text').value=list.join('\n')}
let chAng=0,chRun=0;
function chDraw(list,on){const c=$('#chWheel'),x=c.getContext('2d'),N=list.length,R=c.width/2-8,a=2*Math.PI/N;x.clearRect(0,0,c.width,c.height);x.save();x.translate(c.width/2,c.height/2);x.rotate(chAng);
 list.forEach((_,i)=>{x.beginPath();x.moveTo(0,0);x.arc(0,0,R,i*a,(i+1)*a);x.fillStyle=i==on?'#e8b923':i%2?'#1f6f4a':'#17324d';x.fill();x.save();x.rotate(i*a+a/2);x.fillStyle=i==on?'#000':'#fff';x.font='700 28px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(i+1,R*.72,0);x.restore()});x.restore();
 $('#chList').innerHTML=list.map((t,i)=>`<li${i==on?' class="on"':''}>${esc(t)}</li>`).join('')}
function chSpin(list,index){return new Promise(res=>{$('#chArea').hidden=false;const run=++chRun,a=2*Math.PI/list.length,from=chAng,turn=2*Math.PI;
 const end=-Math.PI/2-(index+.5)*a,d=5*turn+(((end-from)%turn)+turn)%turn,dur=matchMedia('(prefers-reduced-motion: reduce)').matches?300:3200,t0=Date.now();
 (function f(){if(run!==chRun)return res();const p=Math.min(1,(Date.now()-t0)/dur);chAng=from+d*(1-Math.pow(1-p,3));chDraw(list,p<1?-1:index);if(p<1)setTimeout(f,16);else res()})()})}
for(const p of['ch','lobCh'])$('#'+p+'Sel').addEventListener('change',()=>{const v=$('#'+p+'Sel').value;$('#'+p+'Box').hidden=v!='mine';if(v=='mine'&&!$('#'+p+'Text').value)$('#'+p+'Text').value=CHALLENGES.classic.join('\n')});
try{$('#chText').value=localStorage.getItem('sd_ch')||''}catch(e){}
$('#chText').oninput=()=>{try{localStorage.setItem('sd_ch',$('#chText').value)}catch(e){}};

