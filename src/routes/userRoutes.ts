import { Router } from 'express';
import * as userController from '../controllers/userController';
import { confirmCodeRateLimit, sendCodeRateLimit } from '../middlewares/emailVerificationRateLimits';
import {
  resolveSelf, validateConfirmVerification, validateSendVerification, validateUpdateUser,
} from '../middlewares/userMiddleware';

const router = Router();

// Self-service only. Listing users and creating them here were removed: every
// account's email was readable and any user could edit or delete any other
// account. Registration goes through POST /api/auth/signup.
// Email verification: a 6-digit code sent to the account email.
router.post('/me/email-verification', sendCodeRateLimit, validateSendVerification, userController.sendVerificationCode);
router.post('/me/email-verification/confirm', confirmCodeRateLimit, validateConfirmVerification, userController.confirmVerificationCode);

router.get('/:id', resolveSelf, userController.getUserById);
router.put('/:id', resolveSelf, validateUpdateUser, userController.updateUser);
router.delete('/:id', resolveSelf, userController.deleteUser);

export default router;
