# COBOL Account Management System

## Purpose

This directory documents the COBOL account management program in
[`src/cobol/`](../src/cobol/). The program provides a menu to view, credit, and
debit one account balance.

Despite the student-account context, the COBOL program does not store student
names, IDs, or separate balances per student. It manages one shared balance in
memory and does not save it to a file or database.

## COBOL programs

| File | Program ID | Purpose and key functions |
|---|---|---|
| [`main.cob`](../src/cobol/main.cob) | `MainProgram` | Displays the menu, accepts a numeric choice, and calls `Operations` with `TOTAL ` (view), `CREDIT`, or `DEBIT `. Choice 4 exits; other choices display an invalid-choice message and return to the menu. |
| [`operations.cob`](../src/cobol/operations.cob) | `Operations` | Implements the account actions. It reads the balance for a view; for a credit, it accepts an amount, reads the balance, adds the amount, and writes the result; for a debit, it reads the balance and only subtracts and writes when the balance is at least the requested amount. |
| [`data.cob`](../src/cobol/data.cob) | `DataProgram` | Owns `STORAGE-BALANCE` and provides `READ` and `WRITE` operations. `READ` copies the stored value to the caller's balance parameter; `WRITE` copies the caller's balance into storage. |

`MainProgram` routes menu selections to `Operations`, which calls
`DataProgram` to read or update the balance. Each program returns to its caller
with `GOBACK` (the main program terminates with `STOP RUN`).

## Account rules and behavior

- The stored balance starts at `1000.00` for each program run. Updates remain
  available to later operations in that run, but are lost when the process
  ends.
- Balance and amount fields use `PIC 9(6)V99`, an unsigned numeric field with
  six integer digits and two decimal places. No currency is specified.
- Credits add the entered amount to the current balance. The program does not
  explicitly reject zero or check for a balance overflow.
- A debit succeeds when the balance is greater than or equal to the entered
  amount, so debiting the exact balance is allowed. A debit above the balance
  displays `Insufficient funds for this debit.` and does not update storage.
- Menu choices outside 1-4 display `Invalid choice, please select 1-4.` and
  leave the balance unchanged.
- The source does not define explicit validation for malformed, negative,
  over-precision, or out-of-range amount input. Such input behavior may depend
  on the COBOL runtime; do not assume these cases are safely rejected.
- Unknown operation codes passed directly to `Operations` or `DataProgram`
  have no explicit error handling and are ignored.

See [`TESTPLAN.md`](./TESTPLAN.md) for behavior-focused test cases and
stakeholder questions about student-specific accounts, persistence, and input
validation.

## Node.js application

The equivalent menu application is in [`src/accounting/`](../src/accounting/).
It requires Node.js 18 or later and uses only built-in modules; no external
packages are required.

```sh
cd src/accounting
npm install
npm start
```

Run `npm test` from the same directory, or launch **Launch Node.js accounting
app** from VS Code's Run and Debug view.

The Node.js version keeps one in-memory balance and performs arithmetic in
integer cents. It accepts nonnegative amounts with up to six integer digits
and two decimal places, including zero. Invalid amounts are reported and
requested again. Unlike the COBOL runtime's input truncation and unchecked
overflow, it accepts full-precision values such as `998999.99` and rejects
credits that would exceed `999999.99`, leaving the balance unchanged.

## Application data flow

```mermaid
sequenceDiagram
    actor User
    participant Main as MainProgram
    participant Ops as Operations
    participant Data as DataProgram

    Note over Data: STORAGE-BALANCE starts at 1000.00
    loop Until the user selects exit
        Main->>User: Display menu
        User->>Main: Select an option
        alt 1 - View balance
            Main->>Ops: Call with TOTAL
            Ops->>Data: READ balance
            Data-->>Ops: Stored balance
            Ops->>User: Display current balance
            Ops-->>Main: Return
        else 2 - Credit account
            Main->>Ops: Call with CREDIT
            Ops->>User: Request credit amount
            User->>Ops: Enter amount
            Ops->>Data: READ balance
            Data-->>Ops: Stored balance
            Note over Ops: Add amount to balance
            Ops->>Data: WRITE new balance
            Data-->>Ops: Return
            Ops->>User: Display new balance
            Ops-->>Main: Return
        else 3 - Debit account
            Main->>Ops: Call with DEBIT
            Ops->>User: Request debit amount
            User->>Ops: Enter amount
            Ops->>Data: READ balance
            Data-->>Ops: Stored balance
            alt Balance is at least the amount
                Note over Ops: Subtract amount from balance
                Ops->>Data: WRITE new balance
                Data-->>Ops: Return
                Ops->>User: Display new balance
            else Insufficient funds
                Ops->>User: Display insufficient funds message
            end
            Ops-->>Main: Return
        else 4 - Exit
            Note over Main: Set exit flag
        else Invalid choice
            Main->>User: Display invalid choice message
        end
        Main->>User: Display goodbye message
    end
    Note over Data: Balance is not saved after the process ends
```
