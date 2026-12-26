/* first-pick toss */
let TS={};
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function openToss(){const P=S.players,n=P.length;$('#tossBack').hidden=!!S.online;TS={done:false,busy:false,ang:0};
 $('#setup').hidden=true;$('#game').hidden=true;$('#toss').hidden=false;$('#tossRes').innerHTML='';
 $('#tossSkip').hidden=P.some(q=>q.ai);$('#tossSkip').textContent='Skip, '+P[0].name+' starts';
 if(n==2){const f=(q,l)=>`<div class="face" style="background:${q.color}${l?';transform:rotateY(180deg)':''}"><b>${esc(ini(q.name))}</b><small>${esc(q.name)}</small><em>${l?'TAILS':'HEADS'}</em></div>`;
  $('#tossHint').textContent=P[0].name+' is heads and '+P[1].name+' is tails. Flip to decide who drafts first.';
  $('#tossStage').innerHTML=`<div class="coinwrap" id="cw"><div class="coin" id="coin">${f(P[0],0)}${f(P[1],1)}</div></div>`;$('#tossBtn').textContent='Flip the coin'}
 else{$('#tossHint').textContent='Spin the wheel. The name it lands on gets the first pick, and the rest follow in order.';
  $('#tossStage').innerHTML='<div class="wrap"><div class="ptr"></div><canvas id="tw" width="460" height="460" aria-label="First pick wheel"></canvas></div>';twDraw();$('#tossBtn').textContent='Spin the wheel'}
 $('#tossBtn').disabled=false}
function twDraw(){const c=$('#tw'),x=c.getContext('2d'),P=S.players,N=P.length,s=c.width,R=s/2-8,a=2*Math.PI/N,L=[];
 const reps=Math.ceil(12/N),M=N*reps,b=2*Math.PI/M;x.clearRect(0,0,s,s);x.save();x.translate(s/2,s/2);x.rotate(TS.ang);
 for(let i=0;i<M;i++){const q=P[i%N];x.beginPath();x.moveTo(0,0);x.arc(0,0,R,i*b,(i+1)*b);x.closePath();x.fillStyle=q.color;x.fill();x.strokeStyle='#fffdf4';x.lineWidth=2;x.stroke();
  x.save();x.rotate(i*b+b/2);x.fillStyle='#fff';x.font='700 '+(M>8?18:24)+'px "Archivo Narrow",sans-serif';x.textAlign='right';x.textBaseline='middle';x.fillText(q.name.length>12?q.name.slice(0,11)+'…':q.name,R-14,0);x.restore()}
 x.restore();x.beginPath();x.arc(s/2,s/2,22,0,7);x.fillStyle='#e8b923';x.fill();x.strokeStyle='#fffdf4';x.lineWidth=4;x.stroke()}
function twSpin(){return new Promise(res=>{const N=S.players.length,reps=Math.ceil(12/N),M=N*reps,b=2*Math.PI/M,st=TS.ang,d=Math.PI*2*(5+Math.random()*3)+Math.random()*Math.PI*2,dur=reduced()?400:4600,t0=performance.now();
 (function f(now){const p=Math.min(1,(now-t0)/dur);TS.ang=st+d*(1-Math.pow(1-p,3));twDraw();
  if(p<1)requestAnimationFrame(f);else{const rel=(((-Math.PI/2-TS.ang)%(2*Math.PI))+2*Math.PI)%(2*Math.PI);res(Math.floor(rel/b)%N)}})(t0)})}
function coinFlip(){return new Promise(res=>{const win=Math.random()<.5?0:1,coin=$('#coin'),cw=$('#cw'),dur=reduced()?400:2600;
 const deg=360*(5+Math.floor(Math.random()*3))+(win?180:0);
 coin.style.transition=`transform ${dur}ms cubic-bezier(.2,.7,.2,1)`;cw.classList.add('fly');
 requestAnimationFrame(()=>requestAnimationFrame(()=>{coin.style.transform=`rotateY(${deg}deg)`}));
 setTimeout(()=>res(win),dur+120)})}
function confetti(){if(reduced())return;const b=$('#toss');for(let i=0;i<36;i++){const e=document.createElement('i');e.className='cf';e.style.left=Math.random()*100+'%';e.style.background=[...PAL,'#e8b923'][i%7];e.style.animationDelay=Math.random()*.5+'s';b.appendChild(e);setTimeout(()=>e.remove(),3200)}}
function finishToss(win){const P=S.players,n=P.length;S.order=Array.from({length:n},(_,i)=>(win+i)%n);TS.done=true;TS.busy=false;
 $('#tossRes').innerHTML=`<b style="color:${P[win].color}">${esc(P[win].name)} picks first</b><span>Order: ${S.order.map(i=>esc(P[i].name)).join(' \u2192 ')}${S.snake?'. The order reverses each round.':''}</span>`;
 $('#tossBtn').textContent='Start the draft';$('#tossBtn').disabled=false;$('#tossSkip').hidden=true;confetti()}
$('#tossBtn').onclick=async()=>{if(TS.done){begin();return}if(TS.busy)return;TS.busy=true;$('#tossBtn').disabled=true;$('#tossSkip').hidden=true;
 const win=S.players.length==2?await coinFlip():await twSpin();finishToss(win)};
$('#tossSkip').onclick=()=>{if(!TS.busy){S.order=S.players.map((_,i)=>i);begin()}};

function ini(n){return n.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase()}
function av(n){let h=0;for(const ch of n)h=(h*31+ch.charCodeAt(0))%360;return `<span class="av" style="background:hsl(${h} 45% 38%)">${esc(ini(n))}</span>`}
