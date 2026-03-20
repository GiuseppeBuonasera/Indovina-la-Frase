import React from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import AuthForm from './components/AuthForm'
import UserDashboard from './components/UserDashboard'
import GamePage from './components/GamePage'
import { AuthProvider } from './context/AuthContext'
import './App.css'

function AppContent() {
  return (
    <>      
      <Routes>
        <Route path="/login" element={<AuthForm />} />
        <Route path="/dashboard" element={<UserDashboard />} />
        <Route path="/game" element={<GamePage />} />
        <Route path="/" element={<AuthForm />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  )
}

export default App
