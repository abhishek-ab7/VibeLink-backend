import express from 'express';
import {
  getUserProfile,
  updateProfile,
  uploadAvatar,
  browseProfiles,
  blockUser,
  unblockUser,
  getBlockedUsers
} from '../controllers/userController.js';
import { protect, requireVerification } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

router.get('/profile/:id', getUserProfile);
router.put('/profile', updateProfile);
router.post('/avatar', upload.single('avatar'), uploadAvatar);
router.get('/browse', browseProfiles);
router.post('/block/:userId', blockUser);
router.delete('/block/:userId', unblockUser);
router.get('/blocked', getBlockedUsers);

export default router;
