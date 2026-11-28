import React, { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Home from './Home'
import { AppBar } from '@mui/material'
import MyAppbar from './MyAppbar'
import Cart from './Cart'
import Orders from './Orders'
import Profile from './Profile'
import Login from './Login'
import OTPLogin from './OTPLogin'
import ProtectedRoute from './ProtectedRoute'
import OrderSuccess from './OrderSuccess'
import OrderFail from './OrderFail'
import ScrollToTop from './ScrollToTop'

import DeliveryLocationSelector from './DeliveryLocationSelector'
import RazorpayPayment from './RazorpayPayment'
import MyReviews from './MyReviews'
import OrderNotification from './OrderNotification'
import PolicyTabs from './PolicyTabs'
import Events from './Events'
import DeveloperCredit from './DeveloperCredit'
import DiningMenu from './DiningMenu'
import RoomLogin from './RoomLogin'
import axios from 'axios'
import { API_BASE_URL } from '../config'

const MyRouter = () => {
  const location = useLocation();
  const hideAppbar = location.pathname === '/dining-menu' || location.pathname === '/room-order';

  // Validate room session on every route change
  useEffect(() => {
    const checkRoomSession = async () => {
      const roomSessionStr = localStorage.getItem('roomSession');
      if (roomSessionStr) {
        try {
          const roomSession = JSON.parse(roomSessionStr);
          if (roomSession.guestMobile) {
            const response = await axios.post(`${API_BASE_URL}/room-guests/validate`, {
              mobileNumber: roomSession.guestMobile
            });
            if (!response.data.success) {
              localStorage.removeItem('roomSession');
              if (location.pathname !== '/room-order') {
                window.location.href = '/room-order?checkout=true';
              }
            }
          }
        } catch (error) {
          // If 404 or other error, session is invalid
          localStorage.removeItem('roomSession');
          if (location.pathname !== '/room-order') {
            window.location.href = '/room-order?checkout=true';
          }
        }
      }
    };
    
    // Only validate if it's not the room login page itself
    if (location.pathname !== '/room-order') {
      checkRoomSession();
    }
  }, [location.pathname]);

  return (
    <>
      <ScrollToTop />
      {!hideAppbar && <MyAppbar />}
      <OrderNotification />

      {/* Audio elements for notification sounds */}
      <audio
        id="notification-audio"
        src="/notification.mp3"
        preload="auto"
        onError={(e) => console.log('🔊 Notification audio error:', e)}
        onCanPlayThrough={() => console.log('🔊 Notification audio ready')}
      />
      <audio
        id="fallback-audio"
        src="/videoplayback.m4a"
        preload="auto"
        onError={(e) => console.log('🔊 Fallback audio error:', e)}
        onCanPlayThrough={() => console.log('🔊 Fallback audio ready')}
      />

      <Routes>
        <Route path='/' element={<Home />} />
        <Route path='/Cart' element={<ProtectedRoute><Cart /></ProtectedRoute>} />
        <Route path='/Orders' element={<ProtectedRoute><Orders /></ProtectedRoute>} />
        <Route path='/Profile' element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path='/MyReviews' element={<ProtectedRoute><MyReviews /></ProtectedRoute>} />
        <Route path='/Login' element={<OTPLogin />} />
        <Route path='/order-success' element={<ProtectedRoute><OrderSuccess /></ProtectedRoute>} />
        <Route path='/order-fail' element={<ProtectedRoute><OrderFail /></ProtectedRoute>} />

        <Route path='/delivery-location' element={<DeliveryLocationSelector onLocationSelect={(data) => console.log('Selected:', data)} />} />
        <Route path='/payment' element={<ProtectedRoute><RazorpayPayment /></ProtectedRoute>} />
        <Route path='/PolicyTabs' element={<PolicyTabs />} />
        <Route path='/events' element={<Events />} />
        <Route path='/dining-menu' element={<DiningMenu />} />
        <Route path='/room-order' element={<RoomLogin />} />
      </Routes>
      <DeveloperCredit />
    </>
  )
}

export default MyRouter
