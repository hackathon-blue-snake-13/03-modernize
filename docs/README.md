# COBOL Account Management System - Documentation

## Overview

This documentation covers the COBOL-based student account management system. The system provides core functionality for managing student account balances, including viewing balances, crediting accounts, and debiting accounts with proper validation and business rule enforcement.

## System Architecture

The system follows a modular architecture with three primary COBOL programs that work together:

```
MainProgram (Entry Point)
    ↓
  Operations (Business Logic)
    ↓
  DataProgram (Data Storage & Access)
```

## COBOL Files

### 1. main.cob - Main Program (Entry Point)

**Program ID:** `MainProgram`

**Purpose:**
The main program serves as the entry point for the student account management system. It provides an interactive menu-driven interface for users to perform account operations.

**Key Functions:**

- **Menu Display & User Interaction**
  - Displays a numbered menu with account management options
  - Accepts user input for menu selection (1-4)
  - Validates user choices and routes to appropriate operations

- **User Choice Routing**
  - **Option 1:** View Account Balance - Calls Operations with 'TOTAL ' operation
  - **Option 2:** Credit Account - Calls Operations with 'CREDIT' operation
  - **Option 3:** Debit Account - Calls Operations with 'DEBIT ' operation
  - **Option 4:** Exit Program - Terminates the application

**Variables:**

| Variable | Type | Purpose |
|----------|------|---------|
| `USER-CHOICE` | Numeric (PIC 9) | Stores the user's menu selection (1-4) |
| `CONTINUE-FLAG` | Alphanumeric (PIC X(3)) | Controls the main loop (YES/NO) |

**Business Rules:**

- Menu options are 1-4; invalid entries display an error message and loop
- Program continues until user selects option 4 (Exit)
- Each operation is performed via CALL to the Operations program
- Graceful exit with confirmation message

**Data Flow:**

1. User selects menu option
2. EVALUATE statement routes to appropriate CALL
3. Operation string passed to 'Operations' program
4. Loop continues until CONTINUE-FLAG set to 'NO'

---

### 2. operations.cob - Business Logic Module

**Program ID:** `Operations`

**Purpose:**
The Operations program implements the core business logic for account management. It processes different operation types (View Balance, Credit, Debit) and coordinates with the DataProgram for data persistence.

**Key Functions:**

- **View Balance (TOTAL)**
  - Retrieves current balance from DataProgram
  - Displays current account balance to user

- **Credit Account (CREDIT)**
  - Accepts amount input from user
  - Retrieves current balance
  - Adds credit amount to balance
  - Persists updated balance to storage
  - Displays confirmation with new balance

- **Debit Account (DEBIT)**
  - Accepts amount input from user
  - Retrieves current balance
  - **Validates sufficient funds** before processing
  - Subtracts debit amount from balance only if sufficient funds available
  - Persists updated balance to storage
  - Displays confirmation with new balance or insufficient funds error

**Variables:**

| Variable | Type | Purpose |
|----------|------|---------|
| `OPERATION-TYPE` | Alphanumeric (PIC X(6)) | Stores the operation being performed |
| `AMOUNT` | Numeric (PIC 9(6)V99) | Stores the transaction amount |
| `FINAL-BALANCE` | Numeric (PIC 9(6)V99) | Current account balance (initialized to 1000.00) |
| `PASSED-OPERATION` | Alphanumeric (PIC X(6)) | Linkage section parameter from MainProgram |

**Business Rules:**

1. **Balance Range:** Account balances are stored as 6-digit numbers with 2 decimal places (PIC 9(6)V99)
   - Maximum balance: 999,999.99
   - Minimum balance: 0.00

2. **Credit Operations:**
   - Any positive amount can be credited
   - Balance is updated immediately
   - No upper limit enforced (amount must be <= 999,999.99)

3. **Debit Operations (Critical Business Rule):**
   - **Overdraft Prevention:** Debit operations MUST check available balance
   - Debit is ONLY processed if `FINAL-BALANCE >= AMOUNT`
   - If insufficient funds, error message displayed and balance remains unchanged
   - No overdrafts allowed

