import Razorpay from 'razorpay';
import crypto from 'crypto';
import { Refund } from '../models/RefundSchema.js';

// Initialize Razorpay with fallback for development
let razorpay = null;

const initializeRazorpay = () => {
  if (razorpay) return razorpay; // Already initialized

  try {
    // console.log('🔍 Initializing Razorpay with keys:');
    // console.log('Key ID:', process.env.RAZORPAY_KEY_ID ? process.env.RAZORPAY_KEY_ID.substring(0, 10) + '...' : 'NOT_SET');
    // console.log('Key Secret:', process.env.RAZORPAY_KEY_SECRET ? 'SET' : 'NOT_SET');

    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      console.error('❌ Razorpay keys not found in environment variables');
      return null;
    }

    razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    });
    // console.log('✅ Razorpay initialized successfully');
    return razorpay;
  } catch (error) {
    console.error('❌ Razorpay initialization failed:', error.message);
    return null;
  }
};

const createOrder = async (req, res) => {
  try {
    // console.log('📥 Received create order request:', {
    //   body: req.body,
    //   headers: req.headers
    // });

    const { amount, currency, receipt, notes } = req.body;

    // console.log('📋 Extracted data:', {
    //   amount,
    //   currency,
    //   receipt,
    //   notes,
    //   amountType: typeof amount,
    //   currencyType: typeof currency
    // });

    if (!amount || !currency) {
      console.log('❌ Validation failed:', { amount, currency });
      return res.status(400).json({
        success: false,
        message: 'Amount and currency are required'
      });
    }

    // Validate amount is a number
    if (isNaN(amount) || amount <= 0) {
      console.log('❌ Invalid amount:', amount);
      return res.status(400).json({
        success: false,
        message: 'Amount must be a positive number'
      });
    }

    // console.log('✅ Validation passed, processing order...');

    // Initialize Razorpay when needed
    const razorpayInstance = initializeRazorpay();

    // console.log('🔍 Environment check:', {
    //   hasRazorpayKey: !!process.env.RAZORPAY_KEY_ID,
    //   hasRazorpaySecret: !!process.env.RAZORPAY_KEY_SECRET,
    //   razorpayKey: process.env.RAZORPAY_KEY_ID ? process.env.RAZORPAY_KEY_ID.substring(0, 10) + '...' : 'NOT_SET',
    //   isRazorpayInitialized: !!razorpayInstance
    // });

    // Check if Razorpay is initialized
    if (!razorpayInstance) {
      console.error('❌ Razorpay not initialized - API keys are required');
      return res.status(500).json({
        success: false,
        message: 'Payment service not configured. Please contact support.',
        error: 'Razorpay API keys not found'
      });
    }

    // Create real Razorpay order
    const orderOptions = {
      amount: amount,
      currency: currency,
      receipt: receipt || `receipt_${Date.now()}`,
      notes: notes || {}
    };

    // console.log('🔄 Creating Razorpay order with options:', orderOptions);

    const order = await razorpayInstance.orders.create(orderOptions);

    // console.log('✅ Razorpay order created:', order);

    res.status(200).json({
      success: true,
      order: order
    });

  } catch (error) {
    console.error('❌ Error creating order:', error);
    console.error('❌ Error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
      code: error.code,
      statusCode: error.statusCode,
      error: error.error
    });

    // Provide more specific error messages
    let errorMessage = 'Internal server error';
    const errorMsg = error.message || error.error?.description || '';

    if (errorMsg.includes('Authentication failed') || error.statusCode === 401) {
      errorMessage = 'Razorpay authentication failed - check API keys';
    } else if (errorMsg.includes('Invalid key')) {
      errorMessage = 'Invalid Razorpay API key';
    } else if (errorMsg.includes('amount')) {
      errorMessage = 'Invalid amount format';
    } else if (errorMsg.includes('currency')) {
      errorMessage = 'Invalid currency';
    }

    return res.status(500).json({
      success: false,
      message: errorMessage,
      error: errorMsg,
      details: {
        name: error.name,
        code: error.code,
        statusCode: error.statusCode
      }
    });
  }
};

