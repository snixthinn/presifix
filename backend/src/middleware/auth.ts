import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../db/index.js';
import type { AuthUser, UserRole } from '../types/domain.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

interface JwtPayload {
  sub: string;
  role: UserRole;
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or invalid authorization header');
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedError('Missing token');
    }

    let payload: JwtPayload;
    try {
      payload = jwt.verify(token, env.jwtSecret) as JwtPayload;
    } catch {
      throw new UnauthorizedError('Invalid or expired session token');
    }

    const userRes = await query<AuthUser>(
      `SELECT id, full_name, email, role, account_status FROM users WHERE id = $1`,
      [payload.sub]
    );
    const user = userRes.rows[0];
    if (!user) {
      throw new UnauthorizedError('Account no longer exists');
    }
    if (user.account_status !== 'active') {
      throw new ForbiddenError(`Account is ${user.account_status}. Please contact an administrator.`);
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError('Insufficient role permissions for this operation'));
      return;
    }
    next();
  };
}
