import React from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import Chat from './pages/Chat';
import Conversations from './pages/Conversations';
import Analytics from './pages/Analytics';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <nav className="nav">
          <NavLink to="/" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')} end>
            Chatbot
          </NavLink>
          <NavLink to="/conversations" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
            Conversation Logs
          </NavLink>
          <NavLink to="/analytics" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
            Analytics
          </NavLink>
        </nav>
        <main className="main">
          <Routes>
            <Route path="/" element={<div className="main-chat"><Chat /></div>} />
            <Route path="/conversations" element={<Conversations />} />
            <Route path="/analytics" element={<Analytics />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