const verifyPayment = async (req, res) => {
  try {
    // console.log('📥 Received payment verification request:', req.body);

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Missing payment verification parameters'
      });
    }

    // Initialize Razorpay when needed
    const razorpayInstance = initializeRazorpay();

    // Check if Razorpay is initialized
    if (!razorpayInstance) {
      console.error('❌ Razorpay not initialized - API keys are required');
      return res.status(500).json({
        success: false,
        message: 'Payment service not configured. Please contact support.',
        error: 'Razorpay API keys not found'
      });
    }

    // Debug: Log verification details
    // console.log('🔍 Payment verification details:');
    // console.log('Order ID:', razorpay_order_id);
    // console.log('Payment ID:', razorpay_payment_id);
    // console.log('Received Signature:', razorpay_signature);
    // console.log('Key Secret available:', !!process.env.RAZORPAY_KEY_SECRET);

    // First, verify the signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest("hex");

    // console.log('🔍 Signature verification:');
    // console.log('Body:', body);
    // console.log('Expected Signature:', expectedSignature);
    // console.log('Received Signature:', razorpay_signature);
    // console.log('Signatures match:', expectedSignature === razorpay_signature);

    const isAuthentic = expectedSignature === razorpay_signature;

    if (!isAuthentic) {
      console.log('❌ Payment verification failed - signature mismatch');
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed - invalid signature',
        verified: false
      });
    }

    // Second, verify the actual payment status with Razorpay
    try {
      // console.log('🔍 Checking payment status with Razorpay...');
      const payment = await razorpayInstance.payments.fetch(razorpay_payment_id);

      // console.log('🔍 Payment status from Razorpay:', {
      //   paymentId: payment.id,
      //   status: payment.status,
      //   amount: payment.amount,
      //   currency: payment.currency,
      //   method: payment.method,
      //   captured: payment.captured,
      //   errorCode: payment.error_code,
      //   errorDescription: payment.error_description,
      //   errorSource: payment.error_source,
      //   errorStep: payment.error_step,
      //   errorReason: payment.error_reason
      // });

      // console.log('🔍 Payment validation check:', {
      //   isCaptured: payment.status === 'captured',
      //   isAuthorized: payment.status === 'authorized',
      //   isAuthorizedAndCaptured: payment.status === 'authorized' && payment.captured,
      //   willPassValidation: (payment.status === 'captured') || (payment.status === 'authorized' && payment.captured)
      // });

      // Check for successful payment statuses
      if (payment.status === 'captured') {
        // console.log('✅ Payment is captured - verification successful');
      } else if (payment.status === 'authorized' && payment.captured) {
        // console.log('✅ Payment is authorized and captured - verification successful');
      } else {
        console.log('❌ Payment verification failed - payment not successful:', {
          status: payment.status,
          captured: payment.captured
        });
        return res.status(400).json({
          success: false,
          message: `Payment verification failed - payment status: ${payment.status}`,
          verified: false,
          paymentStatus: payment.status
        });
      }

      // console.log('✅ Payment verification successful - payment confirmed');
      res.status(200).json({
        success: true,
        message: 'Payment verified successfully',
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
        verified: true,
        paymentStatus: payment.status,
        paymentMethod: payment.method,
        amount: payment.amount
      });

    } catch (paymentError) {
      console.error('❌ Error fetching payment from Razorpay:', paymentError);

      // If we can't fetch the payment, it might be cancelled or invalid
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed - unable to verify payment status',
        verified: false,
        error: paymentError.message
      });
    }

  } catch (error) {
    console.error('❌ Error verifying payment:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during verification',
      error: error.message
    });
  }
};

