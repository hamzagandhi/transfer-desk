const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Helper to wrap DB operations in an explicit transaction block
function withTransaction(callback) {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run('BEGIN TRANSACTION', (beginErr) => {
        if (beginErr) {
          return reject(beginErr);
        }

        const commit = () => {
          db.run('COMMIT', (commitErr) => {
            if (commitErr) {
              return reject(commitErr);
            }
            resolve();
          });
        };

        const rollback = (error) => {
          db.run('ROLLBACK', (rollbackErr) => {
            if (rollbackErr) {
              console.error('Rollback failed', rollbackErr);
            }
            reject(error);
          });
        };

        callback(commit, rollback);
      });
    });
  });
}

// Get all users and balances
app.get('/api/users', (req, res) => {
  db.all('SELECT id, account_number, name, balance FROM users ORDER BY id', (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to fetch users' });
    }
    res.json(rows);
  });
});

// Search user by account number (must be before /api/users/:id to avoid route conflicts)
app.get('/api/users/search/:accountNumber', (req, res) => {
  const accountNumber = decodeURIComponent(req.params.accountNumber).trim();
  console.log('Searching for account number:', accountNumber);
  
  if (!accountNumber) {
    return res.status(400).json({ error: 'Account number is required' });
  }

  // Use case-insensitive search
  db.get(
    'SELECT id, account_number, name, balance FROM users WHERE LOWER(account_number) = LOWER(?)',
    [accountNumber],
    (err, row) => {
      if (err) {
        console.error('Database error searching user:', err);
        return res.status(500).json({ error: 'Failed to search user' });
      }
      if (!row) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(row);
    },
  );
});

// Get single user balance
app.get('/api/users/:id', (req, res) => {
  const id = Number(req.params.id);
  db.get(
    'SELECT id, account_number, name, balance FROM users WHERE id = ?',
    [id],
    (err, row) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Failed to fetch user' });
      }
      if (!row) {
        return res.status(404).json({ error: 'invalid user' });
      }
      res.json(row);
    },
  );
});

// Create new user
app.post('/api/users', (req, res) => {
  const { account_number, name, initial_balance } = req.body;
  const balance = Number(initial_balance) || 0;

  if (!account_number || !name) {
    return res.status(400).json({ error: 'account_number and name are required' });
  }

  if (balance < 0) {
    return res.status(400).json({ error: 'initial_balance must be non-negative' });
  }

  db.run(
    'INSERT INTO users (account_number, name, balance) VALUES (?, ?, ?)',
    [account_number.trim(), name.trim(), balance],
    function (err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint')) {
          return res.status(400).json({ error: 'account_number already exists' });
        }
        console.error(err);
        return res.status(500).json({ error: 'Failed to create user' });
      }
      res.json({
        id: this.lastID,
        account_number: account_number.trim(),
        name: name.trim(),
        balance: balance,
      });
    },
  );
});

// Transfer endpoint with explicit transaction block and rollback on failure
app.post('/api/transfer', (req, res) => {
  const { fromAccountNumber, fromName, toAccountNumber, toName, amount } = req.body;
  const numericAmount = Number(amount);

  if (!fromAccountNumber || !fromName || !toAccountNumber || !toName || !numericAmount || numericAmount <= 0) {
    return res.status(400).json({ error: 'Invalid payload: fromAccountNumber, fromName, toAccountNumber, toName, and amount are required' });
  }

  withTransaction((commit, rollback) => {
    // Verify sender account number and name match
    db.get(
      'SELECT id, balance, name FROM users WHERE account_number = ?',
      [fromAccountNumber.trim()],
      (err, fromUser) => {
        if (err) return rollback(err);
        if (!fromUser) {
          return rollback({ status: 404, message: 'invalid user: sender' });
        }
        if (fromUser.name.trim().toLowerCase() !== fromName.trim().toLowerCase()) {
          return rollback({ status: 400, message: 'sender name does not match account number' });
        }

        // Verify receiver account number and name match
        db.get(
          'SELECT id, balance, name FROM users WHERE account_number = ?',
          [toAccountNumber.trim()],
          (err2, toUser) => {
            if (err2) return rollback(err2);
            if (!toUser) {
              return rollback({ status: 404, message: 'invalid user: receiver' });
            }
            if (toUser.name.trim().toLowerCase() !== toName.trim().toLowerCase()) {
              return rollback({ status: 400, message: 'receiver name does not match account number' });
            }

            if (fromUser.balance < numericAmount) {
              return rollback({
                status: 400,
                message: 'insufficient balance',
              });
            }

            const newFromBalance = fromUser.balance - numericAmount;
            const newToBalance = toUser.balance + numericAmount;
            const fromId = fromUser.id;
            const toId = toUser.id;

            db.run(
              'UPDATE users SET balance = ? WHERE id = ?',
              [newFromBalance, fromId],
              (uErr1) => {
                if (uErr1) return rollback(uErr1);

                db.run(
                  'UPDATE users SET balance = ? WHERE id = ?',
                  [newToBalance, toId],
                  (uErr2) => {
                    if (uErr2) return rollback(uErr2);

                    db.run(
                      'INSERT INTO transactions (from_user_id, to_user_id, amount) VALUES (?, ?, ?)',
                      [fromId, toId, numericAmount],
                      function (tErr) {
                        if (tErr) return rollback(tErr);

                        const logDetails = JSON.stringify({
                          fromAccountNumber: fromAccountNumber.trim(),
                          fromUserId: fromId,
                          toAccountNumber: toAccountNumber.trim(),
                          toUserId: toId,
                          amount: numericAmount,
                        });

                        db.run(
                          'INSERT INTO audit_logs (action, details) VALUES (?, ?)',
                          ['TRANSFER', logDetails],
                          (logErr) => {
                            if (logErr) return rollback(logErr);

                            commit();
                            res.json({
                              success: true,
                              balances: {
                                fromUserId: fromId,
                                fromAccountNumber: fromAccountNumber.trim(),
                                fromBalance: newFromBalance,
                                toUserId: toId,
                                toAccountNumber: toAccountNumber.trim(),
                                toBalance: newToBalance,
                              },
                            });
                          },
                        );
                      },
                    );
                  },
                );
              },
            );
          },
        );
      },
    );
  }).catch((error) => {
    console.error('Transfer failed, rolling back', error);
    const status = error && error.status ? error.status : 500;
    const message =
      error && error.message ? error.message : 'Failed to process transfer';
    res.status(status).json({ error: message });
  });
});

// History listing
app.get('/api/history', (req, res) => {
  db.all(
    `
    SELECT
      t.id,
      t.from_user_id,
      t.to_user_id,
      t.amount,
      t.created_at,
      uf.account_number AS from_account_number,
      uf.name AS from_name,
      ut.account_number AS to_account_number,
      ut.name AS to_name
    FROM transactions t
    JOIN users uf ON uf.id = t.from_user_id
    JOIN users ut ON ut.id = t.to_user_id
    ORDER BY t.created_at DESC
  `,
    (err, rows) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Failed to fetch history' });
      }
      res.json(rows);
    },
  );
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});


