function shoppingPanel(w){
 const k=kitchen(),items=shopping(w),r=shopStats(items),budget=groceryPosition(w),limit=budget.remaining,covered=items.filter(i=>!i.needed);
 const line=a=>{
 const n=foodNames.indexOf(a.name),q=a.q,last=k.quotes[a.name]?.previous;
 return `<article class="k-item"><div><b>${esc(a.name)}</b><small>Need ${qtyText(a.need,a.name)} · ${a.old?'Pantry staple':qtyText(a.have,a.name)+' on hand'}</small>
 <details><summary>${a.uses.length} ${a.uses.length===1?'meal':'meals'}</summary>${a.uses.map(esc).join('<br>')}</details></div><div>
 ${a.needed?`<b>Buy ${qtyText(a.needed,a.name)}</b>`:'Covered'}
 ${q?`<small>${esc(q.name)} · ${money(q.price)} / ${qtyText(q.size,a.name)}<br>${esc(q.source)} · ${esc(q.date)}</small>
 <small>${a.packs} pack(s) · ${qtyText(Math.max(0,a.packs*q.size-a.needed),a.name)} extra ${last?' · '+(q.price/q.size>last?'Higher':'Same or lower')+' unit price':''}</small>`:'<small>No price on file</small>'}</div>
 <div><b>${a.price===null?q?.available===false?'Unavailable':'Check price':money(a.price)}</b>
 <div class="row"><button onclick="quoteFood(${n})">Price</button><button onclick="stockFood(${n})">Stock</button></div></div></article>`
 };
 return `<div class="k-summary"><div><small>Priced subtotal</small><strong>${money(r.total)}</strong></div><div><small>Budget left</small><strong>${money(limit)}</strong></div><div><small>Need prices</small><strong>${r.missing} / ${r.items.length}</strong></div></div>
 <p>${money(budget.spent)} spent of ${money(budget.limit)} this week. ${budget.planned?money(budget.planned)+' separately planned. ':''}${r.total>limit?'Known prices exceed the limit by '+money(r.total-limit)+'.':r.missing?'Total is incomplete. Check missing products before relying on the budget.':'Estimated difference from budget · '+money(limit-r.total)} Prices come from dated Safeway store 3132 quotes and your own updates. Verify your pickup store, coupons and availability before shopping.</p>
 <div class="row"><button class="primary" onclick="priceRequest()">Check Safeway prices</button><button onclick="optimiseMenu(activeWeek())">Find a budget menu</button><button onclick="exportShopping()">Download list</button><button onclick="foodOpen('Receipts')">Add receipt</button><button onclick="startPurchase()">Record purchases</button></div>
 <p>Portions are estimates. Pack totals include leftover quantities. Review products and serving sizes before checkout.</p>
 ${[...new Set(r.items.map(a=>a.dept))].map(t=>`<h3 class="k-label">${esc(t)}</h3>${r.items.filter(a=>a.dept===t).map(line).join('')}`).join('')}
 <details><summary>Covered by pantry (${covered.length})</summary>${covered.map(line).join('')}</details>`
}
function startPurchase(){
 const w=activeWeek(),list=shopStats(shopping(w)).items;
 if(!list.length)return toast('Your list is covered.');
 const el=popupFood('Which items did you buy?',`<p>Choose your Safeway purchases. You can correct weights and prices before saving.</p><form>${list.map((r,i)=>`<label class="k-check"><input name="buy" type="checkbox" value="${i}"> ${esc(r.name)} · ${qtyText(r.packs?r.q.size*r.packs:r.needed,r.name)} · ${r.price===null?'Enter price':money(r.price)}</label>`).join('')}<button class="primary">Review purchases</button></form>`);
 el.querySelector('form').onsubmit=e=>{e.preventDefault();const rows=new FormData(e.target).getAll('buy').map(i=>{
 const r=list[i];return {label:(r.packs>1?r.packs+' x ':'')+(r.q?.name||r.name),cost:r.price,name:r.name,qty:r.packs?roundFood(r.packs*r.q.size):r.needed}
 });if(!rows.length)return;el.close();foodOpen('Receipts');reviewSlip({rows});$('slipRows').scrollIntoView()}
}
function exportShopping(){
 const w=activeWeek(),items=shopping(w);
 const str=['Shopping · '+w,...items.filter(a=>a.needed).map(a=>[a.dept,a.name,qtyText(a.needed,a.name),a.price==null?'Price unknown':a.packs+' × '+a.q.name+' '+money(a.price),a.uses.join(' / ')].join(' — '))].join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([str],{type:'text/plain'}));a.download='Safeway-'+w+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
