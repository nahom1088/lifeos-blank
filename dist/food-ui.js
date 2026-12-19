let foodTab='Plan',foodDialog;
const kitchenTabs=['Plan','Shopping','Pantry','Receipts','Prep','History'];
function foodSelect(options,current){
 return options.map(([v,n])=>`<option value="${esc(String(v))}" ${String(v)===String(current)?'selected':''}>${esc(n)}</option>`).join('')
}
function foodOpen(name,d){
 if(d)menuWeek=monday(d);foodTab=name;go('Nutrition')
}
function popupFood(title,body){
 foodDialog?.remove();const el=document.createElement('dialog');foodDialog=el;el.className='k-dialog';
 el.innerHTML=`<div class="k-head"><h2>${esc(title)}</h2><button aria-label="Close" onclick="this.closest('dialog').close()">Close</button></div>${body}`;
 document.body.append(el);el.addEventListener('close',()=>el.remove());el.showModal();return el
}
function foodProgress(label,value,target,unit){
 const left=target-value;
 return `<div><div class="k-head"><b>${label}</b><small>${value.toLocaleString()} / ${target||'—'} ${unit}</small></div><progress value="${Math.min(target,value)}" max="${target||1}"></progress><small>${target?Math.abs(left)+' '+unit+(left<0?' over target':' left'):'Set your goal in Preferences'}</small></div>`
}
function dailyMenu(d,compact=false){
 const meals=dayFood(d),eaten=kitchen().logs.filter(l=>l.date===d),t=mealTotal(eaten),plan=mealTotal(meals.filter(m=>!m.out&&m.status!=='skipped'));
 return `<section class="card kitchen" id="foodDay"><div class="k-head"><div><small>${d===day()?'TODAY':shortDay(d).toUpperCase()} · ${workoutAt(d)?'TRAINING':'RECOVERY'}</small><h2>${compact?'Today’s meals':'Food diary'}</h2></div>
 <div class="row"><button onclick="foodOpen('Plan','${d}')">Weekly menu</button><button class="primary" onclick="logFood('${d}')">Log food</button></div></div>
 <div class="k-cols">${foodProgress('Calories eaten',t.kcal,extra().calories,'kcal')}${foodProgress('Protein eaten',t.protein,extra().protein,'g')}</div>
 <small>Planned portions · ${plan.kcal} kcal and ${plan.protein} g protein, estimated</small>
 <div class="k-meals">${meals.map(m=>mealCard(m,compact)).join('')}</div>
 ${eaten.some(l=>!l.slot)?eaten.filter(l=>!l.slot).map(l=>`<p>${esc(l.name)} · ${l.kcal} kcal · ${l.protein} g <button data-log-id="${esc(l.id)}" onclick="removeFood(this.dataset.logId)">Remove</button></p>`).join(''):''}
 <button onclick="foodOpen('Shopping','${d}')">View grocery needs</button></section>`
}
function mealCard(m,compact){
 const args="'"+m.d+"',"+m.j,logged=m.status==='replaced'?kitchen().logs.find(l=>l.slot===m.key):null;
 return `<article class="k-meal"><small>${slotNames[m.j]} ${m.locked?'· Locked':''}</small><h3>${m.empty?'Add a snack':esc(logged?.name||m.name)}</h3>
 ${m.empty?'':`<small>${logged?.kcal??m.kcal} kcal · ${logged?.protein??m.protein} g protein</small><small>${logged?'Instead of '+esc(m.name):m.status|| (m.cooked?'Prepared':m.leftover?'Leftover':m.out?'Eating out':'Planned')}</small>`}
 <div class="row">${m.empty?'':m.status?`<button onclick="foodAction(${args},'reset')">Undo</button>`:`<button onclick="foodAction(${args},'eat')">Eaten</button>`}
 <button onclick="chooseFood(${args})">${m.empty?'Select':'Details'}</button></div></article>`
}
function removeFood(logId){kitchen().logs=kitchen().logs.filter(l=>l.id!==logId);foodSave('Food log updated')}
function logFood(d,j){
 const el=popupFood('What did you eat?',`<form id="logFood"><label>Food or meal<input name="name" maxlength="90" required></label><label>Calories<input name="kcal" type="number" min="0" required></label><label>Protein (g)<input name="protein" type="number" min="0" step=".1" required></label><label>Energy or hunger notes<input name="note" maxlength="180"></label><button class="primary">Save entry</button></form><small>${j==null?'Adds a separate food entry.':'Keeps the original plan and records the replacement.'}</small>`);
 el.querySelector('form').onsubmit=e=>{e.preventDefault();const x=Object.fromEntries(new FormData(e.target)),k=kitchen();
 const key=j==null?null:d+'_'+j;
 if(key)(k.slots[key]||={}).status='replaced';
 k.logs.push({...x,slot:key,id:id(),date:d,kcal:+x.kcal,protein:+x.protein});el.close();foodSave('Food entry saved')}
}
function chooseFood(d,j){
 const m=mealInfo(d,j),k=kitchen(),args="'"+d+"',"+j;
 const options=available.filter(i=>j===3||breakfast(i)===(j===0)||i===m.i).map(i=>[i,recipes[i][0]]);
 const fixed=m.status||m.cooked;
 const el=popupFood(slotNames[j]+' · '+shortDay(d),`<form id="foodChoice"><label>Meal<select name="recipe" ${fixed?'disabled':''}>${foodSelect(options,m.i)}</select></label>
 <div class="k-cols"><label>Portion multiplier<input type="number" min=".25" max="5" step=".25" name="scale" value="${m.scale||1}" ${fixed?'disabled':''}></label>
 <label>Prepare this many portions<input type="number" min="1" max="12" name="batch" value="${m.batch||1}" ${fixed?'disabled':''}></label></div><div id="foodImpact"></div>
 ${fixed?'':`<label class="k-check"><input name="leftover" type="checkbox" ${m.leftover?'checked':''}> Already prepared or eating out · skip groceries</label>
 <fieldset><legend>Repeat this week</legend>${mealDays.map((day,i)=>{const date=shift(monday(d),i);return `<label class="k-check"><input type="checkbox" name="repeat" value="${date}" ${date===d||mealInfo(date,j).locked?'disabled':''}>${day}</label>`}).join('')}</fieldset>
 <label class="k-check"><input name="useBatch" type="checkbox"> Cook repeated meals together and use leftovers</label><button class="primary">Save & lock selection</button>`}</form>
 ${m.empty?'':`<div class="row">${fixed?`<button data-food-action="reset">Undo ${m.status||'prep'}</button>`:`<button data-food-action="skip">Skip meal</button><button id="replaceLog">Ate something else</button>${!m.leftover?'<button data-food-action="cook">Mark cooked</button>':''}<button data-food-action="unlock">${m.locked?'Unlock':'Lock'}</button>`}
 ${!fixed&&j===3?'<button id="noSnack">Remove snack</button>':''}</div>
 <label>My rating<select id="foodRate">${foodSelect([[0,'No rating'],[5,'Favorite'],[3,'Good'],[2,'Occasionally'],[1,'Avoid in new menus']],k.ratings[m.i]||0)}</select></label>
 ${search(m.name+' recipe tutorial')}`}`);
 const form=el.querySelector('form'),fields=form.elements;
 function impact(){
  const a=foodPart(+fields.recipe.value,+fields.scale.value),add=Object.keys(a.ingredients).filter(n=>!m.ingredients?.[n]&&!k.stock[n]?.qty);
  $('foodImpact').innerHTML=`<strong>${a.kcal} kcal · ${a.protein} g protein</strong><p>${mealGear(a.i)} · about ${mealMinutes(a.i)} min · ${money(a.cost)}${a.missing?' + '+a.missing+' unpriced items':' per serving'}</p><p>${Object.entries(a.ingredients).map(([n,q])=>esc(n)+' '+qtyText(q,n)).join(' · ')}</p>${add.length?'<p>New ingredients for this meal · '+add.map(esc).join(', ')+'</p>':''}<small>Approximate amounts per portion. Meat is raw, grains are dry. Adjust to your recipe.</small>`
 }
 fields.recipe.onchange=()=>{fields.scale.value=portionFor(+fields.recipe.value,j);impact()};fields.scale.oninput=impact;impact();
 form.onsubmit=e=>{
  e.preventDefault();if(fixed)return;
  const i=+fields.recipe.value,scale=+fields.scale.value,reps=new FormData(form).getAll('repeat'),batch=fields.useBatch.checked;
  if(batch&&reps.some(r=>r<d))return alert('Pick later days for leftovers.');
  writeSlot(d,j,i,{scale,batch:batch?reps.length+1:+fields.batch.value,leftover:fields.leftover.checked});
  for(const r of reps)writeSlot(r,j,i,{scale,leftover:batch||fields.leftover.checked});
  el.close();foodSave('Selection saved and locked')
 };
 el.querySelectorAll('[data-food-action]').forEach(b=>b.onclick=()=>{el.close();foodAction(d,j,b.dataset.foodAction)});
 if($('replaceLog'))$('replaceLog').onclick=()=>{el.close();logFood(d,j)};
 if($('noSnack'))$('noSnack').onclick=()=>{delete k.slots[m.key];el.close();foodSave('Snack removed')};
 if($('foodRate'))$('foodRate').onchange=e=>{k.ratings[m.i]=+e.target.value;save()}
}
function kitchenPanel(){
 const w=activeWeek(),p=planState(),k=kitchen(),f=k.settings;
 const tools=`<div class="k-head"><div><small>${shortDay(w)} – ${shortDay(shift(w,6))}</small><h2>${foodTab==='Plan'?'Weekly menu':foodTab}</h2></div>
 <div class="row"><button data-week="-7">Previous</button><button data-week="0">This week</button><button data-week="7">Next</button></div></div>
 <div class="k-tabs">${kitchenTabs.map(t=>`<button class="${foodTab===t?'on':''}" onclick="foodOpen('${t}')">${t}</button>`).join('')}</div>`;
 let h='';
 if(foodTab==='Plan'){
 const meals=weeklyFood(w),tot=mealTotal(meals),stats=shopStats(shopping(w));
 h=`<div class="k-head"><p>${meals.length} meals · ${Math.round(tot.kcal/7)} kcal and ${Math.round(tot.protein/7)} g protein per day, estimated</p><button onclick="foodOpen('Shopping')">${stats.items.length} groceries</button></div>
 <div class="row"><button class="primary" id="shuffleFood">Generate new menu</button><button id="useFood">Use pantry first</button><button id="batchFood">Batch cooking</button><button onclick="optimiseMenu(activeWeek())">Find a budget menu</button>${p.undoMenu?.w===w?'<button id="undoFood">Undo shuffle</button>':''}</div>
 <details><summary>Cooking preferences & templates</summary><div class="row">${[['minutes','Prep time',[[0,'Any time'],[15,'15 min'],[30,'30 min'],[45,'45 min']]],['equipment','Equipment',['','No cook','Stovetop','Oven'].map(x=>[x,x||'Any equipment'])],['cuisine','Cuisine',['',...new Set(available.map(i=>recipes[i][1]))].map(x=>[x,x||'Any cuisine'])]].map(([key,title,opts])=>`<label>${title}<select data-filter="${key}">${foodSelect(opts,f[key])}</select></label>`).join('')}</div>
 <p>No pork or Ethiopian dishes. Milk appears only as an ingredient. Recipe times and nutrition are estimates. Budget menus reuse priced ingredients and may repeat meals. Locked meals stay in place.</p>
 <div class="row"><button id="makeTemplate">Save menu template</button>${Object.keys(k.templates).map(t=>`<button data-template="${esc(t)}">Use ${esc(t)}</button>`).join('')}</div></details>
 <p>Select a meal to change servings, repeat it or record what you ate. Locked and logged meals stay in place.</p>
 <div class="k-week">${mealDays.map((n,i)=>{
 const d=shift(w,i),a=dayFood(d),t=mealTotal(a.filter(m=>m.status!=='skipped'));
 return `<div class="k-day ${d===day()?'current':''}"><button onclick="foodCalendar('${d}')"><b>${shortDay(d)}</b><small>${t.kcal} kcal · ${t.protein} g</small></button>${a.map(m=>`<button onclick="chooseFood('${d}',${m.j})"><small>${slotNames[m.j]} ${m.locked?'· Locked':''}</small>${m.empty?'+ Snack':esc(m.name)}<small>${m.status|| (m.leftover?'Ready':m.cooked?'Cooked':'')}</small></button>`).join('')}</div>`
 }).join('')}</div>`
 }else if(foodTab==='Shopping')h=shoppingPanel(w);
 else if(foodTab==='Pantry')h=pantryPanel();
 else if(foodTab==='Receipts')h=receiptPanel();
 else if(foodTab==='Prep')h=prepPanel(w);
 else h=foodHistory(w);
 return `<section class="card kitchen">${tools}${h}</section>`
}
function foodCalendar(d){calDate=d;calMode='Day';go('Schedule & habits');$('foodDay')?.scrollIntoView()}
function bindKitchen(){
 const w=activeWeek();
 document.querySelectorAll('[data-week]').forEach(b=>b.onclick=()=>{menuWeek=+b.dataset.week?shift(w,+b.dataset.week):null;render()});
 if($('shuffleFood')){
 const p=planState(),k=kitchen();
 for(const [btn,mode] of [['shuffleFood','variety'],['useFood','pantry'],['batchFood','prep']])$(btn).onclick=()=>saveShuffle(w,foodShuffle(w,mode));
 if($('undoFood'))$('undoFood').onclick=()=>{const old=p.undoMenu.rows;p.plans[w]=old.map((r,n)=>r.map((i,j)=>mealInfo(shift(w,n),j).locked?p.plans[w][n][j]:i));delete p.undoMenu;foodSave('Menu restored')};
 $('makeTemplate').onclick=()=>{const name=prompt('Menu template name')?.trim();if(!name)return;k.templates[name.slice(0,44)]=weekPlan(w).map(r=>r.slice());foodSave('Template saved')};
 document.querySelectorAll('[data-template]').forEach(b=>b.onclick=()=>saveShuffle(w,k.templates[b.dataset.template].map((r,n)=>r.map((i,j)=>mealInfo(shift(w,n),j).locked?weekPlan(w)[n][j]:i))));
 document.querySelectorAll('[data-filter]').forEach(b=>b.onchange=()=>{k.settings[b.dataset.filter]=b.value;save()});
 }
}
function prepPanel(w){
 const meals=weeklyFood(w).filter(m=>!m.leftover&&!m.status);
 const groups=new Map();
 for(const m of meals){const arr=groups.get(m.i)||[];arr.push(m);groups.set(m.i,arr)}
 return `<p>${groups.size} recipes · ${shopping(w).filter(r=>r.uses.length>1).length} shared ingredients. Mark cooked to use available pantry stock once.</p>${[...groups].map(([i,group])=>`<div class="k-item"><h3>${esc(recipes[i][0])}</h3><div>${group.map(m=>`<button onclick="foodAction('${m.d}',${m.j},'${m.cooked?'reset':'cook'}')">${m.cooked?'✓ ':''}${shortDay(m.d)} · ${m.batch||1} portion(s)</button>`).join('')}</div></div>`).join('')}<button onclick="foodOpen('Shopping')">See ingredients by department</button>`
}
function foodHistory(w){
 const k=kitchen();return mealDays.map((_,i)=>{
  const d=shift(w,i),logs=k.logs.filter(l=>l.date===d),t=mealTotal(logs);
  return `<div class="k-item"><button onclick="foodCalendar('${d}')">${shortDay(d)}</button><div>${logs.length?logs.map(l=>esc(l.name)+(l.note?' · '+esc(l.note):'')).join(', '):'No meals logged'}</div><b>${t.kcal} kcal · ${t.protein} g</b></div>`
 }).join('')
}
