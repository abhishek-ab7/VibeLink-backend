import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../config/cloudinary.js';
import { cleanupFile } from '../middleware/upload.js';
import logger from '../config/logger.js';

// @desc    Submit verification documents
// @route   POST /api/verification/submit
// @access  Private
export const submitVerification = async (req, res) => {
  try {
    const { idDocument, selfie } = req.files;

    if (!idDocument || !selfie) {
      return res.status(400).json({
        success: false,
        message: 'Please upload both ID document and selfie'
      });
    }

    const user = await User.findById(req.user._id);

    // Check if already verified
    if (user.isVerified) {
      return res.status(400).json({
        success: false,
        message: 'Account is already verified'
      });
    }

    // Check if verification is pending
    if (user.verificationStatus === 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Verification is already under review'
      });
    }

    // Delete old documents if they exist
    if (user.verificationDocuments?.idDocument?.publicId) {
      await deleteFromCloudinary(user.verificationDocuments.idDocument.publicId);
    }
    if (user.verificationDocuments?.selfie?.publicId) {
      await deleteFromCloudinary(user.verificationDocuments.selfie.publicId);
    }

    // Upload documents to Cloudinary
    const idDocResult = await uploadToCloudinary(
      idDocument[0],
      'vibelink/verification/id-documents'
    );
    const selfieResult = await uploadToCloudinary(
      selfie[0],
      'vibelink/verification/selfies'
    );

    // Update user
    user.verificationDocuments = {
      idDocument: {
        url: idDocResult.url,
        publicId: idDocResult.publicId
      },
      selfie: {
        url: selfieResult.url,
        publicId: selfieResult.publicId
      },
      submittedAt: new Date()
    };
    user.verificationStatus = 'pending';
    await user.save();

    // Cleanup local files
    cleanupFile(idDocument[0].path);
    cleanupFile(selfie[0].path);

    // Create notification
    await Notification.create({
      user: req.user._id,
      type: 'system',
      title: 'Verification Submitted',
      message: 'Your documents are under review. We will notify you once verified.',
      priority: 'normal'
    });

    res.status(200).json({
      success: true,
      message: 'Verification documents submitted successfully. Review typically takes 24-48 hours.',
      data: {
        status: user.verificationStatus,
        submittedAt: user.verificationDocuments.submittedAt
      }
    });
  } catch (error) {
    // Cleanup files on error
    if (req.files) {
      if (req.files.idDocument) cleanupFile(req.files.idDocument[0].path);
      if (req.files.selfie) cleanupFile(req.files.selfie[0].path);
    }

    logger.error(`Submit verification error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get verification status
// @route   GET /api/verification/status
// @access  Private
export const getVerificationStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    res.status(200).json({
      success: true,
      data: {
        isVerified: user.isVerified,
        status: user.verificationStatus,
        submittedAt: user.verificationDocuments?.submittedAt,
        reviewedAt: user.verificationDocuments?.reviewedAt,
        rejectionReason: user.verificationDocuments?.rejectionReason
      }
    });
  } catch (error) {
    logger.error(`Get verification status error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Approve verification (Admin only - for future)
// @route   PUT /api/verification/approve/:userId
// @access  Private/Admin
export const approveVerification = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.verificationStatus !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'No pending verification'
      });
    }

    user.isVerified = true;
    user.verificationStatus = 'approved';
    user.verificationDocuments.reviewedAt = new Date();

    // Recalculate vibe score
    user.calculateVibeScore();
    await user.save();

    // Create notification
    await Notification.create({
      user: user._id,
      type: 'verification_approved',
      title: 'Verification Approved! ✓',
      message: 'Your account has been verified. You can now access all features.',
      priority: 'high'
    });

    res.status(200).json({
      success: true,
      message: 'Verification approved successfully'
    });
  } catch (error) {
    logger.error(`Approve verification error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Reject verification (Admin only - for future)
// @route   PUT /api/verification/reject/:userId
// @access  Private/Admin
export const rejectVerification = async (req, res) => {
  try {
    const { reason } = req.body;
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.verificationStatus !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'No pending verification'
      });
    }

    user.verificationStatus = 'rejected';
    user.verificationDocuments.reviewedAt = new Date();
    user.verificationDocuments.rejectionReason = reason || 'Documents did not meet verification criteria';
    await user.save();

    // Create notification
    await Notification.create({
      user: user._id,
      type: 'verification_rejected',
      title: 'Verification Rejected',
      message: `Your verification was rejected. Reason: ${user.verificationDocuments.rejectionReason}`,
      priority: 'high'
    });

    res.status(200).json({
      success: true,
      message: 'Verification rejected'
    });
  } catch (error) {
    logger.error(`Reject verification error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
