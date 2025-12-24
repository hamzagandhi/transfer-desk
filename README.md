# Lenden Assignment – Real-Time Transaction & Audit Log System

## Project Overview

This project implements a **peer-to-peer fund transfer system** with a mandatory, immutable audit log. The system simulates money transfers between users while maintaining complete transaction history and ensuring data integrity through database transactions.

### Implementation Approach

- **Backend**: Built with Node.js and Express.js, using SQLite for data persistence. All transfer operations are wrapped in explicit database transactions to ensure atomicity (both debit and credit succeed, or both fail with rollback).

- **Frontend**: Developed with React 18, featuring a modern single-page application with multiple views (Transfer, History, Add User, Search User). The UI provides real-time balance updates and a sortable transaction history table.

- **Key Features**:
  - Atomic money transfers with explicit transaction blocks
  - Separate `transactions` and `audit_logs` tables for data organization
  - Account number-based user identification system
  - Real-time balance updates on the frontend
  - Comprehensive error handling (insufficient balance, invalid users, rollback on failure)
  - Sortable transaction history by date and amount

---

## Setup/Run Instructions

### Prerequisites

- Node.js (v14 or higher)
- npm (Node Package Manager)

### Step-by-Step Setup

1. **Clone or navigate to the project directory**
   ```bash
   cd "lenden assignment"
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```
   This will install all required packages including:
   - Express.js (backend framework)
   - SQLite3 (database driver)
   - React & ReactDOM (frontend framework)
   - Webpack & Babel (build tools)
   - CORS (cross-origin resource sharing)

3. **Build the React frontend**
   ```bash
   npm run build
   ```
   This compiles the React application from `src/` into `public/bundle.js`.

   **For development** (auto-rebuild on file changes):
   ```bash
   npm run build:dev
   ```
   Run this in a separate terminal window to watch for changes.

4. **Start the server**
   ```bash
   npm start
   ```
   The server will start on `http://localhost:3000` (default port 3000).

5. **Access the application**
   - Open your web browser
   - Navigate to `http://localhost:3000`
   - The application will be ready to use

### First Run

On the first run, the system will automatically:
- Create a `db.sqlite` database file
- Initialize three database tables (`users`, `transactions`, `audit_logs`)
- Seed three demo users:
  - **ACC001** - Alice (Balance: ₹10,000)
  - **ACC002** - Bob (Balance: ₹8,000)
  - **ACC003** - Charlie (Balance: ₹5,000)

### Development Workflow

When making changes to React components in `src/`:
1. Edit files in `src/` directory
2. Run `npm run build` to rebuild (or use `npm run build:dev` for auto-rebuild)
3. Refresh your browser to see changes

---

## API Documentation

### Base URL
```
http://localhost:3000/api
```

### Endpoints

#### 1. Get All Users
**GET** `/api/users`

Returns a list of all users with their account details.

**Response:**
```json
[
  {
    "id": 1,
    "account_number": "ACC001",
    "name": "Alice",
    "balance": 10000
  },
  {
    "id": 2,
    "account_number": "ACC002",
    "name": "Bob",
    "balance": 8000
  }
]
```

---

#### 2. Get User by ID
**GET** `/api/users/:id`

Returns details of a specific user by their ID.

**Parameters:**
- `id` (path parameter) - User ID (integer)

**Response:**
```json
{
  "id": 1,
  "account_number": "ACC001",
  "name": "Alice",
  "balance": 10000
}
```

**Error Responses:**
- `404` - User not found: `{ "error": "invalid user" }`

---

#### 3. Search User by Account Number
**GET** `/api/users/search/:accountNumber`

Searches for a user by their account number (case-insensitive).

**Parameters:**
- `accountNumber` (path parameter) - Account number (e.g., "ACC001")

**Response:**
```json
{
  "id": 1,
  "account_number": "ACC001",
  "name": "Alice",
  "balance": 10000
}
```

**Error Responses:**
- `404` - User not found: `{ "error": "User not found" }`
- `400` - Invalid input: `{ "error": "Account number is required" }`

---

#### 4. Create New User
**POST** `/api/users`

Creates a new user account.

**Request Body:**
```json
{
  "account_number": "ACC004",
  "name": "David",
  "initial_balance": 5000
}
```

**Response:**
```json
{
  "id": 4,
  "account_number": "ACC004",
  "name": "David",
  "balance": 5000
}
```

**Error Responses:**
- `400` - Missing fields: `{ "error": "account_number and name are required" }`
- `400` - Duplicate account: `{ "error": "account_number already exists" }`
- `400` - Invalid balance: `{ "error": "initial_balance must be non-negative" }`

---

#### 5. Transfer Money
**POST** `/api/transfer`

Transfers money from one user to another. This operation is wrapped in an explicit database transaction to ensure atomicity.

**Request Body:**
```json
{
  "fromAccountNumber": "ACC001",
  "fromName": "Alice",
  "toAccountNumber": "ACC002",
  "toName": "Bob",
  "amount": 500
}
```

**Response:**
```json
{
  "success": true,
  "balances": {
    "fromUserId": 1,
    "fromAccountNumber": "ACC001",
    "fromBalance": 9500,
    "toUserId": 2,
    "toAccountNumber": "ACC002",
    "toBalance": 8500
  }
}
```

