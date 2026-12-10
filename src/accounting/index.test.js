'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');

function runApp(input) {
  const result = spawnSync(process.execPath, [path.join(__dirname, 'index.js')], {
    input,
    encoding: 'utf8',
    timeout: 5000,
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  return result;
}

test('views and updates the shared balance across menu operations', () => {
  const { stdout } = runApp('1\n2\n0\n2\n500.00\n3\n200.00\n1\n4\n');
  assert.match(stdout, /Current balance: 1000\.00/);
  assert.match(stdout, /Amount credited\. New balance: 1000\.00/);
  assert.match(stdout, /Amount credited\. New balance: 1500\.00/);
  assert.match(stdout, /Amount debited\. New balance: 1300\.00/);
  assert.match(stdout, /Current balance: 1300\.00/);
  assert.match(stdout, /Exiting the program\. Goodbye!/);
});

test('permits exact and zero debits but rejects overdrafts without changing the balance', () => {
  const { stdout } = runApp('3\n1000.01\n1\n3\n1000.00\n3\n0\n3\n0.01\n1\n4\n');
  assert.equal((stdout.match(/Insufficient funds for this debit\./g) || []).length, 2);
  assert.match(stdout, /Current balance: 1000\.00/);
  assert.match(stdout, /Amount debited\. New balance: 0\.00/);
  assert.match(stdout, /Current balance: 0\.00/);
});

test('handles cents and rejects overflow without changing the maximum balance', () => {
  const { stdout, stderr } = runApp('2\n998999.99\n2\n0.01\n1\n4\n');
  assert.match(stdout, /Amount credited\. New balance: 999999\.99/);
  assert.match(stderr, /Credit exceeds the maximum balance\. Balance unchanged\./);
  assert.match(stdout, /Current balance: 999999\.99/);
});

test('rejects invalid input and retries without changing the balance', () => {
  const { stdout, stderr } = runApp('9\nx\n2\n-1\n1.001\nabc\n1000000.00\n0.01\n1\n4\n');
  assert.equal((stdout.match(/Invalid choice, please select 1-4\./g) || []).length, 2);
  assert.equal((stderr.match(/Invalid amount\./g) || []).length, 4);
  assert.match(stdout, /Current balance: 1000\.01/);
});

test('ACC-01, ACC-02, ACC-14 and ACC-15: menu, repeated views, invalid choice and exit', () => {
  const { stdout } = runApp('9\n1\n1\n4\n');
  assert.match(stdout, /1\. View Balance\n2\. Credit Account\n3\. Debit Account\n4\. Exit/);
  assert.equal((stdout.match(/Current balance: 1000\.00/g) || []).length, 2);
  assert.equal((stdout.match(/Account Management System/g) || []).length, 4);
  assert.match(stdout, /Invalid choice, please select 1-4\./);
  assert.match(stdout, /Exiting the program\. Goodbye!\s*$/);
});

test('starts with a fresh balance and exits on closed input', () => {
  runApp('2\n500\n4\n');
  const { stdout, stderr } = runApp('1\n2\n');
  assert.match(stdout, /Current balance: 1000\.00/);
  assert.match(stderr, /Input closed\. Exiting the program\./);
});
