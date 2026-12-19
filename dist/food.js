const storeSamples={"chicken breast":{"name":"Signature Select Chicken Breast Boneless Skinless With Rib Meat - Lb","size":1588,"price":13.97,"source":"Safeway #3132","date":"2026-12-18","id":"971285562"},"rice":{"name":"Signature SELECT Enriched Long Grain Rice - 32 Oz","size":907,"price":2.99,"source":"Safeway #3132","date":"2026-12-18","id":"126150019"},"eggs":{"name":"Lucerne Farms Eggs Cage Free Large - 18 Count","size":18,"price":3.29,"source":"Safeway #3132","date":"2026-12-18","id":"960304348"},"Greek yogurt":{"name":"Zoi Greek Yogurt Plain Traditional Style - 32 Oz","size":907,"price":5.99,"source":"Safeway #3132","date":"2026-12-18","id":"960115193"},"oats":{"name":"Signature SELECT Oats Old Fashioned - 42 Oz","size":1191,"price":4.49,"source":"Safeway #3132","date":"2026-12-18","id":"111050086"},"broccoli":{"name":"Signature Select Broccoli Florets Family Size 32 Oz - 32 OZ","size":907,"price":5.49,"source":"Safeway #3132","date":"2026-12-18","id":"971237638"},"lean ground beef":{"name":"Signature Select Ground Beef 93% Lean 7% Fat - 16 Oz","size":454,"price":12.99,"source":"Safeway #3132","date":"2026-12-18","id":"970479997"},"milk":{"name":"Lucerne Milk Whole 1 Gallon - 128 Fl. Oz.","size":3785,"price":4.99,"source":"Safeway #3132","date":"2026-12-18","id":"136010121"},"pasta":{"name":"Barilla Penne Pasta - 16 Oz","size":454,"price":1,"source":"Safeway #3132","date":"2026-12-18","id":"128200571"},"cheese":{"name":"Lucerne Cheese Finely Shredded Triple Cheddar - 8 Oz","size":227,"price":4.49,"source":"Safeway #3132","date":"2026-12-18","id":"960109669"}};
// Quantity per serving, unit, approximate calories and protein per listed portion.
const portions={
 'chicken breast':[200,'g',240,45],rice:[100,'g',365,7],'Greek yogurt':[150,'g',135,14],
 cucumber:[100,'g',15,1],lemon:[.5,'each',10,0],'lean ground beef':[180,'g',310,38],
 carrots:[90,'g',37,1],'soy sauce':[15,'ml',10,1],garlic:[6,'g',9,0],pasta:[115,'g',410,14],
 'bell peppers':[1,'each',30,1],'Cajun seasoning':[5,'g',6,0],tomatoes:[150,'g',27,1],
 'garam masala':[5,'g',14,0],'beef steak':[200,'g',370,42],onion:[.5,'each',25,1],
 'red lentils':[110,'g',387,27],'chicken thighs':[200,'g',310,38],eggs:[3,'each',216,19],
 tortillas:[2,'each',300,8],lime:[.5,'each',10,0],'black beans':[130,'g',150,10],salsa:[70,'g',25,1],
 corn:[130,'g',112,4],broccoli:[150,'g',51,4],honey:[20,'g',61,0],panko:[40,'g',150,5],
 cabbage:[100,'g',25,1],pita:[2,'each',330,11],parsley:[10,'g',4,0],pesto:[40,'g',180,2],
 spinach:[90,'g',21,3],'kidney beans':[130,'g',160,11],'jerk seasoning':[5,'g',10,0],
 'ground chicken':[200,'g',290,35],basil:[10,'g',2,0],'coconut milk':[130,'ml',235,2],
 'curry paste':[20,'g',25,1],vegetables:[160,'g',92,4],salmon:[200,'g',416,40],
 potatoes:[300,'g',231,6],cheese:[55,'g',220,14],oats:[90,'g',350,15],milk:[240,'ml',149,8],
 banana:[1,'each',105,1],'peanut butter':[32,'g',190,8],'cottage cheese':[200,'g',195,23],
 blueberries:[100,'g',57,1],bread:[3,'slice',240,10],avocado:[1,'each',235,3],berries:[120,'g',60,1],
 almonds:[35,'g',203,7],'olive oil':[15,'ml',119,0],'burger buns':[1,'each',160,5],
 lettuce:[60,'g',9,1],'biryani spices':[6,'g',10,0],cream:[80,'ml',272,2],cinnamon:[3,'g',7,0],
 feta:[50,'g',132,7],apple:[1,'each',95,0],walnuts:[35,'g',229,5],paprika:[5,'g',14,1],
 mushrooms:[110,'g',24,3],couscous:[100,'g',376,13],ginger:[10,'g',8,0],
 'enchilada sauce':[90,'ml',36,1],'ground turkey':[200,'g',340,42],'chili powder':[5,'g',14,1],
 peas:[100,'g',80,5],chickpeas:[180,'g',295,16],parmesan:[35,'g',151,13],
 'rice noodles':[105,'g',380,6],gochujang:[25,'g',52,1],'sweet potatoes':[300,'g',258,5]
};
const foodNames=Object.keys(portions).sort((a,b)=>a.localeCompare(b));
const roundFood=n=>Math.round(n*100)/100,slotNames=['Breakfast','Lunch','Dinner','Snack'];
const qtyText=(n,name)=>roundFood(n)+' '+(portions[name]?.[1]==='slice'&&n!==1?'slices':portions[name]?.[1]||'each')+(portions[name]?.[1]==='g'&&n>=450?' ('+roundFood(n/453.592)+' lb)':'');
const shortDay=d=>dateAt(d).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
function kitchen(){
 const k=s.kitchen||={};
 for(const t of ['slots','stock','quotes','templates','ratings','aliases','settings'])k[t]||={};
 for(const t of ['logs','receipts','waste'])k[t]||=[];
 return k;
}
function foodQuote(name){return kitchen().quotes[name]||storeSamples[name]}
function foodPart(i,scale=1){
 const ingredients={},recipe=recipes[i];let kcal=0,protein=0,cost=0,missing=0;
 for(const name of recipe[2].split('|')){
  const [q,,c,p]=portions[name]||[1,'each',0,0],a=scale,quote=foodQuote(name);
  ingredients[name]=roundFood(q*a);kcal+=c*a;protein+=p*a;
  if(quote?.size&&quote.price>0)cost+=ingredients[name]/quote.size*quote.price;else missing++;
 }
 return {i,name:recipe[0],kcal:Math.round(kcal),protein:Math.round(protein),ingredients,cost,missing};
}
function portionFor(i,j){
 const target=extra(),a=foodPart(i),share=[.28,.32,.32,.08][j];
 return Math.max(.5,Math.min(2,Math.round(4*Math.max((target.calories||0)*share/a.kcal,(target.protein||0)*share/Math.max(1,a.protein)))/4||1))
}
function mealInfo(d,j,rows=weekPlan(monday(d))){
 const key=d+'_'+j,meta=kitchen().slots[key]||{},i=j===3?meta.i:rows[(dateAt(d).getDay()+6)%7][j];
 if(!allowedMeal(i))return {key,d,j,empty:true};
 if(meta.i!==undefined&&i!==meta.i)return {...foodPart(i,portionFor(i,j)),scale:portionFor(i,j),key,d,j,i,locked:false};
 const scale=meta.scale||portionFor(i,j);
 return {...foodPart(i,scale),...meta,scale,key,d,j,i,locked:!!(meta.locked||meta.status||meta.cooked)};
}
function dayFood(d,rows=weekPlan(monday(d))){return slotNames.map((_,j)=>mealInfo(d,j,rows))}
function mealTotal(list){return list.reduce((t,m)=>({kcal:t.kcal+(m.kcal||0),protein:t.protein+(m.protein||0)}),{kcal:0,protein:0})}
function weeklyFood(w,rows=weekPlan(w)){
 return mealDays.flatMap((_,n)=>dayFood(shift(w,n),rows)).filter(m=>!m.empty&&m.status!=='skipped')
}
function department(n){
 if(/chicken|beef|salmon|turkey/.test(n))return 'Meat & seafood';
 if(/milk|cheese|yogurt|cream|eggs|parmesan|feta/.test(n)&&n!=='coconut milk')return 'Dairy & eggs';
 if(/bread|pita|tortillas|buns/.test(n))return 'Bakery';
 if(/cucumber|lemon|carrots|garlic|peppers|tomatoes|onion|lime|broccoli|cabbage|parsley|spinach|basil|vegetables|potatoes|banana|berries|avocado|lettuce|apple|ginger|mushroom/.test(n))return 'Produce';
 return 'Pantry';
}
function shopping(w,rows=weekPlan(w)){
 const k=kitchen(),items=new Map(),legacy=new Set(extra().pantry.toLowerCase().split(/[,\n]/).map(x=>x.trim()));
 for(const m of weeklyFood(w,rows)){
  if(m.status||m.cooked||m.leftover||m.out)continue;
  for(const [name,amount] of Object.entries(m.ingredients)){
   const r=items.get(name)||{name,need:0,uses:[],dept:department(name)};
   r.need+=amount*(m.batch||1);r.uses.push(shortDay(m.d)+' · '+m.name);items.set(name,r)
  }
 }
 return [...items.values()].map(r=>{
  const name=r.name,q=foodQuote(name),stock=k.stock[name],have=stock?.expires&&stock.expires<day()?0:stock?.qty||0;
  const old=legacy.has(name.toLowerCase())&&!stock;
  const net=old?0:Math.max(0,roundFood(r.need-have));
  const needed=portions[name]?.[1]==='each'||portions[name]?.[1]==='slice'?Math.ceil(net):net;
  const packs=needed&&q?.size?Math.ceil(needed/q.size):0;
  return {...r,have,old,needed,packs,q,price:!needed?0:packs&&q.price>0&&q.available!==false?roundFood(packs*q.price):null};
 }).sort((a,b)=>a.dept.localeCompare(b.dept)||a.name.localeCompare(b.name))
}
function shopStats(items){
 const buy=items.filter(r=>r.needed);
 return {items:buy,total:roundFood(buy.reduce((a,r)=>a+(r.price||0),0)),missing:buy.filter(r=>r.price===null).length};
}
function mealStock(m,servings=1){
 const used={};
 for(const [n,q] of Object.entries(m.ingredients||{})){
  const r=kitchen().stock[n];if(!r?.qty||r.expires&&r.expires<day())continue;
  const amount=Math.min(r.qty,q*servings);r.qty=roundFood(r.qty-amount);used[n]=amount;
 }
 return used
}
function unstock(used){for(const [n,q] of Object.entries(used||{})){const item=kitchen().stock[n]||={qty:0};item.qty=roundFood(item.qty+q)}}
function foodSave(msg){
 s.lastFoodSave=Date.now();
 try{localStorage.setItem(key,JSON.stringify(s));save();render();if(msg)toast(msg)}
 catch{alert('Storage is full or disabled. Export a backup before closing this page.')}
}
function foodAction(d,j,act){
 const k=kitchen(),m=mealInfo(d,j),v=k.slots[m.key]||={};
 if(act==='unlock'){if(!m.cooked&&!m.status){v.locked=!m.locked;v.i=m.i;v.scale=m.scale}}
 if(act==='skip'&&!m.status)v.status='skipped';
 if(act==='cook'&&!m.cooked&&!m.leftover&&!m.status){
  v.used=mealStock(m,m.batch||1);v.cooked=true;v.scale=m.scale;
 }
 if(act==='eat'&&!m.status){
  k.logs.push({id:id(),date:d,slot:m.key,name:m.name,i:m.i,kcal:m.kcal,protein:m.protein,cost:m.cost,missing:m.missing,used:m.cooked||m.leftover?{}:mealStock(m,m.batch||1)});
  v.status='eaten';v.scale=m.scale;
 }
 if(act==='reset'){
  const log=k.logs.find(l=>l.slot===m.key);if(log){unstock(log.used);k.logs=k.logs.filter(l=>l.id!==log.id)}
  else if(v.cooked){unstock(v.used);delete v.used;delete v.cooked}
  delete v.status;
 }
 foodSave(act==='eat'?'Meal logged · Pantry updated':'Meal saved')
}
function writeSlot(d,j,i,meta={}){
 const p=planState(),w=monday(d),rows=weekPlan(w);
 if(j<3)rows[(dateAt(d).getDay()+6)%7][j]=i;
 kitchen().slots[d+'_'+j]={i,locked:true,...meta};
 p.plans[w]=rows;if(w===weekStart())extra().meals=asMeals(rows);
 delete p.undoMenu;
}
function foodShuffle(w,mode){
 const k=kitchen(),old=weekPlan(w),out=buildWeek(w,old),used=new Set(),oldIds=new Set(old.flat());
 const kept=(d,j)=>mealInfo(d,j,old).locked;
 out.forEach((row,n)=>row.forEach((id,j)=>{if(kept(shift(w,n),j))used.add(old[n][j])}));
 const inv=new Set(Object.keys(k.stock).filter(n=>k.stock[n].qty>0&&(!k.stock[n].expires||k.stock[n].expires>=day())));
 for(let n=0;n<7;n++)for(let j=0;j<3;j++){
  let d=shift(w,n);
  if(kept(d,j)){out[n][j]=old[n][j];continue}
  let candidates=available.filter(i=>breakfast(i)===(j===0)&&(!+k.settings.minutes||mealMinutes(i)<=k.settings.minutes)&&(!k.settings.cuisine||recipes[i][1]===k.settings.cuisine)&&(!k.settings.equipment||mealGear(i)===k.settings.equipment)&&k.ratings[i]!==1);
  if(mode==='variety'&&!+k.settings.minutes&&!k.settings.cuisine&&!k.settings.equipment&&k.ratings[out[n][j]]!==1&&!used.has(out[n][j])){used.add(out[n][j]);continue}
  if(!candidates.length){out[n][j]=old[n][j];continue}
  const score=i=>{
   const a=foodPart(i),names=Object.keys(a.ingredients),reuse=names.filter(n=>inv.has(n)).length;
   return (mode==='variety'?Number(oldIds.has(i))*20:0)+(used.has(i)?(mode==='prep'? -3:9):0)
    +(mode==='pantry'?-reuse*4:0)+(mode==='prep'?-reuse:0)-(k.ratings[i]||2)*.7+Math.random()*3
  };
  out[n][j]=candidates.map(i=>[i,score(i)]).sort((a,b)=>a[1]-b[1])[0][0];used.add(out[n][j])
 }
 return out
}
function mealGear(i){return /parfait|smoothie|overnight|yogurt|bowl of|cottage cheese bowl/i.test(recipes[i][0])?'No cook':/baked|enchiladas|frittata/i.test(recipes[i][0])?'Oven':'Stovetop'}
function mealMinutes(i){return mealGear(i)==='No cook'?10:mealGear(i)==='Oven'?40:breakfast(i)?15:30}
function saveShuffle(w,rows){
 const p=planState();p.undoMenu={w,rows:weekPlan(w).map(r=>r.slice())};
 p.plans[w]=rows;if(w===weekStart())extra().meals=asMeals(rows);
 foodSave('Unlocked meals updated')
}
function groceryPosition(w){
 const f=read('lifeosFinance3',{}),week=f.weeks?.[w],limit=week?.limits?.food!=null?week.limits.food/100:roundFood((f.budget?.food||0)*12/52);
 const spent=roundFood((f.tx||[]).filter(t=>t.date>=w&&t.date<=shift(w,6)&&['Expense','Refund'].includes(t.type)&&/^(groceries|food|grocery)$/i.test(t.category)).reduce((a,t)=>a+Math.abs(t.delta)*(t.type==='Expense'?1:-1),0));
 const planned=(week?.items||[]).filter(p=>p.k==='food').reduce((a,p)=>a+p.cents,0)/100;
 return {spent,planned,limit,remaining:roundFood(limit-spent)}
}
function kitchenPulse(){
 const {spent,limit}=groceryPosition(weekStart()),stock=Object.entries(kitchen().stock).filter(([,a])=>a.qty>0&&a.expires&&a.expires<=shift(day(),3));
 return `<div class="k-pulse"><div class="k-head"><b>Groceries</b><small>${money(spent)} / ${money(limit)}</small></div><progress max="${limit||1}" value="${Math.max(0,spent)}"></progress><button onclick="foodOpen('${stock.length?'Pantry':'Shopping'}','${day()}')">${stock.length?stock.length+' pantry dates to check':'View this week’s shopping list'} →</button></div>`
}
function optimiseMenu(w){
 const base=weekPlan(w),rows=base.map(a=>a.slice()),limit=groceryPosition(w).remaining,before=shopStats(shopping(w,base));
 const k=kitchen(),f=k.settings;
 const eligible=available.filter(i=>k.ratings[i]!==1&&(!+f.minutes||mealMinutes(i)<=+f.minutes)&&(!f.cuisine||recipes[i][1]===f.cuisine)&&(!f.equipment||mealGear(i)===f.equipment)&&recipes[i][2].split('|').every(n=>foodQuote(n)?.price&&foodQuote(n).available!==false||k.stock[n]?.qty));
 const breakfasts=eligible.filter(breakfast),mains=eligible.filter(i=>!breakfast(i));
 if(!breakfasts.length&&!mains.length)return toast('No fully priced recipes match these filters. Check prices or widen your preferences.');
 const locked=base.map((r,n)=>r.map((_,j)=>mealInfo(shift(w,n),j,base).locked));
 const score=(a,z)=>{
  const tot=mealTotal(weeklyFood(w,a)),target=extra();
  return z.missing*50000+Math.max(0,z.total-limit)*180+z.total*.25+Math.abs(tot.kcal/7-(target.calories||2700))*.04+Math.abs(tot.protein/7-(target.protein||160))*.48-new Set(a.flat()).size*2;
 };
 let best=before,rank=score(rows,before);
 for(let pass=0;pass<90;pass++){
  const mix=a=>a.slice().sort(()=>Math.random()-.5);
  const am=mix(breakfasts).slice(0,1+pass%3),pm=mix(mains).slice(0,2+pass%4);
  const candidate=base.map((r,n)=>r.map((i,j)=>locked[n][j]?i:j===0?am[n%am.length]??i:pm[(n*2+j-1)%pm.length]??i));
  const stats=shopStats(shopping(w,candidate)),points=score(candidate,stats);
  if(points<rank){rank=points;best=stats;rows.splice(0,7,...candidate)}
 }
 const desc=r=>money(r.total)+' priced · '+r.missing+' unknown';
 const amount=a=>{const t=mealTotal(weeklyFood(w,a));return Math.round(t.kcal/7)+' kcal / '+Math.round(t.protein/7)+' g daily'};
 if(JSON.stringify(rows)===JSON.stringify(base))return toast('No lower known total found with these meals and prices.');
 if(confirm((best.missing?'Some products still need prices.':best.total>limit?'This is still over the remaining budget by '+money(best.total-limit):'This fits your remaining grocery budget at saved prices.')+'\nCurrent '+desc(before)+' · '+amount(base)+'\nProposed '+desc(best)+' · '+amount(rows)+'\nUse the proposed menu?'))saveShuffle(w,rows)
}
