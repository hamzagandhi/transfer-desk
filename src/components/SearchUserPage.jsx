import React, { useState } from 'react';
import { api } from '../api';

function SearchUserPage() {
  const [accountNumber, setAccountNumber] = useState('');
  const [user, setUser] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [status, setStatus] = useState({ message: '', type: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedAccountNumber = accountNumber.trim();

    if (!trimmedAccountNumber) {
      setStatus({ message: 'Please enter an account number.', type: 'error' });
      setUser(null);
      return;
    }

    try {
      setIsSearching(true);
      setStatus({ message: 'Searching...', type: '' });
      setUser(null);

      const userData = await api.searchUser(trimmedAccountNumber);
      setUser(userData);
      setStatus({ message: 'User found.', type: 'success' });
    } catch (err) {
      console.error('Search user error:', err);
      setStatus({ message: err.message || 'User not found.', type: 'error' });
      setUser(null);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <section className="card">
      <div className="header-row">
        <div>
          <div style={{ fontWeight: 600 }}>Search User by Account Number</div>
          <div className="sub">Enter account number to view all user details</div>
        </div>
      </div>
      <form className="search-form" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="searchAccountNumber">Account Number</label>
          <input
            type="text"
            id="searchAccountNumber"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            required
            placeholder="e.g., ACC001"
          />
        </div>
        <div>
          <button type="submit" disabled={isSearching} style={{ marginTop: 0 }}>
            {isSearching ? (
              <>
                <span className="spinner"></span>
                <span className="label">Searching...</span>
              </>
            ) : (
              <span className="label">Search</span>
            )}
          </button>
        </div>
      </form>
      {status.message && (
        <div className={`status ${status.type}`} style={{ marginTop: '12px' }}>
          {status.message}
        </div>
      )}
      {user && (
        <div className="user-details-card">
          <div className="detail-row">
            <div className="detail-label">Account Number</div>
            <div className="detail-value">{user.account_number}</div>
          </div>
          <div className="detail-row">
            <div className="detail-label">Name</div>
            <div className="detail-value">{user.name}</div>
          </div>
          <div className="detail-row">
            <div className="detail-label">User ID</div>
            <div className="detail-value">{user.id}</div>
          </div>
          <div className="detail-row">
            <div className="detail-label">Current Balance</div>
            <div
              className="detail-value"
              style={{ color: '#6ee7b7', fontSize: '1.2rem', fontWeight: 600 }}
            >
              ₹{user.balance}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default SearchUserPage;

