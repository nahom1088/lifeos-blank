var reviewMonth;
const reviewLimits={rent:'Rent',car:'Car payment',insurance:'Car insurance',maintenance:'Car maintenance / registration',utilities:'Utilities / water / trash',internet:'Internet / phone',medical:'Out-of-pocket medical',renters:'Renters insurance',food:'Groceries',gas:'Gas',dining:'Dining out',household:'Household / personal',fun:'Fitness / hobbies / social',misc:'Miscellaneous buffer'};
function reviewShift(m,n){const d=dateAt(m+'-01');d.setMonth(d.getMonth()+n);return localDate(d).slice(0,7)}
const reviewLabel=m=>dateAt(m+'-01').toLocaleDateString('en-US',{month:'long',year:'numeric'});
function reviewData(f,m){
 const rows=f.tx.filter(t=>t.date.startsWith(m)),b=f.budget||{},buys=rows.filter(t=>['Expense','Refund'].includes(t.type));
 const sum=(a,fn=t=>Math.abs(t.delta))=>a.reduce((s,t)=>s+Math.round(fn(t)*100),0)/100;
 const signed=t=>Math.abs(t.delta)*(t.type==='Refund'?-1:1),cats={},weeks={},vendors={},gross=sum(rows.filter(t=>t.type==='Expense')),refunds=sum(rows.filter(t=>t.type==='Refund')),income=sum(rows.filter(t=>t.type==='Income')),spent=sum(buys,signed);
 const keyFor=t=>Object.keys(reviewLimits).find(k=>[k,reviewLimits[k].toLowerCase()].includes(String(t.category).toLowerCase()))||'misc';
 let fixed=0;
 for(const t of buys){
 const k=keyFor(t),w=monday(t.date),v=receiptNormalize(t.desc).replace(/\b\d+\b/g,'').trim()||'other';
 if(Object.keys(reviewLimits).indexOf(k)<8)fixed+=signed(t);
 for(const [obj,key] of [[cats,k],[weeks,w],[vendors,'v '+v]])obj[key]=roundFood((obj[key]||0)+signed(t))
 }
 const planned=roundFood(Object.keys(reviewLimits).reduce((a,k)=>a+(+b[k]||0),0)),checks=[];
 const anchor=f.payCycle?.anchor;
 if(anchor){
 const until=reviewShift(m,1)+'-01',n=Math.ceil((Date.parse(m+'-01')-Date.parse(anchor))/1209600000);
 for(let d=shift(anchor,14*n);d<until;d=shift(d,14))checks.push(d)
 }
 const fees=buys.filter(t=>t.type==='Expense'&&/\b(fee|fees|interest charge|finance charge|overdraft)\b/i.test(t.desc));
 const unknown=buys.filter(t=>!t.category||t.category==='Uncategorized').length;
 const payments=rows.filter(t=>t.type==='Card payment'),checking=sum(rows.filter(t=>t.account==='Checking'),t=>t.delta);
 const net=roundFood(income-spent);
 return {rows,buys,cats,weeks,vendors,gross,refunds,spent,income,net,planned,checks,expected:checks.length*(b.pay||0),fees,unknown,fixed,checking,cardIn:sum(payments.filter(t=>t.account==='Credit card')),cardOut:sum(payments.filter(t=>t.account==='Checking')),transfers:rows.filter(t=>t.type==='Transfer').length}
}
function moveReview(n){reviewMonth=reviewShift(reviewMonth,n);render()}
function monthReview(){
 const f=read('lifeosFinance3',{tx:[],budget:{}}),b=f.budget||{},m=reviewMonth||day().slice(0,7),r=reviewData(f,m),prior=reviewData(f,reviewShift(m,-1));
 const k=kitchen(),here=x=>x.date.startsWith(m),receipts=k.receipts.filter(here),logs=k.logs.filter(here),waste=k.waste.filter(here),priced=logs.filter(a=>a.i!=null&&!a.missing),protein=mealTotal(priced).protein,cost=priced.reduce((t,a)=>t+a.cost,0);
 const previous=Array.from({length:6},(_,i)=>{const key=reviewShift(m,i-5);return {key,...reviewData(f,key)}});
 const last3=previous.slice(-3).filter(x=>x.rows.length),all=previous.filter(x=>x.rows.length);
 const avg=a=>a.length?money(a.reduce((s,r)=>s+r.spent,0)/a.length):'—';
 const card=cardPosition(f,s),sub=Object.keys(r.vendors).filter(v=>r.vendors[v]>0&&prior.vendors[v]&&Math.abs(prior.vendors[v]-r.vendors[v])<=Math.max(1,.1*r.vendors[v]));
 const large=[...r.buys].filter(t=>t.type==='Expense').sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)).slice(0,4);
 const diff=r.spent-prior.spent,accounts=['Checking','Credit card'].map(account=>{
 const dates=r.rows.filter(t=>t.account===account&&t.batch).map(t=>t.date).sort();
 return {account,dates}
 });
 const red=Object.keys(reviewLimits).filter(n=>(r.cats[n]||0)>(b[n]||0)).sort((a,c)=>r.cats[c]-b[c]-(r.cats[a]-b[a]))[0];
 const actions=[accounts.some(a=>!a.dates.length)?'Import activity for '+accounts.filter(a=>!a.dates.length).map(a=>a.account.toLowerCase()).join(' and ')+'.':'Check that both activity exports cover the entire month.',r.unknown?'Review '+r.unknown+' uncategorized entries in the ledger. They count toward miscellaneous.':'',red?reviewLimits[red]+' is '+money(r.cats[red]-b[red])+' over the monthly target. Review these charges before setting next week’s limits.':'',r.fees.length?'Check the '+r.fees.length+' possible fees or interest charges below.':'',r.rows.length&&r.net<0?'Recorded costs exceed income by '+money(-r.net)+'. Check for missing deposits and unusually large bills.':''].filter(Boolean);
 const head=`<section class="card kitchen"><div class="k-head"><div><small>MONTH IN REVIEW</small><h2>${reviewLabel(m)}</h2></div><div class="row"><button onclick="moveReview(-1)" aria-label="Previous month">←</button><input type="month" aria-label="Review month" value="${m}" onchange="if(this.value){reviewMonth=this.value;render()}"><button onclick="moveReview(1)" aria-label="Next month">→</button></div></div>
 <div class="k-summary">${[['Recorded income',r.income],['Net spending',r.spent],[r.net<0?'Shortfall':'Income left',Math.abs(r.net)]].map(([n,v])=>`<div><small>${n}</small><strong>${r.rows.length?money(v):'—'}</strong></div>`).join('')}</div>
 <p>${r.rows.length?money(r.gross)+' in purchases less '+money(r.refunds)+' in refunds. '+(prior.rows.length?diff===0?'Net spending matches last month.':money(Math.abs(diff))+(diff>0?' more':' less')+' net spending than last month.':'No previous month to compare.'):'Add statements to see actual income and costs. Your plan is shown separately.'}</p>
 <div class="k-cols">${accounts.map(a=>`<div><b>${a.account}</b><small>${a.dates.length?a.dates.length+' imported rows · '+shortDay(a.dates[0])+' – '+shortDay(a.dates.at(-1)):'No imported activity'}</small></div>`).join('')}</div>
 <p>${r.rows.length} ledger entries · ${r.unknown} uncategorized · ${r.transfers} transfers excluded. Activity dates cannot confirm full statement coverage.</p>
 <div class="row"><button class="primary" onclick="go('Finance & transactions');$('finance').contentDocument.getElementById('showImports')?.click()">Import statements</button><button onclick="go('Finance & transactions')">Weekly budget</button><button onclick="foodOpen('Receipts')">Receipts</button></div></section>`;
 const bar=(n,amount,budget,detail)=>`<div class="k-band"><div class="k-head"><b>${esc(n)}</b><span>${money(amount)} <small>${esc(detail||'')}</small></span></div><progress max="${Math.max(1,budget,amount)}" value="${Math.max(0,amount)}"></progress></div>`;
 const note=s.monthNotes?.[m]||'';
 return head+`<div class="k-split"><section class="card kitchen"><h2>Where it went</h2>
 <p>${r.rows.length?money(r.fixed)+' fixed · '+money(r.spent-r.fixed)+' flexible':'No recorded spending'} · ${money(r.planned)} monthly plan</p>
 ${Object.entries(reviewLimits).filter(([n])=>b[n]||r.cats[n]).map(([n,title])=>`<details><summary>${bar(title,r.cats[n]||0,b[n]||0,' / '+money(b[n]||0)+((r.cats[n]||0)>b[n]?' · over':''))}</summary>${r.buys.filter(t=>{const name=Object.keys(reviewLimits).find(k=>[k,reviewLimits[k].toLowerCase()].includes(String(t.category).toLowerCase()))||'misc';return name===n}).map(t=>`<p>${shortDay(t.date)} · ${esc(t.desc)} · ${t.type==='Refund'?'−':''}${money(Math.abs(t.delta))}</p>`).join('')||'<small>No activity</small>'}</details>`).join('')}
 <h3 class="k-label">Weekly spending in this month</h3>${Object.entries(r.weeks).sort().map(([w,amount])=>bar('Week of '+shortDay(w),amount,Math.max(...Object.values(r.weeks)))).join('')||'<p>No purchases recorded.</p>'}</section>
 <div><section class="card kitchen"><small>CHECKLIST</small><h2>Before next month</h2>${actions.map(a=>`<p>${esc(a)}</p>`).join('')}
 <label>Notes for ${reviewLabel(reviewShift(m,1))}<textarea rows="3" oninput="(s.monthNotes||={})['${m}']=this.value;save()" maxlength="2500">${esc(note)}</textarea></label>
 <button onclick="rolloverReview('${m}')">Plan next week’s limits</button></section>
 <section class="card kitchen"><h2>Income & cash flow</h2>
 <p>${r.checks.length} scheduled paychecks · ${money(r.expected)} expected before bonuses</p><small>${r.checks.map(shortDay).join(' · ')}</small>
 <p>${r.rows.length?money(r.income)+' recorded income · '+money(r.checking)+' change in checking from ledger activity':'No recorded income or cash movement'}</p>
 <p>${r.income?Math.round(r.net/r.income*100)+'% of income left after purchases and refunds. ':''}Card payments and transfers don’t count as purchases. Income left is separate from actual savings deposits.</p>
 <p>Payments from checking · ${money(r.cardOut)}<br>Payments received on card · ${money(r.cardIn)}</p>
 <h3 class="k-label">Current balances</h3>
 <p>${money(card.current)} on the main card · ${esc(card.util||'Limit unavailable')} used<br>${money(s.promo)} on the 0% card · ${money(s.pay)} monthly plan<br>${money(f.hysa)} in the HYSA · payoff target ${esc(s.deadline)}</p><small>Based on the latest saved balances and ledger, separate from the selected month.</small></section></div></div>
 <div class="k-split"><section class="card kitchen"><h2>Six months of activity</h2>
 ${previous.map(d=>d.rows.length?bar(reviewLabel(d.key),d.spent,Math.max(...previous.map(x=>x.spent)),' spent · '+money(d.income)+' in'):`<p>${reviewLabel(d.key)} · No activity</p>`).join('')}
 <p>Average net spending · ${avg(last3)} over ${last3.length}/3 months · ${avg(all)} over ${all.length}/6 months. Missing months are omitted.</p></section>
 <section class="card kitchen"><h2>Charges to check</h2><p>Largest purchases</p>
 ${large.map(t=>`<div class="k-head"><span>${esc(t.desc)}</span><b>${money(Math.abs(t.delta))}</b></div>`).join('')||'<small>No activity</small>'}
 <p>Possible repeats · ${sub.map(v=>esc(v.slice(2))+' '+money(r.vendors[v])).join(' · ')||'None spotted'}</p><small>Similar merchant totals last month. Verify subscriptions manually.</small>
 <p>Possible fees or interest · ${r.fees.map(t=>esc(t.desc)+' '+money(Math.abs(t.delta))).join(' · ')||'None spotted'}</p></section></div>
 <section class="card kitchen"><h2>Grocery review</h2><p>${receipts.length} receipts · ${money(receipts.reduce((a,r)=>a+r.total,0))} receipt total · ${receipts.filter(a=>f.tx.some(t=>t.receiptId===a.id)).length} linked to the ledger. Only ledger totals count as spending.</p>
 <p>${logs.length} food entries · ${priced.length} with complete price estimates. ${priced.length?money(cost/priced.length)+' per priced meal'+(protein?' · '+money(cost/protein)+' per gram of protein':''):'Import more unit prices for cost per meal.'}</p>
 <p>${waste.length} items discarded · ${money(waste.reduce((a,r)=>a+(r.value||0),0))} known value · ${waste.filter(a=>a.value==null).length} without prices</p><button onclick="foodOpen('Pantry')">Review pantry</button></section>`
}
function rolloverReview(m){
 const f=read('lifeosFinance3',{}),start=shift(weekStart(),7),r=reviewData(f,m);
 const fields=Object.keys(reviewLimits).slice(8);
 const el=popupFood('Plan the week of '+shortDay(start),`<p>Review spending from ${reviewLabel(m)} and adjust next week only. Carry over unused amounts manually after checking both statements.</p>
 <form>${fields.map(k=>`<label>${reviewLimits[k]} · ${money(r.cats[k]||0)} of ${money(f.budget[k]||0)} this month<input type="number" step=".01" min="0" name="${k}" value="${(f.weeks?.[start]?.limits?.[k]??Math.round((f.budget[k]||0)*1200/52))/100}" required></label>`).join('')}<button class="primary">Save next week</button></form>`);
 el.querySelector('form').onsubmit=e=>{e.preventDefault();const data=read('lifeosFinance3',{});data.weeks||={};const week=data.weeks[start]||={items:[]};week.limits=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,Math.round(v*100)]));
 try{localStorage.setItem('lifeosFinance3',JSON.stringify(data));$('finance').contentWindow.refreshLedger(start);el.close();toast('Weekly limits updated')}catch{alert('Check storage and the weekly budget before continuing.')}}
}
function pickTheme(){
 const el=popupFood('Choose your atmosphere',`<p>Pick a palette to keep, or let it change each day.</p><div class="k-palettes">${atmospheres.map((a,i)=>`<button data-palette="${i}" style="background:${a[1]};color:${a[4]};border-color:${a[7]}"><span style="background:${a[6]}"></span>${a[0]}${String(s.theme)===String(i)?' ✓':''}</button>`).join('')}<button data-palette="daily">Daily rotation ${s.theme==='daily'?'✓':''}</button></div>`);
 el.querySelectorAll('[data-palette]').forEach(b=>b.onclick=()=>{s.theme=b.dataset.palette;save();el.close();theme()})
}