**Error Responses:**
- `400` - Invalid payload: `{ "error": "Invalid payload: fromAccountNumber, fromName, toAccountNumber, toName, and amount are required" }`
- `400` - Insufficient balance: `{ "error": "insufficient balance" }`
- `400` - Name mismatch: `{ "error": "sender name does not match account number" }` or `{ "error": "receiver name does not match account number" }`
- `404` - Invalid user: `{ "error": "invalid user: sender" }` or `{ "error": "invalid user: receiver" }`
- `500` - Server error: `{ "error": "Failed to process transfer" }`

**Transaction Behavior:**
- All operations (debit, credit, transaction log, audit log) are wrapped in a `BEGIN TRANSACTION` / `COMMIT` / `ROLLBACK` block
- If any step fails, all changes are rolled back automatically
- Both `transactions` and `audit_logs` tables are updated atomically

---

#### 6. Get Transaction History
**GET** `/api/history`

Returns all transaction history with sender and receiver details.

**Response:**
```json
[
  {
    "id": 1,
    "from_user_id": 1,
    "to_user_id": 2,
    "amount": 500,
    "created_at": "2024-01-15 10:30:00",
    "from_account_number": "ACC001",
    "from_name": "Alice",
    "to_account_number": "ACC002",
    "to_name": "Bob"
  }
]
```

---

## Database Schema

The system uses SQLite with three main tables:

### 1. `users` Table
Stores user account information.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Unique user identifier |
| `account_number` | TEXT | NOT NULL, UNIQUE | Account number (e.g., "ACC001") |
| `name` | TEXT | NOT NULL | User's full name |
| `balance` | INTEGER | NOT NULL, DEFAULT 0 | Current account balance in rupees |

**Example Data:**
```
id | account_number | name   | balance
---|----------------|--------|--------
1  | ACC001         | Alice  | 10000
2  | ACC002         | Bob    | 8000
3  | ACC003         | Charlie| 5000
```

---

### 2. `transactions` Table
Records all successful money transfers.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Unique transaction identifier |
| `from_user_id` | INTEGER | NOT NULL, FOREIGN KEY | Sender's user ID (references users.id) |
| `to_user_id` | INTEGER | NOT NULL, FOREIGN KEY | Receiver's user ID (references users.id) |
| `amount` | INTEGER | NOT NULL | Transfer amount in rupees |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Transaction timestamp |

**Example Data:**
```
id | from_user_id | to_user_id | amount | created_at
---|--------------|------------|--------|-------------------
1  | 1            | 2          | 500    | 2024-01-15 10:30:00
2  | 2            | 3          | 200    | 2024-01-15 11:15:00
```

---

### 3. `audit_logs` Table
Maintains an immutable audit trail of all system actions.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Unique log identifier |
| `action` | TEXT | NOT NULL | Action type (e.g., "TRANSFER") |
| `details` | TEXT | | JSON string with action details |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Log timestamp |

**Example Data:**
```
id | action   | details                                                          | created_at
---|----------|------------------------------------------------------------------|-------------------
1  | TRANSFER | {"fromAccountNumber":"ACC001","fromUserId":1,"toAccountNumber":"ACC002","toUserId":2,"amount":500} | 2024-01-15 10:30:00
```

---

### Relationships

- `transactions.from_user_id` → `users.id` (Foreign Key)
- `transactions.to_user_id` → `users.id` (Foreign Key)

---

## AI Tool Usage Log (MANDATORY)

### AI-Assisted Tasks

| Task | AI Tool Used | What AI Generated | What I Reviewed | What I Changed Manually |
|------|--------------|-------------------|-----------------|------------------------|
| Initial project setup | Cursor AI | `package.json` with Express, SQLite, CORS dependencies and npm scripts | Verified dependencies and scripts are correct | None - used as generated |
| Frontend HTML/CSS | Chatgpt | Initial `public/index.html` with styling, form layouts, and table structures | Reviewed UI/UX, responsive design, and accessibility | Converted to React components, improved styling consistency |
| Frontend JavaScript | Cursor AI | Vanilla JS for form handling, API calls, DOM manipulation, and sorting logic | Checked event handlers, state management, and API integration | Completely rewrote in React with hooks (useState, useEffect), created component structure |
| README documentation | Cursor AI | Initial README structure and some content | Reviewed for accuracy and completeness | Completely rewrote to match assignment format, added detailed API docs and database schema |

### Effectiveness Score

**Overall Effectiveness: 8.5 / 10**

**Justification:**

**Time Saved:**
- **Backend boilerplate**: ~2 hours saved on Express setup, database connection
- **Database schema**: ~1 hour saved on table creation and migration logic
- **Frontend structure**: ~1 hour saved on initial HTML/CSS layout
- **React setup**: ~1 hour saved on Webpack configuration and build setup

**Honest Assessment:**
The AI tools were highly effective for generating boilerplate code and initial structure, but required substantial human review and modification to meet specific requirements (account numbers, React conversion, separate pages). The React conversion was entirely manual work, as the AI initially generated vanilla JavaScript.
