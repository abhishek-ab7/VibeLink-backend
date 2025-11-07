import express from 'express';
import {
  submitVerification,
  getVerificationStatus,
  approveVerification,
  rejectVerification
} from '../controllers/verificationController.js';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Submit verification documents
router.post(
  '/submit',
  upload.fields([
    { name: 'idDocument', maxCount: 1 },
    { name: 'selfie', maxCount: 1 }
  ]),
  submitVerification
);

// Get verification status
router.get('/status', getVerificationStatus);

// Admin routes (for future implementation)
router.put('/approve/:userId', approveVerification);
router.put('/reject/:userId', rejectVerification);

export default router;
