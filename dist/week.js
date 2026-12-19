// A dated plan is independent of the ledger until the user records an expense.
const flex={food:'Groceries',gas:'Gas',dining:'Dining out',household:'Household / personal',fun:'Fitness / hobbies / social',misc:'Miscellaneous buffer'};
const fixed=['Rent','Car payment','Car insurance','Car maintenance / registration','Utilities / water / trash','Internet / phone','Out-of-pocket medical','Renters insurance'];
function classify(name){
 const n=String(name||'').trim().toLowerCase();
 if(fixed.some(x=>x.toLowerCase()===n)||['utilities','insurance','internet','medical','renters','maintenance','car'].includes(n))return 'fixed';
 return Object.keys(flex).find(k=>k===n||flex[k].toLowerCase()===n)||({grocery:'food',restaurant:'dining',restaurants:'dining',fuel:'gas',entertainment:'fun'})[n]||'misc';
}
function moveDate(day,n){
 const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)
}
function mondayOf(day){return moveDate(day,-((new Date(day+'T12:00:00Z').getUTCDay()+6)%7))}
function weekTotals(data,start){
 const plan=data.weeks?.[start]||{},rows={},end=moveDate(start,6);
 for(const k of Object.keys(flex)){
  const base=Math.round((data.budget[k]||0)*1200/52);
  rows[k]={base,limit:plan.limits?.[k]??base,spent:0,pending:0}
 }
 let bills=0;
 for(const t of data.tx){
  if(t.date<start||t.date>end||!['Expense','Refund'].includes(t.type))continue;
  const amount=Math.round(Math.abs(t.delta)*100)*(t.type==='Expense'?1:-1),k=classify(t.category);
  if(k==='fixed')bills+=amount;else (rows[k]||rows.misc).spent+=amount;
 }
 const items=Array.isArray(plan.items)?plan.items:[];
 for(const p of items)if(rows[p.k])rows[p.k].pending+=p.cents;
 const sum=k=>Object.values(rows).reduce((a,r)=>a+r[k],0);
 return {rows,items,bills,limit:sum('limit'),spent:sum('spent'),pending:sum('pending'),base:sum('base'),free:sum('limit')-sum('spent')-sum('pending')};
}
let selectedMonday;
function corePlan(){return JSON.parse(localStorage.getItem('lifeosCore3')||'{}')}
function weekRender(){
 selectedMonday ||= mondayOf(iso());
 const start=selectedMonday,end=moveDate(start,6),w=weekTotals(s,start),cash=c=>money(c/100);
 const label=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
 const root=$('weekly'),b=s.budget,core=corePlan(),min=Number(core.pay)||0;
 const total=expenseKeys.reduce((a,k)=>a+b[k],0),room=b.pay*2-total-min;
 const months=Math.max(0,(+core.deadline?.slice(0,4)-new Date().getFullYear())*12+Number(core.deadline?.slice(5,7))-new Date().getMonth()-1)||0;
 const payoff=Math.max(0,(core.promo||0)-months*min);
 const active=cardPosition(s,core);
 const options=Object.entries(flex).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
 root.innerHTML=`
 <div class="wk-nav"><div><small>WEEKLY SPENDING</small><h2>${label(start)} – ${label(end)}, ${end.slice(0,4)}</h2></div>
 <div class="row"><button id="prevW" aria-label="Previous week">←</button><button id="nowW">This week</button><button id="nextW" aria-label="Next week">→</button></div></div>

 <section class="wk-top"><div class="wk-stats">
 <div><small>${w.free<0?'Over budget':'Left to plan'}</small><strong class="${w.free<0?'warn':'accent'}">${cash(Math.abs(w.free))}</strong></div>
 <div><small>Limit</small><b>${cash(w.limit)}</b></div><div><small>Spent</small><b>${cash(w.spent)}</b></div><div><small>Planned</small><b>${cash(w.pending)}</b></div></div>
 <div class="track"><i style="width:${Math.max(0,Math.min(100,100*w.spent/Math.max(1,w.limit)))}%"></i><i style="width:${100*w.pending/Math.max(1,w.limit)}%"></i></div>
 <small>Flexible spending only · ${cash(w.bills)} in fixed bills recorded separately.</small>
 ${w.limit>w.base?`<p class="warn">Limits exceed your monthly pace by ${cash(w.limit-w.base)} this week. Spending it all reduces your HYSA surplus.</p>`:''}
 </section>
 <section><h2>Add an expense</h2>
 <form id="quick"><label>What for?<input required name="desc" maxlength="90" placeholder="Safeway"></label>
 <label>Amount ($)<input required type="number" name="amount" min=".01" step=".01" placeholder="0.00"></label>
 <label>Category<select name="k">${options}</select></label>
 <label>Date<input type="date" name="date" required min="${start}" max="${end}" value="${iso()>=start&&iso()<=end?iso():start}"></label>
 <label>Payment method<select name="account"><option>Checking</option><option>Credit card</option></select></label>
 <button class="primary" value="plan">+ Plan</button><button value="spent">Log spent</button></form>
 <div id="weekMessage" role="status"></div>
 ${w.items.map((p,i)=>`<div class="wk-line"><span>${esc(p.desc)}<small>${label(p.date)} · ${esc(flex[p.k])} · ${esc(p.account)}</small></span><b>${cash(p.cents)}</b><button data-paid="${i}">Log spent</button><button data-remove="${i}" aria-label="Remove planned expense">×</button></div>`).join('')}
 </section>
 <section><div class="wk-nav"><h2>Weekly limits</h2><button id="resetW">Use monthly defaults</button></div>
 <form id="limits">${Object.entries(w.rows).map(([k,r])=>{
 const left=r.limit-r.spent-r.pending;
 return `<label>${flex[k]}<input type="number" name="${k}" min="0" step=".01" required value="${(r.limit/100).toFixed(2)}"><small class="${left<0?'warn':''}">${cash(Math.abs(left))} ${left<0?'over':'left'} · ${cash(r.spent)} spent</small></label>`}).join('')}
 <button class="primary">Save week</button></form>
 <p>Defaults use monthly amounts × 12 ÷ 52. Changes apply to this week only. Groceries also update this week’s Nutrition list. Unrecognized expense categories count toward miscellaneous.</p></section>
 <details class="pay-expand"><summary>Paycheck calendar & card payments · ${active.paid?'Payment recorded':'View plan'}</summary>${paycheckPanel(s,core,start)} ${s.activeCard?`<section><div class="wk-nav"><h2>Bank of America · Active card</h2><small>${active.paid?'Payment recorded':'Planned for '+esc(active.planned)}</small></div>
 <div class="wk-stats"><div><small>Current balance</small><strong class="accent">${money(active.current)}</strong></div>
 <div><small>Statement</small><b>${money(active.statement)}</b></div><div><small>Credit limit</small><b>${money(active.limit)}</b></div><div><small>Available</small><b>${money(active.available)}</b></div></div>
 <p>${active.util} used · Snapshot through ${esc(s.activeCard.asOf)} plus later card activity. The 0% balance is tracked separately.</p>
 ${active.paid?'<p>A matching card payment is in the ledger.</p>':`<p>Pay <b>${money(active.statement)}</b> using ${money(active.paycheck)} from your estimated paycheck and ${money(active.checking)} from checking. Projected card balance <b>${money(active.after)}</b>.</p><small>Plan only. No money moves. Import the payment or log it once under Card payment.</small>`}
 <details><summary>Edit statement plan</summary><form id="activePlan"><label>Statement ($)<input name="statement" value="${Number(active.statement)}" type="number" min="0" step=".01" required></label><label>Planned date<input name="planned" type="date" value="${esc(active.planned)}" required></label><label>Credit limit ($)<input name="limit" type="number" min=".01" step=".01" value="${Number(active.limit)}" required></label><button>Save plan</button></form></details></section>`:''}
</details>
 <section><h2>Monthly HYSA plan</h2><div class="wk-stats">
 <div><small>${room<0?'Shortfall':'Available to save'}</small><strong class="${room<0?'warn':'accent'}">${money(Math.abs(room))}</strong></div>
 <div><small>Two checks</small><b>${money(2*b.pay)}</b></div><div><small>Living costs</small><b>${money(total)}</b></div><div><small>Card minimum</small><b>${money(min)}</b></div></div>
 <p>Save the remaining cash after expenses and the statement minimum. Also set aside bonuses (est. ${money(b.bonus)}) and extra checks (est. ${money(b.pay)}) when received. The active card statement payoff is separate.</p>
 <p>0% card · ${money(core.promo||0)} now. After ${months} payments starting next month, reserve ${money(payoff)} for payoff by ${esc(core.deadline||'your deadline')}. Assumes no new charges and a constant minimum. Check your statement each month.</p>
 <p>HYSA balance · ${money(s.hysa)}. Projections do not change your accounts. Update balances and the promotional balance after actual payments.</p>
</section>
 <div class="row"><button id="toMonthly">Monthly budget ↓</button><button id="toEntry">Full transaction form ↓</button><button id="toLedger">Ledger ↓</button></div>`;
 function change(n){selectedMonday=n?moveDate(start,n):mondayOf(iso());weekRender();window.scrollTo(0,0)}
 $('prevW').onclick=()=>change(-7);$('nextW').onclick=()=>change(7);$('nowW').onclick=()=>change(0);
 for(const [id,key] of [['toMonthly','budget'],['toEntry','entry'],['toLedger','ledger']])$(id).onclick=()=>$(key).closest('section').scrollIntoView();
 function current(){s.weeks||={};return s.weeks[start]||={items:[]}}
 if($('bridgePlan'))$('bridgePlan').onsubmit=e=>{
  e.preventDefault();for(const [k,v] of new FormData(e.target))s.payCycle[k]=Number(v);save()
 };
 if($('activePlan'))$('activePlan').onsubmit=e=>{
  e.preventDefault();const a=Object.fromEntries(new FormData(e.target));
  s.activeCard={...s.activeCard,statement:+a.statement,limit:+a.limit,planned:a.planned};
  save()
 };
 $('limits').onsubmit=e=>{e.preventDefault();current().limits=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,Math.round(+v*100)]));save()};
 $('resetW').onclick=()=>{delete current().limits;save()};
 function post(p){
 if(p.date<s.start||p.date>iso()){$('weekMessage').textContent='Use a date from the opening balance through today to record spending.';return false}
 s.tx.push({date:p.date,desc:p.desc,account:p.account,category:flex[p.k],type:'Expense',delta:p.cents/100*(p.account==='Checking'?-1:1)});return true
 }
 $('quick').onsubmit=e=>{e.preventDefault();const a=Object.fromEntries(new FormData(e.target)),p={...a,cents:Math.round(+a.amount*100)};
 if(e.submitter?.value==='spent'){if(!post(p))return}else current().items.push(p);save()};
 root.querySelectorAll('[data-paid]').forEach(el=>el.onclick=()=>{const i=+el.dataset.paid;if(post(w.items[i])){current().items.splice(i,1);save()}});
 root.querySelectorAll('[data-remove]').forEach(el=>el.onclick=()=>{current().items.splice(+el.dataset.remove,1);save()});
}

