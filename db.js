const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, 'db.sqlite');

const db = new sqlite3.Database(DB_PATH);

// Initialize schema
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_number TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      balance INTEGER NOT NULL DEFAULT 0
    )
  `);

  // Migration: Add account_number column if it doesn't exist (SQLite doesn't support IF NOT EXISTS for ALTER TABLE)
  db.all("PRAGMA table_info(users)", (err, rows) => {
    if (!err && rows) {
      const hasAccountNumber = rows.some(col => col.name === 'account_number');
      if (!hasAccountNumber) {
        db.run(`ALTER TABLE users ADD COLUMN account_number TEXT`, (alterErr) => {
          if (alterErr) {
            console.error('Migration error adding account_number:', alterErr);
          } else {
            // Update existing users with account numbers
            db.all('SELECT id FROM users WHERE account_number IS NULL', (selectErr, rows) => {
              if (!selectErr && rows) {
                rows.forEach((row) => {
                  const idStr = String(row.id);
                  const paddedId = idStr.length === 1 ? '00' + idStr : idStr.length === 2 ? '0' + idStr : idStr;
                  const accountNum = 'ACC' + paddedId;
                  db.run('UPDATE users SET account_number = ? WHERE id = ?', [accountNum, row.id]);
                });
              }
            });
          }
        });
      }
    }
  });

  db.run(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_user_id INTEGER NOT NULL,
      to_user_id INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(from_user_id) REFERENCES users(id),
      FOREIGN KEY(to_user_id) REFERENCES users(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      details TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Seed demo users if table empty
  db.get('SELECT COUNT(*) AS count FROM users', (err, row) => {
    if (err) {
      console.error('Failed to check users count', err);
      return;
    }
    if (row.count === 0) {
      const stmt = db.prepare('INSERT INTO users (account_number, name, balance) VALUES (?, ?, ?)');
      stmt.run('ACC001', 'Alice', 10000);
      stmt.run('ACC002', 'Bob', 8000);
      stmt.run('ACC003', 'Charlie', 5000);
      stmt.finalize();
      console.log('Seeded demo users');
    } else {
      // Update existing users without account_number (fallback if migration didn't run)
      db.all('SELECT id FROM users WHERE account_number IS NULL', (selectErr, rows) => {
        if (!selectErr && rows) {
          rows.forEach((row) => {
            const idStr = String(row.id);
            const paddedId = idStr.length === 1 ? '00' + idStr : idStr.length === 2 ? '0' + idStr : idStr;
            const accountNum = 'ACC' + paddedId;
            db.run('UPDATE users SET account_number = ? WHERE id = ?', [accountNum, row.id]);
          });
        }
      });
    }
  });
});

module.exports = db;