4. **Data Persistence:**
   - READ operation: Retrieves balance from DataProgram storage
   - WRITE operation: Persists balance to DataProgram storage
   - Each operation completes with GOBACK to calling program

**Data Flow:**

1. Receives OPERATION-TYPE from MainProgram
2. Evaluates operation type:
   - For TOTAL: READ balance and display
   - For CREDIT: Accept input → READ → ADD → WRITE → Display
   - For DEBIT: Accept input → READ → VALIDATE → SUBTRACT → WRITE → Display or Error

---

### 3. data.cob - Data Storage & Access Module

**Program ID:** `DataProgram`

**Purpose:**
The DataProgram provides a simple persistent storage layer for account data. It implements a read/write pattern to manage the account balance stored in working storage.

**Key Functions:**

- **Read Operation (READ)**
  - Retrieves current balance from internal storage
  - Returns balance to calling program

- **Write Operation (WRITE)**
  - Accepts new balance value from calling program
  - Updates internal storage with new balance
  - Persists for subsequent operations

**Variables:**

| Variable | Type | Purpose |
|----------|------|---------|
| `STORAGE-BALANCE` | Numeric (PIC 9(6)V99) | Persistent account balance storage (initialized to 1000.00) |
| `OPERATION-TYPE` | Alphanumeric (PIC X(6)) | Stores the operation type |
| `PASSED-OPERATION` | Alphanumeric (PIC X(6)) | Linkage parameter for operation type |
| `BALANCE` | Numeric (PIC 9(6)V99) | Linkage parameter for balance value |

**Business Rules:**

1. **Initial Balance:** Default account balance is 1000.00
2. **Storage Mechanism:** Balance persists in WORKING-STORAGE during program execution
3. **Operation Types Supported:**
   - `READ  ` (6 characters padded) - Returns stored balance
   - `WRITE ` (6 characters padded) - Updates stored balance

**Data Persistence:**

- Balance stored in `STORAGE-BALANCE` throughout program execution
- READ: Copies `STORAGE-BALANCE` → `BALANCE` (output to caller)
- WRITE: Copies `BALANCE` (input from caller) → `STORAGE-BALANCE`
- Changes persist across multiple operations in same program run

**Data Flow:**

1. Receives PASSED-OPERATION and optional BALANCE
2. Checks operation type
3. For READ: Moves STORAGE-BALANCE to BALANCE parameter
4. For WRITE: Moves BALANCE parameter to STORAGE-BALANCE
5. Returns control to caller with GOBACK

---

## System Flow Diagram

```
┌─────────────────────────────────────────┐
│   MainProgram                           │
│   - Display Menu                        │
│   - Accept User Choice                  │
│   - Route to Operations                 │
└──────────────┬──────────────────────────┘
               │
               ├─→ CALL Operations('TOTAL ')
               │   └─→ CALL DataProgram('READ', BALANCE)
               │       └─→ Display Current Balance
               │
               ├─→ CALL Operations('CREDIT')
               │   ├─→ Accept Amount
               │   ├─→ CALL DataProgram('READ', BALANCE)
               │   ├─→ ADD Amount to BALANCE
               │   ├─→ CALL DataProgram('WRITE', BALANCE)
               │   └─→ Display New Balance
               │
               ├─→ CALL Operations('DEBIT ')
               │   ├─→ Accept Amount
               │   ├─→ CALL DataProgram('READ', BALANCE)
               │   ├─→ IF BALANCE >= Amount THEN
               │   │   ├─→ SUBTRACT Amount from BALANCE
               │   │   ├─→ CALL DataProgram('WRITE', BALANCE)
               │   │   └─→ Display New Balance
               │   └─→ ELSE
               │       └─→ Display Insufficient Funds Error
               │
               └─→ REPEAT until Exit Selected
```

## Business Rules Summary

### Account Balance Management

