import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  // Basic Info
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  gender: {
    type: String,
    required: [true, 'Gender is required'],
    enum: ['male', 'female', 'other']
  },
  age: {
    type: Number,
    required: [true, 'Age is required'],
    min: [18, 'Must be at least 18 years old'],
    max: [100, 'Age cannot exceed 100']
  },
  city: {
    type: String,
    required: [true, 'City is required'],
    trim: true
  },
  
  // Profile Details
  bio: {
    type: String,
    maxlength: [500, 'Bio cannot exceed 500 characters'],
    default: ''
  },
  interests: [{
    type: String,
    trim: true
  }],
  avatar: {
    url: String,
    publicId: String
  },
  
  // Verification
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'not_submitted'],
    default: 'not_submitted'
  },
  verificationDocuments: {
    idDocument: {
      url: String,
      publicId: String
    },
    selfie: {
      url: String,
      publicId: String
    },
    submittedAt: Date,
    reviewedAt: Date,
    rejectionReason: String
  },
  
  // Tokens & Wallet (Male users)
  tokenBalance: {
    type: Number,
    default: 0,
    min: 0
  },
  totalTokensPurchased: {
    type: Number,
    default: 0
  },
  totalTokensSpent: {
    type: Number,
    default: 0
  },
  
  // Earnings (Female users)
  earnings: {
    type: Number,
    default: 0,
    min: 0
  },
  totalEarnings: {
    type: Number,
    default: 0
  },
  totalWithdrawn: {
    type: Number,
    default: 0
  },
  
  // Account Status
  isActive: {
    type: Boolean,
    default: true
  },
  isBlocked: {
    type: Boolean,
    default: false
  },
  blockedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // Email Verification
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  
  // Password Reset
  passwordResetToken: String,
  passwordResetExpires: Date,
  
  // Refresh Token
  refreshToken: String,
  
  // Login History
  lastLogin: Date,
  loginCount: {
    type: Number,
    default: 0
  },
  
  // Preferences
  preferences: {
    ageMin: { type: Number, default: 18 },
    ageMax: { type: Number, default: 50 },
    distance: { type: Number, default: 50 },
    showVerifiedOnly: { type: Boolean, default: false }
  },
  
  // Analytics
  profileViews: {
    type: Number,
    default: 0
  },
  vibeScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
userSchema.index({ email: 1 });
userSchema.index({ gender: 1, isVerified: 1, isActive: 1 });
userSchema.index({ city: 1 });
userSchema.index({ vibeScore: -1 });
userSchema.index({ createdAt: -1 });

// Virtual for sent interests
userSchema.virtual('sentInterests', {
  ref: 'Interest',
  localField: '_id',
  foreignField: 'sender'
});

// Virtual for received interests
userSchema.virtual('receivedInterests', {
  ref: 'Interest',
  localField: '_id',
  foreignField: 'receiver'
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Calculate vibe score
userSchema.methods.calculateVibeScore = function() {
  let score = 0;
  
  // Profile completion
  if (this.bio) score += 10;
  if (this.avatar?.url) score += 10;
  if (this.interests.length >= 3) score += 10;
  if (this.interests.length >= 5) score += 5;
  
  // Verification
  if (this.isVerified) score += 25;
  if (this.emailVerified) score += 10;
  
  // Activity
  if (this.profileViews > 50) score += 10;
  if (this.profileViews > 100) score += 5;
  
  // Engagement (based on interests sent/received)
  // This would be calculated from Interest model
  score += 15;
  
  this.vibeScore = Math.min(score, 100);
  return this.vibeScore;
};

// Hide sensitive fields
userSchema.methods.toJSON = function() {
  const user = this.toObject();
  delete user.password;
  delete user.refreshToken;
  delete user.emailVerificationToken;
  delete user.passwordResetToken;
  delete user.__v;
  return user;
};

const User = mongoose.model('User', userSchema);

export default User;
