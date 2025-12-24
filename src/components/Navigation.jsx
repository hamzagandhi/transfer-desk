import React from 'react';

function Navigation({ currentPage, onPageChange }) {
  const pages = [
    { id: 'transfer', label: 'Transfer' },
    { id: 'history', label: 'History' },
    { id: 'add-user', label: 'Add User' },
    { id: 'search-user', label: 'Search User' },
  ];

  return (
    <nav className="nav-menu">
      {pages.map((page) => (
        <button
          key={page.id}
          className={`nav-btn ${currentPage === page.id ? 'active' : ''}`}
          onClick={() => onPageChange(page.id)}
        >
          {page.label}
        </button>
      ))}
    </nav>
  );
}

export default Navigation;

