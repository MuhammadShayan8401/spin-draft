const {CLUBS:CLUB_NAMES,NATIONS:NAT_NAMES,FORM}=RULES;/* shared with the server */
function mk(f){const rs=FORM[f],slots=[],rows=[];for(let r=rs.length-1;r>=0;r--){const row=[];rs[r].forEach(t=>{row.push(slots.length);slots.push(t)});rows[r]=row}return{f,slots,rows}}
const FO=v=>Object.keys(FORM).map(k=>`<option${k==v?' selected':''}>${k}</option>`).join('');
const PAL=['#d6402f','#2f6fb5','#7a3fa0','#1f9aa0','#c25a1a','#b04f78'];
const WC=['#0f3d2e','#1f6f4a','#17415c','#2b6a94'];
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S={},W={labels:[]};
try{localStorage.removeItem('sd_ph')}catch(e){}/* photos saved by an older version */

function names(){const n=+$('#np').value,old=[...document.querySelectorAll('#names input')].map(e=>e.value),of=[...document.querySelectorAll('#names .pf')].map(e=>e.value);
 $('#names').innerHTML=Array.from({length:n},(_,i)=>`<div class="nf"><input aria-label="Player ${i+1} name" placeholder="Player ${i+1}" value="${esc(old[i]||'')}"><select class="pf" aria-label="Formation for player ${i+1}">${FO(of[i])}</select></div>`).join('')}
$('#np').onchange=names;names();

