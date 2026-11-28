import React from 'react';
import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children }) => {
  const adminToken = localStorage.getItem('adminToken');
  const adminData = localStorage.getItem('adminData');

  // Check if admin is authenticated
  if (!adminToken || !adminData) {
    // Redirect to login if not authenticated
    return <Navigate to="/login" replace />;
  }

  try {
    // Verify admin data is valid JSON
    JSON.parse(adminData);
  } catch (error) {
    // Clear invalid data and redirect to login
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminData');
    return <Navigate to="/login" replace />;
  }

  // If authenticated, render the protected component
  return children;
};

export default ProtectedRoute; 