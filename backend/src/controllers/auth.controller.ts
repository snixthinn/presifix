import type { NextFunction, Request, Response } from 'express';
import {
  getCurrentUser,
  loginUser,
  registerReporter,
  verifyReporterEmail,
} from '../services/auth.service.js';
import { loginSchema, registerSchema, verifyEmailSchema } from '../validators/auth.validator.js';

export async function registerController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = registerSchema.parse(req.body);
    const result = await registerReporter(parsed);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function verifyEmailController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = verifyEmailSchema.parse(req.body);
    const result = await verifyReporterEmail(parsed.token);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function loginController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = loginSchema.parse(req.body);
    const result = await loginUser(parsed);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function logoutController(_req: Request, res: Response): Promise<void> {
  res.json({ success: true, data: { message: 'Logged out successfully' } });
}

export async function meController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await getCurrentUser(req.user!.id);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}
