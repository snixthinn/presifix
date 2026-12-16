import { Router } from 'express';
import {
  loginController,
  logoutController,
  meController,
  registerController,
  verifyEmailController,
} from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';

export const authRouter = Router();

authRouter.post('/register', registerController);
authRouter.post('/verify-email', verifyEmailController);
authRouter.post('/login', loginController);
authRouter.post('/logout', authenticate, logoutController);

export const userRouter = Router();
userRouter.get('/me', authenticate, meController);