function setQuote(n,q){
 const old=foodQuote(n);
 if(!foodNames.includes(n)||!Number.isFinite(q.size)||q.size<=0||!Number.isFinite(q.price)||q.price<=0)return false;
 const history=old?[{date:old.date,price:old.price,size:old.size,source:old.source},...(old.history||[])].slice(0,12):[];
 kitchen().quotes[n]={...q,history,previous:old?old.price/old.size:null};return true
}
function quoteFood(idx){
 const n=foodNames[idx],q=foodQuote(n);
 const el=popupFood('Package price · '+n,`${q?.history?.length?'<details><summary>Recent prices</summary>'+q.history.map(h=>'<p>'+esc(h.date)+' · '+money(h.price)+' per '+qtyText(h.size,n)+' · '+esc(h.source)+'</p>').join('')+'</details>':''}<form><label>Product<input name="product" value="${esc(q?.name||n)}" required></label>
 <label>Amount per package (${portions[n][1]})<input type="number" step=".01" min=".01" required name="size" value="${q?.size||''}"></label>
 <label>Package price after deals ($)<input type="number" name="price" step=".01" min=".01" required value="${q?.price||''}"></label><label class="k-check"><input type="checkbox" name="unavailable" ${q?.available===false?'checked':''}> Unavailable</label>
 <button class="primary">Save price</button></form>`);
 el.querySelector('form').onsubmit=e=>{e.preventDefault();const a=Object.fromEntries(new FormData(e.target));setQuote(n,{name:a.product,size:+a.size,price:+a.price,date:day(),source:'Manual',available:!a.unavailable});el.close();foodSave('Price updated')}
}
function priceRequest(){
 const items=shopping(activeWeek()).filter(a=>a.needed).sort((a,b)=>Number(!!a.q)-Number(!!b.q));
 if(!items.length)return toast('Pantry covers the list.');
 const batches=pickupBatches(items);
 const el=popupFood('Safeway pickup review',`<p>Choose a group and copy its request into a new ChatGPT conversation with Safeway. Paste the returned JSON below. Missing prices move to group 1 after each import. This site has no direct price feed.</p>
 <label>Group<select id="priceBatch">${foodSelect(batches.map((a,i)=>[i,(i+1)+' of '+batches.length+' · '+a[0].name]),0)}</select></label>
 <label>Request<select id="priceMode"><option>Check prices only</option><option>Prepare cart after review</option></select></label>
 <textarea rows="7" id="pricePrompt" readonly></textarea><div class="row"><button id="copyPrice">Copy request</button><a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Open ChatGPT</a></div>
 <form><label>Paste returned prices<textarea name="quotes" rows="4" required></textarea></label><button class="primary">Import prices</button><small id="quoteResult"></small></form>`);
 function update(){
 const batch=batches[+$('priceBatch').value],cart=$('priceMode').selectedIndex;
 $('pricePrompt').value='@Safeway '+(cart?'Review these products with me first. Only after I confirm, add approved items to my existing pickup cart once. Never check out, replace items or place an order.':'Price check only. Do not change my cart. Return a JSON array without markdown. Each record must contain ingredient (exact list name), product, size (number in the listed unit per package), price (number in dollars per package), store, available (boolean). Omit unknown prices.')+
 ' Use my preferred DriveUp & Go store. Verify the store and pickup availability. No delivery. Compare package totals, store brands, for U offers and usable price per unit. No pork, lard or pork gelatin. Milk only for recipes. Check labels and ask before substitutions. Remaining grocery budget across all groups '+money(groceryPosition(activeWeek()).remaining)+'.\n'+batch.map(a=>a.name+' | '+roundFood(a.needed)+' '+portions[a.name][1]+(cart&&a.q?' | '+a.packs+' × '+a.q.name:'')).join('\n')
 }
 $('priceBatch').onchange=update;$('priceMode').onchange=update;update();
 $('copyPrice').onclick=async()=>{try{await navigator.clipboard.writeText($('pricePrompt').value);$('copyPrice').textContent='Copied'}catch{$('pricePrompt').select()}};
 el.querySelector('form').onsubmit=e=>{e.preventDefault();try{
 const arr=JSON.parse(e.target.elements.quotes.value.replace(/```json|```/g,''));if(!Array.isArray(arr))throw Error();
 let count=0;for(const row of arr){if(row&&row.product&&setQuote(row.ingredient,{name:String(row.product),size:+row.size,price:+row.price,date:day(),source:'Safeway · '+String(row.store||'user quote'),available:row.available!==false}))count++}
 if(!count)throw Error();el.close();foodSave(count+' prices updated · '+(arr.length-count)+' skipped')
 }catch{$('quoteResult').textContent='Check the array and ingredient names, or edit individual prices.'}}
}
function pantryPanel(){
 const k=kitchen(),stock=Object.entries(k.stock).filter(([,v])=>v.qty>0).sort((a,b)=>(a[1].expires||'9999').localeCompare(b[1].expires||'9999'));
 return `<div class="k-head"><p>Confirm purchases once. Shopping subtracts what you have. Cooking or eating a planned meal uses that stock once. Items past their best-by date are excluded until you review them.</p>
 <div class="row"><button class="primary" onclick="stockFood()">Add food</button><button onclick="foodOpen('Receipts')">Scan receipt</button><button onclick="foodOpen('Shopping')">Shopping list</button></div></div>
 ${stock.length?stock.map(([n,a])=>`<div class="k-item"><div><b>${esc(n)}</b><small>${esc(a.place||'Pantry')} · ${a.open?'Open':'Unopened'} · ${esc(a.date||'')}</small></div><div><b>${qtyText(a.qty,n)}</b>
 <small>${a.expires?(a.expires<day()?'Past date':a.expires<=shift(day(),3)?'Use soon':'Best by')+' · '+esc(a.expires):'No date set'}</small></div><button onclick="stockFood(${foodNames.indexOf(n)})">Edit / discard</button></div>`).join(''):'<p>Your inventory is empty. Add a receipt or enter your first item.</p>'}
 <details><summary>Staples you always have</summary><p>Items on this list are covered until you add a tracked quantity.</p><label>Comma-separated ingredients<input id="staples" value="${esc(extra().pantry)}"></label><button onclick="extra().pantry=$('staples').value;foodSave('Staples updated')">Save staples</button></details>`
}
function stockFood(idx=0){
 const k=kitchen(),el=popupFood('Pantry inventory',`<form><label>Ingredient<select name="ingredient">${foodSelect(foodNames.map(n=>[n,n]),foodNames[idx])}</select></label>
 <div id="stockControls"></div><button class="primary">Save inventory</button></form>`);
 const f=el.querySelector('form'),field=f.elements.ingredient;
 function update(){
 const n=field.value,a=k.stock[n]||{};
 $('stockControls').innerHTML=`<label>Current stock (${portions[n][1]})<input type="number" min="0" step=".01" required name="qty" value="${Number(a.qty||0)}"></label>
 <label>Location<select name="place">${foodSelect(['Pantry','Freezer','Fridge','Seasonings','Snacks','Prepared'].map(n=>[n,n]),a.place)}</select></label>
 <label>Purchase date<input type="date" name="date" value="${esc(a.date||day())}"></label>
 <label>Best by<input type="date" name="expires" value="${esc(a.expires||'')}"></label>
 <label class="k-check"><input type="checkbox" name="open" ${a.open?'checked':''}> Opened</label><label>Discard from stock (${portions[n][1]})<input type="number" min="0" name="waste" step=".01" value="0"></label>`
 }
 field.onchange=update;update();
 f.onsubmit=e=>{e.preventDefault();const a=Object.fromEntries(new FormData(f)),n=field.value;
 if(+a.waste>+a.qty)return alert('Discarded quantity exceeds available stock.');
 if(+a.waste){const q=foodQuote(n);k.waste.push({n,date:day(),qty:+a.waste,value:q?q.price*a.waste/q.size:null})}
 k.stock[n]={place:a.place,qty:roundFood(a.qty-a.waste),open:!!a.open,date:a.date,expires:a.expires};
 el.close();foodSave('Stock and grocery list updated')}
}
