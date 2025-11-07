import User from '../models/User.js';
import logger from '../config/logger.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../config/cloudinary.js';
import { cleanupFile } from '../middleware/upload.js';

// @desc    Get user profile
// @route   GET /api/users/profile/:id
// @access  Private
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -refreshToken -emailVerificationToken -passwordResetToken');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Increment profile view count (if viewing someone else's profile)
    if (req.user._id.toString() !== user._id.toString()) {
      user.profileViews += 1;
      await user.save();
    }

    res.status(200).json({
      success: true,
      data: { user }
    });
  } catch (error) {
    logger.error(`Get user profile error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
export const updateProfile = async (req, res) => {
  try {
    const { name, bio, interests, age, city, preferences } = req.body;

    const user = await User.findById(req.user._id);

    if (name) user.name = name;
    if (bio !== undefined) user.bio = bio;
    if (interests) user.interests = interests;
    if (age) user.age = age;
    if (city) user.city = city;
    if (preferences) user.preferences = { ...user.preferences, ...preferences };

    // Recalculate vibe score
    user.calculateVibeScore();

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: { user }
    });
  } catch (error) {
    logger.error(`Update profile error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Upload avatar
// @route   POST /api/users/avatar
// @access  Private
export const uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image'
      });
    }

    const user = await User.findById(req.user._id);

    // Delete old avatar from cloudinary
    if (user.avatar?.publicId) {
      await deleteFromCloudinary(user.avatar.publicId);
    }

    // Upload new avatar
    const result = await uploadToCloudinary(req.file, 'vibelink/avatars');

    user.avatar = {
      url: result.url,
      publicId: result.publicId
    };

    // Recalculate vibe score
    user.calculateVibeScore();

    await user.save();

    // Cleanup local file
    cleanupFile(req.file.path);

    res.status(200).json({
      success: true,
      message: 'Avatar uploaded successfully',
      data: { avatar: user.avatar }
    });
  } catch (error) {
    // Cleanup local file on error
    if (req.file) cleanupFile(req.file.path);

    logger.error(`Upload avatar error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Search/Browse profiles
// @route   GET /api/users/browse
// @access  Private
export const browseProfiles = async (req, res) => {
  try {
    const {
      gender,
      minAge,
      maxAge,
      city,
      interests,
      verifiedOnly,
      page = 1,
      limit = 12,
      sortBy = 'vibeScore'
    } = req.query;

    // Build query
    const query = {
      _id: { $ne: req.user._id }, // Exclude current user
      isActive: true,
      isBlocked: false,
      $nor: [{ blockedUsers: req.user._id }] // Exclude users who blocked current user
    };

    // Opposite gender filter
    if (req.user.gender === 'male') {
      query.gender = 'female';
    } else if (req.user.gender === 'female') {
      query.gender = 'male';
    }

    // Additional filters
    if (gender) query.gender = gender;
    if (city) query.city = new RegExp(city, 'i');
    if (verifiedOnly === 'true') query.isVerified = true;

    // Age range
    if (minAge || maxAge) {
      query.age = {};
      if (minAge) query.age.$gte = parseInt(minAge);
      if (maxAge) query.age.$lte = parseInt(maxAge);
    }

    // Interests filter
    if (interests) {
      const interestArray = interests.split(',').map(i => i.trim());
      query.interests = { $in: interestArray };
    }

    // Sorting
    let sort = {};
    if (sortBy === 'vibeScore') sort = { vibeScore: -1 };
    else if (sortBy === 'newest') sort = { createdAt: -1 };
    else if (sortBy === 'popular') sort = { profileViews: -1 };
    else sort = { vibeScore: -1 };

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const users = await User.find(query)
      .select('name age city bio interests avatar isVerified vibeScore profileViews')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        users,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    logger.error(`Browse profiles error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Block user
// @route   POST /api/users/block/:userId
// @access  Private
export const blockUser = async (req, res) => {
  try {
    const userToBlock = req.params.userId;

    if (userToBlock === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot block yourself'
      });
    }

    const user = await User.findById(req.user._id);

    if (user.blockedUsers.includes(userToBlock)) {
      return res.status(400).json({
        success: false,
        message: 'User already blocked'
      });
    }

    user.blockedUsers.push(userToBlock);
    await user.save();

    res.status(200).json({
      success: true,
      message: 'User blocked successfully'
    });
  } catch (error) {
    logger.error(`Block user error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Unblock user
// @route   DELETE /api/users/block/:userId
// @access  Private
export const unblockUser = async (req, res) => {
  try {
    const userToUnblock = req.params.userId;

    const user = await User.findById(req.user._id);

    user.blockedUsers = user.blockedUsers.filter(
      id => id.toString() !== userToUnblock
    );
    await user.save();

    res.status(200).json({
      success: true,
      message: 'User unblocked successfully'
    });
  } catch (error) {
    logger.error(`Unblock user error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get blocked users
// @route   GET /api/users/blocked
// @access  Private
export const getBlockedUsers = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('blockedUsers', 'name avatar');

    res.status(200).json({
      success: true,
      data: { blockedUsers: user.blockedUsers }
    });
  } catch (error) {
    logger.error(`Get blocked users error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
