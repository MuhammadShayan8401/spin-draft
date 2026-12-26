/* game */
const who=()=>{const n=S.players.length,r=Math.floor(S.t/n),i=S.t%n,o=S.order;return S.snake&&r%2?o[n-1-i]:o[i]};
const open=p=>[...new Set(p.squad.map((v,i)=>v?null:p.slots[i]).filter(Boolean))];
function pool(){let o=[];const w=S.wheel;if(S.src!='nat')(w?w.clubs:CLUB_NAMES).forEach(n=>o.push({n,k:'club'}));if(S.src!='club')(w?w.nations:NAT_NAMES).forEach(n=>o.push({n,k:'nat'}));
 if(!S.online){/* a club or country that has been spun is off the wheel for the rest of the draft */const g=new Set((S.used||[]).map(u=>u.k+':'+u.n)),l=o.filter(x=>!g.has(x.k+':'+x.n));if(l.length)o=l;else S.used=[]/* every team has come up: put them all back */}
 return o}
function sample(a,m){return a.map(x=>[Math.random(),x]).sort((x,y)=>x[0]-y[0]).slice(0,m).map(x=>x[1])}
function newLabels(){let o=pool();if(S.noRepeat&&S.last){const l=o.filter(x=>!(x.k==S.last.k&&x.n==S.last.n));if(l.length>=2)o=l}/* the team that was just spun is left off */
 S.labs=sample(o,14)}

