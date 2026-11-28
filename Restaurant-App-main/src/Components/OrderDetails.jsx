import api from '../utils/axiosConfig';
import { Box, Button, Card, FormControlLabel, FormGroup, Input, Radio, RadioGroup, Typography } from '@mui/material'
import axios from 'axios'
import React, { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { API_BASE_URL } from '../config'

const OrderDetails = () => {
  
  let orderData = useLocation().state
  let navigat=useNavigate()
 const [UpdateStatus, SetUpdateStatus] = useState(0)
  let updateStatusRequest = async () => {
    
    let reqBody = {
      Orderid: orderData._id,
      OrderStatus: (UpdateStatus)
    }
    try {
      let OrderStatusResult = await api.put(`${API_BASE_URL}/updatedOrders`, reqBody)
      console.log(OrderStatusResult)
      alert("update status")
      navigat('/order')
    } catch (error) {
      console.log(error)
    }
  }
  return (
    <>
      <Box sx={{ marginTop: 10 }}>
        <Box
          sm="12"
          md="6"
          lg="4"

        >

          <Card
            sx={{
              display: 'flex',
              paddingLeft: 3,
              justifyContent: 'center',
              flexDirection: 'column',
              width: 300,
              gap: 2,
              border: 2,
              borderRadius: 4,
            }}
          >
            <Typography variant='inherit' sx={{ marginLeft: 7, fontSize: 20 }}>
              OrderDetails
            </Typography>
            <Typography variant='inherit'>
              Order Id:- {orderData._id}
            </Typography>
            <Typography variant="inherit" color="initial">
              Customer Name: {orderData.customerId?.CustomerName}
            </Typography>
            <Typography variant="inherit" color="initial">
              Customer Mobile No: {orderData.customerId?.CustomerMob}
            </Typography>
            <Typography variant='inherit'>
              Status:-{orderData?.OrderStatus}
            </Typography>
            <Typography variant='inherit'>
              Date:-{orderData?.OrderDate}
            </Typography>
            <Typography variant='inherit'>
              Total:-{Number(orderData?.OrderAmount).toFixed(2)}
            </Typography>
       
            {orderData?.orderItems.map((item) => { })}
          </Card>
        </Box>
      </Box>
    </>
  )
}

export default OrderDetails