# Student Account Test Plan

## Purpose and scope

Use this plan to validate the existing COBOL behavior with business stakeholders
and to guide future Node.js unit and integration tests. The application manages
one in-memory balance, not separate identified student accounts. It has no
file or database persistence. Confirm which existing behaviors should be
preserved before treating this plan as a specification for the new app.

Unless stated otherwise, start a fresh application process for each case. The
initial balance is 1,000.00. Amounts and balances have six integer digits and
two decimal places; no currency is specified. The examples below use decimal
input, and monetary results are shown as values rather than requiring identical
display formatting in Node.js. Enter amounts without thousands separators;
commas in expected values are for readability. Menu-driven cases can become
integration tests; the module cases at the end can guide unit tests.

Leave **Actual Result** and **Status** blank until the case is executed and
reviewed. Record the runtime/compiler and any stakeholder decisions in
**Comments**. For cases marked for investigation, agree on the expected behavior
before assigning Pass or Fail.

## Test cases

| Test Case ID | Test Case Description | Pre-conditions | Test Steps | Expected Result | Actual Result | Status (Pass/Fail) | Comments |
|---|---|---|---|---|---|---|---|
| ACC-01 | Show the menu and initial balance | Fresh process | 1. Start the app. 2. Select 1. | The menu offers view, credit, debit and exit. The current balance is 1,000.00; the menu is shown again. | | | |
| ACC-02 | Repeated balance inquiries do not change the balance | Fresh process | 1. Select 1 twice. | Both inquiries show 1,000.00. | | | |
| ACC-03 | Credit an account | Fresh process | 1. Select 2 and enter 500.00. 2. Select 1. | A credit confirmation reports 1,500.00; the subsequent inquiry also shows 1,500.00. | | | |
| ACC-04 | Credit a fractional amount | Fresh process | 1. Select 2 and enter 0.01. 2. Select 1. | The confirmation and subsequent inquiry show 1,000.01. | | | |
| ACC-05 | Credit zero | Fresh process | 1. Select 2 and enter 0.00. 2. Select 1. | The app reports a successful credit and the balance remains 1,000.00. | | | Confirm whether zero-value transactions should be allowed in Node.js. |
| ACC-06 | Debit less than the balance | Fresh process | 1. Select 3 and enter 200.00. 2. Select 1. | A debit confirmation reports 800.00; the subsequent inquiry also shows 800.00. | | | |
| ACC-07 | Debit the entire balance | Fresh process | 1. Select 3 and enter `1000.00`. 2. Select 1. | The debit succeeds and the balance becomes 0.00. | | | The comparison permits an amount equal to the balance. |
| ACC-08 | Reject a debit one cent above the balance | Fresh process | 1. Select 3 and enter `1000.01`. 2. Select 1. | The app displays `Insufficient funds for this debit.` and the balance remains 1,000.00. | | | No write occurs on the insufficient-funds path. |
| ACC-09 | Debit zero | Fresh process | 1. Select 3 and enter 0.00. 2. Select 1. | The app reports a successful debit and the balance remains 1,000.00. | | | Confirm whether zero-value transactions should be allowed in Node.js. |
| ACC-10 | Reject a positive debit from a zero balance | Fresh process | 1. Debit `1000.00`. 2. Debit 0.01. 3. Select 1. | The first debit succeeds; the second reports insufficient funds; the balance remains 0.00. | | | |
| ACC-11 | Use the latest balance across multiple operations | Fresh process | 1. Credit 500.00. 2. Debit 200.00. 3. View the balance. 4. Debit `1300.00`. 5. View the balance. | The balance is 1,300.00 after the first two transactions; the next debit succeeds and the final balance is 0.00. | | | Checks read-before-update and in-process state retention. |
| ACC-12 | Reach the maximum representable balance | Fresh process | 1. Credit `998999.9`. 2. Credit `0.09`. 3. Select 1. | The credits succeed and the balance is 999,999.99. | | | Split the credit to avoid the runtime input truncation described in ACC-18. |
| ACC-13 | Credit beyond the representable balance | Fresh process | 1. Credit `998999.9`, then `0.09`. 2. Credit `0.01`. 3. Select 1. | The source has no overflow check. With GnuCOBOL 3.1.2 in this workspace, the last credit reports success and the subsequent balance is 0.00; verify on the target COBOL runtime. | | | Confirm the desired overflow policy for Node.js; do not assume rejection is current behavior. |
| ACC-14 | Handle an unsupported numeric menu choice | Fresh process | 1. Enter 9 at the menu. 2. Select 1. | The app displays `Invalid choice, please select 1-4.`, shows the menu again, and the balance is still 1,000.00. | | | |
| ACC-15 | Exit the app | Fresh process | 1. Select 4. | The app displays `Exiting the program. Goodbye!` and terminates without showing another menu. | | | |
| ACC-16 | Restart after a balance change | Fresh process | 1. Credit 500.00. 2. Exit. 3. Start a new process and select 1. | The new process shows 1,000.00, not 1,500.00. | | | State is held in working storage only; confirm persistence requirements for Node.js. |
| ACC-17 | Investigate malformed or out-of-range input | Fresh process for each input | Try a nonnumeric menu choice; separately try a negative amount, nonnumeric amount, more than two decimal places, and an amount exceeding 999,999.99. Record the displayed result and subsequent balance for each. | The source has no explicit amount validation or error handling for these inputs; conversion and results may depend on the COBOL runtime. Establish observed results and agree on the desired rules before asserting a Node.js result. | | | Do not assume invalid input is rejected. Include the exact input and runtime in the execution record. |
| ACC-18 | Investigate a long decimal amount entered at the prompt | Fresh process | 1. Credit `998999.99`. 2. Select 1. | With GnuCOBOL 3.1.2 in this workspace, the reported and stored balance is 999,999.90, rather than 999,999.99; verify on the target runtime. | | | The entered text exceeds the eight-character amount field; confirm how Node.js should handle it. |
| MOD-01 | Read and write the stored balance | Fresh DataProgram instance; module-level test harness | 1. Call `READ` with a balance parameter. 2. Call `WRITE` with 42.50. 3. Call `READ` again. | The first read returns 1,000.00; the second returns 42.50. Write copies the supplied balance to storage; read copies storage to the caller's balance. | | | Directly exercises the data module independently of the menu. |
| MOD-02 | Handle an unrecognized data operation | Fresh DataProgram instance; module-level test harness | 1. Set the caller's balance to 42.50 and call DataProgram with an unrecognized operation code. 2. Read the stored balance. | The unrecognized operation leaves the caller's balance at 42.50 and storage at 1,000.00; no error is displayed by DataProgram. | | | Confirm whether the Node.js equivalent should report an error instead. |
| MOD-03 | Handle an unrecognized account operation | Fresh Operations and DataProgram instances; module-level test harness | 1. Call Operations with an unrecognized operation code. 2. Read the stored balance. | Operations returns without prompting, displaying an operation result, or changing the stored balance, which remains 1,000.00. | | | This path is not reachable through a valid menu selection; confirm the desired Node.js behavior. |

## Stakeholder decisions

- Should balances remain a single shared in-memory value, or be associated with
  individual students and persisted across restarts?
- Should zero transactions be allowed? What rules apply to negative, malformed,
  over-precision and out-of-range inputs?
- What should happen when a credit would exceed 999,999.99? The current source
  does not explicitly detect overflow.
- Should unknown operations be silently ignored, as in the current modules, or
  return an explicit error? What currency and display format are required?

## Node.js test mapping

Run `npm test` from `src/accounting`. The unit tests cover account calculations
and amount parsing; the CLI tests cover menu behavior and process restarts.
The COBOL modules' `READ`, `WRITE`, and operation-code interfaces (MOD-01 to
MOD-03) do not exist in the Node.js application, so those module cases are not
directly applicable. Account reads and updates are tested through its account
API instead.

The Node.js expectations intentionally differ for ACC-13, ACC-17, and ACC-18:
overflow credits are rejected without changing the balance, invalid amounts are
rejected and retried, and `998999.99` is accepted at full precision. The COBOL
expectations in the table remain unchanged for stakeholder comparison.
