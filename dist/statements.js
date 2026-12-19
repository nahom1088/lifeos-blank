// All statement processing happens on this origin. No document or login is sent to a service.
const bankCategories=['Uncategorized',...Object.values(flex),...fixed];
const bankBrands=[
 [/\b(safeway|albertsons|trader joe s|fred meyer|whole foods|qfc|grocery outlet|winco|h mart|sprouts|costco wholesale)\b/,'food'],
 [/\b(shell|chevron|arco|texaco|exxon|mobil|76 station|costco gas|gasoline|fuel)\b/,'gas'],
 [/\b(chipotle|starbucks|doordash|uber eats|mcdonald s|mcdonalds|taco bell|domino s|restaurant|burger king|subway|wendy s|pizza|panera|dunkin|panda express|chick fil a|grubhub)\b/,'dining'],
 [/\b(netflix|spotify|cinemark|amc theatres|crunchyroll|steam games|xbox|planet fitness|la fitness|hulu)\b/,'fun'],
 [/\b(home depot|ikea|lowe s)\b/,'household'],
 [/\b(comcast|xfinity|t mobile|verizon wireless)\b/,'Internet / phone'],
 [/\b(puget sound energy|seattle city light)\b/,'Utilities / water / trash'],
 [/\b(geico|progressive auto)\b/,'Car insurance'],
 [/\b(rent payment|apartments rent)\b/,'Rent']
];
function bankNorm(v){return String(v).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function merchantKey(text){
 const clean=bankNorm(text).replace(/^(?:(?:checkcard|purchase|pos|debit card|recurring|debit|visa|sq|tst|\d+)\s+)+/,'');
 const hit=bankBrands.map(([re])=>clean.match(re)).find(Boolean);
 return hit?hit[0]:clean.replace(/\b\d{2,}\b/g,'').replace(/\s+/g,' ').trim().slice(0,70)
}

function refreshLedger(week){
 const f=JSON.parse(localStorage.getItem('lifeosFinance3'));
 if(!Array.isArray(f?.tx))return;
 s=f;if(week)selectedMonday=week;render();
}
if(typeof window!=='undefined')window.addEventListener('storage',event=>{if(event.key==='lifeosFinance3'&&event.newValue)refreshLedger()});
function bankClass(t,rules={}){
 const d=bankNorm(t.desc),k=merchantKey(t.desc),card=t.account==='Credit card',out=card?t.delta>0:t.delta<0;
 const payment=t.delta<0&&(/\b(credit card payment|card payment|payment to (?:crd|card|credit card|bank of america credit)|bank of america (?:credit card|card services)|bofa (?:credit card|card payment)|ba credit card|bank of america des online pmt)\b/.test(d)||(card&&/\b(payment|pymt|autopay|online pmt|autopay payment)\b/.test(d)));
 const transfer=/\b(transfer|xfer|zelle|wire transfer)\b/.test(d);
 const type=payment?'Card payment':transfer?'Transfer':out?'Expense':card||/\b(refund|return|reversal|purchase credit)\b/.test(d)?'Refund':'Income';
 const found=bankBrands.find(([re])=>re.test(d))?.[1],rule=rules['m:'+k];
 const category=bankCategories.includes(rule)?rule:flex[found]||found||'Uncategorized';
 return {type,category:['Expense','Refund'].includes(type)?category:'Uncategorized'};
}
function bankAmount(v){
 const x=String(v??'').trim().replace(/[$,\s]/g,'').replace(/^\((.+)\)$/,'-$1').replace(/^([\d.]+)-$/,'-$1');
 return /^[-+]?\d+(\.\d{1,2})?$/.test(x)?Number(x):NaN
}
function bankDate(raw,end){
 let text=String(raw).trim(),m=text.match(/^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}|\d{2}))?$/);
 if(m){
  let year=m[3]?Number(m[3].length===2?'20'+m[3]:m[3]):Number(end?.slice(0,4))-(+m[1]>Number(end?.slice(5,7))?1:0);
  text=year+'-'+m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0')
 }
 if(!/^\d{4}-\d\d-\d\d$/.test(text))return '';
 const dt=new Date(text+'T12:00:00Z');return !isNaN(dt)&&dt.toISOString().slice(0,10)===text?text:''
}
function bankCSV(rows,account,flip=false){
 const header=rows.findIndex(r=>r.some(v=>/\bdate\b/i.test(v))&&r.some(v=>/amount|debit|credit|withdrawal|deposit/i.test(v)));
 if(header<0)throw Error('No transaction headers. Use a transaction CSV with Date, Description and Amount.');
 const h=rows[header].map(bankNorm),find=(...keys)=>keys.map(k=>h.indexOf(k)).find(i=>i>=0)??-1;
 const date=find('posted date','posting date','post date','date','transaction date','trans date'),desc=find('description','payee','merchant','transaction description','name','memo'),amt=find('amount','transaction amount','amount usd'),debit=find('debit','withdrawals','withdrawal','debit amount'),credit=find('credit','deposits','deposit','credit amount');
 if(date<0||desc<0||(amt<0&&(debit<0||credit<0)))throw Error('Missing a date, description or amount column. Use the original BofA transaction export.');
 const tx=[];let missed=0;
 for(const r of rows.slice(header+1)){
  const d=bankDate(r[date]),name=r[desc]?.trim();
  if(/^(beginning|ending|opening|closing) balance/i.test(name||''))continue;
  let a=amt>=0?bankAmount(r[amt]):(Math.abs(bankAmount(r[credit]||0))-Math.abs(bankAmount(r[debit]||0)));
  if(!d||!name||!Number.isFinite(a)||!a){missed++;continue}
  // BofA CSV activity normally represents purchases as negative on both accounts.
  tx.push({account,date:d,desc:name,delta:a*(account==='Checking'?1:-1)*(flip?-1:1)})
 }
 return {tx,missed}
}
function closingDate(lines){
 const candidates=[];
 for(const l of lines.slice(0,100)){
  if(!/closing|statement date|through|\bto\b| - | – |opening|ending date/i.test(l))continue;
  for(const v of l.match(/\b\d{1,2}\/\d{1,2}\/(?:\d{4}|\d{2})\b/g)||[])if(bankDate(v))candidates.push(bankDate(v));
  for(const m of l.matchAll(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),?\s+(\d{4})/gi)){
   const n='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(m[1].toLowerCase())+1;
   candidates.push(bankDate(n+'/'+m[2]+'/'+m[3]))
  }
  if(candidates.length)return candidates.sort().at(-1)
 }
 return ''
}
function bankBalanceGap(f){
 if(!f.lines)return null;
 const card=f.account==='Credit card';
 function balance(label){
  for(const line of f.lines){
   if(!label.test(line.trim()))continue;
   const amount=line.match(/[-+]?\s*\$?\s*[\d,]+\.\d{2}(?:\s*CR)?|\(\$?[\d,]+\.\d{2}\)/i);
   if(amount){
    const v=bankAmount(amount[0].replace(/CR$/i,''));
    if(Number.isFinite(v))return Math.round((/CR$/i.test(amount[0])?-Math.abs(v):v)*100)
   }
  }
  return null
 }
 const opening=balance(card?/^previous balance\b/i:/^beginning balance\b/i);
 const closing=balance(card?/^new balance\b/i:/^ending balance\b/i);
 if(opening===null||closing===null)return null;
 return closing-opening-f.tx.reduce((a,t)=>a+Math.round(t.delta*100),0)
}
function bankCheckLabel(f){
 const gap=bankBalanceGap(f);
 if(gap===null)return f.pdf?' · Balance check unavailable':'';
 return gap?' · Review required. Activity differs from balance change by '+money(Math.abs(gap)/100):' · Net activity matches the balance change'
}
function bankPDF(lines,account,endOverride=''){
 const end=endOverride||closingDate(lines),tx=[];let missed=0,section='',needsDate=false;
 const card=account==='Credit card';
 for(const line of lines){
  const l=line.trim();
  if(/^(deposits and other|deposits and additions|credits and deposits)/i.test(l))section='deposit';
  if(/^(withdrawals|atm and debit|other subtractions|checks|service fees|electronic withdrawals)/i.test(l))section='debit';
  if(/^(payments and other credits|payments and credits|payments, credits|credits and payments)/i.test(l))section='credits';
  if(/^(purchases|cash advances|fees charged|interest charged|fees$)/i.test(l))section='charges';
  if(/^(daily (?:ledger|balance)|balance summary|total interest|interest charge calculation|important messages)/i.test(l))section='skip';
  const m=l.match(/^(\d{1,2}\/\d{1,2}(?:\/(?:\d{4}|\d{2}))?)\s+(?:(\d{1,2}\/\d{1,2}(?:\/(?:\d{4}|\d{2}))?)\s+)?(.+?)\s+([+-]?\s*\$?\s*[\d,]+\.\d{2}-?|\(\$?[\d,]+\.\d{2}\))\s*(CR)?$/i);
  if(section==='skip')continue;
  if(!m){if(/^\d\d?\/\d\d?(?:\/\d{2,4})?\s/.test(l)&&section)missed++;continue}
  const raw=card&&m[2]?m[2]:m[1],date=bankDate(raw,end);
  if(!end&&raw.split('/').length===2){needsDate=true;continue}
  const desc=m[3].replace(/\s+\d{4,}\s+\d{4}$/,'').trim();
  if(/^(?:beginning|ending|previous|opening) balance|^[\d\s,./$-]+$/i.test(desc))continue;
  let delta=bankAmount(m[4]);
  if(!date||!delta||!desc||(!section&&!card&&!/[-+]/.test(m[4]))){missed++;continue}
  if(m[5]||section==='credits'||section==='debit')delta=-Math.abs(delta);
  tx.push({date,desc,account,delta});
 }
 return {tx,missed,needsDate,end}
}
async function extractStatement(file){
 const pdf=await import('./pdf/reader.js');
 pdf.GlobalWorkerOptions.workerSrc='./pdf/worker.js';
 const task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true,disableFontFace:true,useWasm:false});
 try{
  const doc=await task.promise,lines=[];
  for(let n=1;n<=doc.numPages;n++){
   const page=await doc.getPage(n),content=await page.getTextContent(),bands=[];
   for(const it of content.items){
    if(!it.str?.trim())continue;
    const x=it.transform[4],y=it.transform[5];let band=bands.find(b=>Math.abs(b.y-y)<2.2);
    if(!band){band={y,items:[]};bands.push(band)}
    band.items.push({x,str:it.str.trim()})
   }
   for(const band of bands.sort((a,b)=>b.y-a.y))lines.push(band.items.sort((a,b)=>a.x-b.x).map(i=>i.str).join(' '));
   page.cleanup()
  }
  return lines
 }finally{await task.destroy()}
}
function bankKey(t){return JSON.stringify([t.account,t.date,bankNorm(t.desc),Math.round(t.delta*100)])}
function bankMatch(files,ledger,rules,start,weeks={},cardDate=''){
 const seen=new Map(),all=[],near=new Map();
 const amountKey=t=>[t.account,t.date,Math.round(t.delta*100)].join('|');
 function remember(t){const k=amountKey(t);if(!near.has(k))near.set(k,[]);near.get(k).push(t)}
 for(const t of ledger){const k=bankKey(t);seen.set(k,(seen.get(k)||0)+1);remember(t)}
 const reserved=new Set();
 for(const file of files){
  const counts=new Map(),added=[];
  for(const raw of file.tx){
   const t={...raw,...bankClass(raw,rules)},key=bankKey(t),count=(counts.get(key)||0)+1;counts.set(key,count);
   const dup=count<=(seen.get(key)||0),history=t.account==='Credit card'&&cardDate?t.date<=cardDate:t.date<start;
   const receipt=ledger.find(r=>r.receiptId&&!reserved.has(r)&&r.account===t.account&&Math.round(r.delta*100)===Math.round(t.delta*100)&&/safeway/i.test(t.desc)&&Math.abs(Date.parse(r.date)-Date.parse(t.date))<=3*86400000);
   if(receipt)reserved.add(receipt);
   const possible=!dup&&(!!receipt||near.has(amountKey(t)));
   const w=mondayOf(t.date),plan=weeks[w]?.items?.find(p=>!reserved.has(p)&&p.account===t.account&&p.cents===Math.round(Math.abs(t.delta)*100)&&p.date===t.date&&t.type==='Expense');
   if(plan&&!dup)reserved.add(plan);
   all.push({t,dup,possible,receipt,history,plan,w,include:!dup&&!possible});
   added.push(t)
  }
  for(const [k,n] of counts)seen.set(k,Math.max(n,seen.get(k)||0));
  added.forEach(remember)
 }
 return all
}
function bankOptions(options,value){
 return options.map(x=>'<option '+(x===value?'selected':'')+'>'+esc(x)+'</option>').join('')
}
function bankLearn(t){
 const k=merchantKey(t.desc);
 if(k.length>=3&&bankCategories.includes(t.category)){
  s.merchantRules||={};s.merchantRules['m:'+k]=t.category;
 }
}
function bankSummary(rows){
 const net=rows.reduce((n,t)=>n+(t.type==='Expense'?1:t.type==='Refund'?-1:0)*Math.abs(t.delta),0);
 const expenses=rows.filter(t=>t.type==='Expense'),fees=expenses.filter(t=>/\b(fee|interest charged|interest charge|finance charge)\b/i.test(t.desc));
 const groups=new Map(),months=new Map();
 for(const t of expenses){
  const k=merchantKey(t.desc);if(!months.has(k))months.set(k,new Set());months.get(k).add(t.date.slice(0,7));
  groups.set(t.category,(groups.get(t.category)||0)+Math.abs(t.delta))
 }
 for(const t of rows)if(t.type==='Refund')groups.set(t.category,(groups.get(t.category)||0)-Math.abs(t.delta));
 const recurring=[...months].filter(([k,v])=>k&&v.size>1).map(([k])=>k);
 return '<div class="bank-metrics"><div>Net spending<b>'+money(net)+'</b></div><div>Fees &amp; interest detected<b>'+money(fees.reduce((n,t)=>n+Math.abs(t.delta),0))+'</b></div><div>Payments &amp; transfers<b>'+rows.filter(t=>['Card payment','Transfer'].includes(t.type)).length+'</b></div></div>'+
 '<p>'+[...groups].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,v])=>esc(k)+' '+money(v)).join(' · ')+'</p>'+
 (recurring.length?'<p>Merchants in multiple months · '+esc(recurring.slice(0,8).join(', '))+'</p>':'')
}
function setupStatements(){
 const target=$('statementCenter'),files=[],preview=$('bankPreview'),notice=$('bankNotice');
 let matches=[],busy=false,baseline='';
 function clear(){files.length=0;matches=[];preview.innerHTML='';$('fileCards').innerHTML='';notice.textContent=''}
 function summary(){
  const valid=matches.filter(r=>r.include),unknown=valid.filter(r=>['Expense','Refund'].includes(r.t.type)&&r.t.category==='Uncategorized').length;
  $('bankNumbers').innerHTML=bankSummary(valid.map(r=>r.t))+'<p>'+valid.length+' selected · '+matches.filter(r=>r.dup).length+' exact duplicates skipped · '+matches.filter(r=>r.possible).length+' possible matches · '+unknown+' uncategorized</p>';
  $('commitBank').disabled=!valid.length||busy||files.some(f=>f.needsDate);
  $('commitBank').textContent='Add '+valid.length+' transactions';
 }
 function draw(){
  baseline=JSON.stringify(s.tx);
  $('fileCards').innerHTML=files.map((f,i)=>'<div class="bank-file"><div><b>'+esc(f.account)+' · '+esc(f.name)+'</b><small>'+f.tx.length+' transactions · '+f.missed+' unparsed rows'+bankCheckLabel(f)+(f.error?' · '+esc(f.error):'')+'</small></div>'+
   (f.pdf?'<label>Closing date<input data-end="'+i+'" type="date" value="'+esc(f.end||'')+'"></label>':'')+
   '<button data-flip="'+i+'">Reverse signs</button><button data-remove-file="'+i+'">Remove</button></div>').join('');
  matches=bankMatch(files,s.tx,s.merchantRules,s.start,s.weeks,s.activeCard?.asOf);
  const warnings=files.some(f=>f.needsDate)?'Enter the statement closing date to read transactions without a year.':files.some(f=>bankBalanceGap(f))?'A statement balance check differs. Verify amounts and missing rows before saving.':files.some(f=>!f.tx.length||f.missed)?'Some rows could not be read. Compare with the original or use a CSV.':'Review the dates, amounts and classifications before adding.';
  notice.textContent=files.length?warnings:'';
  if(!matches.length){preview.innerHTML='';return}
  preview.innerHTML='<div id="bankNumbers"></div><p>Checking purchases should be negative. Credit card purchases should be positive. Reverse signs if needed. Earlier activity updates spending history only. Verify pending plans and category guesses.</p>'+
  '<div class="bank-review"><table><thead><tr><th>Add</th><th>Date &amp; merchant</th><th>Change</th><th>Type</th><th>Category</th></tr></thead><tbody>'+
  matches.map(({t,include,dup,history,possible,receipt,plan},i)=>'<tr data-row="'+i+'"><td><input aria-label="Include row '+(i+1)+'" type="checkbox" data-choice="include" '+(include?'checked ':'')+(dup?'disabled':'')+'></td>'+
  '<td><small>'+esc(t.date)+' · '+esc(t.account)+'</small>'+esc(t.desc)+
  '<small>'+(dup?'Already counted':receipt?'Safeway receipt already logged · verify':possible?'Same date and amount · verify':history?'History only':t.date===s.start?'Opening day · verify balance':'')+'</small>'+
  (plan&&!dup?'<label><input type="checkbox" data-choice="match"> Replace plan · '+esc(plan.desc)+'</label>':'')+'</td><td>'+money(t.delta)+'</td>'+
  '<td><select aria-label="Type '+(i+1)+'" data-choice="type" '+(dup?'disabled':'')+'>'+bankOptions(types,t.type)+'</select></td>'+
  '<td><select aria-label="Category '+(i+1)+'" data-choice="category" '+(dup?'disabled':'')+'>'+bankOptions(bankCategories,t.category)+'</select></td></tr>').join('')+
  '</tbody></table></div><p>Category corrections are remembered for matching merchants on both cards. File changes rebuild the preview.</p><div class="row"><button class="primary" id="commitBank">Add transactions</button><button id="clearBank">Cancel</button></div>';
  summary();
  $('clearBank').onclick=clear;
  $('commitBank').onclick=()=>{
   if(busy)return;
   if(localStorage.getItem('lifeosFinance3')&&JSON.stringify(JSON.parse(localStorage.getItem('lifeosFinance3')).tx)!==baseline){notice.textContent='Your saved ledger changed in another tab. Reload and select the files again.';return}
   if(JSON.stringify(s.tx)!==baseline){draw();notice.textContent='Ledger changed. Check the refreshed matches.';return}
   const picked=matches.filter(r=>r.include&&!r.dup);if(!picked.length)return;
   const before=JSON.stringify(s),id=crypto.randomUUID(),removed=[];
   for(const r of picked){
    if(r.match&&r.plan&&r.t.type==='Expense'){
     const arr=s.weeks?.[r.w]?.items,i=arr?.indexOf(r.plan);
     if(i>=0){removed.push([r.w,r.plan]);arr.splice(i,1)}
    }
    if(r.learn&&['Expense','Refund'].includes(r.t.type))bankLearn(r.t);
    s.tx.push({...r.t,batch:id})
   }
   const dates=picked.map(r=>r.t.date).sort(),last=dates.at(-1);
   s.lastStatement={id,removed,from:dates[0],to:last,priorRules:JSON.parse(before).merchantRules||{}};
   try{localStorage.setItem('lifeosFinance3',JSON.stringify(s))}catch{s=JSON.parse(before);notice.textContent='Storage is full. Nothing was added. Export a backup first.';return}
   clear();selectedMonday=mondayOf(last);$('month').value=last.slice(0,7);render();
   try{parent.reviewMonth=last.slice(0,7)}catch{}
   notice.textContent='Added '+picked.length+' transactions. Showing the week of '+selectedMonday+'.';target.scrollIntoView()
  }
 }
 preview.onchange=e=>{
  const el=e.target,k=el.dataset.choice;if(!k)return;
  const row=matches[+el.closest('tr').dataset.row];
  if(k==='include'||k==='match')row[k]=el.checked;
  else if(k==='category'){
   const key=merchantKey(row.t.desc);
   matches.forEach((m,i)=>{if(!m.dup&&(m===row||(key.length>=3&&merchantKey(m.t.desc)===key&&['Expense','Refund'].includes(m.t.type)))){
    m.t.category=el.value;m.learn=true;preview.querySelector('[data-row="'+i+'"] [data-choice="category"]').value=el.value
   }});
  }else row.t.type=el.value;
  summary()
 };
 $('fileCards').onclick=e=>{
  if(busy)return;
  const a=e.target.dataset;
  if(a.removeFile!=null)files.splice(+a.removeFile,1);
  else if(a.flip!=null){const f=files[+a.flip];f.flip=!f.flip;f.tx.forEach(t=>t.delta*=-1)}
  else return;
  draw()
 };
 $('fileCards').onchange=e=>{
  const f=files[+e.target.dataset.end];if(!f||busy)return;
  Object.assign(f,bankPDF(f.lines,f.account,e.target.value));if(f.flip)f.tx.forEach(t=>t.delta*=-1);draw()
 };
 const queue=[];
 async function readFiles(incoming,account){
  if(busy){queue.push([incoming,account]);return}
  busy=true;notice.textContent='Reading locally…';if($('commitBank'))$('commitBank').disabled=true;
  for(const file of incoming){
   const f={name:file.name,account,tx:[],missed:0};
   try{
    if(file.size>20*1024*1024)throw Error('File exceeds 20 MB. Use a smaller export.');
    if(/\.pdf$/i.test(file.name)){
     f.lines=await extractStatement(file);f.pdf=true;
     if(!f.lines.length)throw Error('Scanned PDF. Use a transaction CSV instead.');
     Object.assign(f,bankPDF(f.lines,account));
    }else if(/\.csv$/i.test(file.name))Object.assign(f,bankCSV(parse((await file.text()).replace(/^\uFEFF/,'')),account));
    else throw Error('Choose PDF or CSV.');
    if(!f.tx.length&&!f.needsDate)f.error='No transactions recognized. Try a CSV export.'
   }catch(e){f.error=e.name==='PasswordException'?'Locked PDF. Use a CSV instead.':String(e.message).slice(0,150)}
   files.push(f)
  }
  busy=false;if(queue.length)return readFiles(...queue.shift());draw()
 }
 target.querySelectorAll('[data-bank]').forEach(zone=>{
  const input=zone.querySelector('input');
  input.onchange=()=>{readFiles([...input.files],zone.dataset.bank);input.value=''};
  zone.ondragover=e=>{e.preventDefault();zone.classList.add('hover')};
  zone.ondragleave=()=>zone.classList.remove('hover');
  zone.ondrop=e=>{e.preventDefault();zone.classList.remove('hover');readFiles([...e.dataTransfer.files],zone.dataset.bank)}
 });
 $('showWeekly').onclick=()=>{$('weekly').scrollIntoView()};
 $('showImports').onclick=()=>{$('imports').open=true;target.scrollIntoView()};
}
function statementHistory(){
 const last=s.lastStatement,root=$('lastReport');
 const imported=s.tx.filter(t=>t.batch),recent=last?imported.filter(t=>t.batch===last.id):[];
 root.innerHTML=imported.length?'<details><summary>Statement analysis · '+imported.length+' imported transactions</summary>'+bankSummary(imported)+
 (recent.length?'<h3>Latest import · '+esc(last.from)+' to '+esc(last.to)+'</h3>'+bankSummary(recent)+'<button id="undoBank">Undo last import</button>':'')+'</details>':'';
 if($('undoBank'))$('undoBank').onclick=()=>{
  if(!confirm('Remove the latest imported rows and restore matched plans?'))return;
  s.tx=s.tx.filter(t=>t.batch!==last.id);
  for(const [w,p] of last.removed){s.weeks||={};s.weeks[w]||={items:[]};s.weeks[w].items.push(p)}
  s.merchantRules=last.priorRules;delete s.lastStatement;save();$('bankNotice').textContent='Last import removed.'
 };
}
