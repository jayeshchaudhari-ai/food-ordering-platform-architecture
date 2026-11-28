import { Address } from "../models/AddressSchema.js";
import { Customer } from "../models/CustomerSchema.js";

// Add new address
const addAddress = async (req, res) => {
  try {
    // Check if this is the first address for the customer
    const existingAddresses = await Address.find({ customerId: req.body.customerId, isActive: true });
    let isDefault = req.body.isDefault;
    if (existingAddresses.length === 0) {
      isDefault = true; // First address, set as default
    }
    const newAddress = new Address({ ...req.body, isDefault });
    const savedAddress = await newAddress.save();

    const populatedAddress = await Address.findById(savedAddress._id)
      .populate('customerId', 'CustomerName CustomerEmail');

    res.status(201).json({
      success: true,
      message: 'Address added successfully',
      data: populatedAddress
    });
  } catch (error) {
    console.error('Error adding address:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding address',
      error: error.message
    });
  }
};

// Get all addresses for a customer
const getCustomerAddresses = async (req, res) => {
  try {
    const { customerId } = req.params;

    // Check if customer is blocked
    const customer = await Customer.findById(customerId);
    if (customer && customer.isBlock) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Your account is blocked."
      });
    }

    const addresses = await Address.find({
      customerId,
      isActive: true
    }).populate('customerId', 'CustomerName CustomerEmail');

    res.status(200).json({
      success: true,
      data: addresses
    });
  } catch (error) {
    console.error('Error fetching addresses:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching addresses',
      error: error.message
    });
  }
};

// Update address
const updateAddress = async (req, res) => {
  try {
    const { addressId } = req.params;
    const updateData = req.body;

    const updatedAddress = await Address.findByIdAndUpdate(
      addressId,
      updateData,
      { new: true, runValidators: true }
    ).populate('customerId', 'CustomerName CustomerEmail');

    if (!updatedAddress) {
      return res.status(404).json({
        success: false,
        message: 'Address not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Address updated successfully',
      data: updatedAddress
    });
  } catch (error) {
    console.error('Error updating address:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating address',
      error: error.message
    });
  }
};

// Delete address (soft delete)
const deleteAddress = async (req, res) => {
  try {
    const { addressId } = req.params;

    const deletedAddress = await Address.findByIdAndUpdate(
      addressId,
      { isActive: false },
      { new: true }
    );

    if (!deletedAddress) {
      return res.status(404).json({
        success: false,
        message: 'Address not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Address deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting address:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting address',
      error: error.message
    });
  }
};

// Set default address
const setDefaultAddress = async (req, res) => {
  try {
    const { addressId } = req.params;
    const { customerId } = req.body;

    // First, set all addresses of this customer to non-default
    await Address.updateMany(
      { customerId, isActive: true },
      { isDefault: false }
    );

    // Then set the selected address as default
    const defaultAddress = await Address.findByIdAndUpdate(
      addressId,
      { isDefault: true },
      { new: true }
    ).populate('customerId', 'CustomerName CustomerEmail');

    if (!defaultAddress) {
      return res.status(404).json({
        success: false,
        message: 'Address not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Default address set successfully',
      data: defaultAddress
    });
  } catch (error) {
    console.error('Error setting default address:', error);
    res.status(500).json({
      success: false,
      message: 'Error setting default address',
      error: error.message
    });
  }
};

// Get default address for a customer
const getDefaultAddress = async (req, res) => {
  try {
    const { customerId } = req.params;

    const defaultAddress = await Address.findOne({
      customerId,
      isDefault: true,
      isActive: true
    }).populate('customerId', 'CustomerName CustomerEmail');

    res.status(200).json({
      success: true,
      data: defaultAddress
    });
  } catch (error) {
    console.error('Error fetching default address:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching default address',
      error: error.message
    });
  }
};

export {
  addAddress,
  getCustomerAddresses,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  getDefaultAddress
}; 