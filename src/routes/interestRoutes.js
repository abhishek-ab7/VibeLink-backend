import express from 'express';
import { body } from 'express-validator';
import {
  sendInterest,
  getReceivedInterests,
  getSentInterests,
  acceptInterest,
  declineInterest,
  getInterest,
  getMatches
} from '../controllers/interestController.js';
import { protect, restrictTo, requireVerification } from '../middleware/auth.js';
import { validate } from '../middleware/error.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Send interest validation
const sendInterestValidation = [
  body('receiverId').notEmpty().withMessage('Receiver ID is required'),
  body('tokensOffered')
    .isInt({ min: 1, max: 5 })
    .withMessage('Tokens must be between 1 and 5')
];

// Send interest (male users only, must be verified)
router.post(
  '/send',
  restrictTo('male'),
  requireVerification,
  sendInterestValidation,
  validate,
  sendInterest
);

// Get received interests (female users)
router.get('/received', restrictTo('female'), getReceivedInterests);

// Get sent interests (male users)
router.get('/sent', restrictTo('male'), getSentInterests);

// Accept/decline interest (female users)
router.put('/:id/accept', restrictTo('female'), acceptInterest);
router.put('/:id/decline', restrictTo('female'), declineInterest);

// Get interest details
router.get('/:id', getInterest);

// Get matches (both genders)
router.get('/matches/all', getMatches);

export default router;
