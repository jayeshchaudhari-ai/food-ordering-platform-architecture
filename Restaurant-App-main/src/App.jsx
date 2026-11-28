import React from 'react'
import MyRoutes from './Components/MyRoutes'
import { NotificationProvider } from './context/NotificationContext'
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const App = () => {
  return (
    <NotificationProvider>
      <MyRoutes />
      <ToastContainer position="top-right" autoClose={3000} />
    </NotificationProvider>
  )
}

export default App
