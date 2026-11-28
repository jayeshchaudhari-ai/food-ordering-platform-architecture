import Charges from '../models/ChargesSchema.js';

// Get charges configuration
const getCharges = async (req, res) => {
  try {
    const charges = await Charges.getCharges();
    res.status(200).json(charges);
  } catch (error) {
    console.error('Error fetching charges:', error);
    res.status(500).json({ message: 'Error fetching charges configuration' });
  }
};

// Update charges configuration
const updateCharges = async (req, res) => {
  try {
    const chargesData = req.body;
    
    // Validate required fields
    if (!chargesData.packaging || !chargesData.delivery || !chargesData.gst) {
      return res.status(400).json({ message: 'Packaging, delivery, and GST configuration are required' });
    }

    // Validate packaging charges
    if (chargesData.packaging.enabled) {
      if (!['fixed', 'percentage', 'per_item'].includes(chargesData.packaging.type)) {
        return res.status(400).json({ message: 'Invalid packaging charge type' });
      }
      if (chargesData.packaging.value < 0) {
        return res.status(400).json({ message: 'Packaging charge value cannot be negative' });
      }
    }

    // Validate delivery charges
    if (chargesData.delivery.enabled) {
      if (chargesData.delivery.baseKm < 0) {
        return res.status(400).json({ message: 'Base distance cannot be negative' });
      }
      if (chargesData.delivery.baseCharge < 0) {
        return res.status(400).json({ message: 'Base charge cannot be negative' });
      }
      if (chargesData.delivery.perKmCharge < 0) {
        return res.status(400).json({ message: 'Per km charge cannot be negative' });
      }
      
      // Validate free delivery settings
      if (chargesData.delivery.freeDelivery.enabled) {
        if (chargesData.delivery.freeDelivery.minimumOrder < 0) {
          return res.status(400).json({ message: 'Minimum order value cannot be negative' });
        }
      }
    }

    // Validate GST settings
    if (chargesData.gst.enabled) {
      if (chargesData.gst.percentage < 0 || chargesData.gst.percentage > 100) {
        return res.status(400).json({ message: 'GST percentage must be between 0 and 100' });
      }
    }

    const updatedCharges = await Charges.updateCharges(chargesData);
    res.status(200).json({
      message: 'Charges configuration updated successfully',
      charges: updatedCharges
    });
  } catch (error) {
    console.error('Error updating charges:', error);
    res.status(500).json({ message: 'Error updating charges configuration' });
  }
};

// Calculate charges for an order
const calculateCharges = async (req, res) => {
  try {
    const { orderValue, itemCount, distance } = req.body;
    
    if (orderValue === undefined || itemCount === undefined || distance === undefined) {
      return res.status(400).json({ message: 'Order value, item count, and distance are required' });
    }

    const charges = await Charges.getCharges();
    
    // Calculate packaging charges
    let packagingCharge = 0;
    if (charges.packaging.enabled) {
      switch (charges.packaging.type) {
        case 'fixed':
          packagingCharge = charges.packaging.value;
          break;
        case 'percentage':
          packagingCharge = (orderValue * charges.packaging.value) / 100;
          break;
        case 'per_item':
          packagingCharge = itemCount * charges.packaging.value;
          break;
      }
    }

    // Calculate delivery charges
    let deliveryCharge = 0;
    if (charges.delivery.enabled) {
      // Check for free delivery
      if (charges.delivery.freeDelivery.enabled && 
          orderValue >= charges.delivery.freeDelivery.minimumOrder) {
        deliveryCharge = 0;
      } else {
        // Calculate based on distance
        if (distance <= charges.delivery.baseKm) {
          deliveryCharge = charges.delivery.baseCharge;
        } else {
          const extraKm = distance - charges.delivery.baseKm;
          deliveryCharge = charges.delivery.baseCharge + (extraKm * charges.delivery.perKmCharge);
        }
      }
    }

    // Calculate GST
    let gstAmount = 0;
    if (charges.gst.enabled) {
      gstAmount = (orderValue * charges.gst.percentage) / 100;
    }

    const subtotal = orderValue + packagingCharge + deliveryCharge;
    const totalCharges = packagingCharge + deliveryCharge + gstAmount;
    const grandTotal = orderValue + totalCharges;

    res.status(200).json({
      packagingCharge: Math.round(packagingCharge * 100) / 100,
      deliveryCharge: Math.round(deliveryCharge * 100) / 100,
      gstAmount: Math.round(gstAmount * 100) / 100,
      subtotal: Math.round(subtotal * 100) / 100,
      totalCharges: Math.round(totalCharges * 100) / 100,
      grandTotal: Math.round(grandTotal * 100) / 100,
      breakdown: {
        orderValue,
        itemCount,
        distance,
        charges: charges
      }
    });
  } catch (error) {
    console.error('Error calculating charges:', error);
    res.status(500).json({ message: 'Error calculating charges' });
  }
};

export {
  getCharges,
  updateCharges,
  calculateCharges
}; 