| Rule | Details | Enforcement |
|------|---------|-------------|
| **Initial Balance** | All accounts start with 1000.00 | Hardcoded in DataProgram & Operations |
| **Balance Format** | COBOL PIC 9(6)V99 (Max: 999,999.99) | Data type definition |
| **Credit Operations** | Add any amount to balance | Operations program ADD logic |
| **Debit Operations** | Only deduct if funds available | Operations program IF condition |
| **Overdraft Prevention** | Never allow negative balance | Debit validation: FINAL-BALANCE >= AMOUNT |
| **Minimum Balance** | Account cannot go below 0.00 | Implicit through overdraft prevention |

### Data Integrity

- Single-threaded sequential processing ensures data consistency
- Each transaction completes atomically (READ → MODIFY → WRITE)
- Balance persists across multiple operations in same run
- No rollback mechanism (data persists even if subsequent operation fails)

### User Input Validation

| Input | Validation | Location |
|-------|-----------|----------|
| Menu Choice | Must be 1-4; invalid loops with error message | MainProgram EVALUATE |
| Credit Amount | Numeric; accepted as-is (no max limit enforced in UI) | Operations ACCEPT |
| Debit Amount | Numeric; must be <= current balance | Operations IF condition |

---

## Integration Points

### Program Calling Conventions

**MainProgram → Operations:**
```cobol
CALL 'Operations' USING 'TOTAL ' | 'CREDIT' | 'DEBIT '
```

**Operations ↔ DataProgram:**
```cobol
CALL 'DataProgram' USING 'READ' | 'WRITE', BALANCE
```

### Linkage Section Parameters

- Operations program receives operation type string from MainProgram
- Operations passes operation type and balance to DataProgram
- DataProgram returns updated balance via linkage parameter

---

## Error Handling

| Scenario | Handling | Message |
|----------|----------|---------|
| Invalid menu selection | Loop and display error | "Invalid choice, please select 1-4." |
| Insufficient funds for debit | Cancel operation, preserve balance | "Insufficient funds for this debit." |
| Program exit | Graceful termination | "Exiting the program. Goodbye!" |

---

## Modernization Considerations

This system demonstrates several characteristics of legacy COBOL applications:

1. **Limited Data Structures:** Uses flat data types and simple variables
2. **Program-to-Program Communication:** Relies on CALL statements with parameter passing
3. **Sequential Processing:** Menu-driven, single-user model
4. **Persistent Storage:** Currently uses in-memory WORKING-STORAGE (not database-backed)
5. **Business Logic in Procedures:** Account rules embedded directly in program logic

**Potential Modernization Areas:**

- Migrate to database-backed storage (SQL, NoSQL)
- Implement transaction logging and audit trails
- Add concurrent access control and transaction isolation
- Develop RESTful API layer for integration
- Add comprehensive input validation and error handling
- Implement role-based access control
- Create data validation at schema level
- Add unit testing and regression testing frameworks

---

## Usage Guide

### Running the Program

1. Start the MainProgram
2. Select option from menu:
   - `1`: View current balance
   - `2`: Credit account (add funds)
   - `3`: Debit account (withdraw funds) with overdraft protection
   - `4`: Exit program

### Sample Session

```
--------------------------------
Account Management System
1. View Balance
2. Credit Account
3. Debit Account
4. Exit
--------------------------------
Enter your choice (1-4): 1
Current balance: 1000.00

Enter your choice (1-4): 2
Enter credit amount: 500
Amount credited. New balance: 1500.00

Enter your choice (1-4): 3
Enter debit amount: 200
Amount debited. New balance: 1300.00

Enter your choice (1-4): 3
Enter debit amount: 2000
Insufficient funds for this debit.

Enter your choice (1-4): 4
Exiting the program. Goodbye!
```

---

## Technical Specifications

### Language & Standards

- **Language:** COBOL (COmmon Business-Oriented Language)
- **Record Format:** Free-form COBOL (source code uses column-independent format)
- **Compilation Target:** Standard COBOL compatible with GnuCOBOL, IBM COBOL, or equivalent

### Data Types Summary

| Type | Format | Usage | Range |
|------|--------|-------|-------|
| Numeric Integer | PIC 9 | Menu choices | 1-4 |
| Numeric Decimal | PIC 9(6)V99 | Monetary amounts | 0.00 - 999,999.99 |
| Alphanumeric | PIC X(3), PIC X(6) | Flags, operation codes | Strings |

