const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Rider = require('../models/Rider');
const Order = require('../models/Order');
const router = express.Router();

// Rider Registration
router.post('/register', async (req, res) => {
  try {
    const { mobile, password, name } = req.body;
    const existing = await Rider.findOne({ mobile });
    if (existing) return res.status(400).json({ message: 'Mobile already registered' });
    const hash = await bcrypt.hash(password, 10);
    const rider = new Rider({ mobile, password: hash, name });
    await rider.save();
    res.status(201).json({ message: 'Rider registered' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Rider Login
router.post('/login', async (req, res) => {
  try {
    const { mobile, password } = req.body;
    const rider = await Rider.findOne({ mobile });
    if (!rider) return res.status(400).json({ message: 'Invalid credentials' });
    const match = await bcrypt.compare(password, rider.password);
    if (!match) return res.status(400).json({ message: 'Invalid credentials' });
    const token = jwt.sign({ id: rider._id }, 'SECRET_KEY', { expiresIn: '7d' });
    res.json({ token, rider: { id: rider._id, mobile: rider.mobile, name: rider.name } });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get assigned orders for rider
router.get('/orders', async (req, res) => {
  try {
    const { riderId } = req.query;
    const rider = await Rider.findById(riderId).populate('assignedOrders');
    if (!rider) return res.status(404).json({ message: 'Rider not found' });
    res.json({ orders: rider.assignedOrders });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update rider location
router.post('/location', async (req, res) => {
  try {
    const { riderId, lng, lat } = req.body;
    await Rider.findByIdAndUpdate(riderId, { location: { type: 'Point', coordinates: [lng, lat] } });
    res.json({ message: 'Location updated' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
