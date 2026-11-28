import dotenv from 'dotenv';
dotenv.config();
console.log('2FACTOR KEY:', process.env.TWOFACTOR_API_KEY);

import './src/middleware/multerUpload.js';


console.log('🔍 Environment Check at Startup:');
console.log('RAZORPAY_KEY_ID:', process.env.RAZORPAY_KEY_ID ? 'SET' : 'NOT_SET');
console.log('RAZORPAY_KEY_SECRET:', process.env.RAZORPAY_KEY_SECRET ? 'SET' : 'NOT_SET');
console.log('PORT:', process.env.PORT || 'DEFAULT (5001)');
console.log('NODE_ENV:', process.env.NODE_ENV || 'NOT_SET');
console.log('');

import express from "express"
import bodyParser from "body-parser"
import mongoose from "mongoose"
import { createServer } from 'http'
import { Server as SocketIOServer } from 'socket.io'
import { OrderRoutes } from "./src/routes/OrderRoutes.js"
import { DishRoutes } from "./src/routes/DishRoutes.js"
import { CustomerRoutes } from "./src/routes/CustomerRoutes.js"
import { BannerRoutes } from "./src/routes/BannerRoutes.js"
import { AddressRoutes } from "./src/routes/AddressRoutes.js"
import { RestaurantRoutes } from "./src/routes/RestaurantRoutes.js"
import { ReviewRoutes } from "./src/routes/ReviewRoutes.js"
import OTPRoutes from "./src/routes/OTPRoutes.js"
import ChargesRoutes from "./src/routes/ChargesRoutes.js"
import PromocodeRoutes from './src/routes/PromocodeRoutes.js'
import PaymentRoutes from './src/routes/PaymentRoutes.js'
import AdminRoutes from './src/routes/AdminRoutes.js'
import RestaurantSettingsRoutes from './src/routes/RestaurantSettingsRoutes.js'
import { connectToDatabase } from "./src/middleware/DBconnection.js"
import cors from "cors"
import RiderRoutes from './src/routes/RiderRoutes.js';
import { Rider } from './src/models/RiderSchema.js';
import RoomGuestRoutes from './src/routes/roomGuest.route.js';

// Debug route imports
console.log('🔍 Route Imports Check:');
console.log('ReviewRoutes imported:', typeof ReviewRoutes);
console.log('ReviewRoutes type:', ReviewRoutes.constructor.name);

connectToDatabase()
let Server = express()

// Configure CORS for both development and production
Server.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    const allowedOrigins = [
      "http://localhost:5173",
      "http://localhost:5175",
      "http://localhost:5174",
      "http://localhost:3000",
      "http://127.0.0.1:5173",
      "http://127.0.0.1:5174",
      "http://127.0.0.1:5175",
      "http://127.0.0.1:3000",
      "https://food-app-api-1.onrender.com",
    ];


    if (allowedOrigins.includes(origin) ||
      origin.endsWith('.netlify.app') ||
      origin.startsWith('http://localhost:') ||
      origin.startsWith('http://127.0.0.1:') ||
      origin.startsWith('http://192.168.')) {
      return callback(null, true);
    }

    console.log('🚫 CORS Blocked Origin:', origin);
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}))

Server.use(bodyParser.json({ limit: '50mb' }));
Server.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));


const httpServer = createServer(Server);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: function (origin, callback) {

      if (!origin) return callback(null, true);

      const allowedOrigins = [
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://127.0.0.1:5001",
        "https://food-app-api-1.onrender.com",
      ];

      if (allowedOrigins.includes(origin) ||
        origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:') ||
        origin.startsWith('http://192.168.')) {
        return callback(null, true);
      }

      console.log('🚫 Socket CORS Blocked Origin:', origin);
      return callback(new Error('Not allowed by CORS'));
    },
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
  },
  allowEIO3: true
});

