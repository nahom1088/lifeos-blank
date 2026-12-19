import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const {weekTotals,mondayOf}=vm.runInNewContext(fs.readFileSync('dist/week.js','utf8')+';({weekTotals,mondayOf})');
const monday=mondayOf('2027-01-03');
assert.equal(monday,'2026-12-28');
const data={start:monday,budget:{food:350},weeks:{[monday]:{items:[{k:'food',cents:2000}]}},tx:[
 ['Expense','Groceries',-15],['Expense','Rent',-1500],['Refund','Food',5],['Card payment','',-250]
].map(([type,category,delta])=>({date:'2027-01-01',type,category,delta}))};
const w=weekTotals(data,monday);
assert.equal(w.free,5077);assert.equal(w.bills,150000);
data.weeks[monday].limits={food:9000};
assert.equal(weekTotals(data,monday).free,6000);
assert.equal(weekTotals(data,'2027-01-04').free,8077);
console.log('PASS: isolated weekly limits, plans, refunds, fixed bills and payments');
