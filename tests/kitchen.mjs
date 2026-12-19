import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=n=>fs.readFileSync('dist/'+n,'utf8');
const app=read('app.js'),code=app.slice(0,app.indexOf('s=normalizeCore(s);selectedLesson=')>=0?app.indexOf('s=normalizeCore(s);selectedLesson='):app.indexOf('s=normalizeCore(s);if(validDate('));
const scripts=['card-plan','food','food-ui','market','receipts','review'].map(n=>read(n+'.js')).join('\n');
const state=new Map(),context=vm.createContext({location:{hash:''},localStorage:{setItem:(k,v)=>state.set(k,v),getItem:k=>state.get(k)??null},document:{body:{appendChild(){}},createElement:()=>({}),getElementById:()=>({})},confirm:()=>true,assert,console});
vm.runInContext(read('initial-profile.js'),context);
const run=str=>vm.runInContext(str,context);
run(scripts+'\n'+code+String.raw`
render=()=>{};toast=()=>{};
const w='2026-12-14',d='2026-12-18',k=kitchen();
for(const i of available){
 const a=foodPart(i);
 assert(a.kcal>0&&a.protein>0);
 for(const n of Object.keys(a.ingredients))assert(portions[n],'missing serving estimate for '+n);
}
const base=weekPlan(w);
assert.equal(shopStats(shopping(w)).items.length>0,true);
optimiseMenu(w);
const budgetMenu=shopStats(shopping(w));
assert.equal(budgetMenu.missing,0);
assert(budgetMenu.total<=80.77,'Unexpected price '+budgetMenu.total);
const chosen=weekPlan(w)[0][0];
writeSlot(w,0,chosen,{scale:1});
saveShuffle(w,foodShuffle(w,'variety'));
assert.equal(weekPlan(w)[0][0],chosen);
assert.equal(mealInfo(w,0).locked,true);
assert.equal(JSON.parse(localStorage.getItem(key)).planner.plans[w][0][0],chosen);
assert.equal(receiptAmount('RICE 32 0Z','rice'),907.18);
const slip=parseSlip('12/18/2026\nRICE 32 OZ 2.99\nEGGS 18 CT 3.29\nTAX 0.00\nTOTAL 6.28\nVISA 6.28');
assert.equal(slip.rows.length,2);assert.equal(slip.date,d);assert.equal(slip.rows[0].qty,907.18);
const r={id:'sample',date:d,account:'Credit card',items:slip.rows,total:slip.total};
commitSlip(r);assert.throws(()=>commitSlip(r),/already saved/);const f=read('lifeosFinance3',{});
assert.equal(f.tx.length,1);assert.equal(groceryPosition(w).spent,6.28);
assert.equal(k.stock.eggs.qty,18);assert.equal(k.stock.rice.qty,907.18);
writeSlot(d,1,74,{scale:1,batch:2});
foodAction(d,1,'cook');assert.equal(k.stock.eggs.qty,12);
foodAction(d,1,'eat');foodAction(d,1,'eat');assert.equal(k.logs.length,1);
assert.equal(k.stock.eggs.qty,12);assert.equal(k.stock.rice.qty,707.18);
foodAction(d,1,'reset');assert.equal(k.stock.eggs.qty,12);
foodAction(d,1,'reset');assert.equal(k.stock.eggs.qty,18);
assert(!shopping(w).some(x=>x.needed<0));
assert.equal(reviewData(f,'2026-12').spent,6.28);
f.payCycle={anchor:'2027-01-01'};f.budget.pay=1850;
assert.equal(reviewData(f,'2027-01').checks.join(','),'2027-01-01,2027-01-15,2027-01-29');
const ledger=[['Checking','Income',1850],['Checking','Card payment',-244],['Credit card','Card payment',-244],['Checking','Transfer',-800],['Checking','Expense',-450],['Credit card','Refund',-50]].map(([account,type,delta])=>({date:d,desc:'test',account,type,delta,category:'Rent'}));
const totals=reviewData({...f,tx:ledger},'2026-12');
assert.equal(totals.income,1850);assert.equal(totals.spent,400);assert.equal(totals.net,1450);assert.equal(totals.checking,356);
for(const tab of kitchenTabs){foodTab=tab;assert(kitchenPanel().length>0)}
assert(monthReview().includes('Grocery review'));
console.log('PASS: every serving, priced budget menu, locked slots, receipts, pantry, prep, undo, groceries, monthly pay and cash flow')
`);
const {bankMatch}=vm.runInNewContext(read('week.js')+'\n'+read('statements.js')+'\n;({bankMatch})');
const receipt={date:'2026-12-18',desc:'Safeway',account:'Credit card',type:'Expense',delta:6.28,category:'Groceries',receiptId:'sample'};
const imported={...receipt,date:'2026-12-20',desc:'SAFEWAY STORE 1234',receiptId:undefined};
const matches=bankMatch([{tx:[imported]}],[receipt],{},'2026-12-01');
assert.equal(matches[0].include,false);assert.equal(matches[0].possible,true);
console.log('PASS: subsequent statement defaults to excluding nearby receipt charges');