function payBudget(f,core){
 const p=f.payCycle,b=f.budget,c=n=>Math.round(n*100);
 const income=c(b.pay),rent=c(b.rent),minimum=c(core.pay),cap=c(p.weekly);
 const nonRent=expenseKeys.filter(k=>k!=='rent').reduce((n,k)=>n+c(b[k]),0);
 const first=Math.ceil(nonRent/2),other=nonRent-first;
 const afterCard=c(p.opening)+income-c(p.statement);
 const carry=afterCard-c(p.extraBills)-cap*2;
 const reserve=Math.max(0,rent+minimum-income);
 const jan1=carry+income-rent-minimum-first;
 const jan15=jan1+income-other;
 return {afterCard,carry,reserve,first,other,jan1,jan15,jan29:income-rent,
    free:jan15-c(p.nextReserve),buffer:c(core.buffer||0)};
}
function paycheckPanel(f,core,week){
 const p=f.payCycle;if(!p)return '';
 const b=f.budget,m=payBudget(f,core),d=n=>money(n/100);
 const date=k=>new Date(k+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
 const periods=Math.ceil((Date.parse(week)-Date.parse(p.anchor))/1209600000);
 const next=moveDate(p.anchor,Math.max(0,periods)*14);
 const schedule=Array.from({length:3},(_,i)=>date(moveDate(next,14*i))).join(' · ');
 const blocks=[0,7].map(n=>{
  const start=moveDate(p.anchor,n),end=moveDate(start,6);
  const spent=f.tx.filter(t=>t.date>=start&&t.date<=end&&['Expense','Refund'].includes(t.type)&&classify(t.category)!=='fixed').reduce((a,t)=>a+(t.type==='Refund'?-1:1)*Math.round(100*Math.abs(t.delta)),0);
  const queued=Object.values(f.weeks||{}).flatMap(w=>w.items||[]).filter(i=>i.date>=start&&i.date<=end).reduce((a,i)=>a+i.cents,0);
  const left=Math.round(p.weekly*100)-spent-queued;
  return '<div><small>'+date(start)+' – '+date(end)+'</small><b>'+d(left)+'</b><small>left after spending & plans</small></div>'
 }).join('');
 return `<section id="paychecks"><div class="wk-nav"><h2>Paycheck budget</h2><small>EVERY OTHER FRIDAY · ${money(b.pay)}</small></div>
 <p>Paydays from the selected week · ${schedule}</p>
 <div class="wk-stats"><div><small>Before Dec 18 deposit · both accounts</small><strong>${money(p.opening)}</strong></div>${blocks}<div><small>Projected Dec 31 balance</small><b class="accent">${d(m.carry)}</b></div></div>
 <p>Use ${money(p.weekly)} per week through Dec 31, including card purchases. The regular Monday–Sunday budget below is a separate reference. Reserve ${d(m.reserve)} of December cash for Jan 8.</p>
 <div class="scroll"><table><thead><tr><th>Payday</th><th>Allocation</th><th>Projected cash</th></tr></thead><tbody>
 <tr><td>Dec 18</td><td>${money(p.statement)} main card due Dec 20 · ${money(2*p.weekly)} spending · ${money(p.extraBills)} other bills</td><td>${d(m.carry)}</td></tr>
 <tr><td>Jan 1</td><td>${money(b.rent)} rent · ${money(core.pay)} card minimum due Jan 8 · ${d(m.first)} non-rent expenses through Jan 14</td><td>${d(m.jan1)}</td></tr>
 <tr><td>Jan 15</td><td>${d(m.other)} remaining January expenses</td><td>${d(m.jan15)} before next statement</td></tr>
 <tr><td>Jan 29</td><td>Reserve ${money(b.rent)} for Feb 1 rent</td><td>${d(m.jan29)} from this check after rent</td></tr>
 </tbody></table></div>
 <p>Next statement estimate · ${money(p.nextReserve)}. If due before Jan 29, paying it from the projected Jan 15 cash leaves ${d(m.free)}. ${m.free<m.buffer?'That is '+d(m.buffer-m.free)+' below the checking buffer.':''} Update when the statement arrives.</p>
 <details><summary>Edit paycheck plan</summary><form id="bridgePlan">${[['weekly','December weekly cap'],['extraBills','Other unpaid December bills'],['nextReserve','Next statement estimate']].map(([k,label])=>`<label>${label} ($)<input required name="${k}" type="number" min="0" step=".01" value="${Number(p[k])}"></label>`).join('')}<button>Save</button></form></details>
 <small>Dec 2026 – Jan 2027 forecast. No automatic transfers. Checking balances are combined for planning. Update the second account manually in Account setup.</small></section>`
}
