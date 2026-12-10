'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { createAccount, parseAmount } = require('./index');

test('ACC-01 and ACC-02: a new account starts at 1000.00 and reads do not change it', () => {
  const account = createAccount();
  assert.equal(account.getBalance(), 100000);
  assert.equal(account.getBalance(), 100000);
});

test('ACC-03 to ACC-05: credit whole, fractional, and zero amounts', () => {
  const account = createAccount();
  assert.equal(account.credit(50000), true);
  assert.equal(account.getBalance(), 150000);
  assert.equal(account.credit(1), true);
  assert.equal(account.getBalance(), 150001);
  assert.equal(account.credit(0), true);
  assert.equal(account.getBalance(), 150001);
});

test('ACC-06 to ACC-10: debit up to the balance and reject overdrafts', () => {
  const account = createAccount();
  assert.equal(account.debit(20000), true);
  assert.equal(account.getBalance(), 80000);
  assert.equal(account.debit(0), true);
  assert.equal(account.getBalance(), 80000);
  assert.equal(account.debit(80001), false);
  assert.equal(account.getBalance(), 80000);
  assert.equal(account.debit(80000), true);
  assert.equal(account.getBalance(), 0);
  assert.equal(account.debit(1), false);
  assert.equal(account.getBalance(), 0);
});

test('ACC-11: subsequent transactions use the latest balance', () => {
  const account = createAccount();
  assert.equal(account.credit(50000), true);
  assert.equal(account.debit(20000), true);
  assert.equal(account.getBalance(), 130000);
  assert.equal(account.debit(130000), true);
  assert.equal(account.getBalance(), 0);
});

test('ACC-12 and ACC-13: reach the maximum and reject overflow', () => {
  const account = createAccount();
  assert.equal(account.credit(parseAmount('998999.9')), true);
  assert.equal(account.credit(parseAmount('0.09')), true);
  assert.equal(account.getBalance(), 99999999);
  assert.equal(account.credit(1), false);
  assert.equal(account.getBalance(), 99999999);
});

test('ACC-16: a new account does not retain another account instance balance', () => {
  const first = createAccount();
  assert.equal(first.credit(50000), true);
  assert.equal(first.getBalance(), 150000);
  assert.equal(createAccount().getBalance(), 100000);
});

test('ACC-17: reject invalid amount input without modifying the balance', () => {
  const account = createAccount();
  for (const input of ['-1', 'abc', '1.001', '1000000.00', '']) {
    assert.equal(parseAmount(input), null, input);
  }
  for (const amount of [-1, 0.1, 100000000, NaN]) {
    assert.throws(() => account.credit(amount), RangeError);
    assert.throws(() => account.debit(amount), RangeError);
  }
  assert.equal(account.getBalance(), 100000);
});

test('ACC-18: accept the full precision of a long decimal amount', () => {
  const account = createAccount();
  assert.equal(parseAmount('998999.99'), 99899999);
  assert.equal(account.credit(parseAmount('998999.99')), true);
  assert.equal(account.getBalance(), 99999999);
});