### Program Size & Scope

- **Total Lines:** ~100 lines across 3 programs
- **Storage per Program:** < 1KB working storage each
- **Execution Context:** Single-process, synchronous

---

## Maintenance Notes

### Key Areas for Support

1. **Balance Validation:** Ensure PIC 9(6)V99 format maintained for all balance fields
2. **Operation Codes:** Maintain exact 6-character format with padding (e.g., 'TOTAL ', 'DEBIT ')
3. **Initial Balance:** Default 1000.00 set in both Operations and DataProgram
4. **Debit Validation:** Critical business rule at line "IF FINAL-BALANCE >= AMOUNT"

### Common Issues & Solutions

| Issue | Cause | Solution |
|-------|-------|----------|
| Debit accepted when insufficient funds | Missing validation | Verify IF condition in Operations |
| Balance not persisting | WRITE operation not called | Check Operations CREDIT/DEBIT logic |
| Program hangs on input | Accept statement waiting | User must enter numeric value |
| Invalid menu option loops | Expected behavior | Enter 1-4 to proceed |

---

## Related Documentation

- COBOL Language Reference: See language-specific documentation for your COBOL compiler
- Compilation Instructions: See main repository README.md
- System Architecture: See project root documentation

---

## Application Data Flow Sequence Diagram

This diagram illustrates the complete data flow through the application for each major operation:

### View Balance Operation

```mermaid
sequenceDiagram
    actor User
    participant MainProgram
    participant Operations
    participant DataProgram

    User->>MainProgram: Select Option 1
    MainProgram->>Operations: CALL Operations('TOTAL ')
    Operations->>DataProgram: CALL DataProgram('READ', BALANCE)
    DataProgram->>DataProgram: Move STORAGE-BALANCE to BALANCE
    DataProgram-->>Operations: Return with BALANCE value
    Operations->>Operations: Display "Current balance: {BALANCE}"
    Operations-->>MainProgram: GOBACK
    MainProgram-->>User: Display balance & show menu again
```

### Credit Account Operation

```mermaid
sequenceDiagram
    actor User
    participant MainProgram
    participant Operations
    participant DataProgram

    User->>MainProgram: Select Option 2
    MainProgram->>Operations: CALL Operations('CREDIT')
    Operations->>User: Display "Enter credit amount:"
    User->>Operations: Enter amount
    Operations->>Operations: Store AMOUNT
    Operations->>DataProgram: CALL DataProgram('READ', BALANCE)
    DataProgram->>DataProgram: Move STORAGE-BALANCE to BALANCE
    DataProgram-->>Operations: Return current BALANCE
    Operations->>Operations: ADD AMOUNT to FINAL-BALANCE
    Operations->>DataProgram: CALL DataProgram('WRITE', BALANCE)
    DataProgram->>DataProgram: Move BALANCE to STORAGE-BALANCE
    DataProgram-->>Operations: Confirm write complete
    Operations->>Operations: Display "Amount credited. New balance: {BALANCE}"
    Operations-->>MainProgram: GOBACK
    MainProgram-->>User: Display result & show menu again
```

### Debit Account Operation (Success Path)

```mermaid
sequenceDiagram
    actor User
    participant MainProgram
    participant Operations
    participant DataProgram

    User->>MainProgram: Select Option 3
    MainProgram->>Operations: CALL Operations('DEBIT ')
    Operations->>User: Display "Enter debit amount:"
    User->>Operations: Enter amount
    Operations->>Operations: Store AMOUNT
    Operations->>DataProgram: CALL DataProgram('READ', BALANCE)
    DataProgram->>DataProgram: Move STORAGE-BALANCE to BALANCE
    DataProgram-->>Operations: Return current BALANCE
    Operations->>Operations: Check: FINAL-BALANCE >= AMOUNT?
    alt Sufficient Funds
        Operations->>Operations: SUBTRACT AMOUNT from FINAL-BALANCE
        Operations->>DataProgram: CALL DataProgram('WRITE', BALANCE)
        DataProgram->>DataProgram: Move BALANCE to STORAGE-BALANCE
        DataProgram-->>Operations: Confirm write complete
        Operations->>Operations: Display "Amount debited. New balance: {BALANCE}"
    else Insufficient Funds
        Operations->>Operations: Display "Insufficient funds for this debit."
    end
    Operations-->>MainProgram: GOBACK
    MainProgram-->>User: Display result & show menu again
```