io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);

  socket.on('join-customer', (customerId) => {
    socket.join(`customer-${customerId}`);
    console.log(`👤 Customer ${customerId} joined their room: customer-${customerId}`);
    socket.emit('room-joined', { room: `customer-${customerId}`, message: 'Successfully joined customer room' });
  });


  socket.on('join-admin', () => {
    socket.join('admin-room');
    console.log('👨‍💼 Admin joined admin room');
    socket.emit('room-joined', { room: 'admin-room', message: 'Successfully joined admin room' });
  });


  socket.on('join-rider', async ({ riderId }) => {
    try {
      const rider = await Rider.findById(riderId).select('isBlocked documentsVerified');

      if (!rider) {
        console.log(`❌ Rider ${riderId} not found`);
        socket.emit('join-error', { message: 'Rider not found' });
        return;
      }

      if (rider.isBlocked) {
        console.log(`🚫 Blocked rider ${riderId} attempted to join`);
        socket.emit('join-error', { message: 'Your account has been blocked. Please contact support.' });
        socket.disconnect(true);
        return;
      }

      if (!rider.documentsVerified) {
        console.log(`⏳ Unverified rider ${riderId} attempted to join`);
        socket.emit('join-error', { message: 'Your account is pending approval. Please wait for admin verification.' });
        socket.disconnect(true);
        return;
      }

      // Join to global riders room for notifications
      socket.join('riders-room');
      // Join to personal rider room for individual notifications
      socket.join(`rider-${riderId}`);
      console.log(`🚴 Rider ${riderId} joined riders-room and personal room: rider-${riderId}`);
      socket.emit('room-joined', {
        room: 'riders-room',
        personalRoom: `rider-${riderId}`,
        message: 'Successfully joined rider room'
      });
    } catch (error) {
      console.error(`❌ Error in join-rider for ${riderId}:`, error);
      socket.emit('join-error', { message: 'Failed to join rider room' });
    }
  });

  // Rider status updates
  socket.on('rider-status-change', ({ riderId, status, location }) => {
    console.log(`🚴 Rider ${riderId} status changed to ${status}`);
    // Broadcast to admin dashboard
    socket.broadcast.to('admin-room').emit('rider-status-updated', {
      riderId,
      status,
      location,
      timestamp: new Date()
    });
  });

  // Rider accepts order
  socket.on('rider-accept-order', async ({ riderId, orderId, notificationId }) => {
    console.log(`✅ Rider ${riderId} accepted order ${orderId}`);

    try {
      // Get order details to find customer
      const order = await mongoose.model('Order').findById(orderId);
      const rider = await Rider.findById(riderId).select('name phone');

      if (order && order.customerId && rider) {
        // Notify customer with rider details
        io.to(`customer-${order.customerId}`).emit('order_update', {
          orderId,
          status: 'confirmed', // Or 'preparing' depending on flow, but usually acceptance implies it's being handled
          rider: {
            name: rider.name,
            phone: rider.phone
          },
          message: `${rider.name} has accepted your order and will deliver it shortly.`,
          timestamp: new Date()
        });
        console.log(`🔔 Notified customer ${order.customerId} of rider assignment: ${rider.name}`);
      }
    } catch (error) {
      console.error('❌ Error notifying customer of rider acceptance:', error);
    }

    // Notify all other riders that order is taken
    socket.broadcast.to('riders-room').emit('order-taken', {
      orderId,
      message: 'This order has been accepted by another rider'
    });
    // Notify admin
    socket.broadcast.to('admin-room').emit('order-accepted-by-rider', {
      orderId,
      riderId,
      timestamp: new Date()
    });
  });

  // Rider location update
  socket.on('rider-location-update', ({ riderId, location }) => {
    console.log(`📍 Rider ${riderId} location updated:`, location);
    // Could be used for real-time tracking to customers
    socket.broadcast.emit(`rider-location-${riderId}`, {
      location,
      timestamp: new Date()
    });
  });

  // Rider picked up order
  socket.on('order-picked-up', async ({ riderId, orderId, customerId }) => {
    console.log(`📦 Rider ${riderId} picked up order ${orderId}`);

    try {
      const rider = await Rider.findById(riderId).select('name phone');

      // Notify customer
      io.to(`customer-${customerId}`).emit('order-picked-up', {
        orderId,
        riderName: rider ? rider.name : 'Rider',
        riderPhone: rider ? rider.phone : null,
        status: 'on_the_way',
        timestamp: new Date()
      });

      // Also emit standard order update
      io.to(`customer-${customerId}`).emit('order_update', {
        orderId,
        status: 'on_the_way',
        rider: rider ? { name: rider.name, phone: rider.phone } : null,
        message: `Your order has been picked up by ${rider ? rider.name : 'the rider'} and is on the way!`,
        timestamp: new Date()
      });

    } catch (error) {
      console.error('❌ Error fetching rider details for pickup notification:', error);
      // Fallback notification
      io.to(`customer-${customerId}`).emit('order-picked-up', {
        orderId,
        riderName: 'Rider',
        status: 'on_the_way',
        timestamp: new Date()
      });
    }
  });

  // Rider delivered order
  socket.on('order-delivered', ({ riderId, orderId, customerId }) => {
    console.log(`✅ Rider ${riderId} delivered order ${orderId}`);
    // Notify customer
    io.to(`customer-${customerId}`).emit('order-delivered', {
      orderId,
      status: 'delivered',
      timestamp: new Date()
    });

    // Also emit standard order update
    io.to(`customer-${customerId}`).emit('order_update', {
      orderId,
      status: 'delivered',
      message: 'Your order has been delivered. Enjoy your meal!',
      timestamp: new Date()
    });

    // Notify admin
    io.to('admin-room').emit('order-delivered', {
      orderId,
      riderId,
      timestamp: new Date()
    });
  });

  // Legacy join event for backward compatibility
  socket.on('join', ({ room, riderId }) => {
    if (room === 'riders-room') {
      socket.join('riders-room');
      if (riderId) {
        socket.join(`rider-${riderId}`);
      }
      console.log(`🚴 Rider ${riderId} joined riders-room (legacy)`);
      socket.emit('room-joined', { room: 'riders-room', message: 'Successfully joined riders room' });
    }
  });

  socket.on('disconnect', (reason) => {
    console.log('🔌 Client disconnected:', socket.id, 'Reason:', reason);
  });

  socket.on('error', (error) => {
    console.error('🔌 Socket error:', error);
  });
});

