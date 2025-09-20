import React from 'react'
import Dashboard from './components/Dashboard'
export default function App(){ return (
  <div className="app-shell">
    <header className="topbar">
      <div className="brand">BotIQ360</div>
      <div className="right">Robot Monitoring Dashboard</div>
    </header>
    <main className="container">
      <Dashboard />
    </main>
    <footer className="footer">Built for Jadeyy07 · Simple simulation included</footer>
  </div>
)}
