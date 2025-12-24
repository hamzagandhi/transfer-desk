import React, { useState } from 'react';
import { api } from '../api';

function AddUserPage({ onUserCreated }) {
  const [formData, setFormData] = useState({
    accountNumber: '',
    name: '',
    initialBalance: '0',
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [status, setStatus] = useState({ message: '', type: '' });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { accountNumber, name, initialBalance } = formData;
    const balance = Number(initialBalance) || 0;

    if (!accountNumber || !name) {
      setStatus({ message: 'Account number and name are required.', type: 'error' });
      return;
    }

    if (balance < 0) {
      setStatus({ message: 'Initial balance must be non-negative.', type: 'error' });
      return;
    }

    try {
      setIsProcessing(true);
      setStatus({ message: 'Creating user...', type: '' });

      await api.createUser({
        account_number: accountNumber.trim(),
        name: name.trim(),
        initial_balance: balance,
      });

      setStatus({ message: 'User created successfully.', type: 'success' });
      setFormData({
        accountNumber: '',
        name: '',
        initialBalance: '0',
      });

      if (onUserCreated) {
        await onUserCreated();
      }
    } catch (err) {
      setStatus({ message: err.message || 'Failed to create user.', type: 'error' });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <section className="card">
      <div className="header-row">
        <div>
          <div style={{ fontWeight: 600 }}>Add New User</div>
          <div className="sub">Create a new account</div>
        </div>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="input-field">
          <label htmlFor="accountNumber">Account Number</label>
          <input
            type="text"
            id="accountNumber"
            name="accountNumber"
            value={formData.accountNumber}
            onChange={handleInputChange}
            required
            placeholder="e.g., ACC004"
          />
        </div>
        <div className="input-field">
          <label htmlFor="name">Name</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            required
            placeholder="e.g., David"
          />
        </div>
        <div className="input-field">
          <label htmlFor="initialBalance">Initial Balance (₹)</label>
          <input
            type="number"
            id="initialBalance"
            name="initialBalance"
            value={formData.initialBalance}
            onChange={handleInputChange}
            min="0"
            step="1"
          />
        </div>
        <div className="button-row">
          <button type="submit" disabled={isProcessing}>
            {isProcessing ? (
              <>
                <span className="spinner"></span>
                <span className="label">Creating...</span>
              </>
            ) : (
              <span className="label">Create User</span>
            )}
          </button>
        </div>
        {status.message && (
          <div className={`status ${status.type}`}>{status.message}</div>
        )}
      </form>
    </section>
  );
}

export default AddUserPage;

