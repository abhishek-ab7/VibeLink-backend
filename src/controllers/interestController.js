import Interest from '../models/Interest.js';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Notification from '../models/Notification.js';
import logger from '../config/logger.js';

// @desc    Send interest (with tokens)
// @route   POST /api/interests/send
// @access  Private (Male users only)
export const sendInterest = async (req, res) => {
  try {
    const { receiverId, tokensOffered, message } = req.body;

    // Validate tokens
    if (tokensOffered < 1 || tokensOffered > 5) {
      return res.status(400).json({
        success: false,
        message: 'Tokens must be between 1 and 5'
      });
    }

    // Check if sender has enough tokens
    if (req.user.tokenBalance < tokensOffered) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient token balance'
      });
    }

    // Check if receiver exists
    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if receiver is blocked
    if (receiver.blockedUsers.includes(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Cannot send interest to this user'
      });
    }

    // Check if interest already exists
    const existingInterest = await Interest.findOne({
      sender: req.user._id,
      receiver: receiverId,
      status: { $in: ['pending', 'accepted'] }
    });

    if (existingInterest) {
      return res.status(400).json({
        success: false,
        message: 'Interest already sent to this user'
      });
    }

    // Create interest
    const interest = await Interest.create({
      sender: req.user._id,
      receiver: receiverId,
      tokensOffered,
      message: message || ''
    });

    // Deduct tokens from sender
    req.user.tokenBalance -= tokensOffered;
    req.user.totalTokensSpent += tokensOffered;
    await req.user.save();

    // Create transaction
    await Transaction.create({
      user: req.user._id,
      type: 'spend',
      amount: 0,
      tokens: tokensOffered,
      relatedInterest: interest._id,
      description: `Sent ${tokensOffered} token(s) to ${receiver.name}`,
      balanceAfter: req.user.tokenBalance
    });

    // Create notification for receiver
    await Notification.create({
      user: receiverId,
      type: 'interest_received',
      title: 'New Interest Received!',
      message: `Someone sent you ${tokensOffered} token(s)`,
      relatedUser: req.user._id,
      relatedInterest: interest._id,
      priority: 'high'
    });

    res.status(201).json({
      success: true,
      message: 'Interest sent successfully',
      data: { interest }
    });
  } catch (error) {
    logger.error(`Send interest error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get received interests
// @route   GET /api/interests/received
// @access  Private (Female users)
export const getReceivedInterests = async (req, res) => {
  try {
    const { status = 'pending', page = 1, limit = 20 } = req.query;

    const query = {
      receiver: req.user._id
    };

    if (status) {
      query.status = status;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const interests = await Interest.find(query)
      .populate('sender', 'name age city avatar vibeScore isVerified')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Interest.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        interests,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    logger.error(`Get received interests error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get sent interests
// @route   GET /api/interests/sent
// @access  Private (Male users)
export const getSentInterests = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    const query = {
      sender: req.user._id
    };

    if (status) {
      query.status = status;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const interests = await Interest.find(query)
      .populate('receiver', 'name age city avatar vibeScore isVerified')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Interest.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        interests,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    logger.error(`Get sent interests error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Accept interest
// @route   PUT /api/interests/:id/accept
// @access  Private (Female users)
export const acceptInterest = async (req, res) => {
  try {
    const interest = await Interest.findById(req.params.id)
      .populate('sender', 'name email');

    if (!interest) {
      return res.status(404).json({
        success: false,
        message: 'Interest not found'
      });
    }

    // Verify receiver
    if (interest.receiver.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    // Check if already processed
    if (interest.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Interest already ${interest.status}`
      });
    }

    // Update interest
    interest.status = 'accepted';
    interest.response = {
      message: req.body.message || '',
      respondedAt: new Date()
    };
    await interest.save();

    // Calculate earnings (80% commission)
    const commissionRate = parseFloat(process.env.COMMISSION_RATE) || 0.80;
    const earnings = interest.tokensOffered * commissionRate;

    // Add earnings to receiver
    req.user.earnings += earnings;
    req.user.totalEarnings += earnings;
    await req.user.save();

    // Create transaction
    await Transaction.create({
      user: req.user._id,
      type: 'earn',
      amount: earnings,
      tokens: interest.tokensOffered,
      relatedInterest: interest._id,
      description: `Earned ${earnings.toFixed(2)} credits from accepted interest`,
      balanceAfter: req.user.earnings
    });

    // Create notification for sender
    await Notification.create({
      user: interest.sender._id,
      type: 'interest_accepted',
      title: 'Interest Accepted! 🎉',
      message: `${req.user.name} accepted your interest!`,
      relatedUser: req.user._id,
      relatedInterest: interest._id,
      priority: 'high'
    });

    res.status(200).json({
      success: true,
      message: 'Interest accepted successfully',
      data: { interest }
    });
  } catch (error) {
    logger.error(`Accept interest error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Decline interest
// @route   PUT /api/interests/:id/decline
// @access  Private (Female users)
export const declineInterest = async (req, res) => {
  try {
    const interest = await Interest.findById(req.params.id);

    if (!interest) {
      return res.status(404).json({
        success: false,
        message: 'Interest not found'
      });
    }

    // Verify receiver
    if (interest.receiver.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    // Check if already processed
    if (interest.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Interest already ${interest.status}`
      });
    }

    // Update interest
    interest.status = 'declined';
    interest.response = {
      message: req.body.message || '',
      respondedAt: new Date()
    };
    await interest.save();

    // Create notification for sender
    await Notification.create({
      user: interest.sender,
      type: 'interest_declined',
      title: 'Interest Declined',
      message: 'Your interest was not accepted',
      relatedInterest: interest._id,
      priority: 'normal'
    });

    res.status(200).json({
      success: true,
      message: 'Interest declined',
      data: { interest }
    });
  } catch (error) {
    logger.error(`Decline interest error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get interest details
// @route   GET /api/interests/:id
// @access  Private
export const getInterest = async (req, res) => {
  try {
    const interest = await Interest.findById(req.params.id)
      .populate('sender', 'name age city avatar vibeScore isVerified bio interests')
      .populate('receiver', 'name age city avatar vibeScore isVerified bio interests');

    if (!interest) {
      return res.status(404).json({
        success: false,
        message: 'Interest not found'
      });
    }

    // Verify access
    const isParticipant = 
      interest.sender._id.toString() === req.user._id.toString() ||
      interest.receiver._id.toString() === req.user._id.toString();

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    // Increment view count if receiver is viewing
    if (interest.receiver._id.toString() === req.user._id.toString()) {
      interest.viewCount += 1;
      if (!interest.viewedAt) {
        interest.viewedAt = new Date();
      }
      await interest.save();
    }

    res.status(200).json({
      success: true,
      data: { interest }
    });
  } catch (error) {
    logger.error(`Get interest error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get matches (accepted interests)
// @route   GET /api/interests/matches
// @access  Private
export const getMatches = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const query = {
      $or: [
        { sender: req.user._id },
        { receiver: req.user._id }
      ],
      status: 'accepted'
    };

    const matches = await Interest.find(query)
      .populate('sender', 'name age city avatar vibeScore isVerified')
      .populate('receiver', 'name age city avatar vibeScore isVerified')
      .sort({ matchedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Interest.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        matches,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    logger.error(`Get matches error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