const getPaymentStatus = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: 'Order ID is required'
      });
    }

    // Initialize Razorpay when needed
    const razorpayInstance = initializeRazorpay();

    // Check if Razorpay is initialized
    if (!razorpayInstance) {
      console.error('❌ Razorpay not initialized - API keys are required');
      return res.status(500).json({
        success: false,
        message: 'Payment service not configured. Please contact support.',
        error: 'Razorpay API keys not found'
      });
    }

    // Get real payment status from Razorpay
    const payments = await razorpayInstance.orders.fetchPayments(orderId);

    res.status(200).json({
      success: true,
      status: payments.items.length > 0 ? 'completed' : 'pending',
      payments: payments.items,
      orderId: orderId
    });

  } catch (error) {
    console.error('❌ Error getting payment status:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

const updatePaymentStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    if (!orderId || !status) {
      return res.status(400).json({
        success: false,
        message: 'Order ID and status are required'
      });
    }

    // This would typically update the payment status in your database
    // console.log(`📝 Updating payment status for order ${orderId} to ${status}`);

    res.status(200).json({
      success: true,
      message: 'Payment status updated successfully',
      orderId: orderId,
      status: status
    });

  } catch (error) {
    console.error('❌ Error updating payment status:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

const getPaymentMethods = async (req, res) => {
  try {
    // Return available payment methods
    const paymentMethods = [
      {
        id: 'razorpay',
        name: 'Online Payment',
        description: 'Pay with cards, UPI, or net banking',
        icon: 'credit_card',
        enabled: true
      },
      {
        id: 'cash',
        name: 'Cash on Delivery',
        description: 'Pay with cash when your order arrives',
        icon: 'account_balance',
        enabled: true
      }
    ];

    res.status(200).json({
      success: true,
      methods: paymentMethods
    });

  } catch (error) {
    console.error('❌ Error getting payment methods:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

const refundPayment = async (req, res) => {
  try {
    const { paymentId, orderId, amount, reason, description, customerId } = req.body;

    if (!paymentId || !orderId || !customerId) {
      return res.status(400).json({
        success: false,
        message: 'Payment ID, Order ID, and Customer ID are required'
      });
    }

    // Initialize Razorpay when needed
    const razorpayInstance = initializeRazorpay();

    // Check if Razorpay is initialized
    if (!razorpayInstance) {
      console.error('❌ Razorpay not initialized - API keys are required');
      return res.status(500).json({
        success: false,
        message: 'Payment service not configured. Please contact support.',
        error: 'Razorpay API keys not found'
      });
    }

    // Check if order exists and is eligible for refund
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if order is already refunded
    if (order.paymentStatus === 'refunded') {
      return res.status(400).json({
        success: false,
        message: 'Order has already been refunded'
      });
    }

    // Check if payment is completed
    if (order.paymentStatus !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Only completed payments can be refunded'
      });
    }

    // Check if order is within refund window (e.g., 24 hours for delivery orders)
    const orderDate = new Date(order.OrderDate);
    const now = new Date();
    const hoursSinceOrder = (now - orderDate) / (1000 * 60 * 60);

    if (order.OrderStatus === 'delivered' && hoursSinceOrder > 24) {
      return res.status(400).json({
        success: false,
        message: 'Refund window has expired (24 hours after delivery)'
      });
    }

    // Check if there's already a pending refund
    const existingRefund = await Refund.findOne({
      orderId: orderId,
      status: { $in: ['pending', 'processed'] }
    });

    if (existingRefund) {
      return res.status(400).json({
        success: false,
        message: 'A refund is already in progress for this order'
      });
    }

    // Process refund with Razorpay
    const refundOptions = {
      amount: amount || undefined, // If not provided, full amount will be refunded
      speed: 'normal',
      notes: {
        reason: reason || 'Customer request',
        orderId: orderId,
        customerId: customerId
      }
    };

    // console.log('🔄 Processing refund with options:', refundOptions);
    const razorpayRefund = await razorpayInstance.payments.refund(paymentId, refundOptions);

    // console.log('✅ Razorpay refund processed:', razorpayRefund);

    // Create refund record in database
    const refundRecord = new Refund({
      orderId: orderId,
      paymentId: paymentId,
      razorpayRefundId: razorpayRefund.id,
      amount: razorpayRefund.amount,
      currency: razorpayRefund.currency,
      reason: reason || 'customer_request',
      description: description || 'Customer requested refund',
      status: 'processed',
      refundSpeed: 'normal',
      processedAt: new Date(),
      initiatedBy: 'customer',
      customerId: customerId
    });

    await refundRecord.save();

    // Update order payment status
    await Order.findByIdAndUpdate(orderId, {
      paymentStatus: 'refunded',
      'paymentDetails.refundId': razorpayRefund.id,
      'paymentDetails.refundedAt': new Date()
    });

    // console.log('✅ Refund record saved and order updated');

    res.status(200).json({
      success: true,
      message: 'Refund processed successfully',
      refund: {
        id: razorpayRefund.id,
        amount: razorpayRefund.amount,
        currency: razorpayRefund.currency,
        status: razorpayRefund.status,
        processedAt: razorpayRefund.processed_at,
        orderId: orderId
      }
    });

  } catch (error) {
    console.error('❌ Error processing refund:', error);

    // Check if it's a Razorpay API error
    if (error.error && error.error.description) {
      return res.status(400).json({
        success: false,
        message: 'Refund failed: ' + error.error.description,
        error: error.error.description
      });
    }

    res.status(500).json({
      success: false,
      message: 'Internal server error during refund',
      error: error.message
    });
  }
};

// Get refund status
const getRefundStatus = async (req, res) => {
  try {
    const { refundId } = req.params;

    if (!refundId) {
      return res.status(400).json({
        success: false,
        message: 'Refund ID is required'
      });
    }

    // Initialize Razorpay when needed
    const razorpayInstance = initializeRazorpay();

    // Check if Razorpay is initialized
    if (!razorpayInstance) {
      console.error('❌ Razorpay not initialized - API keys are required');
      return res.status(500).json({
        success: false,
        message: 'Payment service not configured. Please contact support.',
        error: 'Razorpay API keys not found'
      });
    }

    // Get refund status from Razorpay
    const refund = await razorpayInstance.payments.fetchRefund(refundId);

    console.log('✅ Refund status fetched:', refund);

    res.status(200).json({
      success: true,
      refund: refund
    });

  } catch (error) {
    console.error('❌ Error getting refund status:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get customer refunds
const getCustomerRefunds = async (req, res) => {
  try {
    const { customerId } = req.params;

    if (!customerId) {
      return res.status(400).json({
        success: false,
        message: 'Customer ID is required'
      });
    }

    const refunds = await Refund.find({ customerId: customerId })
      .populate('orderId', 'orderItems totalAmount OrderStatus OrderDate')
      .sort({ createdAt: -1 });

    console.log('✅ Customer refunds fetched:', refunds.length);

    res.status(200).json({
      success: true,
      refunds: refunds
    });

  } catch (error) {
    console.error('❌ Error getting customer refunds:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get order refunds
const getOrderRefunds = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: 'Order ID is required'
      });
    }

    const refunds = await Refund.find({ orderId: orderId })
      .sort({ createdAt: -1 });

    console.log('✅ Order refunds fetched:', refunds.length);

    res.status(200).json({
      success: true,
      refunds: refunds
    });

  } catch (error) {
    console.error('❌ Error getting order refunds:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Check refund eligibility
const checkRefundEligibility = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: 'Order ID is required'
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if order is eligible for refund
    const orderDate = new Date(order.OrderDate);
    const now = new Date();
    const hoursSinceOrder = (now - orderDate) / (1000 * 60 * 60);

    let isEligible = false;
    let reason = '';
    let refundWindow = '';

    if (order.paymentStatus === 'completed') {
      if (order.OrderStatus === 'delivered') {
        isEligible = hoursSinceOrder <= 24;
        refundWindow = '24 hours after delivery';
        reason = isEligible ? 'Eligible for refund' : 'Refund window expired';
      } else if (['placed', 'preparing', 'ready'].includes(order.OrderStatus)) {
        isEligible = true;
        refundWindow = 'Before dispatch';
        reason = 'Order not yet dispatched';
      } else if (order.OrderStatus === 'dispatch') {
        isEligible = hoursSinceOrder <= 1; // 1 hour after dispatch
        refundWindow = '1 hour after dispatch';
        reason = isEligible ? 'Eligible for refund' : 'Refund window expired';
      } else {
        isEligible = false;
        reason = 'Order status not eligible for refund';
      }
    } else {
      reason = 'Payment not completed';
    }

    // Check if already refunded
    if (order.paymentStatus === 'refunded') {
      isEligible = false;
      reason = 'Order already refunded';
    }

    // Check for existing refund
    const existingRefund = await Refund.findOne({
      orderId: orderId,
      status: { $in: ['pending', 'processed'] }
    });

    if (existingRefund) {
      isEligible = false;
      reason = 'Refund already in progress';
    }

    res.status(200).json({
      success: true,
      isEligible: isEligible,
      reason: reason,
      refundWindow: refundWindow,
      orderStatus: order.OrderStatus,
      paymentStatus: order.paymentStatus,
      orderDate: order.OrderDate,
      hoursSinceOrder: Math.round(hoursSinceOrder * 100) / 100
    });

  } catch (error) {
    console.error('❌ Error checking refund eligibility:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

export {
  createOrder,
  verifyPayment,
  getPaymentStatus,
  updatePaymentStatus,
  getPaymentMethods,
  refundPayment,
  getRefundStatus,
  getCustomerRefunds,
  getOrderRefunds,
  checkRefundEligibility
};