let receiptDraft;
const receiptNormalize=v=>String(v).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const receiptAliases={chkn:'chicken breast',brst:'chicken breast',brccoli:'broccoli',brcl:'broccoli',yogurt:'Greek yogurt',eggs:'eggs',bananas:'banana',ban:'banana',cheddar:'cheese',tomato:'tomatoes',carrot:'carrots',peppers:'bell peppers',penne:'pasta',spaghetti:'pasta','ground beef':'lean ground beef',banan:'banana',apples:'apple',onions:'onion',potato:'potatoes',avo:'avocado'};
function receiptGuess(label){
 const norm=receiptNormalize(label),known=kitchen().aliases['item '+norm];
 if(known&&foodNames.includes(known))return known;
 if(/\b(pork|bacon|ham|lard|swine)\b/.test(norm))return '';
 return [...foodNames,...Object.keys(receiptAliases)].sort((a,b)=>b.length-a.length).map(n=>[n,receiptNormalize(n)]).find(([,x])=>(' '+norm+' ').includes(' '+x+' '))?.[0]||''
}
function receiptAmount(label,n){
 label=label.replace(/(\d\s*)0z\b/ig,'$1oz');
 const m=/(\d+(?:\.\d+)?)\s*(fl\.?\s*oz|oz|lb[s]?|g|kg|ml|gal|l|ct|ea|count|slices?)\b/i.exec(label);
 if(!m||!portions[n])return '';
 const q=+m[1],unit=m[2].toLowerCase().replace(/[. ]/g,''),target=portions[n][1];
 const conv={g:{g:1,kg:1000,oz:28.3495,lb:453.592,lbs:453.592},ml:{floz:29.5735,ml:1,l:1000,gal:3785.41},each:{ct:1,count:1,ea:1},slice:{slice:1,slices:1,ct:1}};
 const factor=conv[target]?.[unit],multiple=+(/^\s*(\d+)\s*x\s/i.exec(label)?.[1]||1);
 return factor?roundFood(q*factor*multiple):''
}
function parseSlip(text){
 const rows=[];let total='',date='';
 for(let line of text.split(/\r?\n/)){
  line=line.trim();const match=line.match(/(?:^|\D)(\d{1,2})[/-](\d{1,2})[/-](\d{4}|\d{2})\b/);
  if(match&&!date){const str=[match[3].padStart(4,'20'),match[1].padStart(2,'0'),match[2].padStart(2,'0')].join('-');if(validDate(str))date=str}
  const m=line.match(/^(.+?)\s+\$?(\d{1,5}[.,]\d{2})\s*[A-Z]*$/i);
  if(!m)continue;const label=m[1].trim(),value=+m[2].replace(',','.');
  if(/^(?:grand )?(?:total(?: due)?|balance due|amount due|total sale)\s*[:$]*$/i.test(label)){total=value;continue}
  if(/(?:sub\s*total|tax|total|visa|credit|debit|change|cash|savings?|discount|coupon|payment|mastercard|tender|auth|card|balance|reward|^[-#]|club price|@\s*\$)/i.test(label)||!/[a-z]/i.test(label))continue;
  const guess=receiptGuess(label),name=receiptAliases[guess]||guess;
  rows.push({label,cost:value,name,qty:receiptAmount(label,name)})
 }
 return {rows,total,date}
}
function receiptFileStore(key,file){
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open('harmonyReceipts',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('originals');
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
   const db=open.result,tx=db.transaction('originals',file?'readwrite':'readonly'),obj=tx.objectStore('originals');
   const op=file?obj.put(file,key):obj.get(key);
   tx.oncomplete=()=>{db.close();resolve(op.result)};tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
async function getSlip(i){
 try{
 const r=kitchen().receipts[i],file=await receiptFileStore(r.hash);if(!file)throw Error();
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=r.filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }catch{toast('Original unavailable in this browser.')}
}
async function readPhoto(file){
 if(!window.Tesseract)await new Promise((res,rej)=>{const script=document.createElement('script');script.src='ocr/tesseract.min.js';script.onload=res;script.onerror=rej;document.head.append(script)});
 const url=n=>new URL('ocr/'+n,location.href).href;
 let worker,timer,failed;
 const stop=new Promise((_,rej)=>{failed=rej;timer=setTimeout(()=>rej(Error()),65000)});
 try{
 worker=await Promise.race([stop,Tesseract.createWorker('eng',1,{workerPath:url('worker.min.js'),corePath:url('tesseract-core-lstm.js'),langPath:url('').replace(/\/$/,''),gzip:false,workerBlobURL:false,cacheMethod:'none',errorHandler:failed})]);
 const a=await Promise.race([stop,worker.recognize(new Uint8Array(await file.arrayBuffer()))]);return a.data.text
 }finally{clearTimeout(timer);worker?.terminate()}
}
function receiptPanel(){
 const k=kitchen();
 return `<p>Read a Safeway receipt here, check each amount, then confirm once to update stock and spending. Originals stay in this browser, outside JSON backups.</p>
 <label>Photo, text PDF or text file · up to 15 MB<input id="slipFile" type="file" accept="image/*,.pdf,.txt"></label>
 <p role="status" id="slipStatus"></p>
 <details id="slipPaste"><summary>Paste or correct receipt text</summary><textarea id="slipRaw" rows="6" placeholder="Eggs 18 ct   3.29&#10;Rice 32 oz   2.99&#10;Total   6.28"></textarea></details>
 <div class="row"><button class="primary" id="scanSlip">Review items</button><button onclick="manualSlip()">Enter by hand</button></div>
 <div id="slipRows"></div><h3 class="k-label">Purchase history</h3>
 ${k.receipts.length?k.receipts.map((r,i)=>`<details><summary>${esc(r.date)} · Safeway · ${money(r.total)} · ${esc(r.account)}</summary>
 <p>${r.items.length} tracked lines · ${esc(r.link||'Recorded')} ${r.original?`<button onclick="getSlip(${i})">Save original</button>`:''}</p>
 ${r.items.map(a=>`<div class="k-item"><b>${esc(a.label)}</b><span>${a.name?esc(a.name)+' · '+qtyText(a.qty,a.name):'Stock skipped'}</span><b>${money(a.cost)}</b></div>`).join('')}</details>`).join(''):'<p>No confirmed receipts yet.</p>'}`
}
function manualSlip(){receiptDraft=null;$('slipRaw').value='';$('slipFile').value='';reviewSlip({rows:[]})}
function bindReceipts(){
 if(!$('slipFile'))return;
 const preview=$('slipRaw'),notice=$('slipStatus'),scan=$('scanSlip');
 receiptDraft=null;
 scan.onclick=()=>reviewSlip(parseSlip(preview.value));
 $('slipFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 receiptDraft=null;preview.value='';$('slipRows').innerHTML='';
 if(file.size>15*1024*1024){notice.textContent='Choose a smaller file.';return}
 scan.disabled=true;notice.textContent='Reading locally…';
 try{
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('');
  if(kitchen().receipts.some(r=>r.hash===hash)){notice.textContent='This file has already been recorded.';return}
  if(!preview.isConnected)return;
  receiptDraft={file,hash};
  const raw=/\.pdf$/i.test(file.name)?(await $('finance').contentWindow.extractStatement(file)).join('\n'):/\.txt$/i.test(file.name)?await file.text():await readPhoto(file);
  if(!preview.isConnected||receiptDraft?.hash!==hash)return;
  if(!raw.trim())throw Error();
  preview.value=raw;notice.textContent='Check every line against the receipt. Add any missing items.';reviewSlip(parseSlip(raw))
 }catch{notice.textContent='Couldn’t read this file. Paste the receipt text below or add lines manually.';if(preview.isConnected){$('slipPaste').open=true;reviewSlip({rows:[]})}}
 finally{scan.disabled=false}
 }
}
function addSlipRow(a={}){
 const row=document.createElement('div');row.className='k-receipt-row';
 row.innerHTML=`<label>Receipt line<input name="label" required maxlength="110" value="${esc(a.label||'')}"></label>
 <label>Pantry match<select name="item" required>${foodSelect([['','Choose or skip'],['skip','Skip stock'],...foodNames.map(n=>[n,n])],a.name||'')}</select></label>
 <label><span>Quantity</span><input name="qty" type="number" min=".01" step=".01" required value="${a.qty||''}"></label>
 <label>Line cost ($)<input name="cost" type="number" min="0" step=".01" required value="${a.cost??''}"></label>
 <button type="button" aria-label="Remove line" onclick="this.parentNode.remove();slipDiff()">×</button>`;
 const q=x=>row.querySelector('[name='+x+']'),unit=()=>{const n=q('item').value;q('qty').disabled=n==='skip';row.querySelector('span').textContent=portions[n]?'Total '+portions[n][1]:'Quantity'};
 q('item').onchange=()=>{unit();q('qty').value=receiptAmount(q('label').value,q('item').value)};unit();
 $('itemsOnSlip').append(row)
}
function slipDiff(){
 const sum=Array.from(document.querySelectorAll('#itemsOnSlip [name=cost]')).reduce((t,n)=>t+(+n.value||0),0);
 $('slipSum').textContent='Line sum '+money(sum)+' · difference from total '+money($('slipTotal').value-sum)+' (tax, discounts or omitted lines)'
}
function reviewSlip(a){
 $('slipRows').innerHTML=`<form id="checkSlip"><h3>Verify your purchase</h3>
 <div class="k-cols"><label>Purchase date<input type="date" name="date" required value="${a.date||day()}"></label><label>Paid with<select name="account"><option>Credit card</option><option>Checking</option><option>Pantry only</option></select></label></div>
 <p>Enter the total weight or count purchased for each item. Confirm guessed matches and choose Skip stock for anything else. The full receipt total counts as groceries unless you choose Pantry only.</p>
 <div id="itemsOnSlip"></div><button type="button" onclick="addSlipRow()">Add line</button>
 <label>Receipt total after discounts & tax ($)<input id="slipTotal" name="total" required type="number" min=".01" step=".01" value="${a.total||''}"></label><small id="slipSum"></small>
 <label class="k-check"><input required type="checkbox"> I verified the date, account, item quantities and total.</label>
 <button class="primary">Confirm purchase</button><p role="alert" id="slipError"></p></form>`;
 if(!a.rows.length)addSlipRow();else a.rows.forEach(addSlipRow);
 $('checkSlip').oninput=slipDiff;slipDiff();
 $('checkSlip').onsubmit=async e=>{
  e.preventDefault();const f=e.target,x=Object.fromEntries(new FormData(f));
  const items=Array.from(f.querySelectorAll('.k-receipt-row')).map(row=>{
   const get=name=>row.querySelector('[name='+name+']').value,n=get('item');
   return {label:get('label'),name:n==='skip'?'':n,qty:n==='skip'?0:+get('qty'),cost:+get('cost')}
  });
  if(!items.length)return $('slipError').textContent='Add at least one line.';
  const r={id:id(),date:x.date,total:+x.total,account:x.account,items,hash:receiptDraft?.hash,filename:receiptDraft?.file?.name};
  if(kitchen().receipts.some(a=>a.hash&&a.hash===r.hash||a.date===r.date&&a.total===r.total))return $('slipError').textContent='This file or a receipt with that date and total already exists. Review purchase history.';
  const btn=f.querySelector('.primary');btn.disabled=true;
  try{
   if(receiptDraft?.file){try{await receiptFileStore(r.hash,receiptDraft.file);r.original=true}catch{if(!confirm('Could not retain the original. Save reviewed details only?'))return}}
   if(!f.isConnected)return;
   commitSlip(r)
  }catch(err){$('slipError').textContent=err.message}
  finally{btn.disabled=false}
 }
}
function matchSlip(r,tx){
 return tx.find(t=>t.account===r.account&&t.type==='Expense'&&!t.receiptId&&Math.round(Math.abs(t.delta)*100)===Math.round(r.total*100)&&/safeway/i.test(t.desc)&&Math.abs(Date.parse(t.date)-Date.parse(r.date))<=259200000)
}
function commitSlip(r){
 if(kitchen().receipts.some(a=>a.hash&&a.hash===r.hash||a.date===r.date&&a.total===r.total))throw Error('Receipt already saved.');
 const old=localStorage.getItem(key),fk='lifeosFinance3',oldFinance=localStorage.getItem(fk),finance=JSON.parse(oldFinance);
 if(!finance?.tx)throw Error('Open the weekly budget before adding receipts.');
 if(read(key,{}).lastFoodSave!==s.lastFoodSave)throw Error('The menu changed in another tab. Reload before confirming.');
 const existing=matchSlip(r,finance.tx);
 if(existing&&!confirm('Link this receipt to '+existing.desc+' · '+existing.date+' · '+money(r.total)+'? It will count once.'))return;
 r.link=r.account==='Pantry only'?'Excluded from budget':existing?'Linked to ledger':'Logged as groceries';
 if(existing){existing.receiptId=r.id;existing.category='Groceries'}
 else if(r.account!=='Pantry only'){
 finance.tx.push({receiptId:r.id,desc:'Safeway',date:r.date,account:r.account,type:'Expense',category:'Groceries',delta:(r.account==='Checking'?-1:1)*r.total});
 const planned=finance.weeks?.[monday(r.date)]?.items;
 const idx=planned?.findIndex(p=>p.k==='food'&&p.cents===Math.round(r.total*100)&&p.account===r.account);
 if(idx>=0&&confirm('Replace the matching grocery plan for '+money(r.total)+'?'))planned.splice(idx,1)
 }
 const k=kitchen();
 for(const a of r.items){
 if(!a.name)continue;
 const stock=k.stock[a.name]||={qty:0,place:department(a.name)==='Pantry'?'Pantry':'Fridge'};
 if(!stock.qty){delete stock.expires;stock.open=false}
 stock.qty=roundFood(stock.qty+a.qty);stock.date=r.date;
 k.aliases['item '+receiptNormalize(a.label)]=a.name;
 if(a.cost>0&&(!foodQuote(a.name)||foodQuote(a.name).date<=r.date)){
 const units=Number(/^\s*(\d+)\s*x\s/i.exec(a.label)?.[1]||1);
 setQuote(a.name,{name:a.label,size:a.qty/units,price:a.cost/units,source:'Safeway receipt · observed lot',date:r.date})
 }
 }
 k.receipts.unshift(r);s.lastFoodSave=Date.now();
 try{localStorage.setItem(key,JSON.stringify(s));localStorage.setItem(fk,JSON.stringify(finance))}
 catch{if(old)localStorage.setItem(key,old);s=JSON.parse(old);throw Error('Storage is full. Export a backup before retrying.')}
 try{$('finance').contentWindow.refreshLedger(monday(r.date))}catch{}
 foodSave('Purchase saved · '+r.link)
}
