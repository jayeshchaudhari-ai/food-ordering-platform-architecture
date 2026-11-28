import mongoose from "mongoose";

let CustomerSchema = mongoose.Schema({
  CustomerName: { type: String, required: false },
  CustomerMob: { type: String, required: [true, 'This Field Is Mandatory'] },
  CustomerAddress: { type: String },
  CustomerEmail: { type: String, required: false },
  CustomerPassword: { type: String },
  isBlock: { type: Boolean, default: false },
  isProfileComplete: { type: Boolean, default: false },
  googleId: { type: String },
  firebaseUid: { type: String },
  profilePicture: { type: String },
  authMethod: { type: String, enum: ['password', 'otp', 'google', 'firebase'], default: 'password' }
});

export const Customer = mongoose.model('Customer', CustomerSchema);
  