### Complete Session Flow (All Operations)

```mermaid
sequenceDiagram
    actor User
    participant MainProgram
    participant Operations
    participant DataProgram

    Note over MainProgram,DataProgram: Program Start - Balance initialized to 1000.00
    
    loop Until User Selects Exit
        MainProgram->>User: Display Menu (Options 1-4)
        User->>MainProgram: Select Option
        
        alt Option 1: View Balance
            MainProgram->>Operations: CALL 'TOTAL '
            Operations->>DataProgram: CALL 'READ'
            DataProgram-->>Operations: Return BALANCE
            Operations->>User: Display current balance
            Operations-->>MainProgram: GOBACK
            
        else Option 2: Credit Account
            MainProgram->>Operations: CALL 'CREDIT'
            Operations->>User: Request amount
            User->>Operations: Enter amount
            Operations->>DataProgram: CALL 'READ'
            DataProgram-->>Operations: Return current BALANCE
            Operations->>Operations: ADD amount
            Operations->>DataProgram: CALL 'WRITE'
            DataProgram->>DataProgram: Update STORAGE-BALANCE
            DataProgram-->>Operations: Confirm
            Operations->>User: Display new balance
            Operations-->>MainProgram: GOBACK
            
        else Option 3: Debit Account
            MainProgram->>Operations: CALL 'DEBIT '
            Operations->>User: Request amount
            User->>Operations: Enter amount
            Operations->>DataProgram: CALL 'READ'
            DataProgram-->>Operations: Return current BALANCE
            alt Check: Sufficient Funds?
                Operations->>Operations: SUBTRACT amount
                Operations->>DataProgram: CALL 'WRITE'
                DataProgram->>DataProgram: Update STORAGE-BALANCE
                DataProgram-->>Operations: Confirm
                Operations->>User: Display new balance
            else Insufficient Funds
                Operations->>User: Display error message
            end
            Operations-->>MainProgram: GOBACK
            
        else Option 4: Exit
            MainProgram->>MainProgram: Set CONTINUE-FLAG = 'NO'
            MainProgram->>User: Display exit message
            MainProgram->>MainProgram: STOP RUN
        end
    end
```

### Data Structure and State Management

```mermaid
graph TB
    subgraph "MainProgram"
        USER["USER-CHOICE<br/>(PIC 9)"]
        FLAG["CONTINUE-FLAG<br/>(PIC X(3))"]
    end
    
    subgraph "Operations"
        OPTYPE["OPERATION-TYPE<br/>(PIC X(6))"]
        AMOUNT["AMOUNT<br/>(PIC 9(6)V99)"]
        OPBAL["FINAL-BALANCE<br/>(PIC 9(6)V99)"]
    end
    
    subgraph "DataProgram"
        STORAGE["STORAGE-BALANCE<br/>(PIC 9(6)V99)<br/>Initial: 1000.00"]
    end
    
    USER -->|Operation Code| OPTYPE
    AMOUNT -->|Added/Subtracted| OPBAL
    OPBAL -->|READ/WRITE| STORAGE
    STORAGE -->|Source of Truth| OPBAL
    
    style STORAGE fill:#ff9999
    style OPBAL fill:#99ccff
    style USER fill:#99ff99
```

### Key Data Flow Characteristics

1. **Single Source of Truth:** `STORAGE-BALANCE` in DataProgram is the persistent account balance
2. **Read-Before-Write Pattern:** Operations always READ current balance before modifying
3. **Parameter Passing:** Data flows through LINKAGE SECTION parameters between programs
4. **Synchronous Execution:** Each CALL waits for GOBACK before continuing
5. **No Rollback:** Changes are immediate; no transaction rollback on error
6. **Input Validation:** Only debit amount validation (insufficient funds check) is performed

---
