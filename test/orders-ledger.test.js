const test = require('node:test');
const assert = require('node:assert/strict');

const dates = require('../lib/dates');
const ledger = require('../lib/ledger');
const orders = require('../lib/orders');

const orderDb = {
  orders: [
    { id: 1008, date: '15/03/2022' },
    { id: 1004, date: '30/01/2022' },
    { id: 1001, date: '28/12/2021' }
  ]
};

function settlementDb() {
  return {
    customers: [{
      id: 42,
      name: 'Sample Customer',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('CURRENT BEHAVIOUR: default order history sorts by day-first text', () => {
  assert.deepEqual(orders.list(orderDb).map(order => order.id), [1004, 1001, 1008]);
});

test('CURRENT BEHAVIOUR: ISO date filters compare day-first text', () => {
  const january = orders.list(orderDb, { from: '2022-01-01', to: '2022-01-31' });
  assert.deepEqual(january.map(order => order.id), [1004, 1001, 1008]);

  const lateJanuary = orders.list(orderDb, { from: '2022-01-16', to: '2022-01-29' });
  assert.deepEqual(lateJanuary.map(order => order.id), [1001]);
});

test('CURRENT BEHAVIOUR: normalizeDateKey returns a day-first key for ISO input', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
});

test('CURRENT BEHAVIOUR: normalizeDateKey trims day-first input and accepts empty input', () => {
  assert.equal(dates.normalizeDateKey(' 30/01/2022 '), '30/01/2022');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: numeric settlement adds to the settled total', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 42, 500);

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.deepEqual(db.settlements, [result.settlement]);
  assert.equal(db.nextSettlementId, 502);
});

test('CURRENT BEHAVIOUR: string settlement concatenates the settled total', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 42, '500');

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, '1200500');
  assert.equal(db.customers[0].balance, -1198067.99);
  assert.equal(result.settlement.amount, 500);
  assert.deepEqual(db.settlements, [result.settlement]);
});

for (const [label, amount] of [['zero', 0], ['negative', -500]]) {
  test(`CURRENT BEHAVIOUR: ${label} settlement is rejected without changing the ledger`, () => {
    const db = settlementDb();
    const result = ledger.recordSettlement(db, 42, amount);

    assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
    assert.deepEqual(db, settlementDb());
  });
}

test('CURRENT BEHAVIOUR: non-numeric settlement text is accepted and produces NaN', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 42, 'invalid');

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, '1200invalid');
  assert.equal(db.customers[0].balance, NaN);
  assert.equal(result.settlement.amount, NaN);
  assert.deepEqual(db.settlements, [result.settlement]);
});