// Make io available globally
global.io = io;

// Add request logging middleware
Server.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

Server.get("/", (req, res) => {
  res.send("Server Connected")
})

Server.get("/test", (req, res) => {
  res.json({ message: "Server is working", timestamp: new Date().toISOString() })
})


// Test endpoint to trigger socket events
Server.get('/test-socket/:customerId', (req, res) => {
  const { customerId } = req.params;
  const { status = 'preparing' } = req.query;

  if (global.io) {
    const testOrderId = 'test-order-' + Date.now();

    // Emit test order status update
    global.io.to(`customer-${customerId}`).emit('order-status-updated', {
      orderId: testOrderId,
      status: status,
      estimatedDeliveryTime: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes from now
      message: `Test order ${testOrderId} status updated to ${status}`
    });

    console.log(`🧪 Test socket event sent to customer ${customerId}:`, {
      orderId: testOrderId,
      status: status
    });

    res.json({
      success: true,
      message: 'Test socket event sent',
      orderId: testOrderId,
      status: status,
      customerId: customerId
    });
  } else {
    res.status(500).json({
      success: false,
      message: 'Socket.IO not available'
    });
  }
});

Server.use('/uploads', express.static('uploads'));

// Mount routes with debugging
console.log('🔍 Mounting Routes...');

Server.use("/api", CustomerRoutes)
console.log('✅ CustomerRoutes mounted');

Server.use('/api/rider', RiderRoutes);
Server.use("/api", OrderRoutes)
console.log('✅ OrderRoutes mounted');

Server.use("/api", DishRoutes)
console.log('✅ DishRoutes mounted');

Server.use("/api/banners", BannerRoutes)
console.log('✅ BannerRoutes mounted');

Server.use("/api/addresses", AddressRoutes)
console.log('✅ AddressRoutes mounted');

Server.use("/api/restaurants", RestaurantRoutes)
console.log('✅ RestaurantRoutes mounted');

try {
  Server.use("/api/reviews", ReviewRoutes)
  console.log('✅ ReviewRoutes mounted successfully');
} catch (error) {
  console.error('❌ Error mounting ReviewRoutes:', error);
}

Server.use("/api", OTPRoutes)
console.log('✅ OTPRoutes mounted');

Server.use("/api/charges", ChargesRoutes)
console.log('✅ ChargesRoutes mounted');

Server.use('/api/promocodes', PromocodeRoutes)
console.log('✅ PromocodeRoutes mounted');

Server.use('/api/payments', PaymentRoutes)
console.log('✅ PaymentRoutes mounted');

Server.use('/api/admin', AdminRoutes)
console.log('✅ AdminRoutes mounted');

Server.use('/api/restaurant-settings', RestaurantSettingsRoutes)
console.log('✅ RestaurantSettingsRoutes mounted');

Server.use('/api/room-guests', RoomGuestRoutes)
console.log('✅ RoomGuestRoutes mounted');


Server.get("/api/reviews/test-direct", (req, res) => {
  res.json({ message: "Direct review test route working", timestamp: new Date().toISOString() })
})

const PORT = process.env.PORT || 5001;
httpServer.listen(PORT, () => {
  console.log(`Server Started on port ${PORT}`);
  console.log(`🔌 Socket.IO server ready for real-time updates`);
}) 
