import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query, withTransaction } from '../db/index.js';
import type { AccountStatus, AuthUser, UserRole } from '../types/domain.js';
import { ConflictError, ForbiddenError, NotFoundError, UnauthorizedError, ValidationError } from '../utils/errors.js';
import { recordAuditLog } from './audit.service.js';

interface UserRow extends AuthUser {
  password_hash: string;
  email_verified_at: string | null;
  verification_token: string | null;
  created_at: string;
}

function isCampusEmail(email: string): boolean {
  const domain = email.split('@')[1]?.toLowerCase() || '';
  if (!domain) return false;
  if (domain.endsWith('.edu') || domain.includes('.ac.')) return true;
  return env.campusEmailDomains.some((allowed) => domain === allowed || domain.endsWith(`.${allowed}`));
}

function signToken(user: { id: string; role: UserRole }): string {
  const options: SignOptions = { expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'] };
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, options);
}

export async function registerReporter(input: {
  full_name: string;
  email: string;
  password: string;
  role: string;
}) {
  // FR-008: Public registration must never allow admin or maintenance_staff
  if (input.role !== 'student' && input.role !== 'lecturer') {
    throw new ForbiddenError('Public registration is restricted to student and lecturer accounts');
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  if (!isCampusEmail(normalizedEmail)) {
    throw new ValidationError(
      'Please use a valid President University email address (e.g. @student.president.ac.id or @president.ac.id)'
    );
  }

  const existing = await query<{ id: string }>('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
  if (existing.rows.length > 0) {
    throw new ConflictError('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const verificationToken = crypto.randomBytes(24).toString('hex');

  const user = await withTransaction(async (tx) => {
    const inserted = await tx.query<{
      id: string;
      full_name: string;
      email: string;
      role: UserRole;
      account_status: AccountStatus;
      created_at: string;
    }>(
      `INSERT INTO users (full_name, email, password_hash, role, account_status, verification_token)
       VALUES ($1, $2, $3, $4, 'pending', $5)
       RETURNING id, full_name, email, role, account_status, created_at`,
      [input.full_name.trim(), normalizedEmail, passwordHash, input.role, verificationToken]
    );

    await recordAuditLog(
      {
        userId: inserted.rows[0].id,
        action: 'REPORTER_REGISTERED',
        entityType: 'user',
        entityId: inserted.rows[0].id,
        details: { role: inserted.rows[0].role, email: inserted.rows[0].email },
      },
      tx
    );

    return inserted.rows[0];
  });

  return {
    user,
    message: 'Registration successful. Please verify your campus email to activate your account.',
    verification_token: verificationToken,
  };
}

export async function verifyReporterEmail(token: string) {
  const res = await query<{ id: string; email: string; account_status: AccountStatus }>(
    `SELECT id, email, account_status FROM users WHERE verification_token = $1`,
    [token]
  );

  const user = res.rows[0];
  if (!user) {
    throw new NotFoundError('Invalid or expired verification token');
  }

  await withTransaction(async (tx) => {
    await tx.query(
      `UPDATE users
       SET account_status = 'active',
           email_verified_at = NOW(),
           verification_token = NULL
       WHERE id = $1`,
      [user.id]
    );

    await recordAuditLog(
      {
        userId: user.id,
        action: 'EMAIL_VERIFIED',
        entityType: 'user',
        entityId: user.id,
        details: { email: user.email },
      },
      tx
    );
  });

  return { message: 'Email verified. Your account is now active.' };
}

export async function loginUser(input: { email: string; password: string }) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const res = await query<UserRow>(
    `SELECT id, full_name, email, password_hash, role, account_status, email_verified_at, created_at
     FROM users
     WHERE email = $1`,
    [normalizedEmail]
  );

  const user = res.rows[0];
  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const passwordValid = await bcrypt.compare(input.password, user.password_hash);
  if (!passwordValid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  if (user.account_status === 'pending') {
    throw new ForbiddenError('Please verify your campus email before signing in');
  }
  if (user.account_status === 'suspended' || user.account_status === 'deactivated') {
    throw new ForbiddenError(`Your account is ${user.account_status}. Contact Campus Facilities Administration.`);
  }

  const token = signToken({ id: user.id, role: user.role });

  return {
    token,
    user: {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      account_status: user.account_status,
      email_verified_at: user.email_verified_at,
      created_at: user.created_at,
    },
  };
}

export async function getCurrentUser(userId: string) {
  const res = await query<Omit<UserRow, 'password_hash' | 'verification_token'>>(
    `SELECT id, full_name, email, role, account_status, email_verified_at, created_at
     FROM users WHERE id = $1`,
    [userId]
  );
  if (res.rows.length === 0) {
    throw new NotFoundError('User not found');
  }
  return res.rows[0];
}
