import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const code = fs.readFileSync('dist/initial-profile.js', 'utf8');
const data = new Map([['other', 'keep me']]);
let starts = 0;
let fail = true;
const run = () => vm.runInNewContext(code, {
  localStorage: {
    getItem: key => data.get(key) ?? null,
    removeItem: key => data.delete(key),
    setItem(key, value) {
      if (fail && key === 'lifeosRoutine3') throw Error('synthetic storage failure');
      data.set(key, value);
    }
  },
  document: {
    title: '',
    querySelector: () => ({textContent: ''}),
    createElement: () => ({}),
    body: {
      appendChild(element) {
        assert.equal(element.src, 'app.js?blank=1');
        starts++;
      }
    }
  }
});

run();
assert.equal(starts, 0);
for (const key of ['lifeosCore3', 'lifeosFinance3', 'lifeosRoutine3']) {
  assert.equal(data.has(key), false);
}
assert.equal(data.get('other'), 'keep me');

fail = false;
run();
assert.equal(starts, 1);
const core = JSON.parse(data.get('lifeosCore3'));
const finance = JSON.parse(data.get('lifeosFinance3'));
const routine = JSON.parse(data.get('lifeosRoutine3'));

for (const key of ['score', 'limit', 'reported', 'promo', 'pay', 'bonus']) {
  assert.equal(core[key], 0, key);
}
assert.deepEqual(core.goals, []);
assert.deepEqual(core.logs, []);
assert.deepEqual(core.cards, []);
assert.equal(core.journal, '');
assert.equal(core.extra.calories, 0);
assert.equal(core.extra.protein, 0);
assert.equal(core.extra.weightStart, 0);
assert.equal(core.extra.weightTarget, 0);
assert.deepEqual(core.extra.meals, {});

for (const key of ['checking', 'secondChecking', 'card', 'hysa', 'retirement']) {
  assert.equal(finance[key], 0, key);
}
assert.deepEqual(finance.tx, []);
assert.deepEqual(finance.weeks, {});
assert(Object.values(finance.budget).every(value => value === 0));
assert.deepEqual(routine.checks, {});
assert.equal(data.get('other'), 'keep me');

data.set('lifeosCore3', 'new entry');
run();
assert.equal(starts, 2);
assert.equal(data.get('lifeosCore3'), 'new entry');
assert.equal(data.get('other'), 'keep me');

console.log('PASS: blank seed, rollback, empty records and later-entry preservation');
