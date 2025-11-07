import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['purchase', 'spend', 'earn', 'withdraw', 'refund', 'bonus'],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  tokens: {
    type: Number,
    required: true
  },
  // For purchases
  paymentGateway: {
    type: String,
    enum: ['razorpay', 'manual', 'bonus'],
    default: 'razorpay'
  },
  razorpayOrderId: String,
  razorpayPaymentId: String,
  razorpaySignature: String,
  
  // For interest-related transactions
  relatedInterest: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Interest'
  },
  
  // For withdrawals
  withdrawalDetails: {
    method: {
      type: String,
      enum: ['bank_transfer', 'upi', 'wallet']
    },
    accountNumber: String,
    ifscCode: String,
    upiId: String,
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending'
    },
    processedAt: Date,
    transactionId: String,
    remarks: String
  },
  
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'completed'
  },
  
  description: String,
  
  // Balance after transaction
  balanceAfter: Number,
  
  metadata: {
    type: Map,
    of: String
  }
}, {
  timestamps: true
});

// Indexes
transactionSchema.index({ user: 1, createdAt: -1 });
transactionSchema.index({ type: 1, status: 1 });
transactionSchema.index({ razorpayOrderId: 1 });
transactionSchema.index({ razorpayPaymentId: 1 });

const Transaction = mongoose.model('Transaction', transactionSchema);

export default Transaction;
