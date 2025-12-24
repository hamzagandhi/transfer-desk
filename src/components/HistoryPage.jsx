import React, { useState, useEffect } from 'react';
import { api } from '../api';

function HistoryPage() {
  const [history, setHistory] = useState([]);
  const [sort, setSort] = useState({ key: 'created_at', direction: 'desc' });

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const data = await api.getHistory();
      setHistory(data);
    } catch (err) {
      console.error('Failed to load history:', err);
    }
  };

  const handleSort = (key) => {
    setSort((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: 'desc' };
    });
  };

  const sortedHistory = [...history].sort((a, b) => {
    if (sort.key === 'amount') {
      const diff = a.amount - b.amount;
      return sort.direction === 'asc' ? diff : -diff;
    }
    const da = new Date(a.created_at).getTime();
    const db = new Date(b.created_at).getTime();
    return sort.direction === 'asc' ? da - db : db - da;
  });

  const getSortIcon = (key) => {
    if (sort.key !== key) return '▲▼';
    return sort.direction === 'asc' ? '▲' : '▼';
  };

  return (
    <section className="card">
      <div className="header-row">
        <div>
          <div style={{ fontWeight: 600 }}>Transfer History</div>
          <div className="sub">
            Click headers to sort by <strong>Date</strong> or <strong>Amount</strong>
          </div>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th
              className="sortable"
              onClick={() => handleSort('created_at')}
            >
              Date <span className="indicator">{getSortIcon('created_at')}</span>
            </th>
            <th>From → To</th>
            <th
              className="sortable"
              onClick={() => handleSort('amount')}
            >
              Amount <span className="indicator">{getSortIcon('amount')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {sortedHistory.map((item) => {
            const date = new Date(item.created_at);
            return (
              <tr key={item.id}>
                <td>{date.toLocaleString()}</td>
                <td>
                  <span className="chip">
                    {item.from_account_number} ({item.from_name})
                  </span>{' '}
                  →{' '}
                  <span className="chip">
                    {item.to_account_number} ({item.to_name})
                  </span>
                </td>
                <td>₹{item.amount}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

export default HistoryPage;

