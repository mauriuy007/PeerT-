import { Router } from 'express';
import * as authController from '../controllers/authController';
import { clearSession } from '../middlewares/webClient';
import { validateLogin, validateSignUp } from '../middlewares/validateLogin';

const router = Router();

router.post('/signup', validateSignUp, authController.signUp);
router.post('/login', validateLogin, authController.login);
router.post('/social', authController.socialLogin);
// Web only: the browser can't delete an httpOnly cookie by itself.
router.post('/logout', clearSession);

export default router;
