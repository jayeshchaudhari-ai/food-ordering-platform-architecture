import React from 'react'
import { useSelector } from 'react-redux'
import { Navigate } from 'react-router-dom'

const ProtectedRoute = ({children}) => {
  let {isLogin} = useSelector((state)=>state.user)
  
  const roomSessionStr = localStorage.getItem('roomSession');
  const roomSession = roomSessionStr ? JSON.parse(roomSessionStr) : null;
  const isRoomOrder = roomSession?.isRoomOrder;

  if(!isLogin && !isRoomOrder){
    return <Navigate to={"/login"} />
  }
  return children
}

export default ProtectedRoute
