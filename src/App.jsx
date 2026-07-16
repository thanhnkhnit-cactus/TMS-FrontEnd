import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import AdminLayout from './layouts/AdminLayout'
import Dashboard from './pages/Dashboard'
import Orders from './pages/Orders'
import Trips from './pages/Trips'
import Customers from './pages/Customers'
import Vehicles from './pages/Vehicles'
import Drivers from './pages/Drivers'
import Expenses from './pages/Expenses'
import Invoices from './pages/Invoices'
import TripManagement from './pages/TripManagement'
import Users from './pages/Users'
import Roles from './pages/Roles'
import Login from './pages/Login'
import DeliveryLocations from './pages/DeliveryLocations'
import LoadingOverlay from './components/LoadingOverlay'
import { Toaster } from 'react-hot-toast'

function App() {
  return (
    <Router>
      <AuthProvider>
        <Toaster 
          position="top-right" 
          toastOptions={{
            success: {
              style: {
                background: '#10B981', // Tailwind green-500
                color: '#fff',
              },
              iconTheme: {
                primary: '#fff',
                secondary: '#10B981',
              },
            },
            error: {
              style: {
                background: '#EF4444', // Tailwind red-500
                color: '#fff',
              },
              iconTheme: {
                primary: '#fff',
                secondary: '#EF4444',
              },
            },
          }}
        />
        <LoadingOverlay />
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route path="/" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="orders" element={<Orders />} />
            <Route path="trips" element={<Trips />} />
            <Route path="trip-management" element={<TripManagement />} />
            <Route path="customers" element={<Customers />} />
            <Route path="vehicles" element={<Vehicles />} />
            <Route path="drivers" element={<Drivers />} />
            <Route path="expenses" element={<Expenses />} />
            <Route path="invoices" element={<Invoices />} />
            <Route path="users" element={<Users />} />
            <Route path="roles" element={<Roles />} />
            <Route path="locations" element={<DeliveryLocations />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  )
}

export default App
