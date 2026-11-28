import { Rider } from '../models/RiderSchema.js';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'rider-secret-key';

export const registerRider = async (req, res) => {
  try {
    const { name, phone, email, password, vehicleNumber } = req.body;
    if (!name || !phone || !email || !password) {
      return res.status(400).json({ message: 'All required fields must be provided.' });
    }
    const existing = await Rider.findOne({ $or: [{ phone }, { email }] });
    if (existing) {
      return res.status(400).json({ message: 'Rider with this phone or email already exists.' });
    }
    const rider = await Rider.create({ name, phone, email, password, vehicleNumber });
    res.status(201).json({ message: 'Rider registered successfully', rider: { id: rider._id, name: rider.name, phone: rider.phone, email: rider.email, vehicleNumber: rider.vehicleNumber } });
  } catch (err) {
    res.status(500).json({ message: 'Registration failed', error: err.message });
  }
};

export const loginRider = async (req, res) => {
  try {
    const { phone, password } = req.body;
    if (!phone || !password) {
      return res.status(400).json({ message: 'Phone and password are required.' });
    }
    const rider = await Rider.findOne({ phone });
    if (!rider) {
      return res.status(404).json({ message: 'Rider not found.' });
    }
    const isMatch = await rider.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid password.' });
    }

    if (rider.isBlocked) {
      return res.status(403).json({ message: 'Your account has been blocked. Please contact support.' });
    }

    if (!rider.documentsVerified) {
      return res.status(403).json({ message: 'Your account is pending approval. Please wait for admin verification.' });
    }

    const token = jwt.sign({ id: rider._id, role: 'rider' }, JWT_SECRET, { expiresIn: '2d' });
    res.status(200).json({ success: true, message: 'Login successful', token, rider: { id: rider._id, name: rider.name, phone: rider.phone, email: rider.email, vehicleNumber: rider.vehicleNumber } });
  } catch (err) {
    res.status(500).json({ message: 'Login failed', error: err.message });
  }
};

export const getRiderProfile = async (req, res) => {
  try {
    const riderId = req.user?.id;
    if (!riderId) return res.status(401).json({ message: 'Unauthorized' });
    const rider = await Rider.findById(riderId).select('-password');
    if (!rider) return res.status(404).json({ message: 'Rider not found' });
    res.status(200).json({ success: true, rider });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch profile', error: err.message });
  }
};

// Register/Update push notification token
export const registerPushToken = async (req, res) => {
  try {
    const riderId = req.user?.id;
    const { pushToken } = req.body;

    if (!riderId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    if (!pushToken) {
      return res.status(400).json({ message: 'Push token is required' });
    }

    // Update rider's push notification token
    const rider = await Rider.findByIdAndUpdate(
      riderId,
      { pushNotificationToken: pushToken },
      { new: true }
    ).select('-password');

    if (!rider) {
      return res.status(404).json({ message: 'Rider not found' });
    }

    console.log(`✅ Push token registered for rider: ${rider.name} (${riderId})`);
    res.status(200).json({
      success: true,
      message: 'Push token registered successfully'
    });
  } catch (err) {
    console.error('Error registering push token:', err);
    res.status(500).json({ message: 'Failed to register push token', error: err.message });
  }
};

// Admin: Get all riders
export const getAllRiders = async (req, res) => {
  try {
    const riders = await Rider.find().select('-password').sort({ createdAt: -1 });
    res.status(200).json({ success: true, riders });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch riders', error: err.message });
  }
};

// Admin: Update rider status (block/unblock, verify)
export const updateRiderAdminStatus = async (req, res) => {
  try {
    const { riderId } = req.params;
    const { isBlocked, documentsVerified } = req.body;

    const updateData = {};
    if (isBlocked !== undefined) updateData.isBlocked = isBlocked;
    if (documentsVerified !== undefined) updateData.documentsVerified = documentsVerified;

    // If blocking a rider, set them offline immediately
    if (isBlocked === true) {
      updateData.isAvailable = false;
      updateData.riderStatus = 'offline';
    }

    const rider = await Rider.findByIdAndUpdate(riderId, updateData, { new: true }).select('-password');

    if (!rider) return res.status(404).json({ message: 'Rider not found' });

    // If rider was blocked, emit socket event to force disconnect
    if (isBlocked === true && global.io) {
      console.log(`🚫 Blocking rider ${riderId} and forcing disconnect`);

      // Emit to rider's personal room
      global.io.to(`rider-${riderId}`).emit('account-blocked', {
        message: 'Your account has been blocked. Please contact support.',
        timestamp: new Date()
      });

      // Force disconnect all sockets for this rider
      const sockets = await global.io.in(`rider-${riderId}`).fetchSockets();
      sockets.forEach(socket => {
        socket.disconnect(true);
      });
    }

    res.status(200).json({ success: true, message: 'Rider status updated', rider });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update rider status', error: err.message });
  }
};

// Middleware to authenticate rider using JWT
export const riderAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    // Fetch rider from database to check current status
    const rider = await Rider.findById(decoded.id).select('-password');

    if (!rider) {
      return res.status(401).json({ message: 'Rider not found' });
    }

    // Check if rider is blocked
    if (rider.isBlocked) {
      return res.status(403).json({ message: 'Your account has been blocked. Please contact support.' });
    }

    // Check if rider's documents are verified
    if (!rider.documentsVerified) {
      return res.status(403).json({ message: 'Your account is pending approval. Please wait for admin verification.' });
    }

    req.user = decoded;
    req.rider = rider; // Attach full rider object for use in routes
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid token' });
  }
};