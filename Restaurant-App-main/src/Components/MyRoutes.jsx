import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Layout from './Layout'
import Dashboard from './Dashboard'
import Alldishes from './Alldishes'
import Adddishes from './Adddishes'
import Customer from './Customer'
import Orders from './Orders'
import OrderHistory from './OrderHistory'
import Reviews from './Reviews'
import OrderDetails from './OrderDetails'
import Banners from './Banners'
import Charges from './Charges'
import Promocodes from './Promocodes'
import Login from './Login'
import ProtectedRoute from './ProtectedRoute'
import AdminManagement from './AdminManagement'
import RestaurantSettings from './RestaurantSettings'
import Riders from './Riders'
import CheckInList from './Reception/CheckInList'
import UnifiedQR from './Reception/UnifiedQR'
import RoomServiceHistory from './Reception/RoomServiceHistory'

const MyRoutes = () => {
  return (
    <>
      <Routes>
        {/* Public route */}
        <Route path="/login" element={<Login />} />

        {/* Protected routes */}
        <Route path="/" element={
          <ProtectedRoute requiredPermission="dashboard">
            <Layout>
              <Dashboard />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/alldishes" element={
          <ProtectedRoute requiredPermission="dishes">
            <Layout>
              <Alldishes />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/adddishes" element={
          <ProtectedRoute requiredPermission="dishes">
            <Layout>
              <Adddishes />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/customer" element={
          <ProtectedRoute requiredPermission="customers">
            <Layout>
              <Customer />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/order" element={
          <ProtectedRoute requiredPermission="orders">
            <Layout>
              <Orders />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/orderhistory" element={
          <ProtectedRoute requiredPermission="orders">
            <Layout>
              <OrderHistory />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/review" element={
          <ProtectedRoute requiredPermission="reviews">
            <Layout>
              <Reviews />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/banners" element={
          <ProtectedRoute requiredPermission="banners">
            <Layout>
              <Banners />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/charges" element={
          <ProtectedRoute requiredPermission="charges">
            <Layout>
              <Charges />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/promocodes" element={
          <ProtectedRoute requiredPermission="promocodes">
            <Layout>
              <Promocodes />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/orderdetails" element={
          <ProtectedRoute requiredPermission="orders">
            <Layout>
              <OrderDetails />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/admin-management" element={
          <ProtectedRoute>
            <Layout>
              <AdminManagement />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/riders" element={
          <ProtectedRoute requiredPermission="riders">
            <Layout>
              <Riders />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/settings" element={
          <ProtectedRoute requiredPermission="settings">
            <Layout>
              <RestaurantSettings />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/room-history" element={
          <ProtectedRoute requiredPermission="orders">
            <Layout>
              <RoomServiceHistory />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/reception/check-in" element={
          <ProtectedRoute>
            <Layout>
              <CheckInList />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/reception/qr" element={
          <ProtectedRoute>
            <Layout>
              <UnifiedQR />
            </Layout>
          </ProtectedRoute>
        } />
      </Routes>
    </>
  )
}

export default MyRoutes
