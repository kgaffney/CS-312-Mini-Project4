import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Signup from './components/Signup';
import Signin from './components/Signin';
import Home from './components/Home';
import EditPost from './components/EditPost';

function AppContent() {
  const { user } = useAuth();
  return (
    <Router>
      <Routes>
        <Route path="/signup" element={<Signup />} />
        <Route path="/signin" element={<Signin />} />
        <Route path="/" element={user ? <Home /> : <Navigate to="/signin" />} />
        <Route path="/edit/:id" element={user ? <EditPost /> : <Navigate to="/signin" />} />
        <Route path="*" element={<Navigate to={(user ? "/" : "/signin")} />} />
      </Routes>
    </Router>
  );
}  // <- Closing brace for AppContent

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;