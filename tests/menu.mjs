import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const app=fs.readFileSync('dist/app.js','utf8');
const x={meals:{},pantry:'rice'},planner={plans:{}},w='2026-12-14';
const shift=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
const lib=vm.runInNewContext(app.slice(app.indexOf('const recipes='),app.indexOf('function pickupPanel('))+
';({recipes,breakfast,buildWeek,weekPlan,asMeals,groceryItems,pickupBatches,pickupPrompt})',
{extra:()=>x,planState:()=>planner,shift,weekStart:()=>w,save(){}});
const list=rows=>lib.groceryItems(lib.asMeals(rows));
let rows=lib.weekPlan(w);
for(let i=0;i<100;i++){
 const next=lib.buildWeek(w,rows), ids=next.flat();
 assert.equal(new Set(ids).size,21);
 assert(!ids.some(id=>rows.flat().includes(id)));
 for(const [a,b,c] of next)assert(lib.breakfast(a)&&!lib.breakfast(b)&&!lib.breakfast(c));
 for(const id of ids)assert(!/Ethiopian|pork|bacon|lard/i.test(lib.recipes[id].join(' ')));
 const items=list(next);
 assert.notDeepEqual(items,list(rows));assert(!items.some(t=>t.name==='rice'));
 lib.pickupBatches(items).forEach((batch,j)=>{
 const prompt=lib.pickupPrompt(items,j,80.77);
 for(const item of batch)assert(prompt.includes('- '+item.name+': '+item.meals+' planned'));
 });
 rows=planner.plans[w]=next;
}
assert.equal(lib.weekPlan(w),rows);
assert(!lib.weekPlan(shift(w,7)).flat().some(id=>rows.flat().includes(id)));
console.log('PASS: 100 unique-menu transitions, pantry, Safeway, week retention and next week');
