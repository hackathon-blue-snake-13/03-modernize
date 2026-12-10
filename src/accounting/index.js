'use strict';

const readline = require('node:readline');

const MAX_BALANCE = 99999999;
const INITIAL_BALANCE = 100000;

function parseAmount(input) {
  const match = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match) {
    return null;
  }
  return Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0'));
}

function formatAmount(cents) {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

function createAccount() {
  let balance = INITIAL_BALANCE;

  function validateAmount(amount) {
    if (!Number.isInteger(amount) || amount < 0 || amount > MAX_BALANCE) {
      throw new RangeError('Amount must be a nonnegative integer number of cents within the supported range.');
    }
  }

  return {
    getBalance() {
      return balance;
    },
    credit(amount) {
      validateAmount(amount);
      if (balance + amount > MAX_BALANCE) {
        return false;
      }
      balance += amount;
      return true;
    },
    debit(amount) {
      validateAmount(amount);
      if (balance < amount) {
        return false;
      }
      balance -= amount;
      return true;
    },
  };
}

async function main() {
  const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  const lines = input[Symbol.asyncIterator]();
  const account = createAccount();

  async function readLine(prompt) {
    console.log(prompt);
    const result = await lines.next();
    return result.done ? null : result.value;
  }

  try {
    while (true) {
      console.log('--------------------------------');
      console.log('Account Management System');
      console.log('1. View Balance');
      console.log('2. Credit Account');
      console.log('3. Debit Account');
      console.log('4. Exit');
      console.log('--------------------------------');
      const choice = await readLine('Enter your choice (1-4): ');
      if (choice === null) {
        console.error('Input closed. Exiting the program.');
        return;
      }

      switch (choice.trim()) {
        case '1':
          console.log(`Current balance: ${formatAmount(account.getBalance())}`);
          break;
        case '2':
        case '3': {
          let amount;
          do {
            const value = await readLine(
              choice.trim() === '2' ? 'Enter credit amount: ' : 'Enter debit amount: '
            );
            if (value === null) {
              console.error('Input closed. Exiting the program.');
              return;
            }
            amount = parseAmount(value);
            if (amount === null) {
              console.error('Invalid amount. Enter up to six digits and at most two decimal places.');
            }
          } while (amount === null);

          if (choice.trim() === '2') {
            if (!account.credit(amount)) {
              console.error('Credit exceeds the maximum balance. Balance unchanged.');
            } else {
              console.log(`Amount credited. New balance: ${formatAmount(account.getBalance())}`);
            }
          } else if (account.debit(amount)) {
            console.log(`Amount debited. New balance: ${formatAmount(account.getBalance())}`);
          } else {
            console.log('Insufficient funds for this debit.');
          }
          break;
        }
        case '4':
          console.log('Exiting the program. Goodbye!');
          return;
        default:
          console.log('Invalid choice, please select 1-4.');
      }
    }
  } finally {
    input.close();
  }
}

module.exports = { createAccount, parseAmount };

if (require.main === module) {
  main().catch((error) => {
    console.error('Account management failed:', error);
    process.exitCode = 1;
  });
}
