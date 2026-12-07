import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';
import { SafeUser } from '../users/user.service';
import { LoginInput, RegisterInput } from './auth.schema';

const BCRYPT_SALT_ROUNDS = 12;

export interface JwtPayload {
  userId: string;
  email: string;
}

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  updatedAt: true,
} as const;

export function signAuthToken(payload: JwtPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

export function verifyAuthToken(token: string): JwtPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (
      typeof decoded === 'object' &&
      decoded !== null &&
      typeof decoded.userId === 'string' &&
      typeof decoded.email === 'string'
    ) {
      return {
        userId: decoded.userId,
        email: decoded.email,
      };
    }
    throw ApiError.unauthorized('Invalid authentication token', 'INVALID_TOKEN');
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw ApiError.unauthorized('Invalid or expired authentication token', 'INVALID_TOKEN');
  }
}

export async function registerUser(input: RegisterInput): Promise<{ user: SafeUser; token: string }> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    throw ApiError.conflict('An account with this email already exists', 'EMAIL_ALREADY_EXISTS');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
    },
    select: safeUserSelect,
  });

  const token = signAuthToken({ userId: user.id, email: user.email });
  return { user, token };
}

export async function loginUser(input: LoginInput): Promise<{ user: SafeUser; token: string }> {
  const record = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!record) {
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await bcrypt.compare(input.password, record.passwordHash);
  if (!isPasswordValid) {
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const safeUser: SafeUser = {
    id: record.id,
    name: record.name,
    email: record.email,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };

  const token = signAuthToken({ userId: safeUser.id, email: safeUser.email });
  return { user: safeUser, token };
}