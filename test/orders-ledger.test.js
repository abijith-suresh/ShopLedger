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

test('CURRENT BEHAVIOUR: default order history sorts newest first', () => {
  assert.deepEqual(orders.list(orderDb).map(order => order.id), [1008, 1004, 1001]);
});

test('CURRENT BEHAVIOUR: ISO date filters match calendar dates', () => {
  const january = orders.list(orderDb, { from: '2022-01-01', to: '2022-01-31' });
  assert.deepEqual(january.map(order => order.id), [1004]);

  const lateJanuary = orders.list(orderDb, { from: '2022-01-16', to: '2022-01-29' });
  assert.deepEqual(lateJanuary.map(order => order.id), []);
});

test('CURRENT BEHAVIOUR: normalizeDateKey keeps ISO input sortable', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
});

test('CURRENT BEHAVIOUR: normalizeDateKey converts trimmed day-first input and accepts empty input', () => {
  assert.equal(dates.normalizeDateKey(' 30/01/2022 '), '2022-01-30');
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

test('CURRENT BEHAVIOUR: string settlement adds to the settled total', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 42, '500');

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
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

test('CURRENT BEHAVIOUR: non-numeric settlement text is rejected without changing the ledger', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 42, 'invalid');

  assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
  assert.deepEqual(db, settlementDb());
});

test('order history uses calendar dates and khata accepts only valid payments', () => {
  const historyDb = {
    orders: [...orderDb.orders, { id: 1009, date: '15/03/2022' }]
  };
  const db = settlementDb();
  const payment = ledger.recordSettlement(db, 42, '500');
  const invalid = ledger.recordSettlement(db, 42, 'invalid');

  assert.deepEqual({
    newestFirst: orders.list(historyDb).map(order => order.id),
    january: orders.list(orderDb, {
      from: '2022-01-01', to: '2022-01-31'
    }).map(order => order.id),
    paymentAccepted: payment.ok,
    invalidAccepted: invalid.ok,
    totalSettled: db.customers[0].totalSettled,
    balance: db.customers[0].balance,
    receipts: db.settlements.map(settlement => settlement.amount)
  }, {
    newestFirst: [1009, 1008, 1004, 1001],
    january: [1004],
    paymentAccepted: true,
    invalidAccepted: false,
    totalSettled: 1700,
    balance: 732.01,
    receipts: [500]
  });
});
