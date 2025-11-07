import express from 'express';
import { body } from 'express-validator';
import {
  getTokenPackages,
  createPaymentOrder,
  verifyPayment,
  getWalletBalance,
  getTransactions,
  requestWithdrawal,
  getEarningsSummary
} from '../controllers/walletController.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/error.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Token packages (male users)
router.get('/packages', restrictTo('male'), getTokenPackages);

// Payment order creation (male users)
router.post(
  '/create-order',
  restrictTo('male'),
  body('tokens').notEmpty().withMessage('Tokens amount is required'),
  validate,
  createPaymentOrder
);

// Payment verification (male users)
router.post('/verify-payment', restrictTo('male'), verifyPayment);

// Wallet balance (all users)
router.get('/balance', getWalletBalance);

// Transaction history (all users)
router.get('/transactions', getTransactions);

// Withdrawal (female users only)
router.post(
  '/withdraw',
  restrictTo('female'),
  body('amount').isFloat({ min: 100 }).withMessage('Minimum withdrawal is ₹100'),
  body('method').isIn(['bank_transfer', 'upi', 'wallet']).withMessage('Invalid method'),
  validate,
  requestWithdrawal
);

// Earnings summary (female users)
router.get('/earnings', restrictTo('female'), getEarningsSummary);

export default router;
