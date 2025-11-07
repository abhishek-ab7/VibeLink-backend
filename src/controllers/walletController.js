import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Notification from '../models/Notification.js';
import { createRazorpayOrder, verifyRazorpaySignature } from '../config/razorpay.js';
import logger from '../config/logger.js';

// Token packages
const TOKEN_PACKAGES = {
  100: parseInt(process.env.TOKEN_PRICE_100) || 99,
  200: parseInt(process.env.TOKEN_PRICE_200) || 189,
  500: parseInt(process.env.TOKEN_PRICE_500) || 449,
  1000: parseInt(process.env.TOKEN_PRICE_1000) || 799
};

// @desc    Get token packages
// @route   GET /api/wallet/packages
// @access  Private
export const getTokenPackages = async (req, res) => {
  try {
    const packages = Object.entries(TOKEN_PACKAGES).map(([tokens, price]) => ({
      tokens: parseInt(tokens),
      price,
      savings: tokens >= 500 ? Math.round(((tokens * 1 - price) / (tokens * 1)) * 100) : 0
    }));

    res.status(200).json({
      success: true,
      data: { packages }
    });
  } catch (error) {
    logger.error(`Get token packages error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create payment order
// @route   POST /api/wallet/create-order
// @access  Private
export const createPaymentOrder = async (req, res) => {
  try {
    const { tokens } = req.body;

    // Validate package
    if (!TOKEN_PACKAGES[tokens]) {
      return res.status(400).json({
        success: false,
        message: 'Invalid token package'
      });
    }

    const amount = TOKEN_PACKAGES[tokens];

    // Create Razorpay order
    const order = await createRazorpayOrder(
      amount,
      `token_purchase_${req.user._id}_${Date.now()}`,
      {
        userId: req.user._id.toString(),
        tokens: tokens.toString(),
        packageType: `${tokens}_tokens`
      }
    );

    // Create pending transaction
    await Transaction.create({
      user: req.user._id,
      type: 'purchase',
      amount,
      tokens,
      paymentGateway: 'razorpay',
      razorpayOrderId: order.id,
      status: 'pending',
      description: `Purchase of ${tokens} tokens`
    });

    res.status(200).json({
      success: true,
      data: {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        key: process.env.RAZORPAY_KEY_ID
      }
    });
  } catch (error) {
    logger.error(`Create payment order error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Verify payment
// @route   POST /api/wallet/verify-payment
// @access  Private
export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    // Verify signature
    const isValid = verifyRazorpaySignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment signature'
      });
    }

    // Find transaction
    const transaction = await Transaction.findOne({
      razorpayOrderId: razorpay_order_id,
      user: req.user._id
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }

    // Update transaction
    transaction.status = 'completed';
    transaction.razorpayPaymentId = razorpay_payment_id;
    transaction.razorpaySignature = razorpay_signature;
    await transaction.save();

    // Add tokens to user
    req.user.tokenBalance += transaction.tokens;
    req.user.totalTokensPurchased += transaction.tokens;
    transaction.balanceAfter = req.user.tokenBalance;
    await req.user.save();
    await transaction.save();

    // Create notification
    await Notification.create({
      user: req.user._id,
      type: 'token_purchase',
      title: 'Tokens Added! 🎉',
      message: `${transaction.tokens} tokens added to your account`,
      relatedTransaction: transaction._id
    });

    res.status(200).json({
      success: true,
      message: 'Payment verified successfully',
      data: {
        tokens: transaction.tokens,
        newBalance: req.user.tokenBalance
      }
    });
  } catch (error) {
    logger.error(`Verify payment error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get wallet balance
// @route   GET /api/wallet/balance
// @access  Private
export const getWalletBalance = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    const balance = {
      tokens: user.tokenBalance || 0,
      earnings: user.earnings || 0,
      totalPurchased: user.totalTokensPurchased || 0,
      totalSpent: user.totalTokensSpent || 0,
      totalEarnings: user.totalEarnings || 0,
      totalWithdrawn: user.totalWithdrawn || 0
    };

    res.status(200).json({
      success: true,
      data: { balance }
    });
  } catch (error) {
    logger.error(`Get wallet balance error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get transaction history
// @route   GET /api/wallet/transactions
// @access  Private
export const getTransactions = async (req, res) => {
  try {
    const { type, page = 1, limit = 20 } = req.query;

    const query = { user: req.user._id };
    if (type) query.type = type;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const transactions = await Transaction.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Transaction.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        transactions,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    logger.error(`Get transactions error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Request withdrawal (Female users)
// @route   POST /api/wallet/withdraw
// @access  Private (Female only)
export const requestWithdrawal = async (req, res) => {
  try {
    const { amount, method, accountDetails } = req.body;

    // Validate amount
    if (amount < 100) {
      return res.status(400).json({
        success: false,
        message: 'Minimum withdrawal amount is ₹100'
      });
    }

    if (amount > req.user.earnings) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient balance'
      });
    }

    // Validate method
    if (!['bank_transfer', 'upi', 'wallet'].includes(method)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid withdrawal method'
      });
    }

    // Create withdrawal transaction
    const transaction = await Transaction.create({
      user: req.user._id,
      type: 'withdraw',
      amount,
      tokens: 0,
      withdrawalDetails: {
        method,
        ...accountDetails,
        status: 'pending'
      },
      status: 'pending',
      description: `Withdrawal request of ₹${amount}`
    });

    // Deduct from earnings
    req.user.earnings -= amount;
    await req.user.save();

    // Create notification
    await Notification.create({
      user: req.user._id,
      type: 'withdrawal_completed',
      title: 'Withdrawal Request Submitted',
      message: `Your withdrawal of ₹${amount} is being processed`,
      relatedTransaction: transaction._id
    });

    res.status(201).json({
      success: true,
      message: 'Withdrawal request submitted successfully',
      data: { transaction }
    });
  } catch (error) {
    logger.error(`Request withdrawal error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get earnings summary (Female users)
// @route   GET /api/wallet/earnings
// @access  Private (Female only)
export const getEarningsSummary = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    // Get earnings transactions
    const earningsTransactions = await Transaction.find({
      user: req.user._id,
      type: 'earn'
    }).sort({ createdAt: -1 });

    // Calculate monthly earnings
    const thisMonth = new Date();
    thisMonth.setDate(1);
    thisMonth.setHours(0, 0, 0, 0);

    const monthlyEarnings = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          type: 'earn',
          createdAt: { $gte: thisMonth }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        availableBalance: user.earnings,
        totalEarnings: user.totalEarnings,
        totalWithdrawn: user.totalWithdrawn,
        monthlyEarnings: monthlyEarnings[0]?.total || 0,
        recentTransactions: earningsTransactions.slice(0, 10)
      }
    });
  } catch (error) {
    logger.error(`Get earnings summary error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
