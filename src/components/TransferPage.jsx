import React, { useState, useEffect } from 'react';
import { api } from '../api';

function TransferPage({ users, onUsersUpdate }) {
  const [formData, setFormData] = useState({
    fromAccountNumber: '',
    fromName: '',
    toAccountNumber: '',
    toName: '',
    amount: '',
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [status, setStatus] = useState({ message: '', type: '' });
  const [fromBalance, setFromBalance] = useState(null);

  useEffect(() => {
    updateFromBalance();
  }, [formData.fromAccountNumber, formData.fromName, users]);

  const updateFromBalance = () => {
    if (!formData.fromAccountNumber || !formData.fromName) {
      setFromBalance(null);
      return;
    }

    const user = users.find(
      (u) =>
        u.account_number.toLowerCase() === formData.fromAccountNumber.toLowerCase() &&
        u.name.toLowerCase() === formData.fromName.toLowerCase()
    );

    setFromBalance(user ? user.balance : null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { fromAccountNumber, fromName, toAccountNumber, toName, amount } = formData;
    const numericAmount = Number(amount);

    if (!fromAccountNumber || !fromName || !toAccountNumber || !toName || !numericAmount || numericAmount <= 0) {
      setStatus({ message: 'Enter valid account numbers, names, and amount.', type: 'error' });
      return;
    }

    if (fromAccountNumber.toLowerCase() === toAccountNumber.toLowerCase()) {
      setStatus({ message: 'Sender and receiver must be different.', type: 'error' });
      return;
    }

    try {
      setIsProcessing(true);
      setStatus({ message: 'Processing transfer...', type: '' });

      const response = await api.transfer({
        fromAccountNumber: fromAccountNumber.trim(),
        fromName: fromName.trim(),
        toAccountNumber: toAccountNumber.trim(),
        toName: toName.trim(),
        amount: numericAmount,
      });

      // Update users list
      await onUsersUpdate();

      setStatus({ message: 'Transfer completed successfully.', type: 'success' });
      setFormData({
        fromAccountNumber: formData.fromAccountNumber,
        fromName: formData.fromName,
        toAccountNumber: '',
        toName: '',
        amount: '',
      });
    } catch (err) {
      setStatus({ message: err.message || 'Transfer failed.', type: 'error' });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="grid">
      <section className="card">
        <div className="header-row">
          <div>
            <div style={{ fontWeight: 600 }}>New Transfer</div>
            <div className="sub">Atomic debit + credit with audit log</div>
          </div>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="input-field">
            <label htmlFor="fromAccountNumber">From Account Number</label>
            <input
              type="text"
              id="fromAccountNumber"
              name="fromAccountNumber"
              value={formData.fromAccountNumber}
              onChange={handleInputChange}
              required
              placeholder="e.g., ACC001"
            />
          </div>
          <div className="input-field">
            <label htmlFor="fromName">From Name</label>
            <input
              type="text"
              id="fromName"
              name="fromName"
              value={formData.fromName}
              onChange={handleInputChange}
              required
              placeholder="e.g., Alice"
            />
          </div>
          <div className="input-field">
            <label htmlFor="toAccountNumber">To Account Number</label>
            <input
              type="text"
              id="toAccountNumber"
              name="toAccountNumber"
              value={formData.toAccountNumber}
              onChange={handleInputChange}
              required
              placeholder="e.g., ACC002"
            />
          </div>
          <div className="input-field">
            <label htmlFor="toName">To Name</label>
            <input
              type="text"
              id="toName"
              name="toName"
              value={formData.toName}
              onChange={handleInputChange}
              required
              placeholder="e.g., Bob"
            />
          </div>
          <div className="field-row">
            <div>
              <label htmlFor="amount">Amount (₹)</label>
              <input
                type="number"
                id="amount"
                name="amount"
                value={formData.amount}
                onChange={handleInputChange}
                min="1"
                step="1"
                required
                placeholder="Enter amount"
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px' }}>
              <div className="balance-pill">
                Balance: {fromBalance !== null ? `₹${fromBalance}` : '–'}
              </div>
            </div>
          </div>
          <div className="button-row">
            <button type="submit" disabled={isProcessing}>
              {isProcessing ? (
                <>
                  <span className="spinner"></span>
                  <span className="label">Processing...</span>
                </>
              ) : (
                <span className="label">Transfer</span>
              )}
            </button>
          </div>
          {status.message && (
            <div className={`status ${status.type}`}>{status.message}</div>
          )}
        </form>
      </section>

      <section className="card">
        <div className="header-row">
          <div>
            <div style={{ fontWeight: 600 }}>Account Snapshot</div>
            <div className="sub">Instantly reflects committed balances</div>
          </div>
        </div>
        <div className="pill-row">
          {users.map((user) => (
            <div key={user.id} className="balance-pill">
              {user.account_number} ({user.name}): ₹{user.balance}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default TransferPage;

