const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
  customer: { type: String, required: true },
  address: { type: String, required: true },
  status: { type: String, enum: ['Assigned', 'Picked Up', 'Delivered'], default: 'Assigned' },
  restaurantLocation: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] },
  },
  customerLocation: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] },
  },
  rider: { type: mongoose.Schema.Types.ObjectId, ref: 'Rider' },
  time: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Order', OrderSchema);
