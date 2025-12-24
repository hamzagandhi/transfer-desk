import React, { useState, useEffect } from 'react';
import Navigation from './components/Navigation';
import TransferPage from './components/TransferPage';
import HistoryPage from './components/HistoryPage';
import AddUserPage from './components/AddUserPage';
import SearchUserPage from './components/SearchUserPage';
import { api } from './api';

function App() {
  const [currentPage, setCurrentPage] = useState('transfer');
  const [users, setUsers] = useState([]);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const usersData = await api.getUsers();
      setUsers(usersData);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'transfer':
        return <TransferPage users={users} onUsersUpdate={loadUsers} />;
      case 'history':
        return <HistoryPage />;
      case 'add-user':
        return <AddUserPage onUserCreated={loadUsers} />;
      case 'search-user':
        return <SearchUserPage />;
      default:
        return <TransferPage users={users} onUsersUpdate={loadUsers} />;
    }
  };

  return (
    <div className="container">
      <div className="header-row">
        <h1>
          <span>₹</span> Transfer Desk
        </h1>
        <div className="sub">Demo users: ACC001-Alice, ACC002-Bob, ACC003-Charlie</div>
      </div>

      <Navigation currentPage={currentPage} onPageChange={setCurrentPage} />

      {renderPage()}
    </div>
  );
}

export default App;

