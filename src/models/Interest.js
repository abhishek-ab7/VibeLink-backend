import mongoose from 'mongoose';

const interestSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  receiver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  tokensOffered: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined', 'expired'],
    default: 'pending'
  },
  message: {
    type: String,
    maxlength: 200
  },
  // Response from receiver
  response: {
    message: String,
    respondedAt: Date
  },
  // Match details (when accepted)
  isMatch: {
    type: Boolean,
    default: false
  },
  matchedAt: Date,
  
  // Contact exchange (after match)
  contactShared: {
    type: Boolean,
    default: false
  },
  
  // Expiration
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
  },
  
  // Analytics
  viewedAt: Date,
  viewCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Indexes
interestSchema.index({ sender: 1, status: 1 });
interestSchema.index({ receiver: 1, status: 1 });
interestSchema.index({ status: 1, expiresAt: 1 });
interestSchema.index({ createdAt: -1 });

// Auto-expire old interests
interestSchema.pre('save', function(next) {
  if (this.status === 'pending' && this.expiresAt < new Date()) {
    this.status = 'expired';
  }
  next();
});

// Set match date when accepted
interestSchema.pre('save', function(next) {
  if (this.isModified('status') && this.status === 'accepted') {
    this.isMatch = true;
    this.matchedAt = new Date();
  }
  next();
});

const Interest = mongoose.model('Interest', interestSchema);

export default Interest;
