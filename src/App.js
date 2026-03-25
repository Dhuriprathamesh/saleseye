import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Login from './pages/Login';
import SalespersonDashboard from './pages/SalespersonDashboard';
import ManagerDashboard from './pages/ManagerDashboard';
import DirectorDashboard from './pages/DirectorDashboard';
import CustomerForm from './pages/CustomerForm';
import './App.css';

function App() {
  return (
    <AppProvider>
      <Router>
        <Routes>
          <Route path="/"            element={<Login />} />
          <Route path="/login"       element={<Login />} />
          <Route path="/director"    element={<DirectorDashboard />} />
          <Route path="/manager"     element={<ManagerDashboard />} />
          <Route path="/salesperson" element={<SalespersonDashboard />} />
          <Route path="/form/:salesId" element={<CustomerForm />} />
          <Route path="*"            element={<Navigate to="/" />} />
        </Routes>
      </Router>
    </AppProvider>
  );
}

export default App;